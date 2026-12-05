import { dimSeries, type ChartPresentation } from "./chart-presentation.js";
import { colorFamilies, colorSteps } from "@alien6-studio/elea-tokens/palette";
import { solidChartPalette, type inlineChartPalettes } from "./inks.js";
import { bandStrips } from "./strips.js";
import { annotate } from "./annotations.js";
import {
  cartesianKinds,
  isCircularKind,
  dimensions,
  label,
  oneOf,
  type AxisKind,
  type Chart,
  type Domain,
  type Point,
  type Observation,
  type Series,
} from "./model.js";
import { categorical, continuous, extent, histogram } from "./math.js";
import {
  colourAt,
  diverging,
  palette,
  path,
  segment,
  sequential,
  textMark,
  type Mark,
  type Scene,
} from "./scene.js";

type Key = number | string;
const dashes = ["", "7 4", "2 4", "9 3 2 3"];
const decimal = new Intl.NumberFormat("en", { maximumSignificantDigits: 5 });
function formatNumber(value: number) {
  const magnitude = Math.abs(value);
  return magnitude >= 1e7 || (magnitude > 0 && magnitude < 0.0001)
    ? Number(value.toPrecision(4)).toExponential()
    : decimal.format(value);
}
function display(key: Key, kind: AxisKind, span: number) {
  if (typeof key === "string") return key;
  if (kind !== "utc") return formatNumber(key);
  const iso = new Date(key).toISOString();
  if (span >= 10 * 86400000) return iso.slice(0, 10);
  if (span >= 86400000) return iso.slice(5, 16).replace("T", " ");
  return span < 1000 ? iso.slice(11, 23) : iso.slice(11, 19);
}
function axisKinds(spec: Chart) {
  const category = spec.kind === "bar" || spec.kind === "heatmap" || isCircularKind(spec.kind);
  const xKind = oneOf(
    spec.xScale ?? (category ? "category" : "linear"),
    ["linear", "log", "utc", "category"],
    "x scale",
  );
  const yKind = oneOf(spec.yScale ?? "linear", ["linear", "log"], "y scale");
  if (category && xKind !== "category") throw new RangeError("This mark uses categories");
  if (spec.kind === "histogram" && (xKind !== "linear" || yKind !== "linear"))
    throw new RangeError("Bins and counts use linear scales");
  if (["bar", "area", "heatmap"].includes(spec.kind) && yKind !== "linear")
    throw new RangeError("This mark requires a linear value scale");
  oneOf(spec.orientation ?? "vertical", ["vertical", "horizontal"], "orientation");
  if (spec.orientation === "horizontal" && spec.kind !== "bar")
    throw new RangeError("Only bars can change orientation");
  oneOf(spec.colourScale ?? "sequential", ["sequential", "diverging"], "colour scale");
  return { category, xKind, yKind };
}
function collectX(row: Observation, spec: Chart, xKind: AxisKind, category: boolean, used: Set<Key>, x: Key[]) {
  if (typeof row.x === "string") label(row.x, "category");
  else if (!Number.isFinite(row.x)) throw new TypeError("Invalid x");
  if (
    spec.kind !== "histogram" &&
    xKind !== "category" &&
    (typeof row.x !== "number" ||
      (xKind === "log" && row.x <= 0) ||
      (xKind === "utc" && Math.abs(row.x) > 8.64e15))
  )
    throw new RangeError("Invalid continuous coordinate");
  if (category && used.has(row.x)) throw new RangeError("Repeated cell within a series");
  used.add(row.x);
  x.push(row.x);
}
function collectY(row: Observation, spec: Chart, y: number[]) {
  if (row.y !== null && !Number.isFinite(row.y)) throw new TypeError("Use null for missing observations");
  if ((row.low == null) !== (row.high == null)) throw new RangeError("Supply both interval bounds");
  if (row.low != null && row.high != null) {
    if (!Number.isFinite(row.low) || !Number.isFinite(row.high) || row.low > row.high)
      throw new RangeError("Invalid interval");
    if (spec.kind === "interval" || spec.kind === "band") y.push(row.low, row.high);
  }
  if (row.y !== null) y.push(row.y);
}
export function chartInput(spec: Chart) {
  if (!Array.isArray(spec.series) || spec.series.length > 32) throw new RangeError("Expected up to 32 series");
  const names = new Set<string>();
  let total = 0;
  const x: Key[] = [],
    y: number[] = [];
  const { category, xKind, yKind } = axisKinds(spec);
  for (const series of spec.series as readonly Series[]) {
    label(series.name, "series name");
    if (names.has(series.name) || !Array.isArray(series.values))
      throw new TypeError("Series need unique names and observations");
    names.add(series.name);
    const used = new Set<Key>();
    total += series.values.length;
    if (total > 200000) throw new RangeError("At most 200,000 observations per graphic");
    for (const row of series.values) {
      collectX(row, spec, xKind, category, used, x);
      collectY(row, spec, y);
    }
  }
  if (yKind === "log" && y.some((n) => n <= 0)) throw new RangeError("Logarithmic values must be positive");
  if (spec.unit !== undefined) label(spec.unit, "unit");
  if (spec.xLabel !== undefined) label(spec.xLabel, "x label");
  return { x, y, xKind, yKind };
}
function thinning<T>(keys: readonly T[], max: number) {
  const step = Math.max(1, Math.ceil(keys.length / max));
  return keys.filter((_, i) => i % step === 0);
}
export function fit(value: string, chars: number) {
  const units = Array.from(value);
  return units.length > chars ? units.slice(0, Math.max(1, chars - 1)).join("") + "…" : value;
}
function makeAxes(
  scene: Scene,
  horizontal: readonly { at: number; label: string }[],
  vertical: readonly { at: number; label: string }[],
  xLabel: string,
  yLabel: string,
) {
  const { x, y, width, height } = scene.clip,
    right = x + width,
    bottom = y + height;
  const g = scene.background,
    ink = scene.ink,
    rule = scene.rule;
  const instrument = scene.expression === "Instrument",
    editorial = scene.expression === "Editorial";
  g.push(
    textMark(x, y - 15, fit(yLabel, Math.floor(width / 7)), ink, 13),
    textMark(right, bottom + 38, fit(xLabel, Math.floor(width / 7)), ink, 12, "end"),
  );
  for (const tick of vertical) {
    if (!editorial) g.push({ ...segment([x, tick.at], [right, tick.at], rule, 0.65), opacity: 0.65 } as Mark);
    if (instrument) g.push(segment([right - 6, tick.at], [right, tick.at], ink, 1.3));
    g.push(segment([x - 4, tick.at], [x, tick.at], ink), textMark(x - 8, tick.at + 4, tick.label, ink, 11, "end"));
  }
  for (const tick of horizontal) {
    g.push(
      segment([tick.at, bottom], [tick.at, bottom + 5], ink),
      textMark(tick.at, bottom + 18, tick.label, ink, 11, "middle"),
    );
    if (instrument) {
      g.push(
        segment([tick.at, y], [tick.at, y + height], rule, 0.5),
        segment([tick.at, y], [tick.at, y + 7], ink, 1.3),
      );
    }
  }
  g.push(segment([x, bottom], [right, bottom], ink, editorial ? 1.8 : 1));
  if (instrument) g.push({ kind: "rect", x, y, width, height, stroke: rule });
}
export type InlinePalette = typeof inlineChartPalettes.light;
export function cartesianScene(
  spec: Chart,
  inlinePalette?: InlinePalette,
  presentation: ChartPresentation = {},
): Scene {
  const frame = dimensions(spec);
  const input = chartInput(spec);
  const base = inlinePalette ?? {
    ...palette(frame.expression, frame.appearance === "dark"),
    sequential,
    diverging,
  };
  const colours = spec.inks === undefined ? base : solidChartPalette(spec.inks);
  const edge = spec.inks || inlinePalette ? colours.rule : undefined;
  if (spec.bandLayout === "strips") {
    if (spec.kind !== "band" || input.xKind === "category")
      throw new RangeError("Strip layout requires a continuous uncertainty band");
    if (spec.series.length) {
      // Uncoloured, standalone v1 strip recipes retain their original two station inks.
      const stripColours = edge ? colours : stationPalette(colours, frame.appearance === "dark");
      return bandStrips(spec, input.x as number[], input.y, input.xKind, input.yKind, stripColours, edge);
    }
  }
  return drawCartesian(spec, presentation, input, frame, colours, edge);
}

