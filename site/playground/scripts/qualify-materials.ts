import { performance } from "node:perf_hooks";
import { gzipSync } from "node:zlib";
import { readFile } from "node:fs/promises";
import { editionIds } from "../src/pages/materials/editions.js";
import { basePlane, editionPreset, effectiveField, finishPlane } from "../src/pages/materials/workspace.js";

function measure<T>(operation: () => T) {
  operation();
  const times = [];
  for (let i = 0; i < 15; i++) {
    const start = performance.now();
    operation();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  return { median: Number(times[7]!.toFixed(2)), p90: Number(times[13]!.toFixed(2)) };
}
for (const id of editionIds) {
  const c = editionPreset(id),
    field = effectiveField(c),
    base = basePlane(field);
  console.log(
    id,
    JSON.stringify({ baseMs: measure(() => basePlane(field)), lightMs: measure(() => finishPlane(base, c)) }),
  );
}
const source = new URL("../node_modules/@alien6-studio/elea-tokens/dist/src/materials/index.js", import.meta.url);
console.log("Optional material module (gzip bytes)", gzipSync(await readFile(source)).length);
