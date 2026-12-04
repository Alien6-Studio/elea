import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { surfaces, renderSurface, parseSurface, type Surface, type SurfaceRecipe } from "./index.js";

const frame = {
  width: 31,
  height: 23,
  data: Uint8ClampedArray.from({ length: 31 * 23 * 4 }, (_, i) => (i % 4 === 3 ? 255 : 126)),
};
const recipe: SurfaceRecipe = {
  version: 1,
  material: "alloy",
  relief: 0.65,
  scale: 9,
  light: { direction: 45, diffusion: 0.2, intensity: 0.85 },
};
const digest = (c: SurfaceRecipe) => createHash("sha256").update(renderSurface(frame, c).data).digest("hex");
test("each directional surface has its own reproducible response, including the wrap at north", () => {
  const results = new Set<string>();
  for (const material of Object.keys(surfaces) as Surface[]) {
    const c = { ...recipe, material },
      first = digest(c);
    assert.equal(first, digest(parseSurface(JSON.parse(JSON.stringify(c)))));
    assert.equal(first === digest({ ...c, light: { ...c.light, direction: 225 } }), material === "neutral");
    assert.equal(
      digest({ ...c, light: { ...c.light, direction: 360 } }),
      digest({ ...c, light: { ...c.light, direction: 0 } }),
    );
    assert.equal(
      digest({ ...c, light: { ...c.light, diffusion: 1, direction: 60 } }),
      digest({ ...c, light: { ...c.light, diffusion: 1, direction: 240 } }),
    );
    results.add(first);
  }
  assert.equal(results.size, 10);
});
test("identity retains every input byte in an independent buffer", () => {
  for (const c of [
    { ...recipe, material: "neutral" as const },
    { ...recipe, relief: 0 },
    { ...recipe, light: { ...recipe.light, intensity: 0 } },
  ]) {
    const output = renderSurface(frame, c);
    assert.notEqual(output.data, frame.data);
    assert.deepEqual(output.data, frame.data);
  }
});
test("preserves partial alpha and hidden colours and clips extreme channels", () => {
  const input = { width: 3, height: 1, data: Uint8ClampedArray.from([32, 23, 14, 0, 255, 255, 255, 37, 0, 0, 0, 255]) };
  const source = input.data.slice();
  for (const material of Object.keys(surfaces) as Surface[]) {
    const out = renderSurface(input, { ...recipe, material, scale: 32, relief: 1 });
    assert.deepEqual(out.data.slice(0, 4), source.slice(0, 4));
    assert.deepEqual([out.data[7], out.data[11]], [37, 255]);
  }
  assert.deepEqual(input.data, source);
});
test("rejects malformed or unsupported recipes and mismatched frames before rendering", () => {
  for (const v of [
    null,
    {},
    { ...recipe, version: 2 },
    { ...recipe, material: "toString" },
    { ...recipe, scale: Infinity },
    { ...recipe, relief: -1 },
    { ...recipe, light: { ...recipe.light, direction: NaN } },
    { ...recipe, light: { ...recipe.light, diffusion: 1.01 } },
  ])
    assert.throws(() => parseSurface(v));
  for (const size of [
    { width: 0, height: 1 },
    { width: 1.5, height: 4 },
    { width: 4, height: 3 },
    { width: 8192, height: 8192 },
  ])
    assert.throws(() => renderSurface({ ...frame, ...size }, recipe));
});

test("white relief raises dark marks without reversing the ground or alpha", () => {
  const original = renderSurface(frame, recipe).data;
  const white = renderSurface(frame, { ...recipe, invert: true }).data;
  assert.ok(original.some((v, i) => v < frame.data[i]!));
  assert.ok(white.every((v, i) => v >= frame.data[i]!));
  assert.deepEqual(renderSurface(frame, { ...recipe, material: "neutral", invert: true }), frame);
  assert.throws(() => parseSurface({ ...recipe, invert: "white" }));
});
