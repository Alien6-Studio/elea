import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { parseRecipe, renderPhoto } from "@alien6-studio/elea-media/photographic";
import { treatments } from "@alien6-studio/elea-media/photographic/collection";
import { photographs } from "../src/pages/photography/corpus.js";

const dir = new URL("../../.build/photo-proofs/", import.meta.url);
const measurements = JSON.parse(await readFile(new URL("measurements.json", dir), "utf8"));
const hash = (bytes: Uint8Array | Uint8ClampedArray) => createHash("sha256").update(bytes).digest("hex");
for (const photo of photographs) {
  const { data, info } = await sharp(
    new URL("../../docs/assets/photographs/" + photo.id + ".png", import.meta.url).pathname,
  )
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const source = { data: new Uint8ClampedArray(data), width: info.width, height: info.height };
  const untouched = hash(source.data);
  const unique = new Set<string>();
  for (const t of treatments) {
    const expected = measurements[t.id].proofs[photo.id].digest;
    const serialized = JSON.stringify(t.recipe);
    const saved = parseRecipe(JSON.parse(serialized));
    const times = [];
    for (let i = 0; i < 4; i++) {
      const start = performance.now();
      const print = renderPhoto(source, saved);
      const ms = performance.now() - start;
      if (i) times.push(ms);
      assert.equal(hash(print.data), expected, photo.id + " / " + t.id);
    }
    const webp = await sharp(new URL(t.id + "-" + photo.id + ".webp", dir).pathname)
      .ensureAlpha()
      .raw()
      .toBuffer();
    assert.equal(hash(webp), expected);
    unique.add(expected);
    times.sort((a,b)=>a-b);
    console.log(photo.id, t.id, source.width + "x" + source.height, times[1]!.toFixed(1) + " ms");
  }
  assert.equal(unique.size, treatments.length);
  assert.equal(hash(source.data), untouched);
}
