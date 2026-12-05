import {
  clamp,
  colourValue,
  encodeRGB,
  luminance,
  mapGamut,
  pixel,
  ratio,
  unit,
  type Colour,
  type GamutMap,
} from "./colour.js";
import { compileField, linearPosition, type Field, type Frame, type Gradient, type Point } from "./model.js";
export {
  colourValue,
  encodeRGB,
  fromLinear,
  luminance,
  mapGamut,
  pixel,
  toLinear,
  type Colour,
  type ColourValue,
  type GamutMap,
  type Pixel,
  type Space,
  type Triple,
} from "./colour.js";
export { tileShapes, type Mosaic, type TileShape } from "./mosaic.js";
export { gradientField, withPattern, patternIds, type FieldPattern, type Pattern, type PatternId } from "./pattern.js";
export { textures, type Material, type Texture } from "./material.js";
export { flatField } from "./flat.js";
export { paperAge, type PaperAgeOptions } from "./paper.js";
export { series, type SeriesCopy, type SeriesOptions } from "./series.js";
export {
  compileField,
  type Field,
  type Frame,
  type Gradient,
  type Layer,
  type Mesh,
  type Point,
  type Stop,
} from "./model.js";

export interface Region extends Point, Frame {}
export interface ContrastReport {
  method: "analytic-lower-bound" | "sampled";
  minimum: number;
  threshold: number;
  verdict: "guaranteed" | "below-threshold" | "sampled-pass";
  samples: number;
}

function linearBound(field: Field, frame: Frame, region: Region, ink: number) {
  if (field.material || field.mosaic?.mix) return;
  const layer = field.layers[0];
  if (!layer) return ratio(ink, luminance(mapGamut(pixel(field.ground).rgb, "clip")));
  if (field.layers.length !== 1 || layer.kind !== "linear" || layer.space !== "srgb-linear") return;
  const stops = layer.stops.map((s) => ({ t: s.position, p: pixel(s.color) }));
  if (!stops.every(({ p }) => p.alpha === 1 && p.rgb.every(unit))) return;
  const locate = linearPosition(layer.angle, frame);
  const corners = [region.x, region.x + region.width].flatMap((x) =>
    [region.y, region.y + region.height].map((y) => ({ x, y })),
  );
  const positions = corners.map(({ x, y }) => locate(x, y));
  const low = Math.min(...positions),
    high = Math.max(...positions);
  const sample = compileField(field, frame);
  let minimum = Math.min(...corners.map(({ x, y }) => ratio(ink, luminance(sample(x, y).rgb))));
  // Every parameter between these projections is reached in the rectangle.
  // Treat each continuous segment separately so no colour is invented across a jump.
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1]!,
      b = stops[i]!;
    const start = Math.max(low, a.t),
      end = Math.min(high, b.t);
    if (start >= end) continue;
    const left = luminance(a.p.rgb),
      right = luminance(b.p.rgb);
    const at = (t: number) => left + (right - left) * ((t - a.t) / (b.t - a.t));
    const first = at(start),
      last = at(end);
    const nearest = Math.min(Math.max(first, last), Math.max(Math.min(first, last), ink));
    minimum = Math.min(minimum, ratio(ink, nearest));
  }
  return minimum;
}

export function qualifyRegion(
  field: Field,
  frame: Frame,
  region: Region,
  foreground: Colour,
  threshold = 4.5,
  steps = 33,
  gamut: GamutMap = "clip",
): ContrastReport {
  const sample = compileField(field, frame);
  if (
    ![region.x, region.y, region.x + region.width, region.y + region.height].every(unit) ||
    region.width <= 0 ||
    region.height <= 0
  ) {
    throw new RangeError("Declare a positive region inside the frame");
  }
  if (!Number.isInteger(steps) || steps < 2 || steps > 513 || !(threshold >= 1 && threshold <= 21))
    throw new RangeError("Invalid contrast settings");
  const foregroundPixel = pixel(foreground);
  if (foregroundPixel.alpha !== 1) throw new RangeError("Contrast uses an opaque foreground");
  const ink = luminance(mapGamut(foregroundPixel.rgb, gamut));
  const bound = gamut === "clip" ? linearBound(field, frame, region, ink) : undefined;
  if (bound !== undefined) {
    return {
      method: "analytic-lower-bound",
      minimum: bound,
      threshold,
      samples: 0,
      verdict: bound >= threshold ? "guaranteed" : "below-threshold",
    };
  }
  let minimum = Infinity;
  for (let row = 0; row < steps; row++) {
    for (let col = 0; col < steps; col++) {
      const x = clamp(region.x + (region.width * col) / (steps - 1));
      const y = clamp(region.y + (region.height * row) / (steps - 1));
      minimum = Math.min(minimum, ratio(ink, luminance(mapGamut(sample(x, y).rgb, gamut))));
    }
  }
  return {
    method: "sampled",
    minimum,
    threshold,
    samples: steps * steps,
    verdict: minimum >= threshold ? "sampled-pass" : "below-threshold",
  };
}

