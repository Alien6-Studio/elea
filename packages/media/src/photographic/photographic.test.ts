import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cssPhotoFilter,
  histogram,
  parseRecipe,
  renderPhoto,
  resolveTreatment,
  type Operation,
  type PhotoRecipe,
} from "./index.js";
import { treatments } from "./collection.js";

const frame = {
  width: 3,
  height: 1,
  data: Uint8ClampedArray.of(17, 253, 51, 0, 128, 128, 128, 128, 255, 255, 255, 255),
};
const recipe = (...operations: Operation[]): PhotoRecipe => ({
  version: 1,
  space: "srgb",
  enabled: true,
  intensity: 1,
  dither: false,
  operations,
});
const brighten = { kind: "brightness", factor: 2 } as const;

test("disable, identity and zero intensity return independent exact copies; halation respects hidden RGB", () => {
  for (const settings of [recipe(), { ...recipe(brighten), enabled: false }, { ...recipe(brighten), intensity: 0 }]) {
    const out = renderPhoto(frame, settings);
    assert.deepEqual(out, frame);
    assert.notEqual(out.data, frame.data);
  }
  const black = { width: 3, height: 1, data: Uint8ClampedArray.of(255, 255, 255, 0, 0, 0, 0, 255, 0, 0, 0, 255) };
  assert.deepEqual(renderPhoto(black, recipe({ kind: "halation", amount: 1, radius: 0.1, threshold: 0.4 })), black);
  const point = { ...black, data: Uint8ClampedArray.from(black.data) };
  point.data[3] = 255;
  const halo = renderPhoto(point, recipe({ kind: "halation", amount: 1, radius: 0.1, threshold: 0.4 })).data;
  assert.ok(halo[4]! > halo[5]! && halo[5]! > halo[6]!);
  assert.equal(halo[8], 0);
});
test("tone, masks, order, half intensity and clipping have reference pixel values", () => {
  assert.equal(renderPhoto(frame, recipe(brighten)).data[4], 255);
  assert.equal(renderPhoto(frame, { ...recipe(brighten), intensity: 0.5 }).data[4], 192);
  const invert: Operation = {
    kind: "curve",
    points: [
      [0, 1],
      [1, 0],
    ],
  };
  assert.equal(renderPhoto(frame, recipe(brighten, invert)).data[4], 0);
  assert.equal(renderPhoto(frame, recipe(invert, brighten)).data[4], 254);
  assert.equal(renderPhoto(frame, recipe({ ...brighten, mask: [0.5, 0.9] })).data[4], 128);
  const endpoints = renderPhoto(frame, recipe({ kind: "tone", shadows: [0, 0, 0], highlights: [0.8, 0.6, 0.4] }));
  assert.deepEqual([...endpoints.data.slice(-4)], [204, 153, 102, 255]);
  const grade = renderPhoto(frame, recipe({ kind: "grade", gain: [4, 0, 0], saturation: 1 }));
  assert.deepEqual([...grade.data.slice(-4)], [255, 0, 0, 255]);
});
test("a red-fast identity cube preserves intermediate colours via trilinear interpolation", () => {
  const vals: number[] = [];
  for (const blue of [0, 1]) for (const green of [0, 1]) for (const red of [0, 1]) vals.push(red, green, blue);
  const pixels = { width: 1, height: 1, data: Uint8ClampedArray.of(81, 114, 203, 72) };
  assert.deepEqual(renderPhoto(pixels, recipe({ kind: "lut", size: 2, values: vals })), pixels);
  assert.equal(
    histogram(frame).reduce((a, b) => a + b),
    1 + 128 / 255,
  );
});
test("serialized editions reproduce straight-alpha pixels and deterministic grain", () => {
  const original = frame.data.slice();
  assert.equal(treatments.length, 15);
  assert.equal(new Set(treatments.map((t) => t.family)).size, 10);
  for (const t of treatments) {
    const json = JSON.parse(JSON.stringify(t.recipe));
    const a = renderPhoto(frame, t.recipe),
      b = renderPhoto(frame, parseRecipe(json));
    assert.deepEqual(a, b);
    assert.deepEqual(a.data.slice(0, 4), frame.data.slice(0, 4));
    assert.equal(a.data[7], 128);
  }
  assert.deepEqual(original, frame.data);
});
test("reject malformed inputs, versions, nonfinite values, huge outputs and invalid cubes", () => {
  for (const value of [
    undefined,
    null,
    {},
    { ...recipe(), version: 2 },
    { ...recipe(), space: "p3" },
    { ...recipe(), intensity: NaN },
    { ...recipe(), operations: new Array(1) },
    recipe({
      kind: "curve",
      points: [
        [0, 0],
        [0, 1],
      ],
    }),
    recipe({ ...brighten, mask: [1, 0] }),
    recipe({ kind: "lut", size: 33, values: [0] }),
    recipe({ kind: "grain", seed: -1, amount: 0 }),
    recipe({ kind: "halation", threshold: 1, amount: 0, radius: 1 }),
  ])
    assert.throws(() => parseRecipe(value), TypeError);
  assert.throws(() => renderPhoto({ ...frame, width: 8193 }, recipe()), RangeError);
  assert.throws(() => histogram({ ...frame, width: 1 }), RangeError);
});
test("only classified photographs inherit a direction; CSS picks representable cases", () => {
  const direction = recipe(brighten),
    override = recipe();
  assert.equal(resolveTreatment(undefined, direction), undefined);
  assert.equal(resolveTreatment({ kind: "faithful" }, direction), undefined);
  assert.equal(resolveTreatment({ kind: "photograph" }, direction), direction);
  assert.equal(resolveTreatment({ kind: "photograph", recipe: false }, direction), undefined);
  assert.equal(resolveTreatment({ kind: "photograph", recipe: override }, direction), override);
  assert.equal(cssPhotoFilter(direction), "brightness(2)");
  assert.equal(cssPhotoFilter(override), "none");
  assert.equal(cssPhotoFilter({ ...direction, intensity: 0.5 }), null);
  assert.equal(cssPhotoFilter({ ...recipe({ kind: "brightness", factor: 0.5 }), intensity: 0.5 }), "brightness(0.75)");
  assert.equal(cssPhotoFilter(treatments[0]!.recipe), null);
});