/** Inline product charts only import the host palette and the single-panel renderer. */
export function compileChart(spec: Chart, inline: InlinePalette, presentation: ChartPresentation): Scene {
  const colours = spec.inks === undefined ? inline : solidChartPalette(spec.inks);
  return drawCartesian(spec, presentation, chartInput(spec), dimensions(spec), colours, colours.rule);
}
function drawCartesian(
  spec: Chart,
  presentation: ChartPresentation,
  input: ReturnType<typeof chartInput>,
  frame: ReturnType<typeof dimensions>,
  colours: InlinePalette,
  markEdge?: string,
): Scene {
  const kind = oneOf(spec.kind as (typeof cartesianKinds)[number], cartesianKinds, "Cartesian chart");
  oneOf(spec.bandLayout ?? "overlay", ["overlay", "strips"], "band layout");
  const { y, xKind, yKind } = input;
  const plot = makePlot(spec, presentation, { ...frame, colours, kind });
  const scales = chartScales(plot, input);
  drawAxes(plot, scales);
  const fill = cellColours(plot, scales);
  spec.series.forEach((series, index) => drawSeries(plot, scales, fill, series, index, markEdge));
  const { scene, clip, right, bottom, sideways } = plot;
  const { X, Y, categories, lanes } = scales;
  annotate(spec, scene.foreground, {
    clip,
    ink: scene.ink,
    xKind,
    yKind,
    X,
    Y,
    categories: new Set(categories),
    sideways,
    lane: presentation.annotateCells ? lanes.map : undefined,
  });
  if (!scene.marks.length || !y.length)
    scene.foreground.push(
      textMark(
        (clip.x + right) / 2,
        (clip.y + bottom) / 2,
        presentation.labels?.empty ?? "No observations",
        scene.ink,
        14,
        "middle",
      ),
    );
  return scene;
}

