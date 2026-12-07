import assert from "node:assert/strict";
import { test } from "node:test";
import { decodePng } from "./png.js";
import { encodePng } from "./test/png.js";

const pixels = (width: number, height: number, channels: number) => Uint8Array.from({ length: width * height * channels }, (_, i) => (i * 37 + 11) & 0xff);

test("decodes RGBA through every row filter", () => {
  const samples = pixels(5, 5, 4);
  const bitmap = decodePng(encodePng(5, 5, samples, 6, [0, 1, 2, 3, 4]));
  assert.equal(bitmap.width, 5);
  assert.equal(bitmap.height, 5);
  assert.deepEqual([...bitmap.data], [...samples]);
});

test("expands RGB, grey and grey with alpha to RGBA", () => {
  const rgb = decodePng(encodePng(2, 1, Uint8Array.from([1, 2, 3, 4, 5, 6]), 2, [4]));
  assert.deepEqual([...rgb.data], [1, 2, 3, 255, 4, 5, 6, 255]);
  const grey = decodePng(encodePng(2, 1, Uint8Array.from([9, 200]), 0, [1]));
  assert.deepEqual([...grey.data], [9, 9, 9, 255, 200, 200, 200, 255]);
  const greyAlpha = decodePng(encodePng(1, 2, Uint8Array.from([7, 128, 8, 64]), 4, [3]));
  assert.deepEqual([...greyAlpha.data], [7, 7, 7, 128, 8, 8, 8, 64]);
});

test("refuses what it does not read", () => {
  assert.throws(() => decodePng(new Uint8Array(16)), /not a PNG/);
  assert.throws(() => decodePng(encodePng(1, 1, Uint8Array.from([1, 2, 3, 4]), 6, [0], 1)), /unsupported PNG/);
  assert.throws(() => decodePng(encodePng(1, 1, Uint8Array.from([1]), 3)), /unsupported PNG/);
  assert.throws(() => decodePng(encodePng(1, 1, Uint8Array.from([1]), 0, [5])), /unknown PNG filter 5/);
});

test("the Paeth filter predicts from the corner when it is nearest", () => {
  // left 10, up 200, corner 100: the estimate 110 is nearest the corner
  const grey = decodePng(encodePng(2, 2, Uint8Array.from([100, 200, 10, 50]), 0, [0, 4]));
  assert.deepEqual([...grey.data].filter((_, i) => i % 4 === 0), [100, 200, 10, 50]);
});