/** RGBA8 sRGB reference raster. Samples pixel centres; the optional ordered dither is phase-locked to the image. */
export function rasterize(field: Field, frame: Frame, gamut: GamutMap = "clip", dither = false) {
  if (
    ![frame.width, frame.height].every((n) => Number.isSafeInteger(n) && n > 0) ||
    frame.width * frame.height > 16777216
  ) {
    throw new RangeError("Use integer pixel dimensions up to 16 megapixels");
  }
  const sample = compileField(field, frame);
  const data = new Uint8ClampedArray(frame.width * frame.height * 4);
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < frame.height; y++) {
    for (let x = 0; x < frame.width; x++) {
      const rgb = encodeRGB(mapGamut(sample((x + 0.5) / frame.width, (y + 0.5) / frame.height).rgb, gamut));
      const noise = dither ? (bayer[(y % 4) * 4 + (x % 4)]! + 0.5) / 16 - 0.5 : 0;
      const i = (y * frame.width + x) * 4;
      for (const [channel, value] of rgb.entries()) data[i + channel] = Math.round(value * 255 + noise);
      data[i + 3] = 255;
    }
  }
  return data;
}

function cssColour(input: Colour) {
  const { colorSpace, components, alpha = 1 } = colourValue(input);
  const channels = components.join(" ");
  if (colorSpace === "oklab" || colorSpace === "oklch") return `${colorSpace}(${channels} / ${alpha})`;
  return `color(${colorSpace} ${channels} / ${alpha})`;
}
function cssRamp(g: Gradient) {
  const stops = g.stops.map((s) => `${cssColour(s.color)} ${s.position * 100}%`).join(", ");
  if (g.kind === "linear") return `linear-gradient(${g.angle}deg in ${g.space}, ${stops})`;
  const centre = `${g.centre.x * 100}% ${g.centre.y * 100}%`;
  if (g.kind === "conic") return `conic-gradient(from ${g.angle}deg at ${centre} in ${g.space}, ${stops})`;
  return `radial-gradient(ellipse ${g.radii.x * 100}% ${g.radii.y * 100}% at ${centre} in ${g.space}, ${stops})`;
}
/** Native CSS background shorthand. The browser controls its own compositing and gamut mapping. */
export function cssBackground(field: Field): string | null {
  compileField(field, { width: 1, height: 1 });
  if (field.material || field.mosaic?.mix) return null;
  const native: string[] = [];
  for (const layer of field.layers) {
    if (layer.kind === "mesh") return null;
    native.unshift(cssRamp(layer));
  }
  return [...native, cssColour(field.ground)].join(", ");
}

/** Standard colour and ramp tokens plus a namespaced reconstruction recipe at group level. */
export function toDTCG(field: Field) {
  compileField(field, { width: 1, height: 1 });
  const tokens: Record<string, unknown> = {
    ground: { $type: "color", $value: colourValue(field.ground) },
    $extensions: { "com.alien6.elea.chromatic-fields": { version: 1, field: structuredClone(field) } },
  };
  field.layers.forEach((layer, i) => {
    if (layer.kind === "mesh") {
      const vertices: Record<string, unknown> = {};
      layer.rows.forEach((row, y) =>
        row.forEach((color, x) => {
          vertices[`vertex-${x + 1}-${y + 1}`] = { $type: "color", $value: colourValue(color) };
        }),
      );
      tokens["mesh-" + (i + 1)] = vertices;
    } else {
      tokens["ramp-" + (i + 1)] = {
        $type: "gradient",
        $value: layer.stops.map((s) => ({ position: s.position, color: colourValue(s.color) })),
      };
    }
  });
  return { field: tokens };
}
