import { colorFamilies, colorSteps, type ColorFamily } from "@alien6-studio/elea-tokens/palette";
import { type Expression, type Point } from "./model.js";

export interface Ink {
  fieldFill?: boolean;
  stroke?: string;
  fill?: string;
  weight?: number;
  opacity?: number;
  dash?: string;
}
export interface PlotFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}
export type Mark =
  | { kind: "viewport"; frame: PlotFrame; marks: Mark[] }
  | ({ kind: "path"; d: string } & Ink)
  | ({ kind: "rect"; x: number; y: number; width: number; height: number } & Ink)
  | ({ kind: "point"; x: number; y: number; radius: number } & Ink)
  | {
      kind: "text";
      x: number;
      y: number;
      text: string;
      size: number;
      ink: string;
      align?: "middle" | "end";
    };
export interface Scene {
  title: string;
  source: string;
  width: number;
  height: number;
  expression: Expression;
  paper: string;
  ink: string;
  rule: string;
  background: Mark[];
  marks: Mark[];
  foreground: Mark[];
  clip: PlotFrame;
  legend: {
    sample?: "line" | "fill" | "point" | "interval" | "band";
    label: string;
    ink: string;
    dash?: string;
    symbol?: "circle" | "square" | "diamond";
  }[];
  columns: string[];
  rows: (string | number | null)[][];
}
export function path(points: readonly Point[], close = false) {
  return (
    points.map(([x, y], i) => `${i ? "L" : "M"}${coordinate(x)},${coordinate(y)}`).join("") +
    (close && points.length ? "Z" : "")
  );
}
export function coordinate(n: number) {
  if (!Number.isFinite(n)) throw new RangeError("Unrepresentable graphic coordinate");
  return Number(n.toFixed(3));
}
export function segment(a: Point, b: Point, stroke: string, weight = 1): Mark {
  return { kind: "path", d: path([a, b]), stroke, weight };
}
export function textMark(
  x: number,
  y: number,
  text: string,
  ink: string,
  size = 12,
  align?: "middle" | "end",
): Mark {
  return { kind: "text", x, y, text, ink, size, ...(align && { align }) };
}
export function palette(expression: Expression, dark: boolean) {
  const papers = { Editorial: "#fbf6ed", Instrument: "#eaf1ed", Precision: "#fcfcf8" };
  const paper = dark ? "#171e24" : papers[expression];
  const ink = dark ? "#f5f4e8" : "#202d31";
  const rule = dark ? "#647279" : "#adb9b3";
  const families: readonly ColorFamily[] = ["Lagoon", "Coral", "Cobalt", "Amber", "Plum", "Rose"];
  const tone = colorSteps.indexOf(dark ? 300 : 700);
  const categorical = families.map((family) => colorFamilies[family][tone]!.value);
  return { paper, ink, rule, categorical };
}
export const sequential = ["#eef3e4", "#c4dcbd", "#89bfa8", "#519d91", "#247a77", "#15575c", "#103b48"];
export const diverging = ["#86402c", "#c27751", "#e7b78c", "#f2eedf", "#abd3cd", "#569c9c", "#245d70"];
export function colourAt(value: number, min: number, max: number, colours: readonly string[]) {
  const t = max === min ? 0.5 : Math.max(0, Math.min(1, (value - min) / (max - min)));
  return colours[Math.round(t * (colours.length - 1))]!;
}
