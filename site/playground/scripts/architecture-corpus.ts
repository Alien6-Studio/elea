import { performance } from "node:perf_hooks";
import { families } from "../src/architecture/briefs.js";
import { methods, runCorpus, singleSweep } from "../src/architecture/corpus.js";

const { summary, byFamily } = runCorpus();
for (const method of methods) {
  const s = summary[method];
  singleSweep(method);
  const samples = Array.from({ length: 11 }, () => {
    const start = performance.now();
    singleSweep(method);
    return (performance.now() - start) * 1000 / s.frames;
  }).sort((a, b) => a - b);
  console.log(JSON.stringify({ method, ...s, meanHeight: s.height / s.common,
    meanShift: s.shift / s.validSteps, meanViewShift: s.viewShift / s.viewPairs, medianUsPerFrame: samples[5] }));
}
families.forEach((f, i) => console.log(JSON.stringify({ family: f.name, avoidable: byFamily[i] })));
