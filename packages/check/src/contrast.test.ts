import assert from "node:assert/strict";
import { test } from "node:test";
import { groundUnder, luminance, over, ratio, worstContrast } from "./contrast.js";
import type { Bitmap } from "./png.js";

test("contrast ratios follow WCAG", () => {
  assert.equal(luminance([255, 255, 255]), 1);
  assert.equal(ratio([0, 0, 0], [255, 255, 255]), 21);
  assert.equal(ratio([255, 255, 255], [0, 0, 0]), 21);
  assert.equal(ratio([118, 118, 118], [255, 255, 255]).toFixed(2), "4.54");
  assert.deepEqual(over([0, 0, 0, 0.5], [255, 255, 255]), [127.5, 127.5, 127.5]);
});

/** A bitmap whose left half is black and right half white. */
function split(width: number, height: number): Bitmap {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) data.fill(i % width < width / 2 ? 0 : 255, i * 4, i * 4 + 3).fill(255, i * 4 + 3, i * 4 + 4);
  return { width, height, data };
}

test("the ground under a box is read at both ends, scaled and clipped to the bitmap", () => {
  const bitmap = split(20, 10);
  const ground = groundUnder(bitmap, { x: 0, y: 0, w: 20, h: 10 })!;
  assert.deepEqual(ground.dark, [0, 0, 0]);
  assert.deepEqual(ground.light, [255, 255, 255]);
  assert.deepEqual(groundUnder(bitmap, { x: 6, y: 0, w: 4, h: 4 }, 2)!.dark, [255, 255, 255]);
  assert.equal(groundUnder(bitmap, { x: 30, y: 0, w: 5, h: 5 }), undefined);
  assert.ok(groundUnder(split(200, 200), { x: 0, y: 0, w: 200, h: 200 }));
});

test("the worst contrast of an ink is taken against the end of its ground nearest to it", () => {
  assert.equal(worstContrast([0, 0, 0, 1], { dark: [255, 255, 255], light: [255, 255, 255], median: [255, 255, 255] }), 21);
  assert.equal(worstContrast([0, 0, 0, 1], { dark: [0, 0, 0], light: [255, 255, 255], median: [255, 255, 255] }), 1);
});