function stationPalette(colours: InlinePalette, dark: boolean) {
  return {
    ...colours,
    paper: dark ? "#171e24" : "#fafbf8",
    categorical: [
      colours.categorical[0]!,
      colorFamilies.Slate[colorSteps.indexOf(dark ? 300 : 700)]!.value,
      ...colours.categorical.slice(2),
    ],
  };
}

type Plot = ReturnType<typeof makePlot>;
type Scales = ReturnType<typeof chartScales>;
type SeriesColours = ReturnType<typeof cellColours>;
function makePlot(
  spec: Chart,
  presentation: ChartPresentation,
  frame: Pick<Scene, "width" | "height" | "expression"> & {
    colours: InlinePalette;
    kind: (typeof cartesianKinds)[number];
  },
) {
  const { width, height, expression, colours, kind } = frame;
  const { ink, paper, rule } = colours;
  const sideways = spec.kind === "bar" && spec.orientation === "horizontal";
  const ranged = spec.kind === "interval" || spec.kind === "band";
  const isHist = spec.kind === "histogram",
    isHeat = spec.kind === "heatmap";
  const zero = ["bar", "area", "histogram"].includes(spec.kind);
  const left = sideways || isHeat ? Math.min(width * 0.32, 118) : Math.min(width * 0.23, 74);
  const clip = { x: left, y: 43, width: width - left - 34, height: height - 100 };
  const right = clip.x + clip.width,
    bottom = clip.y + clip.height;
  const symbols = ["circle", "square", "diamond"] as const;
  const sampleByKind = {
    bar: "fill",
    histogram: "fill",
    heatmap: "fill",
    interval: "interval",
    scatter: "point",
    band: "band",
    line: "line",
    area: "band",
  } as const;
  const legend = spec.series.map((s, index) => {
    const i = presentation.seriesIndex?.(s.name) ?? index;
    return {
      label: s.name,
      sample: sampleByKind[kind],
      ink: colours.categorical[i % colours.categorical.length]!,
      dash: dashes[i % dashes.length]!,
      ...(!["bar", "histogram", "heatmap"].includes(spec.kind) && { symbol: symbols[i % symbols.length]! }),
    };
  });
  const scene: Scene = {
    title: spec.title,
    source: spec.source,
    width,
    height,
    expression,
    ink,
    paper,
    rule,
    clip,
    background: [],
    marks: [],
    foreground: [],
    legend: isHeat ? [] : legend,
    columns: [],
    rows: [],
  };
  return {
    spec,
    presentation,
    scene,
    clip,
    right,
    bottom,
    sideways,
    ranged,
    isHist,
    isHeat,
    zero,
    legend,
    colours,
  };
}

