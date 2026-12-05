import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { GraphicFigure } from "./react.js";
import {
  cartesianKinds,
  constructionKinds,
  expressions,
  continuous,
  categorical,
  extent,
  histogram,
  cartesian,
  polar,
  transform,
  createGraphic,
  createInlineGraphic,
  parseGraphic,
  exportSVG,
  exportSceneSVG,
  exportReact,
  path,
  segment,
  textMark,
  colourAt,
  sequential,
  diverging,
  type Chart,
  type Mark,
} from "./index.js";

const spec: Chart = {
  version: 1,
  kind: "line",
  title: "Pressure",
  source: "Synthetic · calibration",
  unit: "kPa",
  xLabel: "Time (h)",
  series: [
    {
      name: "A",
      values: [
        { x: 0, y: -4, low: -5, high: -3 },
        { x: 1, y: null },
        { x: 2, y: 4, low: 3, high: 5 },
        { x: 3, y: 6, low: 5, high: 7 },
      ],
    },
  ],
};
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, a + " differs from " + b);
function coordinates(marks: Mark[]): unknown[] {
  return marks.map((m) =>
    m.kind === "point"
      ? [m.x, m.y]
      : m.kind === "rect"
        ? [m.x, m.y, m.width, m.height]
        : m.kind === "path"
          ? m.d
          : m.kind === "viewport"
            ? coordinates(m.marks)
            : m.text,
  );
}

