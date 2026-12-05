import { performance } from "node:perf_hooks";
import { createGraphic, exportSceneSVG } from "./dist/index.js";

function measure(spec) {
  const compile = [],
    serialise = [];
  let bytes = 0;
  for (let i = 0; i < 24; i++) {
    const start = performance.now();
    const scene = createGraphic(spec);
    const built = performance.now();
    const svg = exportSceneSVG(scene);
    const end = performance.now();
    if (i >= 4) {
      compile.push(built - start);
      serialise.push(end - built);
    }
    bytes = Buffer.byteLength(svg);
  }
  const median = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)].toFixed(2);
  console.log(spec.title, median(compile), median(serialise), bytes);
}
const base = { version: 1, source: "Synthetic benchmark", width: 760, height: 360 };
console.log(process.version, process.platform, process.arch);
console.log("specimen | median scene ms | median SVG ms | uncompressed SVG bytes");
for (const count of [100, 1000, 10000]) {
  const values = Array.from({ length: count }, (_, x) => ({ x, y: Math.sin(x / 14) }));
  measure({ ...base, title: "Line " + count, kind: "line", series: [{ name: "Sine", values }] });
}
for (const kind of ["contour", "vector"]) measure({ ...base, title: kind + " 20", kind, count: 20 });

const { createElement } = await import("react");
const { renderToString } = await import("react-dom/server");
const { LineChart } = await import("./dist/react.js");
const { hitIndex } = await import("./dist/hit-test.js");
console.log("business records | median React SSR ms | 1000 indexed pointer queries ms");
for (const count of [100, 1000, 10000]) {
  const data = Array.from({length:count}, (_,sample) => ({sample, value:Math.sin(sample/14)}));
  const figure = createElement(LineChart, {title:"Signal", source:"Synthetic", data, x:"sample", y:"value"});
  const targets = data.map(({sample,value})=>({row:sample, x:sample*720/count, y:120+100*value,
    selection:{kind:"point",series:"Signal",index:sample}}));
  const nearest = hitIndex(targets, true);
  const renders = [], queries = [];
  for (let i=0; i<12; i++) {
    const start = performance.now();
    renderToString(figure);
    const middle = performance.now();
    for (let j=0; j<1000; j++) nearest((j*37)%720, (j*17)%240);
    const end = performance.now();
    if (i>=2) { renders.push(middle-start); queries.push(end-middle); }
  }
  const median = samples => samples.sort((a,b)=>a-b)[5].toFixed(2);
  console.log(count, median(renders), median(queries));
}
