import { annotate } from "./annotations.js";
import { continuous, extent } from "./math.js";
import { dimensions, type AxisKind, type Chart, type Point, type Series } from "./model.js";
import { path, segment, textMark, type Mark, type PlotFrame, type Scene } from "./scene.js";

type Continuous = Exclude<AxisKind, "category">;
const compact = new Intl.NumberFormat("en", { maximumSignificantDigits: 4, notation: "compact" });

function stationMarks(
  series: Series,
  X: (n: number) => number,
  Y: (n: number) => number,
  bottom: number,
  ink: string,
  edge: string,
) {
  const limits: Mark[] = [],
    traces: Mark[] = [],
    readings: Mark[] = [];
  let high: Point[] = [],
    low: Point[] = [],
    centre: Point[] = [];
  function endBand() {
    low.reverse();
    if (high.length) limits.push({ kind: "path", d: path([...high, ...low], true), fill: ink, opacity: 0.19 });
    high = [];
    low = [];
  }
  function endTrace() {
    if (centre.length > 1) traces.push({ kind: "path", d: path(centre), stroke: ink, weight: 1.55 });
    centre = [];
  }
  const records = [...series.values].sort((a, b) => Number(a.x) - Number(b.x));
  for (const row of records) {
    const x = X(Number(row.x));
    if (row.high == null || row.low == null) endBand();
    else {
      high.push([x, Y(row.high)]);
      low.push([x, Y(row.low)]);
    }
    if (row.y === null) {
      endTrace();
      readings.push(segment([x, bottom - 5], [x, bottom - 1], ink, 1.3));
    } else {
      const y = Y(row.y);
      centre.push([x, y]);
      readings.push({ kind: "point", x, y, radius: 2.2, fill: ink, stroke: edge, weight: 0.7 });
    }
  }
  endBand();
  endTrace();
  return { marks: [...limits, ...traces, ...readings], records };
}

/** Directly labelled small multiples share a single horizontal domain and a single value domain. */
export function bandStrips(
  spec: Chart,
  xValues: number[],
  yValues: number[],
  xKind: Continuous,
  yKind: "linear" | "log",
  colours: { paper: string; ink: string; rule: string; categorical: readonly string[] },
  markEdge?: string,
): Scene {
  const frame = dimensions(spec);
  const { paper, ink, rule, categorical } = colours;
  const { width, expression } = frame;
  const count = spec.series.length,
    height = Math.max(frame.height, 78 + count * 86);
  const left = width < 400 ? 38 : 54,
    right = width - (width < 400 ? 16 : 30);
  const top = 30,
    bottom = height - 45,
    lane = (bottom - top) / count;
  const clip = { x: 0, y: 0, width, height };
  const xd = spec.xDomain ?? extent(xValues, xKind),
    yd = spec.yDomain ?? extent(yValues, yKind);
  const horizontal = continuous(xKind, xd, [left + 3, right - 3], Math.max(2, Math.floor((right - left) / 99)));
  const X = (x: number | string) => horizontal.map(Number(x));
  const scene: Scene = {
    title: spec.title,
    source: spec.source,
    width,
    height,
    expression,
    paper,
    ink,
    rule,
    clip,
    background: [textMark(left, 17, spec.unit ?? "Value", ink, 11)],
    marks: [],
    foreground: [],
    legend: [],
    columns: ["Series", spec.xLabel ?? "Coordinate", spec.unit ?? "Value", "Lower", "Upper"],
    rows: [],
  };
  for (const [i, series] of spec.series.entries()) drawStation(series, i);
  const ticks = [xd[0], ...horizontal.ticks.filter((t) => X(t) - X(xd[0]) > 47 && X(xd[1]) - X(t) > 47), xd[1]];
  scene.background.push(segment([left, bottom], [right, bottom], ink, 0.8));
  for (const t of ticks) {
    const label = tickLabel(t, xKind, xd);
    const align = t === xd[0] ? undefined : tickAlignment(t, xd[1]);
    scene.background.push(
      segment([X(t), bottom], [X(t), bottom + 4], ink, 1),
      textMark(X(t), bottom + 16, label, ink, 11, align),
    );
  }
  scene.background.push(textMark(right, height - 7, spec.xLabel ?? "Coordinate", ink, 11, "end"));
  return scene;

  function drawStation(series: Series, i: number) {
    const y = top + i * lane,
      floor = y + lane - 8;
    const plot: PlotFrame = { x: left, y: y + 25, width: right - left, height: floor - y - 25 };
    const scale = continuous(yKind, yd, [floor - 3, plot.y + 3], Math.max(2, Math.floor(plot.height / 42)));
    const colour = categorical[i % categorical.length]!;
    scene.background.push(segment([left, y], [right, y], rule, 0.65));
    const maxName = Math.max(6, Math.floor((right - left - 77) / 8));
    const name = series.name.length > maxName ? series.name.slice(0, maxName - 1) + "…" : series.name;
    scene.background.push(textMark(left, y + 17, name, ink, 15));
    const reported = series.values.filter((r) => r.y !== null).length;
    scene.background.push(
      textMark(right, y + 16, reported + " / " + series.values.length + " readings", ink, 10, "end"),
    );
    for (const tick of scale.ticks) {
      const at = scale.map(tick);
      scene.background.push(
        textMark(left - 7, at + 3, compact.format(tick), ink, 10, "end"),
        segment([left, at], [expression === "Editorial" ? left + 5 : right, at], rule, 0.55),
      );
    }
    if (expression === "Instrument") {
      scene.background.push({ kind: "rect", ...plot, stroke: rule, weight: 0.65 });
      for (const tick of horizontal.ticks)
        scene.background.push(segment([X(tick), plot.y], [X(tick), floor], rule, 0.5));
    }
    const { marks, records } = stationMarks(series, X, scale.map, floor, colour, markEdge ?? paper);
    annotate(spec, marks, {
      clip: plot,
      ink,
      xKind,
      yKind,
      X,
      Y: scale.map,
      categories: new Set(),
      station: series.name,
    });
    scene.marks.push({ kind: "viewport", frame: plot, marks });
    if (!records.some((r) => r.y !== null || r.low != null))
      scene.foreground.push(
        textMark((left + right) / 2, (plot.y + floor) / 2, "No observations", ink, 12, "middle"),
      );
    for (const row of records)
      scene.rows.push([
        series.name,
        xKind === "utc" ? new Date(Number(row.x)).toISOString() : row.x,
        row.y,
        row.low ?? null,
        row.high ?? null,
      ]);
  }
}
function tickAlignment(value: number, last: number) {
  return value === last ? "end" : "middle";
}
function tickLabel(value: number, scale: Continuous, domain: readonly number[]) {
  if (scale !== "utc") return compact.format(value);
  const date = new Date(value).toISOString();
  return domain[1]! - domain[0]! >= 86400000 ? date.slice(5, 16).replace("T", " ") : date.slice(11, 19);
}
