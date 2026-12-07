import assert from "node:assert/strict";
import test from "node:test";
import { chartScene, colourAt, createGraphic, createInlineGraphic, exportSVG, type Chart, type Mark } from "./index.js";
import { circularScene } from "./circular.js";
import { compileChart } from "./chart.js";
import { businessChart } from "./product-model.js";
import { inlineChartPalettes } from "./inks.js";
import { hitIndex } from "./hit-test.js";
import { resolveGraphicInks } from "./inks.js";
import { sceneSVG } from "./svg.js";
import type { ChartTarget } from "./chart-presentation.js";

const line: Chart = {
  version: 1,
  kind: "line",
  title: "Pressure",
  source: "Synthetic",
  series: [{ name: "A", values: [{ x: 1, y: 2 }, { x: 2, y: 3 }, { x: 3, y: 5 }] }],
};
const texts = (marks: Mark[]) => marks.flatMap((m): string[] => (m.kind === "text" ? [m.text] : m.kind === "viewport" ? texts(m.marks) : []));
const pie: Chart = { ...line, kind: "pie", series: [{ name: "A", values: [{ x: "a", y: 2 }, { x: "b", y: 3 }] }] };

test("annotations are refused off a log or UTC axis, past 64, and long notes are shortened", () => {
  const note = { x: 2, y: 3, label: "Note" };
  assert.doesNotThrow(() => createGraphic({ ...line, yScale: "log", annotations: [note] }));
  assert.throws(() => createGraphic({ ...line, yScale: "log", annotations: [{ ...note, y: 0 }] }), /Invalid annotation y/);
  assert.throws(() => createGraphic({ ...line, xScale: "log", annotations: [{ ...note, x: 0 }] }), /Invalid annotation x/);
  assert.throws(() => createGraphic({ ...line, xScale: "utc", annotations: [{ ...note, x: 9e15 }] }), /Invalid annotation x/);
  assert.throws(() => createGraphic({ ...line, annotations: Array(65).fill(note) }), /up to 64 annotations/);
  const long = "A note far longer than the plot can hold on one line";
  const scene = createGraphic({ ...line, width: 280, annotations: [{ ...note, label: long }] });
  assert.ok(texts(scene.foreground).some((t) => t.endsWith("…") && long.startsWith(t.slice(0, -1))));
});

test("axes write tiny values in exponents and UTC ticks by the span they cover", () => {
  const tiny = createGraphic({ ...line, series: [{ name: "A", values: [{ x: 1, y: 0.00001 }, { x: 2, y: 0.00003 }] }] });
  assert.ok(texts(tiny.background).some((t) => /e-5$/.test(t)));
  const day = 86400000;
  const weeks = createGraphic({ ...line, xScale: "utc", series: [{ name: "A", values: [{ x: 0, y: 1 }, { x: 20 * day, y: 2 }] }] });
  assert.ok(texts(weeks.background).includes("1970-01-11"));
  const instant = createGraphic({ ...line, xScale: "utc", series: [{ name: "A", values: [{ x: 0, y: 1 }, { x: 500, y: 2 }] }] });
  assert.ok(texts(instant.background).some((t) => /^00:00:00\.\d{3}$/.test(t)));
});

test("observations are refused when not finite, past 32 series or past 200,000 rows", () => {
  assert.throws(() => createGraphic({ ...line, series: [{ name: "A", values: [{ x: Number.NaN, y: 1 }] }] }), /Invalid x/);
  const many = Array.from({ length: 33 }, (_, i) => ({ name: `S${i}`, values: [] }));
  assert.throws(() => createGraphic({ ...line, series: many }), /up to 32 series/);
  const huge = Array<{ x: number; y: number }>(200001).fill({ x: 1, y: 1 });
  assert.throws(() => createGraphic({ ...line, series: [{ name: "A", values: huge }] }), /200,000/);
});

test("axis labels and values follow the given formats, units and fallbacks", () => {
  const histogram: Chart = { ...line, kind: "histogram", series: [{ name: "A", values: [{ x: 1, y: 1 }, { x: 2, y: 2 }] }] };
  const counted = chartScene(histogram, undefined, { formatValue: (v) => `v${v}` });
  assert.ok(texts(counted.background).includes("Value"));
  assert.ok(texts(counted.background).some((t) => /^v/.test(t)));
  const dated = chartScene(line, undefined, { formatX: (v) => `x${v}` });
  assert.ok(texts(dated.background).some((t) => /^x/.test(t)));
  const heat: Chart = {
    ...line,
    kind: "heatmap",
    series: [
      { name: "A", values: [{ x: "a", y: 1 }, { x: "b", y: 2 }] },
      { name: "B", values: [{ x: "a", y: 3 }] },
    ],
  };
  assert.equal(createGraphic(heat).legend.at(-1)?.label, "Missing");
});

