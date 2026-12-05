import { solidChartPalette, type inlineConstructionPalette } from "./inks.js";
import { contours } from "d3-contour";
import {
  compileField,
  encodeRGB,
  luminance,
  mapGamut,
  withPattern,
  patternIds,
} from "@alien6-studio/elea-tokens/fields";
import { getComposition } from "@alien6-studio/elea-tokens/fields/collection";
import { bounded, constructionKinds, dimensions, oneOf, type Construction, type Point } from "./model.js";
import { polar, transform } from "./math.js";
import { palette, path, textMark, type Scene } from "./scene.js";

export function constructionScene(spec: Construction, inlinePalette?: typeof inlineConstructionPalette): Scene {
  const { width, height, expression, appearance } = dimensions(spec);
  oneOf(spec.kind, constructionKinds, "construction");
  const count = bounded(spec.count ?? 18, 2, 64, "count", true);
  const freq = bounded(spec.frequency ?? 3, 1, 12, "frequency", true);
  const phase = (bounded(spec.phase ?? 0, -360, 360, "phase") * Math.PI) / 180;
  const angle = (bounded(spec.rotation ?? 0, -360, 360, "rotation") * Math.PI) / 180;
  const { ink, rule, categorical } =
    spec.inks === undefined
      ? (inlinePalette ?? palette(expression, appearance === "dark"))
      : solidChartPalette(spec.inks);
  const clip = { x: 14, y: 12, width: width - 28, height: height - 50 };
  const scene: Scene = {
    title: spec.title,
    source: spec.source,
    width,
    height,
    expression,
    paper: "none",
    ink,
    rule,
    clip,
    background: [],
    marks: [],
    foreground: [],
    legend: [],
    columns: ["Parameter", "Value"],
    rows: [
      ["Family", spec.kind],
      ["Count", count],
      ["Frequency", freq],
      ["Phase (°)", spec.phase ?? 0],
      ["Rotation (°)", spec.rotation ?? 0],
      ["Colour field", spec.gradient ?? (spec.inks || inlinePalette ? "Theme inks" : "Series inks")],
      ["Screen", spec.pattern ?? "None"],
    ],
  };
  const plate = spec.gradient === undefined ? undefined : getComposition(spec.gradient);
  if (spec.gradient !== undefined && !plate) throw new RangeError("Unknown R06 gradient");
  if (spec.pattern) oneOf(spec.pattern, patternIds, "R06 screen");
  const screenOnTheme = !plate && spec.pattern && (inlinePalette || spec.inks);
  const field =
    plate || spec.pattern
      ? compileField(
          withPattern(
            plate?.gradient ?? { ground: screenOnTheme ? "#ffffff" : categorical[0]!, layers: [] },
            spec.pattern,
          ),
          {
            width,
            height,
          },
        )
      : null;
  const strokeAt = (u: number, v: number, member: number) => {
    const stroke = categorical[Math.min(categorical.length - 1, Math.floor(member * categorical.length))]!;
    if (!field) return { stroke };
    const sample = field(u, v).rgb;
    if (screenOnTheme) return { stroke, opacity: Math.max(0, Math.min(1, luminance(sample))) };
    const rgb = encodeRGB(mapGamut(sample, "clip"));
    return { stroke: "rgb(" + rgb.map((n) => Math.round(n * 255)).join(",") + ")" };
  };
  const centre: Point = [width / 2, clip.y + clip.height / 2];
  const draw = (pts: Point[], t: number, closed = false) => {
    if (spec.pattern) {
      // Preserve the R06 ink at spatial sample sites on the stroke.
      for (let i = 1; i < pts.length; i++) {
        const [x, y] = pts[i]!;
        const u = Math.min(1, Math.max(0, x / width)),
          v = Math.min(1, Math.max(0, y / height));
        scene.marks.push({ kind: "path", d: path([pts[i - 1]!, pts[i]!]), ...strokeAt(u, v, t), weight: 1.55 });
      }
    } else
      scene.marks.push({
        kind: "path",
        d: path(pts, closed),
        ...strokeAt(0.5, t, t),
        weight: expression === "Editorial" ? 1.8 : 1.25,
      });
  };
  if (spec.kind === "contour") drawContours();
  else if (spec.kind === "vector") drawVectors();
  else drawTrajectories();
  scene.foreground.push(
    textMark(
      clip.x,
      height - 13,
      `n = ${count}     f = ${freq}     φ = ${spec.phase ?? 0}°     θ = ${spec.rotation ?? 0}°`,
      ink,
      12,
    ),
  );
  return scene;

  function drawTrajectories() {
    const radius = Math.min(clip.width * 0.46, clip.height * 0.48);
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1),
        pts: Point[] = [];
      for (let j = 0; j <= 240; j++) {
        const a = (2 * Math.PI * j) / 240;
        const p: Point =
          spec.kind === "orbital"
            ? [radius * (0.62 + 0.38 * t) * Math.cos(a), radius * (0.18 + 0.18 * t) * Math.sin(a)]
            : polar([0, 0], radius * (0.32 + 0.35 * t + 0.26 * Math.cos(freq * a + phase + t * 2)), a);
        const turn = spec.kind === "orbital" ? angle + phase + t * Math.PI * (0.5 + freq / 4) : angle;
        pts.push(transform(p, centre, [1, 1], turn));
      }
      draw(pts, t, true);
    }
  }
  function drawContours() {
    const nx = 96,
      ny = 64;
    const values = Array.from({ length: nx * ny }, (_, i) => {
      const x = ((i % nx) - nx / 2) / ny,
        y = (Math.floor(i / nx) - ny / 2) / ny;
      return (
        Math.sin(freq * x * 2 + phase) + Math.cos(freq * y * 2 - phase / 2) + 0.66 * Math.sin(freq * (x + y) * 2)
      );
    });
    const levels = Array.from({ length: count }, (_, i) => -2.5 + (5 * (i + 0.5)) / count);
    const unit = Math.max(clip.width / nx, clip.height / ny) * 1.5;
    for (const [i, level] of contours().size([nx, ny]).thresholds(levels)(values).entries()) {
      for (const polygon of level.coordinates)
        for (const ring of polygon) {
          const pts = ring.map((p) => transform([p[0]! - nx / 2, p[1]! - ny / 2], centre, [unit, unit], angle));
          draw(pts, i / (count - 1), true);
        }
    }
  }
  function drawVectors() {
    const step = Math.min(clip.width, clip.height) / count;
    const columns = Math.min(160, Math.max(2, Math.floor(clip.width / step)));
    for (let j = 0; j < count; j++)
      for (let i = 0; i < columns; i++) {
        const u = (i + 0.5) / columns,
          v = (j + 0.5) / count;
        const vx = Math.sin(freq * Math.PI * v + phase),
          vy = Math.cos(freq * Math.PI * u - phase);
        const at: Point = [clip.x + u * clip.width, clip.y + v * clip.height];
        const tip = transform([vx, vy], at, [step * 0.33, step * 0.33], angle);
        const heading = Math.atan2(tip[1] - at[1], tip[0] - at[0]);
        const head = Math.hypot(tip[0] - at[0], tip[1] - at[1]) * 0.35;
        const d =
          path([at, tip]) + path([polar(tip, head, heading + 2.55), tip, polar(tip, head, heading - 2.55)]);
        scene.marks.push({ kind: "path", d, ...strokeAt(u, v, u), weight: 1.3 });
      }
  }
}
