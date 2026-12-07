import assert from "node:assert/strict";
import { test } from "node:test";
import { parseRecipe, printFrame, renderPhoto, type Operation, type PhotoRecipe } from "./index.js";

const recipe = (...operations: Operation[]): PhotoRecipe => ({
  version: 1,
  space: "srgb",
  enabled: true,
  intensity: 1,
  dither: false,
  operations,
});
/** RGBA pixels painted by `paint`, which returns [r, g, b, a]. */
const raster = (width: number, height: number, paint: (x: number, y: number) => readonly number[]) => ({
  width,
  height,
  data: Uint8ClampedArray.from(Array.from({ length: width * height }, (_, p) => [...paint(p % width, Math.floor(p / width))]).flat()),
});
const pixel = (image: { width: number; data: Uint8ClampedArray }, x: number, y: number) =>
  [...image.data.slice(4 * (y * image.width + x), 4 * (y * image.width + x) + 4)];

test("a lens reading only hidden pixels keeps the colour of its own pixel", () => {
  // Wide angle draws pixel 17 from between 15 and 16, both hidden.
  const row = raster(21, 1, (x) => (x === 17 ? [200, 90, 40, 255] : [0, 0, 0, 0]));
  assert.deepEqual(pixel(renderPhoto(row, recipe({ kind: "wide-angle", amount: 1 })), 17, 0), [200, 90, 40, 255]);
});

test("a one-pixel photograph passes through the lenses unchanged", () => {
  const dot = raster(1, 1, () => [120, 60, 30, 255]);
  for (const op of [{ kind: "wide-angle", amount: 1 }, { kind: "fisheye", amount: 1, circle: false }] as const)
    assert.deepEqual(pixel(renderPhoto(dot, recipe(op)), 0, 0), [120, 60, 30, 255]);
});

test("a streak longer than its samples, around a lone pixel, keeps that pixel", () => {
  // 0.2 of 330 px is 66 px in at most 64 samples: only the centre sample is covered.
  const lone = raster(330, 330, (x, y) => (x === 165 && y === 165 ? [10, 200, 90, 255] : [0, 0, 0, 0]));
  assert.deepEqual(pixel(renderPhoto(lone, recipe({ kind: "motion", length: 0.2, angle: 0 })), 165, 165), [10, 200, 90, 255]);
});

test("one ghost sits on the far side of the centre", () => {
  const sun = raster(40, 40, (x, y) => (x < 4 && y < 4 ? [255, 255, 255, 255] : [0, 0, 0, 255]));
  const out = renderPhoto(sun, recipe({ kind: "ghosts", threshold: 0.5, count: 1, size: 0.1, ink: [1, 1, 1], amount: 1 }));
  assert.ok(pixel(out, 38, 38)[0]! > 0);
  assert.equal(pixel(out, 20, 20)[0], 0);
});

test("a mirrored echo reflects the frame and an echo moved past the edge adds nothing there", () => {
  const half = raster(10, 10, (x) => (x < 5 ? [255, 255, 255, 255] : [0, 0, 0, 255]));
  const mirrored = renderPhoto(half, recipe({ kind: "echo", offset: [0, 0], scale: 1, mirror: true, amount: 1 }));
  assert.deepEqual(pixel(mirrored, 9, 5), [255, 255, 255, 255]);
  const moved = renderPhoto(half, recipe({ kind: "echo", offset: [0.5, 0.5], scale: 1, mirror: false, amount: 1 }));
  assert.deepEqual(pixel(moved, 9, 0), [0, 0, 0, 255]);
  assert.deepEqual(pixel(moved, 9, 9), [255, 255, 255, 255]);
});

test("mosaic inks that never pass a channel block it", () => {
  const white = raster(8, 8, () => [255, 255, 255, 255]);
  const inks = [[1, 0, 0], [0, 1, 0]] as const;
  const out = renderPhoto(white, recipe({ kind: "mosaic", pitch: 0.05, inks, amount: 1, seed: 3 }));
  for (let p = 0; p < 64; p++) assert.equal(out.data[4 * p + 2], 0);
});

test("a registration plate slid from a hidden pixel shows paper", () => {
  const frame = raster(10, 10, (x) => (x === 0 ? [255, 255, 255, 0] : [255, 255, 255, 255]));
  const op = { kind: "registration", offset: [0.1, 0], key: 0.5, ink: [0, 0, 0], paper: [1, 0, 0] } as const;
  const out = renderPhoto(frame, recipe(op));
  assert.deepEqual(pixel(out, 1, 4), [255, 0, 0, 255]);
  assert.deepEqual(pixel(out, 5, 4), [255, 255, 255, 255]);
});

test("a print frame needs a scratches operation and supported dimensions; recipes refuse unknown kinds", () => {
  const scratches = { kind: "scratches", count: 2, dust: 0.1, amount: 1, seed: 1 } as const;
  assert.throws(() => printFrame({ kind: "grain" } as never, 4, 4, 0), /Invalid scratches operation/);
  assert.throws(() => printFrame(scratches, 0, 4, 0), /Unsupported photographic dimensions/);
  assert.throws(() => parseRecipe(recipe({ kind: "solarize" } as never)));
});
