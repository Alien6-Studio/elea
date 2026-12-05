import type { Mark } from "./scene.js";
export type GraphicSelection =
  | { kind: "series"; series: string }
  | { kind: "point"; series: string; index: number }
  | { kind: "bin"; series: string; from: number; to: number };

export interface ChartTarget {
  selection: Exclude<GraphicSelection, { kind: "series" }>;
  sector?: { centre: readonly [number, number]; inner: number; outer: number; start: number; end: number };
  row: number;
  x: number;
  y: number;
}

/** Optional presentation metadata collected during the same projection as the drawing. */
export interface ChartPresentation {
  targets?: ChartTarget[];
  fill?: boolean;
  annotateCells?: boolean;
  selectedSeries?: string | undefined;
  seriesIndex?: (name: string) => number;
  formatX?: ((value: number | string) => string) | undefined;
  formatValue?: ((value: number) => string) | undefined;
  labels?: Record<
    | "series"
    | "coordinate"
    | "value"
    | "lower"
    | "upper"
    | "from"
    | "to"
    | "count"
    | "empty"
    | "missing"
    | "observations",
    string
  >;
}

export function dimSeries(marks: Mark[], start: number, name: string, selected: string | undefined) {
  if (!selected || name === selected) return;
  for (let i = start; i < marks.length; i++) {
    const mark = marks[i]!;
    if (mark.kind !== "text" && mark.kind !== "viewport") mark.opacity = (mark.opacity ?? 1) * 0.45;
  }
}
