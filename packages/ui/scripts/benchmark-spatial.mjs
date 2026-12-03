// Run after building the UI package. Timings cover public API calls in one Node process.
import { tokens } from "@alien6-studio/elea-tokens";
import { performance } from "node:perf_hooks";
import { compileSpatial } from "../dist/spatial/index.js";
import { readFileSync } from "node:fs";
const document = JSON.parse(readFileSync(new URL("../../../site/docs/examples/spatial-proof.json", import.meta.url), "utf8"));
const proof = compileSpatial(document, tokens).model;
const regions = Array.from({ length: 32 }, (_, i) => ({ id: "r" + i, minInline: 20 + i, minBlock: 16 }));
const large = { ...proof, id: "capacity", unit: "px", regions,
  relations: Array.from({ length: 64 }, (_, i) => ({ kind: "aligned-start", from: regions[i % 32].id, to: regions[(i + 1 + Math.floor(i / 32)) % 32].id })),
  alternatives: Array.from({ length: 16 }, (_, i) => {
    const tracks = 2 ** (i % 4);
    return { id: "p" + i, tracks, spans: Array(32).fill(1) };
  }) };
function timing(call) {
  for (let i = 0; i < 100; i++) call(i);
  const batches = Array.from({ length: 31 }, () => {
    const start = performance.now();
    for (let i = 0; i < 100; i++) call(i);
    return (performance.now() - start) * 10; // microseconds per call
  }).sort((a, b) => a - b);
  return { medianUs: +batches[15].toFixed(2), p95Us: +batches[29].toFixed(2) };
}
console.log(JSON.stringify({ model: "proof-with-tokens", compile: timing(() => compileSpatial(document, tokens)) }));
const inferred = { version: 1, id: "inferred-32", unit: "px", gap: 12, regions };
const workbench = { version: 1, id: "workbench", unit: "rem", gap: 2,
  regions: [{ id: "sheet", minInline: 34 }, { id: "inspector", minInline: 16 }] };
for (const model of [proof, large, workbench, inferred]) {
  const c = compileSpatial(model);
  console.log(JSON.stringify({ model: model.id, compile: timing(() => compileSpatial(model)), solve: timing(i => c.solve(i * 5)), cssBytes: Buffer.byteLength(c.css) }));
}
