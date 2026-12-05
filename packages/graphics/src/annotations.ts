import { label, type Chart, type Annotation, type AxisKind } from "./model.js";
import { segment, textMark, type PlotFrame, type Mark } from "./scene.js";

interface AnnotationFrame {
  clip: PlotFrame;
  ink: string;
  xKind: AxisKind;
  yKind: "linear" | "log";
  X: (x: string | number) => number;
  Y: (y: number) => number;
  categories: ReadonlySet<string | number>;
  sideways?: boolean;
  station?: string;
  lane?: ((name: string) => number) | undefined;
}

function checkAnnotation(a: Annotation, spec: Chart, { xKind, yKind, lane }: AnnotationFrame) {
  label(a.label, "annotation");
  if (a.series !== undefined) label(a.series, "annotation series");
  if (
    !Number.isFinite(a.y) ||
    (spec.kind === "heatmap" && (!lane || !a.series)) ||
    (spec.kind === "histogram" && !lane)
  )
    throw new RangeError("Invalid data annotation");
  if (yKind === "log" && a.y <= 0) throw new RangeError("Invalid annotation y");
  if (
    xKind !== "category" &&
    (typeof a.x !== "number" ||
      !Number.isFinite(a.x) ||
      (xKind === "log" && a.x <= 0) ||
      (xKind === "utc" && Math.abs(a.x) > 8.64e15))
  )
    throw new RangeError("Invalid annotation x");
}

function visibleAnnotation(a: Annotation, spec: Chart, frame: AnnotationFrame) {
  if (a.series !== undefined && !spec.series.some((s) => s.name === a.series)) return false;
  if (frame.station !== undefined && a.series !== undefined && a.series !== frame.station) return false;
  return frame.xKind !== "category" || frame.categories.has(a.x);
}

export function annotate(spec: Chart, out: Mark[], frame: AnnotationFrame) {
  const { clip, ink, X, Y, sideways, lane } = frame;
  const annotations = spec.annotations ?? [];
  if (!Array.isArray(annotations) || annotations.length > 64)
    throw new RangeError("Expected up to 64 annotations");
  for (const a of annotations) {
    checkAnnotation(a, spec, frame);
    if (!visibleAnnotation(a, spec, frame)) continue;
    const cx = sideways ? Y(a.y) : X(a.x);
    let cy = sideways ? X(a.x) : Y(a.y);
    if (spec.kind === "heatmap" && lane && a.series) cy = lane(a.series);
    if (cx >= clip.x && cx <= clip.x + clip.width && cy >= clip.y && cy <= clip.y + clip.height)
      annotationAt(out, clip, ink, cx, cy, a.label);
  }
}

export function annotationAt(out: Mark[], clip: PlotFrame, ink: string, cx: number, cy: number, label: string) {
  const right = clip.x + clip.width;
  const leftward = cx > (clip.x + right) / 2,
    dx = leftward ? -12 : 12,
    dy = cy < clip.y + 22 ? 16 : -14;
  out.push(
    segment([cx, cy], [cx + dx, cy + dy], ink),
    textMark(
      cx + dx,
      cy + dy - 2,
      label.length > Math.floor(clip.width / 16)
        ? label.slice(0, Math.max(4, Math.floor(clip.width / 16) - 1)) + "…"
        : label,
      ink,
      12,
      leftward ? "end" : undefined,
    ),
  );
}
