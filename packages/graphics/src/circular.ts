import { annotationAt } from "./annotations.js";
import { chartInput, fit, type InlinePalette } from "./chart.js";
import { dimSeries, type ChartPresentation } from "./chart-presentation.js";
import { solidChartPalette } from "./inks.js";
import { checkDomain, polar } from "./math.js";
import { bounded, dimensions, label, type Chart, type Point, type Series, type Observation } from "./model.js";
import { coordinate, palette, path, segment, textMark, type Scene } from "./scene.js";

const turn = Math.PI * 2;
const startAngle = -Math.PI / 2;
const at = (centre: Point, radius: number, angle: number) => polar(centre, radius, startAngle + angle);
const pair = ([x, y]: Point) => coordinate(x) + "," + coordinate(y);
const number = new Intl.NumberFormat("en", { maximumSignificantDigits: 4 });

/** Two arcs also describe a complete turn, whose endpoints coincide in SVG. */
function arc(centre: Point, radius: number, [start, end]: Point) {
  const r = coordinate(radius);
  const command = "A" + r + "," + r + " 0 0 " + (end > start ? 1 : 0) + " ";
  return command + pair(at(centre, radius, (start + end) / 2)) + command + pair(at(centre, radius, end));
}
function wedge(centre: Point, inner: number, outer: number, start: number, end: number) {
  const outside = "M" + pair(at(centre, outer, start)) + arc(centre, outer, [start, end]);
  return (
    outside +
    (inner === 0 ? "L" + pair(centre) : "L" + pair(at(centre, inner, end)) + arc(centre, inner, [end, start])) +
    "Z"
  );
}