test("horizontal bars place their targets along the value axis", () => {
  const targets: ChartTarget[] = [];
  chartScene({ ...line, kind: "bar", orientation: "horizontal", series: [{ name: "A", values: [{ x: "a", y: 2 }, { x: "b", y: 3 }] }] }, undefined, { targets });
  assert.equal(targets.length, 2);
  assert.ok(targets[1]!.x > targets[0]!.x);
  assert.ok(targets[1]!.y > targets[0]!.y);
});

test("circular charts refuse other kinds, holes outside a pie and invalid notes", () => {
  assert.throws(() => circularScene(line, undefined), /Expected a circular chart/);
  assert.throws(() => createGraphic({ ...pie, kind: "polar-area", innerRadius: 0.4 }), /Only a pie/);
  assert.throws(() => createGraphic({ ...pie, annotations: Array(65).fill({ x: "a", y: 1, label: "n" }) }), /up to 64/);
  assert.throws(() => createGraphic({ ...pie, annotations: [{ x: "a", y: Number.NaN, label: "n" }] }), /Invalid annotation value/);
});

test("circular charts take saved inks, formats, an empty label, many categories and the editorial edge", () => {
  const inks = { paper: "#ffffff", ink: "#151515", rule: "#606060", series: ["#a17f1b", "#232321"] };
  assert.equal(createGraphic({ ...pie, inks }).paper, "#ffffff");
  const formatted = chartScene({ ...pie, kind: "polar-area" }, undefined, { formatX: (v) => `c${v}`, formatValue: (v) => `v${v}` });
  assert.ok(texts(formatted.foreground).includes("ca"));
  assert.ok(texts(formatted.foreground).some((t) => /^v/.test(t)));
  const labels = { series: "S", coordinate: "C", value: "V", lower: "L", upper: "U", from: "F", to: "T", count: "N", empty: "Nothing", missing: "M", observations: "O" };
  assert.ok(texts(chartScene({ ...pie, series: [{ name: "A", values: [] }] }, undefined, { labels }).foreground).includes("Nothing"));
  const wide = { ...pie, kind: "polar-area" as const, series: [{ name: "A", values: Array.from({ length: 30 }, (_, i) => ({ x: `k${i}`, y: i + 1 })) }] };
  assert.ok(texts(createGraphic(wide).foreground).filter((t) => t.startsWith("k")).length < 30);
  const editorial = createGraphic({ ...pie, expression: "Editorial" });
  assert.ok(editorial.marks.some((m) => m.kind === "path" && m.weight === 2));
});

test("constructions keep their default count and frequency and draw editorial trajectories", () => {
  const spec = { version: 1, kind: "harmonic", title: "T", source: "S", expression: "Editorial" } as const;
  const scene = createGraphic(spec);
  assert.ok(texts(scene.foreground).some((t) => t.startsWith("n = 18") && t.includes("f = 3")));
  assert.ok(scene.marks.some((m) => m.kind === "path" && m.weight === 1.8));
  assert.notEqual(createInlineGraphic(spec).ink, scene.ink);
});

test("strips shorten long names, mark empty stations, rule each edition and read UTC rows", () => {
  const band: Chart = {
    ...line,
    kind: "band",
    bandLayout: "strips",
    xScale: "utc",
    series: [
      { name: "A station whose name runs far past the strip", values: [{ x: 0, y: 1, low: 0, high: 2 }, { x: 3600000, y: 2, low: 1, high: 3 }] },
      { name: "Gap", values: [{ x: 0, y: null }, { x: 3600000, y: null }] },
    ],
  };
  for (const expression of ["Editorial", "Instrument", "Precision"] as const) {
    const scene = createGraphic({ ...band, expression, width: 320 });
    const words = texts(scene.background);
    assert.ok(words.includes("Value") && words.includes("Coordinate"));
    assert.ok(words.some((t) => t.endsWith("…")));
    assert.ok(texts(scene.foreground).includes("No observations"));
    assert.equal(scene.rows[0]![1], "1970-01-01T00:00:00.000Z");
  }
  assert.equal(createGraphic({ ...band, appearance: "dark" }).paper, "#171e24");
});