test("continuous coordinates invert on reversed ranges; UTC month ticks stay at UTC midnight", () => {
  for (const kind of ["linear", "log", "utc"] as const) {
    const scale = continuous(kind, [1, 101], [300, 0]);
    for (const n of [1, 2, 11, 101]) near(scale.invert(scale.map(n)), n);
  }
  const clock = continuous("utc", [Date.UTC(2024, 0, 1), Date.UTC(2024, 5, 1)], [0, 500], 6);
  assert.deepEqual(
    clock.ticks.map((t) => new Date(t).getUTCDate()),
    Array(6).fill(1),
  );
  assert.ok(clock.ticks.every((t) => new Date(t).getUTCHours() === 0));
  const bands = categorical<string>(["a", "b", "a"], [100, 0]);
  assert.deepEqual(bands.domain, ["a", "b"]);
  assert.equal(bands.map("b"), 25);
  assert.throws(() => bands.map("c"));
  assert.throws(() => categorical([], [0, 0]));
  assert.deepEqual(
    cartesian(
      1,
      2,
      (n) => 2 * n,
      (n) => -n,
    ),
    [2, -2],
  );
  const p = polar([4, -1], 3, Math.PI / 2);
  near(p[0], 4);
  near(p[1], 2);
  const t = transform([1, 2], [5, 7], [2, 3], Math.PI / 2);
  near(t[0], -1);
  near(t[1], 9);
  assert.deepEqual(transform([1, 2], [0, 0]), [1, 2]);
});
test("invalid domains, impossible log coordinates, bin limits and invalid scales fail explicitly", () => {
  for (const domain of [
    [0, 0],
    [1, 0],
    [0, NaN],
    [-1e308, 1e308],
  ] as const)
    assert.throws(() => continuous("linear", domain, [0, 1]));
  for (const build of [
    () => continuous("log", [-1, 3], [0, 1]),
    () => continuous("utc", [0, 9e15], [0, 1]),
    () => continuous("linear", [0, 1], [0, 0]),
    () => continuous("linear", [0, 1], [0, 1], 1),
    () => histogram([NaN], [0, 1], 2),
    () => histogram([1], [0, 1], 201),
    () => histogram([], [1, 1 + Number.EPSILON], 2),
    () => extent([-1], "log"),
    () => path([[NaN, 0]]),
  ])
    assert.throws(build);
  assert.deepEqual(extent([], "log"), [1, 10]);
  assert.deepEqual(extent([], "linear"), [0, 1]);
  assert.deepEqual(extent([2], "log"), [1, 4]);
  assert.deepEqual(extent([0], "linear", true), [0, 1]);
  assert.deepEqual(extent([-1], "linear", true), [-1, 0]);
  assert.deepEqual(extent([0], "utc"), [-86400000, 86400000]);
  assert.deepEqual(
    histogram([-2, -1, 0, 0, 2, 5], [-2, 2], 4).map((b) => b.count),
    [1, 1, 2, 1],
  );
});
test("all chart editions retain the exact same observations and coordinates", () => {
  for (const kind of cartesianKinds) {
    const input = {
      ...spec,
      kind,
      series: [spec.series[0]!, { ...spec.series[0]!, name: "B" }, { ...spec.series[0]!, name: "C" }],
    };
    const scenes = expressions.map((expression) => createGraphic({ ...input, expression }));
    const reference = scenes[0]!;
    for (const s of scenes) {
      assert.deepEqual(s.rows, reference.rows);
      assert.deepEqual(coordinates(s.marks), coordinates(reference.marks));
      assert.ok(s.marks.length);
      assert.ok(s.legend.length);
    }
    assert.notDeepEqual(scenes[0]!.background, scenes[1]!.background);
    assert.notDeepEqual(scenes[0]!.background, scenes[2]!.background);
  }
});
test("missing records split lines and bands; singleton observations remain visible", () => {
  const line = createGraphic(spec);
  assert.deepEqual(line.rows[1], ["A", 1, null]);
  assert.deepEqual(
    line.marks.filter((m) => m.kind === "path").map((m) => m.d.split("L").length),
    [1, 2],
  );
  assert.equal(line.marks.filter((m) => m.kind === "point").length, 3);
  const bounds = createGraphic({ ...spec, kind: "band" });
  assert.equal(bounds.marks.filter((m) => m.kind === "path" && m.fill).length, 2);
  const interval = createGraphic({
    ...spec,
    kind: "interval",
    series: [{ name: "X", values: [{ x: 0, y: null, low: 2, high: 4 }] }],
  });
  assert.equal(interval.marks.length, 3);
  assert.deepEqual(interval.rows, [["X", 0, null, 2, 4]]);
  assert.ok(exportSVG({ ...spec, series: [] }).includes("No observations"));
});
test("bars span the common zero at either orientation; explicit windows clip ordinary rows and histogram bins count only inside", () => {
  for (const orientation of ["horizontal", "vertical"] as const) {
    const s = createGraphic({ ...spec, kind: "bar", orientation, yDomain: [-10, 10] });
    const bars = s.marks.filter((m) => m.kind === "rect");
    const zero = orientation === "horizontal" ? s.clip.x + s.clip.width / 2 : s.clip.y + s.clip.height / 2;
    const neg = bars[0]!,
      pos = bars[1]!;
    near(orientation === "horizontal" ? neg.x + neg.width : neg.y, zero);
    near(orientation === "horizontal" ? pos.x : pos.y + pos.height, zero);
  }
  const window = createGraphic({ ...spec, xDomain: [0, 1], annotations: [{ x: 3, y: 6, label: "outside" }] });
  assert.equal(window.rows.length, 4);
  assert.equal(window.foreground.length, 0);
  assert.ok(
    exportSVG({ ...spec, xDomain: [1, 3], annotations: [{ x: 3, y: 6, label: "peak" }] }).includes("peak"),
  );
  const counts = createGraphic({ ...spec, kind: "histogram", bins: 3, xDomain: [0, 6] });
  assert.deepEqual(
    counts.rows.map((r) => r[3]),
    [0, 0, 2],
  );
});
test("categorical labels, annotation, UTC, palettes and long labels keep exact values accessible", () => {
  const long = "Long label ".repeat(45);
  const chart: Chart = {
    ...spec,
    kind: "bar",
    orientation: "horizontal",
    annotations: [{ x: long, y: 3, label: "Target" }],
    series: [{ name: long, values: [{ x: long, y: 3 }] }],
    width: 280,
    height: 200,
  };
  const s = createGraphic(chart);
  assert.deepEqual(s.rows[0], [long, long, 3]);
  assert.ok(exportSVG(chart).includes("…"));
  const utc = createGraphic({ ...spec, xScale: "utc" });
  assert.equal(utc.rows[0]![1], new Date(0).toISOString());
  for (const values of [sequential, diverging]) {
    assert.equal(colourAt(-10, -5, 5, values), values[0]);
    assert.equal(colourAt(0, -5, 5, values), values[3]);
  }
  const heat = createGraphic({ ...spec, kind: "heatmap", colourScale: "diverging" });
  assert.equal(heat.legend[3]!.label, "0");
  assert.equal(heat.marks.length, 3);
  assert.notEqual(createGraphic({ ...spec, appearance: "dark" }).paper, s.paper);
});
test("invalid recipe shapes and incompatible representations are rejected on replay", () => {
  for (const delta of [
    { version: 2 },
    { kind: "unknown" },
    { width: 279 },
    { height: 4097 },
    { source: " " },
    { expression: "Other" },
    { yScale: "log" },
    { xScale: "log" },
    { kind: "area", yDomain: [1, 9] },
    { kind: "area", yScale: "log" },
    { kind: "histogram", xScale: "utc" },
    { kind: "scatter", orientation: "horizontal" },
    { kind: "bar", xScale: "linear" },
    { kind: "heatmap", xDomain: [1, 2] },
    {
      kind: "bar",
      series: [
        {
          name: "A",
          values: [
            { x: 1, y: 0 },
            { x: 1, y: 1 },
          ],
        },
      ],
    },
    { series: [{ name: "X", values: [{ x: "wrong", y: 1 }] }] },
    { series: [{ name: "X", values: [{ x: 1 }] }] },
    { series: [{ name: "X", values: [{ x: 1, y: 1, low: 5 }] }] },
    { series: [{ name: "X", values: [{ x: 1, y: 1, low: 5, high: 2 }] }] },
    { series: [spec.series[0], spec.series[0]] },
    { kind: "histogram", annotations: [{ x: 1, y: 0, label: "x" }] },
  ])
    assert.throws(() => parseGraphic(JSON.stringify({ ...spec, ...delta })), JSON.stringify(delta));
});
test("construction parameters, independent R06 colours and screens deterministically change the geometry or ink", () => {
  for (const kind of constructionKinds) {
    const config = { version: 1 as const, kind, title: kind, source: "Analytical", count: 5, frequency: 3 };
    const scene = createGraphic(config);
    assert.ok(scene.marks.length);
    assert.equal(scene.paper, "none");
    assert.doesNotMatch(exportSVG(config), /<rect width="100%"/);
    assert.equal(exportSVG(config), exportSVG(parseGraphic(JSON.stringify(config))));
    assert.notDeepEqual(coordinates(createGraphic({ ...config, rotation: 30 }).marks), coordinates(scene.marks));
    const gradient = createGraphic({ ...config, gradient: "west-window" });
    assert.notDeepEqual(gradient.marks, scene.marks);
    assert.notDeepEqual(createGraphic({ ...config, pattern: "halftone" }).marks, scene.marks);
    const screened = createInlineGraphic({ ...config, pattern: "halftone" });
    assert.ok(screened.marks.some(mark => mark.kind === "path" && mark.stroke?.includes("--elea-color-action-") && mark.opacity !== undefined));
    assert.ok(!exportSVG(config).includes("NaN"));
    assert.throws(() => createGraphic({ ...config, frequency: 0 }));
    assert.throws(() => createGraphic({ ...config, gradient: "absent" }));
  }
});
test("SVG and React exports escape data, reusable scenes accept custom geometry, and SSR uses unique figure IDs", () => {
  const input = { ...spec, title: '<script>"A&B"</script>' };
  const scene = createGraphic(input);
  scene.foreground.push(segment([1, 2], [3, 4], "currentColor"), textMark(1, 2, "A < B", "currentColor"));
  assert.match(exportSceneSVG(scene), /A &lt; B/);
  assert.throws(() => exportSceneSVG({ ...scene, paper: 'red" onload="bad' }));
  assert.throws(() => exportSVG(input, "invalid id"));
  assert.ok(!exportSVG(input).includes("<script>"));
  assert.ok(!exportReact(input).includes("<script>"));
  const html = renderToStaticMarkup(
    <>
      <GraphicFigure spec={input} />
      <GraphicFigure spec={input} />
    </>,
  );
  const ids = [...html.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, 2);
  assert.match(html, /<table>/);
  assert.match(html, /Missing/);
  assert.match(html, /<th scope="col">kPa/);
});
test("a 25000-point series remains complete at compact dimensions and at zoom", () => {
  const values = Array.from({ length: 25000 }, (_, x) => ({ x, y: Math.sin(x / 24) }));
  const scene = createGraphic({
    ...spec,
    series: [{ name: "Signal", values }],
    width: 280,
    height: 200,
    xDomain: [0, 100],
  });
  assert.equal(scene.rows.length, values.length);
  assert.equal(scene.marks.filter((m) => m.kind === "point").length, values.length);
});

