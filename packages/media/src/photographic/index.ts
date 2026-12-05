import { isValidOutputSize } from "../crop.js";
import { parseRecipe, type Knot, type Operation, type PhotoRecipe } from "./recipe.js";
export * from "./recipe.js";

/** Unassociated RGBA8 in display-referred sRGB, at the final oriented/cropped output dimensions. */
export interface PhotoRaster {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const linear = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const encoded = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
// Dense tables keep the transfer functions out of the inner loop. Linear interpolation is part of v1.
const steps = 4096;
function table(fn: (x: number) => number) {
  return Float64Array.from({ length: steps + 1 }, (_, i) => fn(i / steps));
}
function lookup(t: Float64Array, v: number) {
  const x = clamp(v) * steps,
    i = Math.floor(x);
  return lerp(t[i]!, t[Math.min(steps, i + 1)]!, x - i);
}
const decode = table(linear),
  encode = table(encoded);
const Y = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
function sourceSize(input: PhotoRaster) {
  if (
    !isValidOutputSize(input) ||
    !(input.data instanceof Uint8ClampedArray) ||
    input.data.length !== input.width * input.height * 4
  )
    throw new RangeError("Expected bounded RGBA8 pixels for the declared dimensions");
}
function noise(index: number, seed: number) {
  let n = Math.imul(index ^ seed, 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 0x100000000 - 0.5;
}
function curve(points: readonly Knot[]) {
  let segment = 1;
  return table((x) => {
    while (segment < points.length - 1 && x > points[segment]![0]) segment++;
    const [a, b] = [points[segment - 1]!, points[segment]!];
    return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
  });
}

// A separable normalized box blur with replicated borders. Cost is linear in pixel count.
function blurLine(
  input: Float32Array,
  output: Float32Array,
  start: number,
  length: number,
  stride: number,
  radius: number,
) {
  const at = (x: number) => input[start + Math.max(0, Math.min(length - 1, x)) * stride]!;
  let sum = 0;
  for (let x = -radius; x <= radius; x++) sum += at(x);
  for (let x = 0; x < length; x++) {
    output[start + x * stride] = sum / (2 * radius + 1);
    sum += at(x + radius + 1) - at(x - radius);
  }
}
function highlightSpread(rgb: Float32Array, source: PhotoRaster, threshold: number, scale: number) {
  const { width, height, data } = source;
  const radius = Math.max(1, Math.round(Math.min(width, height) * scale));
  const light = new Float32Array(width * height),
    scratch = new Float32Array(light.length);
  for (let p = 0; p < light.length; p++) {
    const k = p * 3;
    const y = Y(lookup(decode, rgb[k]!), lookup(decode, rgb[k + 1]!), lookup(decode, rgb[k + 2]!));
    light[p] = (clamp((y - threshold) / (1 - threshold)) * data[p * 4 + 3]!) / 255;
  }
  for (let y = 0; y < height; y++) blurLine(light, scratch, y * width, width, 1, radius);
  for (let x = 0; x < width; x++) blurLine(scratch, light, x, height, width, radius);
  return light;
}

type Transform = (r: number, g: number, b: number, p: number, out: Float64Array, weight: number) => void;
function lutTransform(op: Extract<Operation, { kind: "lut" }>): Transform {
  const n = op.size;
  return (r, g, b, _, out) => {
    const x = r * (n - 1),
      y = g * (n - 1),
      z = b * (n - 1);
    const i = Math.min(n - 2, Math.floor(x)),
      j = Math.min(n - 2, Math.floor(y)),
      k = Math.min(n - 2, Math.floor(z));
    const at = (dx: number, dy: number, dz: number, c: number) =>
      op.values[3 * (i + dx + n * (j + dy + n * (k + dz))) + c]!;
    for (let c = 0; c < 3; c++) {
      const row = (dy: number, dz: number) => lerp(at(0, dy, dz, c), at(1, dy, dz, c), x - i);
      out[c] = lerp(lerp(row(0, 0), row(1, 0), y - j), lerp(row(0, 1), row(1, 1), y - j), z - k);
    }
  };
}
/** Inverse radial mapping inscribed in the source frame. Keep the image silhouette;
 * interpolate the incoming colours in linear light using their original coverage. */
function wideAngle(amount: number, rgb: Float32Array, source: PhotoRaster): Transform {
  const { width, height, data } = source;
  const cx = (width - 1) / 2, cy = (height - 1) / 2;
  const radiusSquared = cx * cx + cy * cy || 1;
  const input = rgb.slice();
  return (r, g, b, p, out, weight) => {
    const dx = p % width - cx, dy = Math.floor(p / width) - cy;
    const gain = 1 - 0.48 * amount * weight * (1 - (dx * dx + dy * dy) / radiusSquared);
    const x = cx + gain * dx, y = cy + gain * dy;
    const left = Math.floor(x), top = Math.floor(y);
    out.fill(0);
    let coverage = 0;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const n = Math.min(top + j, height - 1) * width + Math.min(left + i, width - 1);
      const weight = (i ? x - left : 1 - (x - left)) * (j ? y - top : 1 - (y - top)) * data[4 * n + 3]!;
      coverage += weight;
      for (let c = 0; c < 3; c++) out[c] = out[c]! + weight * lookup(decode, input[3 * n + c]!);
    }
    if (!coverage) { out.set([r, g, b]); return; }
    for (let c = 0; c < 3; c++) out[c] = lookup(encode, out[c]! / coverage);
  };
}
/** Encoded-sRGB grey of a pixel, the scale on which `histogram`, masks and cuts are read. */
const grey = (r: number, g: number, b: number) =>
  lookup(encode, Y(lookup(decode, r), lookup(decode, g), lookup(decode, b)));

function posterize(op: Extract<Operation, { kind: "posterize" }>): Transform {
  return (r, g, b, _, out) => {
    const y = grey(r, g, b);
    const band = op.cuts.findIndex((cut) => y < cut);
    out.set(op.inks[band < 0 ? op.cuts.length : band]!);
  };
}
/** Euclidean spot function: 1 at a cell centre, 0 at its corners, so a dot grows, joins its
 * neighbours at half coverage, then leaves white corners. Coverage is antialiased over one pixel. */
function halftone(op: Extract<Operation, { kind: "halftone" }>, source: PhotoRaster): Transform {
  const { width, height } = source;
  const cell = op.pitch * Math.min(width, height);
  const theta = (op.angle * Math.PI) / 180;
  const cos = Math.cos(theta), sin = Math.sin(theta);
  const aa = Math.PI / (2 * cell);
  return (r, g, b, p, out) => {
    const darkness = 1 - grey(r, g, b);
    let ink: number | undefined;
    if (darkness < 1 / 512) ink = 0;
    else if (darkness > 1 - 1 / 512) ink = 1;
    if (ink === undefined) {
      const x = (p % width) + 0.5, y = Math.floor(p / width) + 0.5;
      const u = (x * cos + y * sin) / cell, v = (y * cos - x * sin) / cell;
      const spot = 0.5 + (Math.cos(2 * Math.PI * u) + Math.cos(2 * Math.PI * v)) / 4;
      ink = clamp(0.5 + (spot - (1 - darkness)) / aa);
    }
    for (let c = 0; c < 3; c++) out[c] = lerp(op.paper[c]!, op.ink[c]!, ink);
  };
}
function registration(op: Extract<Operation, { kind: "registration" }>, rgb: Float32Array, source: PhotoRaster): Transform {
  const { width, height, data } = source;
  const short = Math.min(width, height);
  const dx = Math.round(op.offset[0] * short), dy = Math.round(op.offset[1] * short);
  const input = rgb.slice();
  return (r, g, b, p, out) => {
    if (grey(r, g, b) < op.key) { out.set(op.ink); return; }
    const x = (p % width) - dx, y = Math.floor(p / width) - dy;
    const n = y * width + x;
    const inside = x >= 0 && x < width && y >= 0 && y < height && data[4 * n + 3]!;
    const i = 3 * n;
    if (!inside || grey(input[i]!, input[i + 1]!, input[i + 2]!) < op.key) out.set(op.paper);
    else out.set([input[i]!, input[i + 1]!, input[i + 2]!]);
  };
}
function transform(op: Operation, rgb: Float32Array, source: PhotoRaster): Transform {
  switch (op.kind) {
    case "curve": {
      const t = curve(op.points);
      return (r, g, b, _, o) => {
        o[0] = lookup(t, r);
        o[1] = lookup(t, g);
        o[2] = lookup(t, b);
      };
    }
    case "brightness":
      return (r, g, b, _, o) => {
        o[0] = r * op.factor;
        o[1] = g * op.factor;
        o[2] = b * op.factor;
      };
    case "tone":
      return (r, g, b, _, o) => {
        const grey = lookup(encode, Y(lookup(decode, r), lookup(decode, g), lookup(decode, b)));
        for (let c = 0; c < 3; c++) o[c] = lerp(op.shadows[c]!, op.highlights[c]!, grey);
      };
    case "grade":
      return (r, g, b, _, o) => {
        o[0] = lookup(decode, r) * op.gain[0];
        o[1] = lookup(decode, g) * op.gain[1];
        o[2] = lookup(decode, b) * op.gain[2];
        const y = Y(o[0], o[1], o[2]);
        for (let c = 0; c < 3; c++) o[c] = lookup(encode, lerp(y, o[c]!, op.saturation));
      };
    case "grain":
      return (r, g, b, p, o) => {
        const delta = noise(p, op.seed) * op.amount;
        o[0] = r + delta;
        o[1] = g + delta;
        o[2] = b + delta;
      };
    case "vignette":
      return (r, g, b, p, o) => {
        const x = 2 * (((p % source.width) + 0.5) / source.width) - 1;
        const y = 2 * ((Math.floor(p / source.width) + 0.5) / source.height) - 1;
        const gain = 1 - (op.amount * (x * x + y * y)) / 2;
        o[0] = lookup(encode, lookup(decode, r) * gain);
        o[1] = lookup(encode, lookup(decode, g) * gain);
        o[2] = lookup(encode, lookup(decode, b) * gain);
      };
    case "halation": {
      const spread = highlightSpread(rgb, source, op.threshold, op.radius);
      return (r, g, b, p, o) => {
        const light = spread[p]! * op.amount;
        o[0] = lookup(encode, lookup(decode, r) + light);
        o[1] = lookup(encode, lookup(decode, g) + light * 0.19);
        o[2] = lookup(encode, lookup(decode, b) + light * 0.035);
      };
    }
    case "wide-angle":
      return wideAngle(op.amount, rgb, source);
    case "posterize":
      return posterize(op);
    case "halftone":
      return halftone(op, source);
    case "registration":
      return registration(op, rgb, source);
    case "lut":
      return lutTransform(op);
  }
}
function applyOperation(op: Operation, rgb: Float32Array, source: PhotoRaster, strength: number) {
  const pixels = source.width * source.height;
  const out = new Float64Array(3);
  const apply = transform(op, rgb, source);
  for (let p = 0; p < pixels; p++) {
    if (!source.data[4 * p + 3]) continue;
    const i = 3 * p,
      a = rgb[i]!,
      b = rgb[i + 1]!,
      c = rgb[i + 2]!;
    const mask = op.mask
      ? clamp((Y(lookup(decode, a), lookup(decode, b), lookup(decode, c)) - op.mask[0]) / (op.mask[1] - op.mask[0]))
      : 1;
    const weight = mask * strength;
    if (!weight) continue;
    apply(a, b, c, p, out, weight);
    const mix = op.kind === "wide-angle" ? 1 : weight;
    for (let channel = 0; channel < 3; channel++)
      rgb[i + channel] = lerp(rgb[i + channel]!, clamp(out[channel]!), mix);
  }
}

function readColourChannels(source: PhotoRaster): Float32Array {
  const rgb = new Float32Array(source.width * source.height * 3);
  for (let pixel = 0; pixel < source.width * source.height; pixel++) {
    for (let channel = 0; channel < 3; channel++) {
      rgb[pixel * 3 + channel] = source.data[pixel * 4 + channel]! / 255;
    }
  }
  return rgb;
}

export function renderPhoto(source: PhotoRaster, recipe: PhotoRecipe): PhotoRaster {
  sourceSize(source);
  const r = parseRecipe(recipe);
  const result = { width: source.width, height: source.height, data: new Uint8ClampedArray(source.data) };
  if (!r.enabled || !r.intensity || (!r.operations.length && !r.dither)) return result;
  const pixels = source.width * source.height;
  const rgb = readColourChannels(source);
  // Optical stacks move sample coordinates at partial strength. Crossfading two
  // differently positioned frames would give windows and faces a double edge.
  const optical = r.operations.some(op => op.kind === "wide-angle" && op.amount > 0);
  for (const op of r.operations) applyOperation(op, rgb, source, optical ? r.intensity : 1);
  const outputMix = optical ? 1 : r.intensity;
  for (let p = 0; p < pixels; p++) {
    if (!source.data[4 * p + 3]) continue;
    const d = r.dither ? r.intensity * noise(p, 0x71bc) : 0;
    for (let c = 0; c < 3; c++) {
      const i = p * 4 + c;
      result.data[i] = Math.round(lerp(source.data[i]!, rgb[p * 3 + c]! * 255, outputMix) + d);
    }
  }
  return result;
}

/** Relative luminance binned on an encoded sRGB grey scale. Each pixel contributes its fractional coverage. */
export function histogram(source: PhotoRaster): number[] {
  sourceSize(source);
  const bins = new Array<number>(256).fill(0);
  for (let i = 0; i < source.data.length; i += 4) {
    const channel = (c: number) => lookup(decode, source.data[i + c]! / 255);
    const value = Math.round(255 * lookup(encode, Y(channel(0), channel(1), channel(2))));
    bins[value]! += source.data[i + 3]! / 255;
  }
  return bins;
}
