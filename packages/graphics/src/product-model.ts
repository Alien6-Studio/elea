import type { ReactElement } from "react";
import { isCircularKind } from "./model.js";
import type { Annotation, AxisKind, Chart, ChartKind, Domain, Expression, Observation } from "./model.js";
import type { FigureAttributes } from "./figure-root.js";
import type { GraphicInks } from "./inks.js";
import type { GraphicSelection } from "./chart-presentation.js";

export type Accessor<T, V> =
  | { [K in keyof T]-?: T[K] extends V ? K : never }[keyof T]
  | ((row: T, index: number) => V);
type Quantity<T> = Accessor<T, number | null | undefined>;
export interface ChartSeries<T> {
  /** Stable, unique series name used by the legend and selection events. */
  name: string;
  y: Quantity<T>;
  low?: Quantity<T>;
  high?: Quantity<T>;
}
interface Options<T> extends FigureAttributes {
  /** Hide secondary series controls while retaining the drawing, its key and the exact-value table. */
  compact?: boolean;
  data: readonly T[];
  title: string;
  source?: string;
  x?: Accessor<T, string | number | Date>;
  xLabel?: string;
  unit?: string;
  xScale?: AxisKind;
  yScale?: "linear" | "log";
  xDomain?: Domain;
  yDomain?: Domain;
  expression?: Expression;
  inks?: GraphicInks;
  /** Optional SVG gradient or pattern for area, band, bar and histogram fills. */
  fill?: ReactElement<{ id?: string }>;
  width?: number;
  height?: number;
  annotations?: readonly Annotation[];
  formatX?: (x: number | string) => string;
  formatValue?: (value: number) => string;
  status?: "ready" | "loading" | "error" | "partial";
  message?: string;
  selection?: GraphicSelection | null;
  defaultSelection?: GraphicSelection | null;
  onSelectionChange?: (selection: GraphicSelection | null) => void;
  onActivate?: (target: GraphicSelection) => void;
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  interactive?: boolean;
}
export type ChartProps<T> = Options<T> &
  (
    | { y: Quantity<T>; name?: string; low?: Quantity<T>; high?: Quantity<T>; series?: never }
    | { series: readonly ChartSeries<T>[]; y?: never; name?: never; low?: never; high?: never }
  );
export type BarChartProps<T> = ChartProps<T> & { orientation?: "horizontal" | "vertical" };
export type HistogramProps<T> = ChartProps<T> & { bins?: number };
export type HeatmapProps<T> = ChartProps<T> & { colourCentre?: number; colourScale?: "sequential" | "diverging" };
export type ProductProps<T> = ChartProps<T> & Pick<Chart, "orientation" | "bins" | "colourScale" | "colourCentre" | "innerRadius">;
function read<T, V>(row: T, index: number, accessor: Accessor<T, V>): V {
  return typeof accessor === "function" ? accessor(row, index) : (row[accessor] as V);
}
function inferredScale(kind: ChartKind, inferred: AxisKind): AxisKind {
  if (kind === "heatmap" || kind === "bar" || isCircularKind(kind)) return "category";
  return kind === "histogram" ? "linear" : inferred;
}
export function businessChart<T>(kind: ChartKind, props: ProductProps<T>, fallback: string): Chart {
  const { data, title, source, x, xScale, series, y, low, high, name } = props;
  const definitions = series ?? [
    { name: name ?? title, y, ...(low !== undefined && { low }), ...(high !== undefined && { high }) },
  ];
  let inferred: AxisKind = "linear";
  const coordinates = data.map((record, i) => {
    const value = x === undefined ? i : read(record, i, x);
    if (value instanceof Date) {
      inferred = "utc";
      return value.getTime();
    }
    if (typeof value === "string") inferred = "category";
    return value;
  });
  const samples = definitions.map((definition) => ({
    name: definition.name,
    values: data.map(
      (record, i): Observation => ({
        x: coordinates[i]!,
        y: read(record, i, definition.y) ?? null,
        ...(definition.low !== undefined && { low: read(record, i, definition.low) ?? null }),
        ...(definition.high !== undefined && { high: read(record, i, definition.high) ?? null }),
      }),
    ),
  }));
  return {
    version: 1,
    kind,
    title,
    source: source ?? fallback,
    series: samples,
    xScale: xScale ?? inferredScale(kind, inferred),
    ...chartOptions(props),
  };
}
function chartOptions<T>(props: ProductProps<T>) {
  const {
    xLabel,
    unit,
    yScale,
    xDomain,
    yDomain,
    expression,
    inks,
    height,
    width,
    annotations,
    orientation,
    bins,
    colourScale,
  } = props;
  return {
    ...(xLabel && { xLabel }),
    ...(unit && { unit }),
    ...(yScale && { yScale }),
    ...(xDomain && { xDomain }),
    ...(yDomain && { yDomain }),
    ...(expression && { expression }),
    ...(inks && { inks }),
    ...(height !== undefined && { height }),
    ...(width !== undefined && { width }),
    ...(annotations && { annotations }),
    ...(orientation && { orientation }),
    ...(bins !== undefined && { bins }),
    ...(colourScale && { colourScale }),
    ...(props.colourCentre !== undefined && { colourCentre: props.colourCentre }),
    ...(props.innerRadius !== undefined && { innerRadius: props.innerRadius }),
  };
}