test("matched strips use the same height and time scales, preserve gaps, and attach notes to the named station",()=>{
  const config:Chart={...spec,kind:"band",bandLayout:"strips",width:280,height:260,
    series:[spec.series[0]!,{...spec.series[0]!,name:"B"}],annotations:[{series:"B",x:2,y:4,label:"At B"}]};
  const sheet=createGraphic(config);
  const panels=sheet.marks.filter(m=>m.kind==="viewport");
  assert.equal(panels.length,2);
  const first=panels[0]!,second=panels[1]!;
  assert.equal(first.frame.height,second.frame.height);
  const a=first.marks.filter(m=>m.kind==="point"), b=second.marks.filter(m=>m.kind==="point");
  assert.equal(a.length,3); assert.ok(a.every((p,i)=>p.x===b[i]!.x && Math.abs((p.y-first.frame.y)-(b[i]!.y-second.frame.y))<1e-8));
  assert.equal(first.marks.filter(m=>m.kind==="path" && m.fill).length,2);
  assert.ok(!first.marks.some(m=>m.kind==="text" && m.text==="At B"));
  assert.ok(second.marks.some(m=>m.kind==="text" && m.text==="At B"));
  assert.deepEqual(sheet.rows,createGraphic({...config,bandLayout:"overlay"}).rows);
  assert.equal(exportSVG(config),exportSVG(parseGraphic(JSON.stringify(config))));
  assert.throws(()=>createGraphic({...config,kind:"area"}));
  assert.throws(()=>createGraphic({...config,xScale:"category"}));
  assert.doesNotThrow(()=>exportSVG({...config,series:[],appearance:"dark"}));
});