test("SVG legends wrap, draw every symbol and sample, and a compact export keeps only the plot", () => {
  const series = Array.from({ length: 4 }, (_, i) => ({ name: `Series number ${i}`, values: [{ x: 1, y: i }, { x: 2, y: i + 1 }] }));
  const svg = exportSVG({ ...line, width: 280, series });
  assert.ok(svg.includes("l3 3-3 3-3-3z"));
  assert.ok(exportSVG({ ...line, kind: "scatter", series }).includes("<circle"));
  assert.ok(exportSVG({ ...line, kind: "band", series: [{ name: "A", values: [{ x: 1, y: 1, low: 0, high: 2 }] }] }).includes('opacity="0.22"'));
  const scene = createGraphic(line);
  const compact = sceneSVG(scene, "c", true);
  assert.ok(compact.includes(`viewBox="${scene.clip.x} ${scene.clip.y}`));
  assert.ok(!compact.includes('<rect width="100%"'));
});

test("labels refuse control characters, inline graphics honour saved inks and dark hosts, colours split even ranges", () => {
  assert.throws(() => createGraphic({ ...line, title: "a\u0001b" }), /Invalid/);
  assert.doesNotThrow(() => createGraphic({ ...line, title: "a\tb" }));
  assert.equal(createInlineGraphic({ ...line, appearance: "dark" }).paper, createGraphic({ ...line, appearance: "dark" }).paper);
  assert.notEqual(createInlineGraphic(line, true).paper, createInlineGraphic(line).paper);
  assert.equal(colourAt(1, 1, 1, ["a", "b", "c"]), "b");
  assert.equal(resolveGraphicInks(false, (_, fallback) => fallback, true).series.length, 3);
  const targets: ChartTarget[] = [0, 10].map((x, row) => ({ row, x, y: 0, selection: { kind: "point", series: "A", index: row } }));
  assert.equal(hitIndex(targets, true)(50, 0)?.row, 1);
});

test("saved inks reach constructions and compiled charts, and hour spans read as clock times", () => {
  const inks = { paper: "#ffffff", ink: "#151515", rule: "#606060", series: ["#a17f1b", "#232321"] };
  assert.equal(createGraphic({ version: 1, kind: "harmonic", title: "T", source: "S", inks }).ink, "#151515");
  assert.equal(compileChart({ ...line, inks }, inlineChartPalettes.light, {}).ink, "#151515");
  const hours = createGraphic({ ...line, xScale: "utc", series: [{ name: "A", values: [{ x: 0, y: 1 }, { x: 3600000, y: 2 }] }] });
  assert.ok(texts(hours.background).some((t) => /^00:\d{2}:00$/.test(t)));
  const day = 86400000;
  const strips = createGraphic({ ...line, kind: "band", bandLayout: "strips", xScale: "utc", series: [{ name: "A", values: [{ x: 0, y: 1, low: 0, high: 2 }, { x: 3 * day, y: 2, low: 1, high: 3 }] }] });
  assert.ok(texts(strips.background).some((t) => /^01-0\d \d{2}:\d{2}$/.test(t)));
});

test("business charts infer categories, keep missing bounds and pass every option through", () => {
  const rows = [{ k: "a", v: 1, lo: undefined as number | undefined, hi: 2 }];
  const chart = businessChart("line", { data: rows, title: "T", x: "k", y: "v", low: "lo", high: "hi" }, "F");
  assert.equal(chart.xScale, "category");
  assert.deepEqual(chart.series[0]!.values[0], { x: "a", y: 1, low: null, high: 2 });
  assert.equal(businessChart("line", { data: [{ v: 1, hi: undefined as number | undefined }], title: "T", y: "v", high: "hi" }, "F").series[0]!.values[0]!.high, null);
  const inks = { paper: "#ffffff", ink: "#151515", rule: "#606060", series: ["#a17f1b"] };
  const options = {
    xLabel: "X", yScale: "log", xDomain: [0, 1], yDomain: [1, 2], expression: "Editorial", inks, height: 300, width: 400,
    orientation: "horizontal", colourScale: "diverging", colourCentre: 0, innerRadius: 0.5,
  } as const;
  const full = businessChart("bar", { data: [{ v: 1 }], title: "T", y: "v", ...options }, "F");
  for (const [key, value] of Object.entries(options)) assert.deepEqual(full[key as keyof typeof full], value);
});