function checkZoom(spec: Chart, zero: boolean, xKind: AxisKind) {
  if (zero && spec.yDomain && !(spec.yDomain[0] <= 0 && spec.yDomain[1] >= 0))
    throw new RangeError("The baseline must include zero");
  if (xKind === "category" && spec.xDomain) throw new RangeError("Numeric zoom requires a continuous x axis");
}

function chartScales(plot: Plot, input: ReturnType<typeof chartInput>) {
  const { spec, isHist, isHeat, zero, sideways, clip, right, bottom } = plot;
  const { x, y, xKind, yKind } = input;
  checkZoom(spec, zero, xKind);
  const categories = [...new Set(x)];
  const categoryOrder = new Map(categories.map((key, i) => [key, i]));
  const histDomain = isHist ? (spec.xDomain ?? extent(y, "linear")) : ([0, 1] as const);
  const bins = isHist
    ? spec.series.map((s) =>
        histogram(
          s.values.flatMap((d) => (d.y === null ? [] : [d.y])),
          histDomain,
          spec.bins ?? 12,
        ),
      )
    : [];
  let xd: Domain = histDomain;
  if (!isHist && xKind !== "category") xd = spec.xDomain ?? extent(x as number[], xKind);
  const yd = spec.yDomain ?? extent(isHist ? bins.flatMap((s) => s.map((b) => b.count)) : y, yKind, zero);
  // Reserve half a symbol at automatic continuous endpoints so a datum can be read in full.
  const padX = xKind !== "category" && !isHist && !spec.xDomain ? 4 : 0;
  const padY = !zero && !isHeat && !spec.yDomain ? 4 : 0;
  const xRange: Domain = sideways ? [clip.y, bottom] : [clip.x + padX, right - padX];
  const yRange: Domain = sideways ? [clip.x, right] : [bottom - padY, clip.y + padY];
  const xs = continuous(
    xKind === "category" ? "linear" : xKind,
    xd,
    xRange,
    Math.max(2, Math.floor(clip.width / 115)),
  );
  const ys = continuous(yKind, yd, yRange, Math.max(2, Math.min(64, Math.floor(clip.height / 46))));
  const cats = categorical(categories, xRange),
    lanes = categorical(
      spec.series.map((s) => s.name),
      [clip.y, bottom],
    );
  const X = (key: Key) => (xKind === "category" ? cats.map(key) : xs.map(key as number));
  const Y = ys.map;
  return { X, Y, xs, ys, cats, lanes, bins, xd, yd, categories, categoryOrder, xKind };
}

function drawAxes(plot: Plot, scales: Scales) {
  const { spec, presentation, scene, clip, isHist, isHeat, sideways, zero, right, bottom, ranged } = plot;
  const { X, Y, xs, ys, lanes, categories, xKind, xd, yd } = scales;
  const { labels, formatValue = formatNumber } = presentation;
  const { ink } = scene;
  const left = clip.x;
  const tickCount = sideways ? clip.height / 24 : clip.width / 78;
  const xTicks = xKind === "category" ? thinning(categories, tickCount) : xs.ticks;
  const xt = xTicks.map((v) => ({
    at: X(v),
    label: fit(
      (isHist && typeof v === "number" ? presentation.formatValue?.(v) : presentation.formatX?.(v)) ??
        display(v, xKind, xd[1] - xd[0]),
      sideways ? Math.floor(left / 8) : 12,
    ),
  }));
  const yt = ys.ticks.map((v) => ({ at: Y(v), label: isHist ? formatNumber(v) : formatValue(v) }));
  const heatTicks = thinning(lanes.domain, clip.height / 20).map((v) => ({
    at: lanes.map(v),
    label: fit(v, Math.floor(left / 8)),
  }));
  const xLabel = spec.xLabel ?? (isHist ? (spec.unit ?? labels?.value ?? "Value") : "");
  const yLabel = isHist ? (labels?.observations ?? "Observations") : (spec.unit ?? "");
  const valueTicks = isHeat ? heatTicks : yt;
  makeAxes(
    scene,
    sideways ? yt : xt,
    sideways ? xt : valueTicks,
    sideways ? yLabel : xLabel,
    sideways ? xLabel : yLabel,
  );
  if (zero && yd[0] < 0 && yd[1] > 0)
    scene.background.push(
      sideways ? segment([Y(0), clip.y], [Y(0), bottom], ink) : segment([clip.x, Y(0)], [right, Y(0)], ink),
    );
  scene.columns = columnNames(spec, labels, isHist, ranged);
}
function columnNames(spec: Chart, labels: ChartPresentation["labels"], isHist: boolean, ranged: boolean) {
  return isHist
    ? [labels?.series ?? "Series", labels?.from ?? "From", labels?.to ?? "To", labels?.count ?? "Count"]
    : [
        labels?.series ?? "Series",
        spec.xLabel ?? labels?.coordinate ?? "Coordinate",
        spec.unit ?? labels?.value ?? "Value",
        ...(ranged ? [labels?.lower ?? "Lower", labels?.upper ?? "Upper"] : []),
      ];
}