test("saved chart inks reproduce the page palette in every mark and heatmap key", () => {
  const inks = {
    paper: "#ffffff", ink: "#151515", rule: "#606060",
    series: ["#a17f1b", "#232321"],
  };
  const themed = { ...spec, inks };
  const overlay = createGraphic(themed);
  assert.equal(overlay.paper, inks.paper);
  assert.equal(overlay.legend[0]?.ink, inks.series[0]);
  const strip = createGraphic({ ...themed, kind: "band", bandLayout: "strips" });
  const panel = strip.marks.find(mark => mark.kind === "viewport");
  assert.ok(panel?.marks.some(mark => mark.kind === "point" && mark.fill === inks.series[0]));
  for (const colourScale of ["sequential", "diverging"] as const) {
    const heat = createGraphic({ ...themed, kind: "heatmap", colourScale });
    assert.equal(heat.legend[6]?.ink, inks.series[0]);
    assert.ok(heat.marks.every(mark => mark.kind === "rect" && heat.legend.some(key => key.ink === mark.fill)));
  }
  const svg = exportSVG(parseGraphic(JSON.stringify(themed)));
  assert.equal(svg, exportSVG(themed));
  assert.ok(!svg.includes("var("));
  assert.throws(() => parseGraphic(JSON.stringify({ ...themed, inks: { ...inks, series: [] } })));
  assert.throws(() => exportSVG({ ...themed, inks: { ...inks, paper: "url(#custom)" } }));
});
