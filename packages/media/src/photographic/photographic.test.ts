import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cssPhotoFilter,
  histogram,
  parseRecipe,
  printFrame,
  renderPhoto,
  resolveTreatment,
  type Operation,
  type PhotoRecipe,
} from "./index.js";
import { techniques, treatments } from "./collection.js";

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
test("a split tone tints shadows, mids and highlights apart and keeps black, colour and validation", () => {
  const ramp = { width: 4, height: 1, data: Uint8ClampedArray.of(0, 0, 0, 255, 64, 64, 64, 255, 128, 128, 128, 255, 255, 255, 255, 255) };
  const split = { kind: "split", shadows: [1, 1, 1], mids: [0.9, 1.1, 0.9], highlights: [1, 0.9, 0.7] } as const;
  const out = renderPhoto(ramp, recipe(split));
  const px = (i: number) => [...out.data.slice(4 * i, 4 * i + 3)];
  assert.deepEqual(px(0), [0, 0, 0]);
  const [r1, g1, b1] = px(1), [r2, g2, b2] = px(2), [r3, g3, b3] = px(3);
  assert.ok(g1! > r1! && r1 === b1 && g1! - r1! < g2! - r2!, "shadows lean less green than mids");
  assert.ok(g2! > 128 && r2! < 128 && r2 === b2);
  assert.ok(r3 === 255 && g3! < 255 && b3! < g3!, "highlights turn gold");
  const neutral = { kind: "split", shadows: [1, 1, 1], mids: [1, 1, 1], highlights: [1, 1, 1] } as const;
  const colour = { width: 1, height: 1, data: Uint8ClampedArray.of(200, 40, 90, 255) };
  assert.deepEqual(renderPhoto(colour, recipe(neutral)).data, colour.data);
  for (const bad of [{ ...split, mids: [1, 1] }, { ...split, highlights: [5, 1, 1] }, { ...split, shadows: [-1, 1, 1] }])
    assert.throws(() => parseRecipe(recipe(bad as unknown as Operation)), TypeError);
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
  assert.equal(techniques.length, 18);
  assert.equal(new Set([...treatments, ...techniques].map((t) => t.id)).size, 33);
  for (const t of [...treatments, ...techniques]) {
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

const strip = (...grey: number[]) => ({
  width: grey.length,
  height: 1,
  data: Uint8ClampedArray.from(grey.flatMap((g) => [g, g, g, 255])),
});
const red = [1, 0, 0] as const, yellow = [1, 1, 0] as const, blue = [0, 0, 1] as const;
const white = [1, 1, 1] as const, black = [0, 0, 0] as const;
const pixel = (raster: { data: Uint8ClampedArray }, i: number) => [...raster.data.slice(4 * i, 4 * i + 3)];

test("posterize lays flat inks by luminance band and keeps exactly the declared colours", () => {
  const source = strip(0, 60, 120, 200, 255);
  const out = renderPhoto(source, recipe({ kind: "posterize", cuts: [0.3, 0.6], inks: [black, red, yellow] }));
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => pixel(out, i)), [
    [0, 0, 0], [0, 0, 0], [255, 0, 0], [255, 255, 0], [255, 255, 0],
  ]);
  assert.deepEqual(out, renderPhoto(source, parseRecipe(JSON.parse(JSON.stringify(recipe({
    kind: "posterize", cuts: [0.3, 0.6], inks: [black, red, yellow] }))))));
  for (const bad of [
    { kind: "posterize", cuts: [], inks: [black] },
    { kind: "posterize", cuts: [0.6, 0.2], inks: [black, red, yellow] },
    { kind: "posterize", cuts: [0.5], inks: [black] },
    { kind: "posterize", cuts: [0], inks: [black, red] },
  ])
    assert.throws(() => parseRecipe(recipe(bad as Operation)), TypeError);
});
test("halftone is hard, follows tone, is deterministic and its angle moves the screen", () => {
  const size = 48;
  const flat = (g: number) => ({ width: size, height: size, data: Uint8ClampedArray.from({ length: 4 * size * size }, (_, i) => (i % 4 === 3 ? 255 : g)) });
  const dots = (g: number, angle: number) =>
    renderPhoto(flat(g), recipe({ kind: "halftone", pitch: 0.25, angle, ink: black, paper: white }));
  const coverage = (raster: { data: Uint8ClampedArray }) => {
    let ink = 0;
    for (let i = 0; i < size * size; i++) ink += 1 - raster.data[4 * i]! / 255;
    return ink / (size * size);
  };
  assert.equal(coverage(dots(255, 0)), 0);
  assert.equal(coverage(dots(0, 0)), 1);
  const [light, mid, dark] = [200, 128, 40].map((g) => coverage(dots(g, 15)));
  assert.ok(light! < mid! && mid! < dark!);
  assert.ok(Math.abs(coverage(dots(128, 0)) - 0.5) < 0.08, "mid grey inks about half the area");
  const hard = [...dots(128, 15).data].filter((v, i) => i % 4 !== 3 && v > 0 && v < 255).length;
  assert.ok(hard / (3 * size * size) < 0.25, "most pixels are pure ink or pure paper");
  assert.deepEqual(dots(128, 15), dots(128, 15));
  assert.notDeepEqual(dots(128, 0), dots(128, 30));
  assert.throws(() => parseRecipe(recipe({ kind: "halftone", pitch: 0, angle: 0, ink: black, paper: white })), TypeError);
});
test("registration keeps the key fixed and slides a colour plate painted beneath it and wider than the frame", () => {
  const width = 60, height = 40;
  const data = new Uint8ClampedArray(4 * width * height);
  for (let p = 0; p < width * height; p++) {
    const dark = p % width >= 20 && p % width < 22;
    data.set(dark ? [0, 0, 0, 255] : [200, 30, 30, 255], 4 * p);
  }
  const source = { width, height, data };
  const out = renderPhoto(source, recipe({ kind: "registration", offset: [0.05, 0], key: 0.2, ink: black, paper: white }));
  assert.deepEqual(pixel(out, 20), [0, 0, 0]);
  assert.deepEqual(pixel(out, 21), [0, 0, 0]);
  assert.deepEqual(pixel(out, 22), [200, 30, 30]);
  assert.deepEqual(pixel(out, 23), [200, 30, 30]);
  assert.deepEqual(pixel(out, 24), [200, 30, 30]);
  assert.deepEqual(pixel(out, 0), [200, 30, 30]);
  assert.deepEqual(pixel(out, 12), [200, 30, 30]);
  const still = renderPhoto(source, recipe({ kind: "registration", offset: [0, 0], key: 0.2, ink: black, paper: white }));
  assert.deepEqual(pixel(still, 19), [200, 30, 30]);
  assert.deepEqual(pixel(still, 20), [0, 0, 0]);
  assert.throws(() => parseRecipe(recipe({ kind: "registration", offset: [0.5, 0], key: 0.2, ink: black, paper: blue })), TypeError);
});
test("key gives a colour matte its own ink, read from the source so a posterize cannot move it", () => {
  const width = 4, height = 1;
  // Backdrop green, a pale green fringe below the chroma floor, a face pink and a dark key.
  const colours = [[30, 200, 40], [150, 170, 150], [230, 170, 160], [20, 20, 20]];
  const source = { width, height, data: Uint8ClampedArray.from(colours.flatMap((c) => [...c, 255])) };
  const pink = [1, 0.4, 0.6] as const;
  const keyed = { kind: "key", hue: 120, range: 40, chroma: 0.3, ink: pink } as const;
  const flat = { kind: "posterize", cuts: [0.3], inks: [black, white] } as const;
  const out = renderPhoto(source, recipe(flat, keyed));
  assert.deepEqual(pixel(out, 0), [255, 102, 153]);
  assert.deepEqual(pixel(out, 1), [255, 255, 255]);
  assert.deepEqual(pixel(out, 2), [255, 255, 255]);
  assert.deepEqual(pixel(out, 3), [0, 0, 0]);
  assert.deepEqual(pixel(renderPhoto(source, recipe({ ...keyed, hue: 300 })), 0), [30, 200, 40], "another hue is left alone");
  assert.throws(() => parseRecipe(recipe({ ...keyed, range: 0 })), TypeError);
});
test("key slides its matte off the zone by offset and passes under a darker key", () => {
  // A 10 by 10 frame: a green backdrop on the left half, white on the right, one black key pixel at (5, 0).
  const source = field(10, 10, (x, y) => (x === 5 && y === 0 ? [0, 0, 0] : x < 5 ? [30, 200, 40] : [255, 255, 255]));
  const pink = [1, 0.4, 0.6] as const;
  const out = renderPhoto(source, recipe({ kind: "key", hue: 120, range: 40, chroma: 0.3, ink: pink, offset: [0.1, 0], under: 0.1 }));
  assert.deepEqual(at(out, 5, 1), [255, 102, 153], "the matte reaches one pixel past its zone");
  assert.deepEqual(at(out, 6, 1), [255, 255, 255]);
  assert.deepEqual(at(out, 0, 1), [255, 102, 153], "past the frame the matte carries on");
  assert.deepEqual(at(out, 5, 0), [0, 0, 0], "the key prints over the ink");
  assert.throws(() => parseRecipe(recipe({ kind: "key", hue: 120, range: 40, chroma: 0.3, ink: pink, offset: [0.2, 0] })), TypeError);
});

const field = (width: number, height: number, paint: (x: number, y: number) => readonly number[]) => ({
  width,
  height,
  data: Uint8ClampedArray.from(Array.from({ length: width * height }, (_, p) => [...paint(p % width, Math.floor(p / width)), 255]).flat()),
});
const at = (raster: { width: number; data: Uint8ClampedArray }, x: number, y: number) =>
  [...raster.data.slice(4 * (y * raster.width + x), 4 * (y * raster.width + x) + 3)];
const edge = (x: number) => (x < 20 ? [0, 0, 0] : [255, 255, 255]);

test("blur softens an edge everywhere, and a sharp band or spot spares its region", () => {
  const source = field(40, 40, edge);
  const soft = renderPhoto(source, recipe({ kind: "blur", radius: 0.1 }));
  assert.ok(at(soft, 19, 5)[0]! > 40 && at(soft, 20, 5)[0]! < 230);
  assert.deepEqual(at(soft, 0, 5), [0, 0, 0]);
  const band = renderPhoto(source, recipe({ kind: "blur", radius: 0.1, sharp: { shape: "band", centre: [0.5, 0.5], extent: 0.1, falloff: 0.2 } }));
  assert.deepEqual(at(band, 19, 20), [0, 0, 0]);
  assert.ok(at(band, 19, 1)[0]! > 40);
  const spot = renderPhoto(source, recipe({ kind: "blur", radius: 0.1, sharp: { shape: "spot", centre: [0.5, 0.1], extent: 0.1, falloff: 0.2 } }));
  assert.deepEqual(at(spot, 19, 4), [0, 0, 0]);
  assert.ok(at(spot, 19, 38)[0]! > 40);
  for (const sharp of [{ shape: "ring", centre: [0.5, 0.5], extent: 0.1, falloff: 0.2 }, { shape: "band", centre: [0.5, 0.5], extent: 0.1, falloff: 0 }])
    assert.throws(() => parseRecipe(recipe({ kind: "blur", radius: 0.1, sharp } as unknown as Operation)), TypeError);
});
test("motion streaks along its angle only, and diffusion spreads light without darkening", () => {
  const source = field(40, 40, edge);
  const level = renderPhoto(source, recipe({ kind: "motion", length: 0.2, angle: 0 }));
  assert.ok(at(level, 18, 10)[0]! > 40);
  const upright = renderPhoto(source, recipe({ kind: "motion", length: 0.2, angle: 90 }));
  assert.deepEqual(at(upright, 18, 10), [0, 0, 0]);
  const glow = renderPhoto(source, recipe({ kind: "diffuse", radius: 0.1, amount: 1 }));
  assert.ok(at(glow, 18, 10)[0]! > 40);
  assert.deepEqual(at(glow, 22, 10), [255, 255, 255]);
  assert.throws(() => parseRecipe(recipe({ kind: "motion", length: 0.5, angle: 0 })), TypeError);
});
test("fisheye swells the centre, keeps the frame, and a circle blacks out the corners", () => {
  const source = field(41, 41, (x) => (x === 20 ? [255, 255, 255] : [0, 0, 0]));
  const lens = renderPhoto(source, recipe({ kind: "fisheye", amount: 1, circle: false }));
  assert.ok(at(lens, 21, 20)[0]! > 100, "the central line widens");
  assert.deepEqual(at(lens, 20, 0), [255, 255, 255]);
  const disc = renderPhoto(field(41, 41, () => [200, 200, 200]), recipe({ kind: "fisheye", amount: 0.5, circle: true }));
  assert.deepEqual(at(disc, 0, 0), [0, 0, 0]);
  assert.deepEqual(at(disc, 20, 20), [200, 200, 200]);
  assert.deepEqual(renderPhoto(source, recipe({ kind: "fisheye", amount: 0, circle: false })), source);
});
test("echo only adds light, scanlines darken rows, mosaic passes white and a leak warms one corner", () => {
  const source = field(40, 40, edge);
  const twice = renderPhoto(source, recipe({ kind: "echo", offset: [0, 0], scale: 1, mirror: true, amount: 1 }));
  assert.deepEqual(at(twice, 5, 5), [255, 255, 255]);
  assert.deepEqual(at(twice, 30, 5), [255, 255, 255]);
  const grey = field(40, 40, () => [200, 200, 200]);
  const lines = renderPhoto(grey, recipe({ kind: "scanlines", pitch: 0.05, amount: 1 }));
  assert.deepEqual(at(lines, 3, 0), [200, 200, 200]);
  assert.ok(at(lines, 3, 1)[0]! < 60);
  const inks = [[1, 0.5, 0], [0.2, 0.8, 0.2], [0.4, 0.2, 1]] as const;
  const plate = renderPhoto(field(80, 80, () => [255, 255, 255]), recipe({ kind: "mosaic", pitch: 0.02, inks, amount: 1, seed: 7 }));
  // Measured in linear light, where the eye adds the grains up.
  const mean = [0, 1, 2].map((c) => (255 * plate.data.filter((_, i) => i % 4 === c).reduce((s, v) => s + (v / 255) ** 2.2, 0)) / 6400);
  assert.ok(new Set(plate.data.filter((_, i) => i % 4 === 0)).size > 1, "grains differ");
  assert.ok(Math.max(...mean) - Math.min(...mean) < 30, "the mosaic as a whole stays neutral");
  assert.ok(mean.every((v) => v > 100), "and light");
  const leak = renderPhoto(field(40, 40, () => [60, 60, 60]), recipe({ kind: "leak", origin: [1, 0], radius: 0.5, ink: [1, 0.3, 0], amount: 1 }));
  assert.ok(at(leak, 39, 0)[0]! > 200 && at(leak, 39, 0)[2] === 60);
  assert.deepEqual(at(leak, 0, 39), [60, 60, 60]);
  assert.throws(() => parseRecipe(recipe({ kind: "mosaic", pitch: 0.05, inks: [inks[0]], amount: 1, seed: 7 })), TypeError);
});
test("a flare streaks the brightest point sideways, level and fading, and leaves the dark rows alone", () => {
  const night = field(60, 20, (x, y) => (x === 10 && y === 10 ? [255, 255, 255] : [20, 20, 40]));
  const flare = renderPhoto(night, recipe({ kind: "flare", threshold: 0.8, length: 0.2, ink: [0.4, 0.7, 1], amount: 1 }));
  const blue = (x: number, y: number) => at(flare, x, y)[2]!;
  assert.ok(blue(30, 10) > 40 && blue(30, 10) < blue(16, 10), "the streak runs along its row and fades with distance");
  assert.ok(blue(4, 10) > 40, "both ways");
  assert.ok(at(flare, 30, 10)[2]! > at(flare, 30, 10)[0]!, "in its ink");
  assert.deepEqual(at(flare, 30, 4), [20, 20, 40]);
  assert.deepEqual(renderPhoto(night, recipe({ kind: "flare", threshold: 0.8, length: 0.2, ink: [1, 1, 1], amount: 0 })), night);
  assert.throws(() => parseRecipe(recipe({ kind: "flare", threshold: 0.8, length: 2, ink: [1, 1, 1], amount: 1 })), TypeError);
});
test("ghosts return the sun as hexagons on its axis through the centre, past the centre, and leave a sunless frame alone", () => {
  const sky = field(80, 80, (x, y) => (Math.abs(x - 10) <= 1 && Math.abs(y - 10) <= 1 ? [255, 255, 255] : [20, 20, 40]));
  const op = { kind: "ghosts", threshold: 0.8, count: 3, size: 0.08, ink: [1, 0.7, 0.4], amount: 1 } as const;
  const lens = renderPhoto(sky, recipe(op));
  assert.ok(at(lens, 58, 58)[0]! > 60, "a ghost past the centre, on the axis");
  assert.ok(at(lens, 58, 58)[0]! > at(lens, 58, 58)[2]!, "in its ink");
  assert.ok(at(lens, 27, 27)[0]! > 20, "one between the sun and the centre");
  assert.deepEqual(at(lens, 70, 10), [20, 20, 40], "off the axis nothing changes");
  const dusk = field(80, 80, () => [20, 20, 40]);
  assert.deepEqual(renderPhoto(dusk, recipe(op)), dusk);
  assert.deepEqual(renderPhoto(sky, recipe({ ...op, amount: 0 })), sky);
  assert.throws(() => parseRecipe(recipe({ ...op, count: 9 })), TypeError);
});
test("scratches run down the frame, light or dark, and dust specks a share of it, the same for one seed", () => {
  const grey = field(120, 120, () => [128, 128, 128]);
  const worn = renderPhoto(grey, recipe({ kind: "scratches", count: 6, dust: 0, amount: 1, seed: 35 }));
  const columns = Array.from({ length: 120 }, (_, x) => Array.from({ length: 120 }, (_, y) => at(worn, x, y)[0]!));
  const lit = columns.filter((c) => c.filter((v) => v > 200).length > 30).length;
  const dirt = columns.filter((c) => c.filter((v) => v < 70).length > 30).length;
  assert.ok(lit >= 1 && dirt >= 1, "light scratches and a dark one, each a long vertical run");
  assert.ok(lit + dirt <= 6 * 3, "each scratch stays a hairline");
  assert.deepEqual(renderPhoto(grey, recipe({ kind: "scratches", count: 6, dust: 0, amount: 1, seed: 35 })), worn);
  const dusty = renderPhoto(grey, recipe({ kind: "scratches", count: 0, dust: 0.5, amount: 1, seed: 35 }));
  const changed = dusty.data.filter((v, i) => i % 4 === 0 && v !== 128).length / 14400;
  assert.ok(changed > 0.005 && changed < 0.2, "specks, not a veil");
  assert.deepEqual(renderPhoto(grey, recipe({ kind: "scratches", count: 6, dust: 0.5, amount: 0, seed: 35 })), grey);
  assert.throws(() => parseRecipe(recipe({ kind: "scratches", count: 1.5, dust: 0, amount: 1, seed: 35 })), TypeError);
});
test("a projected print keeps its scratches and changes its dust from frame to frame, never its overall light", () => {
  const op = { kind: "scratches", count: 6, dust: 0.3, amount: 1, seed: 35 } as const;
  const [a, b] = [printFrame(op, 120, 120, 0), printFrame(op, 120, 120, 1)];
  assert.deepEqual(printFrame(op, 120, 120, 0), a, "one seed and one frame give one layer");
  assert.notDeepEqual(a, b, "the next frame differs");
  const cover = (f: typeof a) => f.data.filter((v, i) => i % 4 === 3 && v > 0).length / 14400;
  assert.ok(cover(a) > 0 && cover(a) < 0.25 && Math.abs(cover(a) - cover(b)) < 0.1, "marks, not a flash");
  const still = printFrame({ ...op, dust: 0 }, 120, 120, 2);
  const runs = (f: typeof a) => Array.from({ length: 120 }, (_, x) => Array.from({ length: 120 }, (_, y) => f.data[(y * 120 + x) * 4 + 3]!).filter((v) => v > 128).length > 30).filter(Boolean).length;
  assert.ok(runs(still) >= 1, "the scratches stay long vertical runs");
  assert.ok(printFrame({ ...op, amount: 0 }, 120, 120, 3).data.every((v) => v === 0), "no amount, no layer");
  assert.throws(() => printFrame(op, 120, 120, -1), RangeError);
  assert.throws(() => printFrame({ ...op, count: 1.5 }, 120, 120, 0), TypeError);
});