function radialDomain(spec: Chart) {
  const { x, y, xKind, yKind } = chartInput(spec);
  const pie = spec.kind === "pie";
  const radar = spec.kind === "radar";
  if (!pie && !radar && spec.kind !== "polar-area") throw new RangeError("Expected a circular chart");
  if (xKind !== "category" || yKind !== "linear" || spec.xDomain || y.some((v) => v < 0))
    throw new RangeError("Circular charts require categories and nonnegative values");
  if (!radar && spec.series.length > 1) throw new RangeError("Sector charts measure one series");
  if (pie && spec.yDomain) throw new RangeError("Pie angles use the sum of the supplied values");
  if (!pie && spec.innerRadius !== undefined) throw new RangeError("Only a pie can have a central hole");
  const hole = bounded(spec.innerRadius ?? 0, 0, 0.9, "inner radius");
  const max = y.reduce((largest, v) => Math.max(largest, v), 0);
  const domain = spec.yDomain ?? [0, max || 1];
  checkDomain(domain, "linear");
  if (domain[0] !== 0 || domain[1] < max)
    throw new RangeError("Radial domain must start at zero and include every value");
  return { pie, radar, x, max, domain, hole };
}
function notesByCategory(spec: Chart) {
  const annotations = spec.annotations ?? [];
  if (!Array.isArray(annotations) || annotations.length > 64)
    throw new RangeError("Expected up to 64 annotations");
  const byCategory = new Map<string | number, (typeof annotations)[number][]>();
  for (const note of annotations) {
    label(note.label, "annotation");
    if (!Number.isFinite(note.y)) throw new RangeError("Invalid annotation value");
    const notes = byCategory.get(note.x) ?? [];
    notes.push(note);
    byCategory.set(note.x, notes);
  }
  return byCategory;
}
function labelPlacement(x: number, width: number) {
  if (Math.abs(x - width / 2) < 2) return { align: "middle", space: width / 2 } as const;
  if (x < width / 2) return { align: "end", space: x } as const;
  return { align: undefined, space: width - x };
}
export function circularScene(
  spec: Chart,
  inline: InlinePalette | undefined,
  presentation: ChartPresentation = {},
): Scene {
  const { width, height, appearance, expression } = dimensions(spec);
  const { pie, radar, x, max, domain, hole } = radialDomain(spec);
  const colours = spec.inks
    ? solidChartPalette(spec.inks)
    : (inline ?? palette(expression, appearance === "dark"));
  const { ink, paper, rule } = colours;
  const centre: Point = [width / 2, height / 2];
  const radius = Math.max(12, Math.min(height / 2 - 30, width * (pie ? 0.44 : 0.3)));
  const categories = [...new Set(x)];
  const angularStep = turn / Math.max(1, categories.length);
  const indices = new Map(categories.map((c, i) => [c, i]));
  const labels = presentation.labels;
  const formatX = (v: string | number) => presentation.formatX?.(v) ?? String(v);
  const formatValue = (v: number) => presentation.formatValue?.(v) ?? number.format(v);
  const scene: Scene = {
    title: spec.title,
    source: spec.source,
    width,
    height,
    expression,
    ink,
    paper,
    rule,
    clip: { x: 0, y: 0, width, height },
    background: [],
    marks: [],
    foreground: [],
    legend: [],
    columns: [
      labels?.series ?? "Series",
      spec.xLabel ?? labels?.coordinate ?? "Coordinate",
      spec.unit ?? labels?.value ?? "Value",
    ],
    rows: [],
  };
  const scaledRadius = (v: number) => radius * (radar ? v / domain[1] : Math.sqrt(v / domain[1]));
  const byCategory = notesByCategory(spec);
  if (!pie) {
    drawRings();
    for (const [i, key] of categories.entries()) drawAxis(key, i);
  }
  let drawn = 0;
  for (const [i, series] of spec.series.entries()) drawSeries(series, i);
  if (!drawn) scene.foreground.push(textMark(...centre, labels?.empty ?? "No observations", ink, 14, "middle"));
  function drawRings() {
    const rings = { Editorial: 2, Instrument: 5, Precision: 4 }[expression];
    for (let i = 1; i <= rings; i++) {
      const fraction = i / rings,
        r = radius * fraction;
      const ring =
        radar && categories.length >= 3
          ? path(
              categories.map((_, j) => at(centre, r, j * angularStep)),
              true,
            )
          : "M" + pair(at(centre, r, 0)) + arc(centre, r, [0, turn]);
      scene.background.push({ kind: "path", d: ring, stroke: rule, weight: 0.65 });
      // Paint labels after the sectors so scale values remain legible on a filled diagram.
      if (i === rings || i === Math.ceil(rings / 2))
        scene.foreground.push(
          textMark(
            centre[0] + 4,
            centre[1] - r + (radar ? 12 : -3),
            formatValue(domain[1] * (radar ? fraction : fraction * fraction)),
            ink,
            10,
          ),
        );
    }
  }
  function drawAxis(key: string | number, i: number) {
    const angle = (i + (radar ? 0 : 0.5)) * angularStep;
    if (radar) scene.background.push(segment(centre, at(centre, radius, angle), rule, 0.75));
    if (i % Math.max(1, Math.ceil(categories.length / 12))) return;
    const [x, y] = at(centre, radius + 11, angle);
    const { align, space } = labelPlacement(x, width);
    scene.foreground.push(
      textMark(x, y + 3, fit(formatX(key), Math.max(3, Math.floor((space - 2) / 6.7))), ink, 12, align),
    );
  }
  function drawSeries(series: Series, s: number) {
    const colourIndex = presentation.seriesIndex?.(series.name) ?? s;
    const seriesInk = colours.categorical[colourIndex % colours.categorical.length]!;
    const dash = ["", "6 3", "2 3"][colourIndex % 3]!;
    const startMark = scene.marks.length;
    const vertices = new Map<number, Point>();
    let angle = 0;
    const mass = pie && max ? series.values.reduce((sum, row) => sum + (row.y ?? 0) / max, 0) : 0;
    if (radar) scene.legend.push({ label: series.name, ink: seriesInk, dash, sample: "line" });
    for (const [index, row] of series.values.entries()) drawValue(row, index);
    if (pie) drawTotal();
    if (radar) drawProfile();
    dimSeries(scene.marks, startMark, series.name, presentation.selectedSeries);

    function drawValue(row: Observation, index: number) {
      const axis = indices.get(row.x)!;
      const colour = radar ? seriesInk : colours.categorical[axis % colours.categorical.length]!;
      const rowIndex = scene.rows.length;
      scene.rows.push([series.name, row.x, row.y]);
      if (pie) {
        const share = mass && row.y !== null ? " · " + number.format((100 * (row.y / max)) / mass) + "%" : "";
        scene.legend.push({ label: formatX(row.x) + share, ink: colour, sample: "fill" });
      }
      if (row.y === null || (!radar && row.y === 0)) return;
      const { start, end, inner, outer, point } = geometry(axis, row.y);
      const sector = { centre, inner, outer, start, end };
      if (radar) {
        vertices.set(axis, point);
      } else {
        scene.marks.push({
          kind: "path",
          d: wedge(centre, inner, outer, start, end),
          fill: colour,
          stroke: paper,
          weight: expression === "Editorial" ? 2 : 1,
        });
        angle = end;
      }
      presentation.targets?.push({
        x: point[0],
        y: point[1],
        row: rowIndex,
        selection: { kind: "point", series: series.name, index },
        ...(!radar && { sector }),
      });
      addNotes(row, series.name, point);
      drawn++;
    }
    function geometry(axis: number, value: number) {
      const start = pie ? angle : axis * angularStep;
      const end = pie ? Math.min(turn, start + (turn * (value / max)) / mass) : (axis + 1) * angularStep;
      const outer = pie ? radius : scaledRadius(value);
      const inner = pie ? radius * hole : 0;
      const middle = (start + end) / 2;
      const point = radar ? at(centre, outer, start) : at(centre, (outer + inner) / 2, middle);
      return { start, end, inner, outer, point };
    }
    function drawTotal() {
      if (hole >= 0.4 && mass && Number.isFinite(mass * max)) {
        const total = formatValue(series.values.reduce((sum, row) => sum + (row.y ?? 0), 0));
        if (total.length * 8 < 1.7 * radius * hole)
          scene.foreground.push(textMark(centre[0], centre[1] + 4, total, ink, 16, "middle"));
      }
    }
    function drawProfile() {
      if (vertices.size === categories.length && vertices.size >= 3) {
        const d = path(
          categories.map((_, i) => vertices.get(i)!),
          true,
        );
        scene.marks.push(
          { kind: "path", d, fill: seriesInk, opacity: 0.09 },
          { kind: "path", d, stroke: seriesInk, weight: 2, dash },
        );
      } else {
        vertices.forEach((p, i) => {
          const next = vertices.get((i + 1) % categories.length);
          if (next && categories.length >= 3)
            scene.marks.push({ ...segment(p, next, seriesInk, 2), dash } as (typeof scene.marks)[number]);
        });
      }
      vertices.forEach(([x, y]) =>
        scene.marks.push({ kind: "point", x, y, radius: 3.3, fill: seriesInk, stroke: paper }),
      );
    }
  }
  function addNotes(row: Observation, series: string, point: Point) {
    for (const note of byCategory.get(row.x) ?? []) {
      if (note.y === row.y && (!note.series || note.series === series))
        annotationAt(scene.foreground, scene.clip, ink, point[0], point[1], note.label);
    }
  }

  return scene;
}
