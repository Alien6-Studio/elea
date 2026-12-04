import { mosaicCoordinates, type Mosaic } from "./mosaic.js";
import { engraving, type Material } from "./material.js";
import {
  clamp,
  degrees,
  fromLinear,
  isSpace,
  pixel,
  toLinear,
  unit,
  type Colour,
  type Pixel,
  type Space,
  type Triple,
} from "./colour.js";

export interface Point {
  x: number;
  y: number;
}
export interface Frame {
  width: number;
  height: number;
}
export interface Stop {
  position: number;
  color: Colour;
}
interface Ramp {
  space: Space;
  stops: readonly Stop[];
}
export type Gradient = Ramp &
  (
    | { kind: "linear"; angle: number }
    | { kind: "radial"; centre: Point; radii: Point }
    | { kind: "conic"; centre: Point; angle: number }
  );
export interface Mesh {
  kind: "mesh";
  rows: readonly (readonly Colour[])[];
}
export type Layer = Gradient | Mesh;
/** Paint layers in array order, starting at the opaque ground. */
export interface Field {
  ground: Colour;
  layers: readonly Layer[];
  material?: Material;
  mosaic?: Mosaic | undefined;
}
type Channel = 0 | 1 | 2;
type Sampler = (x: number, y: number) => Pixel;

function blend(a: Pixel, b: Pixel, t: number, polar = false): Pixel {
  const alpha = a.alpha + t * (b.alpha - a.alpha);
  const weight = alpha ? (t * b.alpha) / alpha : 0;
  const mix = (i: Channel) => a.rgb[i] + weight * (b.rgb[i] - a.rgb[i]);
  if (!polar) return { rgb: [mix(0), mix(1), mix(2)], alpha };
  // An achromatic endpoint borrows its neighbour's hue. Hue takes the shorter arc.
  const h0 = a.rgb[1] < 0.000004 ? b.rgb[2] : a.rgb[2];
  const h1 = b.rgb[1] < 0.000004 ? h0 : b.rgb[2];
  let arc = h1 - h0;
  if (arc > 180) arc -= 360;
  if (arc < -180) arc += 360;
  return { rgb: [mix(0), mix(1), degrees(h0 + t * arc)], alpha };
}

export function linearPosition(angle: number, frame: Frame) {
  const theta = (degrees(angle) * Math.PI) / 180;
  const dx = Math.sin(theta) * frame.width,
    dy = -Math.cos(theta) * frame.height;
  const extent = Math.abs(dx) + Math.abs(dy);
  return (x: number, y: number) => 0.5 + ((x - 0.5) * dx + (y - 0.5) * dy) / extent;
}
function parameter(layer: Gradient, frame: Frame) {
  if (layer.kind !== "radial" && !Number.isFinite(layer.angle)) throw new RangeError("Expected a finite angle");
  if (layer.kind === "linear") return linearPosition(layer.angle, frame);
  const { x: cx, y: cy } = layer.centre;
  if (![cx, cy].every(Number.isFinite)) throw new RangeError("Expected a finite centre");
  if (layer.kind === "conic") {
    return (x: number, y: number) =>
      degrees((Math.atan2((x - cx) * frame.width, (cy - y) * frame.height) * 180) / Math.PI - layer.angle) / 360;
  }
  const { x: rx, y: ry } = layer.radii;
  if (![rx, ry].every((r) => Number.isFinite(r) && r > 0)) throw new RangeError("Radii must be finite and positive");
  return (x: number, y: number) => Math.hypot((x - cx) / rx, (y - cy) / ry);
}
function ramp(layer: Gradient, frame: Frame): Sampler {
  if (!isSpace(layer.space) || layer.stops.length < 2) throw new RangeError("Choose a space and at least two stops");
  const stops = layer.stops.map(({ position, color }, i) => {
    if (!unit(position) || (i > 0 && position < layer.stops[i - 1]!.position))
      throw new RangeError("Stops must increase within [0,1]");
    const p = pixel(color);
    return { position, sample: { rgb: fromLinear(layer.space, p.rgb), alpha: p.alpha } };
  });
  const locate = parameter(layer, frame);
  return (x, y) => {
    const t = locate(x, y);
    const right = stops.findIndex((s) => s.position > t);
    const left = stops[right === -1 ? stops.length - 1 : Math.max(0, right - 1)]!;
    const sample =
      right > 0
        ? blend(
            left.sample,
            stops[right]!.sample,
            (t - left.position) / (stops[right]!.position - left.position),
            layer.space === "oklch",
          )
        : left.sample;
    return { rgb: toLinear(layer.space, sample.rgb), alpha: sample.alpha };
  };
}
function mesh(layer: Mesh): Sampler {
  const width = layer.rows[0]?.length ?? 0;
  if (width < 2 || layer.rows.length < 2 || layer.rows.some((row) => row.length !== width))
    throw new RangeError("Expected a rectangular mesh of at least 2 × 2 vertices");
  const vertices = layer.rows.map((row) => row.map(pixel));
  return (x, y) => {
    const u = clamp(x) * (width - 1),
      v = clamp(y) * (vertices.length - 1);
    const i = Math.min(Math.floor(u), width - 2),
      j = Math.min(Math.floor(v), vertices.length - 2);
    const across = (row: Pixel[]) => blend(row[i]!, row[i + 1]!, u - i);
    return blend(across(vertices[j]!), across(vertices[j + 1]!), v - j);
  };
}
export function compileField(field: Field, frame: Frame): Sampler {
  if (![frame.width, frame.height].every((n) => Number.isFinite(n) && n > 0 && n <= 1e6))
    throw new RangeError("Invalid frame extent");
  const base = pixel(field.ground);
  if (base.alpha !== 1) throw new RangeError("Declare an opaque ground");
  const layers = field.layers.map((layer) => (layer.kind === "mesh" ? mesh(layer) : ramp(layer, frame)));
  const tile = field.mosaic && mosaicCoordinates(field.mosaic, frame);
  const density = field.material && engraving(field.material, frame);
  const ink = pixel(field.material?.ink ?? "#000000");
  if (ink.alpha !== 1) throw new RangeError("Print ink must be opaque");
  return (x, y) => {
    if (!unit(x) || !unit(y)) throw new RangeError("Sample points use normalized frame coordinates");
    const location = tile?.(x, y);
    let rgb = base.rgb;
    for (const sample of layers) {
      const top = sample(location?.x ?? x, location?.y ?? y);
      const over = (i: Channel) => rgb[i] + top.alpha * (top.rgb[i] - rgb[i]);
      rgb = [over(0), over(1), over(2)] satisfies Triple;
    }
    if (density) {
      const k = density(x, y);
      const channel = (i: Channel) => rgb[i] * k + ink.rgb[i] * (1 - k);
      rgb = [channel(0), channel(1), channel(2)];
    }
    return { rgb, alpha: 1 };
  };
}
