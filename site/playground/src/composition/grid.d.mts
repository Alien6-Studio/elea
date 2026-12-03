export function columnGrid(width: number, columns: number, margin: number, gutter: number): { track: number; inner: number; starts: number[] };
export function spanWidth(track: number, gutter: number, span: number): number;
export function frameForSpan(measure: number, span: number, columns: number, margin: number, gutter: number): number;
export function rowGrid(top: number, step: number, rowsPerModule: number, count: number): { modules: { start: number; end: number }[]; baseline: number[] };