function cellColours(plot: Plot, scales: Scales) {
  const { spec, colours, isHeat, scene, presentation } = plot;
  const { labels, formatValue = formatNumber } = presentation;
  const { yd, categories } = scales;
  const { paper } = scene;
  const ramp = spec.colourScale === "diverging" ? colours.diverging : colours.sequential;
  const centre = spec.colourCentre ?? 0;
  if (spec.colourCentre !== undefined && (!isHeat || spec.colourScale !== "diverging" || !Number.isFinite(centre)))
    throw new RangeError("A colour centre requires a finite reference on a diverging heatmap");
  const radius = Math.max(Math.abs(yd[0] - centre), Math.abs(yd[1] - centre));
  const colourDomain: Domain = spec.colourScale === "diverging" ? [centre - radius, centre + radius] : yd;
  if (isHeat) {
    scene.legend = ramp.map((colour, i) => ({
      ink: colour,
      sample: "fill",
      label: formatValue(colourDomain[0] + ((colourDomain[1] - colourDomain[0]) * i) / (ramp.length - 1)),
    }));
    if (spec.series.some((s) => s.values.some((v) => v.y === null) || s.values.length < categories.length))
      scene.legend.push({ ink: paper, label: labels?.missing ?? "Missing", sample: "fill" });
  }
  return { colourDomain, ramp };
}