test("wide angle expands a central stripe, anchors corners and ignores hidden colours", () => {
  const width = 17, height = 11;
  const pixels = Uint8ClampedArray.from({ length: 4 * width * height }, (_, i) =>
    i % 4 === 3 || Math.floor(i / 4) % width === 7 ? 255 : 0);
  const frame = { width, height, data: pixels };
  const warp = recipe({ kind: "wide-angle", amount: 1 });
  const result = renderPhoto(frame, warp);
  const at = (x: number) => 4 * (5 * width + x);
  assert.equal(pixels[at(6)], 0);
  assert.ok(result.data[at(6)]! > 180);
  assert.equal(result.data[at(8)], pixels[at(8)]);
  assert.deepEqual(renderPhoto(frame, { ...warp, intensity: 0.5 }),
    renderPhoto(frame, recipe({ kind: "wide-angle", amount: 0.5 })));
  assert.deepEqual(result.data.slice(0, 4), pixels.slice(0, 4));
  assert.deepEqual(renderPhoto(frame, recipe({ kind: "wide-angle", amount: 0 })), frame);
  pixels[at(7) + 3] = 0;
  const masked = renderPhoto(frame, warp);
  assert.equal(masked.data[at(6)], 0);
  assert.deepEqual(masked.data.slice(at(7), at(7) + 4), pixels.slice(at(7), at(7) + 4));
  assert.throws(() => parseRecipe(recipe({ kind: "wide-angle", amount: 1.1 })));
});
