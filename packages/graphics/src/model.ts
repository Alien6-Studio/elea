export const cartesianKinds = ["line", "area", "bar", "scatter", "histogram", "heatmap", "interval", "band"] as const;
export const circularKinds = ["pie", "radar", "polar-area"] as const;
export type CircularKind = (typeof circularKinds)[number];
export const chartKinds = [...cartesianKinds, ...circularKinds] as const;
export const isCircularKind = (kind: string): kind is CircularKind => (circularKinds as readonly string[]).includes(kind);
export const constructionKinds = ["orbital", "harmonic", "contour", "vector"] as const;
export const expressions = ["Precision", "Editorial", "Instrument"] as const;
export type ChartKind = (typeof chartKinds)[number];
export type ConstructionKind = (typeof constructionKinds)[number];
export type Expression = (typeof expressions)[number];
export type AxisKind = "linear" | "utc" | "log" | "category";
export type Domain = readonly [number, number];
export type Point = readonly [number, number];
export interface Observation {
  x: number | string;
  y: number | null;
  low?: number | null;
  high?: number | null;
}
export interface Series {
  name: string;
  values: readonly Observation[];
}
export interface Frame {
  version: 1;
  inks?: import("./inks.js").GraphicInks;
  title: string;
  source: string;
  expression?: Expression;
  width?: number;
  height?: number;
  appearance?: "light" | "dark";
}
export interface Annotation {
  series?: string;
  x: number | string;
  y: number;
  label: string;
}
export interface Chart extends Frame {
  kind: ChartKind;
  series: readonly Series[];
  xScale?: AxisKind;
  yScale?: "linear" | "log";
  xDomain?: Domain;
  yDomain?: Domain;
  xLabel?: string;
  unit?: string;
  /** Pie hole as a fraction of the outer radius (0–0.9). */
  innerRadius?: number;
  orientation?: "vertical" | "horizontal";
  bandLayout?: "overlay" | "strips";
  bins?: number;
  colourScale?: "sequential" | "diverging";
  /** Reference value at the middle stop of a diverging heatmap. */
  colourCentre?: number;
  annotations?: readonly Annotation[];
}
export interface Construction extends Frame {
  kind: ConstructionKind;
  frequency?: number;
  count?: number;
  phase?: number;
  rotation?: number;
  gradient?: string;
  pattern?: import("@alien6-studio/elea-tokens/fields").PatternId;
}
export type Graphic = Chart | Construction;
export function isChart(spec: Graphic): spec is Chart {
  return (chartKinds as readonly string[]).includes(spec.kind);
}
export function bounded(value: number, min: number, max: number, name: string, integer = false) {
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value)))
    throw new RangeError(`${name} must be ${integer ? "an integer " : ""}between ${min} and ${max}`);
  return value;
}
export function oneOf<T extends string>(value: T, options: readonly T[], name: string): T {
  if (!options.includes(value)) throw new RangeError(`Unknown ${name}`);
  return value;
}
export function label(value: unknown, name: string): asserts value is string {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.length > 2000 ||
    Array.from(value).some((c) => c < " " && !"\t\r\n".includes(c))
  )
    throw new TypeError(`Invalid ${name}`);
}
export function dimensions(spec: Graphic) {
  if (spec?.version !== 1) throw new RangeError("Expected graphic version 1");
  label(spec.title, "title");
  label(spec.source, "source");
  const width = bounded(spec.width ?? 760, 280, 4096, "width");
  const height = bounded(spec.height ?? 360, 200, 4096, "height");
  const expression = oneOf(spec.expression ?? "Precision", expressions, "expression");
  const appearance = oneOf(spec.appearance ?? "light", ["light", "dark"], "appearance");
  return { width, height, expression, appearance };
}