function drawSeries(plot: Plot, scales: Scales, fill: SeriesColours, s: Series, index: number, markEdge?: string) {
  const { spec, legend, scene, presentation, isHist, isHeat, ranged, sideways, clip, right, bottom } = plot;
  const { X, Y, xKind, cats, lanes, bins, categoryOrder } = scales;
  const { colourDomain, ramp } = fill;
  const { paper, expression } = scene;
  const { targets } = presentation;
  const { ink: colour, dash, symbol } = legend[index]!;
  const startMark = scene.marks.length;
  const field = presentation.fill ? { fieldFill: true } : {};
  if (isHist) drawBins();
  else drawObservations();
  dimSeries(scene.marks, startMark, s.name, presentation.selectedSeries);

  function drawBins() {
    for (const b of bins[index]!) {
      const w = (X(b.to) - X(b.from)) / spec.series.length,
        at = X(b.from) + w * index;
      scene.marks.push({
        kind: "rect",
        x: at,
        ...field,
        y: Y(b.count),
        width: w,
        height: Y(0) - Y(b.count),
        fill: colour,
        stroke: markEdge ?? paper,
        weight: 0.7,
      });
      targets?.push({
        selection: { kind: "bin", series: s.name, from: b.from, to: b.to },
        row: scene.rows.length,
        x: at + w / 2,
        y: Y(b.count),
      });
      scene.rows.push([s.name, b.from, b.to, b.count]);
    }
  }
  function drawObservations() {
    const observationOrder = Array.from(s.values.keys()).sort((ai, bi) => {
      const a = s.values[ai]!,
        b = s.values[bi]!;
      return xKind === "category" ? categoryOrder.get(a.x)! - categoryOrder.get(b.x)! : Number(a.x) - Number(b.x);
    });
    let upper: Point[] = [],
      lower: Point[] = [];
    const points: Mark[] = [];
    function flush() {
      if (!upper.length) return;
      const filled = spec.kind === "area" || spec.kind === "band";
      if (spec.kind === "band")
        scene.marks.push({ kind: "path", d: path(lower), stroke: colour, weight: 0.8, dash });
      if (filled) {
        lower.reverse();
        scene.marks.push({
          kind: "path",
          d: path([...upper, ...lower], true),
          fill: colour,
          ...field,
          opacity: 0.22,
        });
      }
      const lineWeight = expression === "Editorial" ? 2.7 : 1.75;
      scene.marks.push({
        kind: "path",
        d: path(upper),
        stroke: colour,
        weight: spec.kind === "band" ? 1 : lineWeight,
        dash,
      });
      upper = [];
      lower = [];
    }
    for (const sourceIndex of observationOrder) {
      const row = s.values[sourceIndex]!;
      const px = X(row.x);
      const value = row.y;
      scene.rows.push([
        s.name,
        xKind === "utc" ? new Date(Number(row.x)).toISOString() : row.x,
        value,
        ...(ranged ? [row.low ?? null, row.high ?? null] : []),
      ]);
      if (ranged) drawRange(row, px);
      addTarget(row, px, sourceIndex);
      if (value === null) {
        if (!ranged) flush();
        continue;
      }
      drawValue(px, value);
    }
    flush();
    for (const point of points) scene.marks.push(point);

    function drawRange(row: Observation, px: number) {
      if (row.low == null || row.high == null) flush();
      else if (spec.kind === "band") {
        upper.push([px, Y(row.high)]);
        lower.push([px, Y(row.low)]);
      } else {
        const lo = Y(row.low),
          hi = Y(row.high);
        scene.marks.push(
          segment([px, lo], [px, hi], colour, 1.8),
          segment([px - 4, lo], [px + 4, lo], colour),
          segment([px - 4, hi], [px + 4, hi], colour),
        );
      }
    }
    function drawValue(px: number, value: number) {
      const py = Y(value);
      if (spec.kind === "heatmap") {
        scene.marks.push({
          kind: "rect",
          x: px - cats.width / 2 + 0.5,
          y: lanes.map(s.name) - lanes.width / 2 + 0.5,
          width: Math.max(0, cats.width - 1),
          height: Math.max(0, lanes.width - 1),
          fill: colourAt(value, ...colourDomain, ramp),
        });
      } else if (spec.kind === "bar") {
        drawBar(px, py);
      } else {
        if (spec.kind === "line" || spec.kind === "area") {
          upper.push([px, py]);
          if (spec.kind === "area") lower.push([px, Y(0)]);
        }
        const r = spec.kind === "scatter" ? 3.4 : 2.5;
        const style = { fill: colour, stroke: markEdge ?? paper, weight: 0.7 };
        if (symbol === "square")
          points.push({ kind: "rect", x: px - r, y: py - r, width: 2 * r, height: 2 * r, ...style });
        else if (symbol === "diamond")
          points.push({
            kind: "path",
            d: path(
              [
                [px, py - r],
                [px + r, py],
                [px, py + r],
                [px - r, py],
              ],
              true,
            ),
            ...style,
          });
        else points.push({ kind: "point", x: px, y: py, radius: r, ...style });
      }
    }
  }
  function drawBar(px: number, py: number) {
    const w = (cats.width * 0.78) / spec.series.length,
      at = px - cats.width * 0.39 + index * w;
    const start = Math.min(Y(0), py),
      length = Math.abs(py - Y(0));
    scene.marks.push({
      kind: "rect",
      ...field,
      x: sideways ? start : at,
      y: sideways ? at : start,
      width: sideways ? length : w,
      height: sideways ? w : length,
      fill: colour,
      ...(markEdge && { stroke: markEdge, weight: 0.7 }),
    });
  }
  function addTarget(row: Observation, px: number, sourceIndex: number) {
    const value = row.y;
    const anchor = value ?? (ranged && row.low != null && row.high != null ? row.low / 2 + row.high / 2 : null);
    if (targets && anchor !== null) {
      const barOffset = spec.kind === "bar" ? cats.width * 0.78 * ((index + 0.5) / spec.series.length - 0.5) : 0;
      const xPos = sideways ? Y(anchor) : px + barOffset;
      const vertical = isHeat ? lanes.map(s.name) : Y(anchor);
      const yPos = sideways ? px + barOffset : vertical;
      if (xPos >= clip.x && xPos <= right && yPos >= clip.y && yPos <= bottom)
        targets.push({
          row: scene.rows.length - 1,
          selection: { kind: "point", series: s.name, index: sourceIndex },
          x: xPos,
          y: yPos,
        });
    }
  }
}
