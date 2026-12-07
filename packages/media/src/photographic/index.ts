import { isValidOutputSize } from "../crop.js";
import { parseRecipe, type Knot, type Operation, type PhotoRecipe, type Sharp } from "./recipe.js";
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
/**
 * Anamorphic flare: the light above `threshold` of each row, carried left and right with an exponential tail, so a
 * point source draws a level streak as bright as itself at its centre, a third as bright one `length` of the width away.
 */
function flareStreak(rgb: Float32Array, source: PhotoRaster, threshold: number, length: number) {
  const { width, height, data } = source;
  const light = new Float32Array(width * height), streak = new Float32Array(light.length);
  for (let p = 0; p < light.length; p++) {
    const k = p * 3;
    const y = Y(lookup(decode, rgb[k]!), lookup(decode, rgb[k + 1]!), lookup(decode, rgb[k + 2]!));
    light[p] = (clamp((y - threshold) / (1 - threshold)) * data[p * 4 + 3]!) / 255;
  }
  const keep = Math.exp(-Math.log(3) / Math.max(1, length * width));
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0, carry = 0; x < width; x++) {
      carry = Math.max(light[row + x]!, carry * keep);
      streak[row + x] = carry;
    }
    for (let x = width - 1, carry = 0; x >= 0; x--) {
      carry = Math.max(light[row + x]!, carry * keep);
      streak[row + x] = Math.max(streak[row + x]!, carry);
    }
  }
  return streak;
}

/**
 * Spherical flare: the light above `threshold` gives a source at its weighted centre, and the lens reflects it as
 * `count` hexagonal ghosts on the line from that source through the frame centre, mostly past the centre, each no
 * brighter than the source and fading with its distance from the source.
 */
function ghostLight(rgb: Float32Array, source: PhotoRaster, op: Extract<Operation, { kind: "ghosts" }>) {
  const { width, height, data } = source;
  let sum = 0, sx = 0, sy = 0, peak = 0;
  for (let p = 0; p < width * height; p++) {
    const k = p * 3;
    const y = Y(lookup(decode, rgb[k]!), lookup(decode, rgb[k + 1]!), lookup(decode, rgb[k + 2]!));
    const l = (clamp((y - op.threshold) / (1 - op.threshold)) * data[p * 4 + 3]!) / 255;
    if (!l) continue;
    sum += l; sx += l * ((p % width) + 0.5); sy += l * (Math.floor(p / width) + 0.5); peak = Math.max(peak, l);
  }
  const light = new Float32Array(width * height);
  if (!sum) return light;
  const short = Math.min(width, height), cx = width / 2, cy = height / 2, ox = sx / sum, oy = sy / sum;
  // Ghosts sit at fixed fractions of the source-to-centre vector, one before the centre and the rest beyond it.
  const ghosts = Array.from({ length: op.count }, (_, i) => {
    const t = op.count === 1 ? 1 : -0.45 + (2.1 * i) / (op.count - 1);
    const r = Math.max(1, op.size * short * (0.45 + ((i * 0.618) % 1)));
    return { x: cx + (cx - ox) * t, y: cy + (cy - oy) * t, r, gain: peak / (1 + Math.abs(t + 1)) };
  });
  for (const g of ghosts) {
    for (let y = Math.max(0, Math.floor(g.y - g.r)); y < Math.min(height, Math.ceil(g.y + g.r)); y++) {
      for (let x = Math.max(0, Math.floor(g.x - g.r)); x < Math.min(width, Math.ceil(g.x + g.r)); x++) {
        const dx = Math.abs(x + 0.5 - g.x) / g.r, dy = Math.abs(y + 0.5 - g.y) / g.r;
        const hex = Math.max(dx * 0.866 + dy * 0.5, dy);
        if (hex < 1) light[y * width + x] = light[y * width + x]! + g.gain * (0.55 + 0.45 * hex ** 4) * clamp((1 - hex) * 6);
      }
    }
  }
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
/** Inverse radial mapping about the frame centre. Keep the image silhouette; interpolate the incoming
 * colours in linear light using their original coverage. Where `map` finds no source the pixel turns black. */
function resample(
  rgb: Float32Array,
  source: PhotoRaster,
  map: (dx: number, dy: number, weight: number) => Knot | undefined,
): Transform {
  const { width, height } = source;
  const cx = (width - 1) / 2, cy = (height - 1) / 2;
  const input = rgb.slice();
  return (r, g, b, p, out, weight) => {
    const at = map(p % width - cx, Math.floor(p / width) - cy, weight);
    out.fill(0);
    if (!at) return;
    const x = cx + at[0], y = cy + at[1];
    if (x < 0 || y < 0 || x > width - 1 || y > height - 1) return;
    const coverage = bilinear(x, y, source, input, out);
    if (!coverage) { out.set([r, g, b]); return; }
    for (let c = 0; c < 3; c++) out[c] = lookup(encode, out[c]! / coverage);
  };
}
/** Adds the four source pixels around (x, y) into `out`, decoded and weighted by distance and alpha; returns the total weight. */
function bilinear(x: number, y: number, { width, height, data }: PhotoRaster, input: Float32Array, out: Float64Array) {
  const left = Math.floor(x), top = Math.floor(y);
  let coverage = 0;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const n = Math.min(top + j, height - 1) * width + Math.min(left + i, width - 1);
    const weight = (i ? x - left : 1 - (x - left)) * (j ? y - top : 1 - (y - top)) * data[4 * n + 3]!;
    coverage += weight;
    for (let c = 0; c < 3; c++) out[c] = out[c]! + weight * lookup(decode, input[3 * n + c]!);
  }
  return coverage;
}
function wideAngle(amount: number, rgb: Float32Array, source: PhotoRaster): Transform {
  const cx = (source.width - 1) / 2, cy = (source.height - 1) / 2;
  const radiusSquared = cx * cx + cy * cy || 1;
  return resample(rgb, source, (dx, dy, weight) => {
    const gain = 1 - 0.48 * amount * weight * (1 - (dx * dx + dy * dy) / radiusSquared);
    return [gain * dx, gain * dy];
  });
}
/** Output radius r over the frame radius R reads the source at R·tan(rα)/tan α: the centre swells, the rim
 * compresses and nothing leaves the frame. A circle maps the whole diagonal into the inscribed disc. */
function fisheye(op: Extract<Operation, { kind: "fisheye" }>, rgb: Float32Array, source: PhotoRaster): Transform {
  const cx = (source.width - 1) / 2, cy = (source.height - 1) / 2;
  const diagonal = Math.hypot(cx, cy) || 1;
  const radius = op.circle ? Math.min(cx, cy) + 0.5 : diagonal;
  return resample(rgb, source, (dx, dy, weight) => {
    const r = Math.hypot(dx, dy), n = r / radius;
    if (n > 1) return undefined;
    const angle = 1.45 * op.amount * weight;
    const reach = (angle ? Math.tan(n * angle) / Math.tan(angle) : n) * diagonal;
    const gain = r ? reach / r : 0;
    return [gain * dx, gain * dy];
  });
}
/** Share of a lens effect at each pixel: 0 inside the sharp band or spot, 1 past its falloff. */
function region(sharp: Sharp | undefined, { width, height }: PhotoRaster) {
  const short = Math.min(width, height);
  return (p: number) => {
    if (!sharp) return 1;
    const dx = ((p % width) + 0.5 - sharp.centre[0] * width) / short;
    const dy = (Math.floor(p / width) + 0.5 - sharp.centre[1] * height) / short;
    return clamp(((sharp.shape === "band" ? Math.abs(dy) : Math.hypot(dx, dy)) - sharp.extent) / sharp.falloff);
  };
}
/** Linear RGB and coverage, each spread by three box passes, a close match to a Gaussian of the given radius. */
function spread(rgb: Float32Array, source: PhotoRaster, scale: number) {
  const { width, height, data } = source;
  const radius = Math.max(1, Math.round((Math.min(width, height) * scale) / 3));
  const planes = [0, 1, 2, 3].map(() => new Float32Array(width * height)),
    scratch = new Float32Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const a = data[4 * p + 3]! / 255;
    planes[3]![p] = a;
    for (let c = 0; c < 3; c++) planes[c]![p] = lookup(decode, rgb[3 * p + c]!) * a;
  }
  for (const plane of planes)
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 0; y < height; y++) blurLine(plane, scratch, y * width, width, 1, radius);
      for (let x = 0; x < width; x++) blurLine(scratch, plane, x, height, width, radius);
    }
  // Transforms read only covered pixels, and a covered pixel keeps its own share of the spread coverage.
  return (p: number, c: number) => planes[c]![p]! / planes[3]![p]!;
}
function blur(op: Extract<Operation, { kind: "blur" }>, rgb: Float32Array, source: PhotoRaster): Transform {
  const soft = spread(rgb, source, op.radius), share = region(op.sharp, source);
  return (r, g, b, p, o) => {
    const w = share(p);
    [r, g, b].forEach((v, c) => (o[c] = lookup(encode, lerp(lookup(decode, v), soft(p, c), w))));
  };
}
function diffuse(op: Extract<Operation, { kind: "diffuse" }>, rgb: Float32Array, source: PhotoRaster): Transform {
  const soft = spread(rgb, source, op.radius);
  return (r, g, b, p, o) =>
    [r, g, b].forEach((v, c) => {
      const x = lookup(decode, v);
      o[c] = lookup(encode, lerp(x, Math.max(x, soft(p, c)), op.amount));
    });
}
/** Averages up to 65 coverage-weighted samples in linear light along the streak, centred on the pixel. */
function motion(op: Extract<Operation, { kind: "motion" }>, rgb: Float32Array, source: PhotoRaster): Transform {
  const { width, height, data } = source;
  const length = op.length * Math.min(width, height);
  const samples = Math.min(64, Math.max(2, Math.ceil(length)));
  const theta = (op.angle * Math.PI) / 180, ux = Math.cos(theta) * length, uy = Math.sin(theta) * length;
  const input = rgb.slice(), share = region(op.sharp, source);
  return (_r, _g, _b, p, o) => {
    const w = share(p), x0 = p % width, y0 = Math.floor(p / width);
    o.fill(0);
    let coverage = 0;
    for (let s = 0; s <= samples; s++) {
      const t = w * (s / samples - 0.5);
      const x = Math.min(width - 1, Math.max(0, Math.round(x0 + t * ux)));
      const y = Math.min(height - 1, Math.max(0, Math.round(y0 + t * uy)));
      const n = y * width + x, a = data[4 * n + 3]!;
      coverage += a;
      for (let c = 0; c < 3; c++) o[c] = o[c]! + a * lookup(decode, input[3 * n + c]!);
    }
    // The sample nearest the centre lands on the pixel itself, which is covered.
    for (let c = 0; c < 3; c++) o[c] = lookup(encode, o[c]! / coverage);
  };
}
/** Screen of the frame with a moved copy of itself, in linear light: a second exposure only adds light. */
function echo(op: Extract<Operation, { kind: "echo" }>, rgb: Float32Array, source: PhotoRaster): Transform {
  const { width, height, data } = source;
  const input = rgb.slice();
  return (r, g, b, p, o) => {
    const u = ((p % width) + 0.5) / width - 0.5 - op.offset[0], v = (Math.floor(p / width) + 0.5) / height - 0.5 - op.offset[1];
    const x = Math.floor(((op.mirror ? -u : u) / op.scale + 0.5) * width), y = Math.floor((v / op.scale + 0.5) * height);
    const n = y * width + x;
    const second = x >= 0 && x < width && y >= 0 && y < height ? (op.amount * data[4 * n + 3]!) / 255 : 0;
    [r, g, b].forEach((value, c) => {
      const light = second * lookup(decode, input[3 * n + c] ?? 0);
      o[c] = lookup(encode, 1 - (1 - lookup(decode, value)) * (1 - light));
    });
  };
}
function mosaic(op: Extract<Operation, { kind: "mosaic" }>, source: PhotoRaster): Transform {
  const { width, height } = source;
  const cell = Math.max(1, op.pitch * Math.min(width, height));
  // As on a screen plate, the filters only absorb: scaled so that none passes more than it receives and the
  // mosaic as a whole passes white as an even grey.
  const mean = [0, 1, 2].map((c) => op.inks.reduce((sum, ink) => sum + ink[c]!, 0) / op.inks.length);
  const top = [0, 1, 2].map((c) => Math.max(...op.inks.map((ink) => ink[c]!)));
  const level = Math.min(...mean.map((m, c) => (top[c] ? m / top[c] : 1)));
  const gain = mean.map((m) => (m ? level / m : 0));
  return (r, g, b, p, o) => {
    const row = Math.floor(Math.floor(p / width) / cell);
    const column = Math.floor(((p % width) + (noise(row, op.seed) + 0.5) * cell) / cell);
    const ink = op.inks[Math.floor((noise(row * 65537 + column, op.seed) + 0.5) * op.inks.length)]!;
    [r, g, b].forEach((v, c) => {
      const x = lookup(decode, v);
      o[c] = lookup(encode, lerp(x, x * ink[c]! * gain[c]!, op.amount));
    });
  };
}
type Scratches = Extract<Operation, { kind: "scratches" }>;
/**
 * Where a worn print is marked: for a pixel centre, how much of it a light and a dark mark cover. Without `frame`
 * the print is still. With one, it is that frame of the print running through a projector: each scratch stays at
 * its place but shakes sideways and drops out one frame in five, and the dust is new on every frame.
 */
function wear(op: Scratches, width: number, height: number, frame?: number) {
  const short = Math.min(width, height);
  const running = frame !== undefined;
  const dustSeed = running ? (op.seed ^ Math.imul(frame + 1, 0x9e3779b9)) >>> 0 : op.seed;
  // A scratch runs along the film, so it is vertical: it wanders a little, covers part of the height, and two in
  // three are cut through the emulsion (light), the third is dirt on the base (dark).
  const lines = Array.from({ length: op.count }, (_, i) => {
    const at = (k: number) => noise(i * 5 + k, op.seed) + 0.5;
    const top = at(1) * height * 0.7;
    const shake = running ? 0.002 * width * noise(i * 7 + 1, dustSeed) : 0;
    const shown = !running || noise(i * 7 + 2, dustSeed) + 0.5 >= 0.2;
    return { x: at(0) * width + shake, top, bottom: top + (0.3 + 0.7 * at(2)) * height, phase: at(3) * 6.283, light: i % 3 !== 2, shown };
  }).filter((line) => line.shown);
  const half = Math.max(0.75, 0.0008 * short);
  const wander = 0.003 * width;
  // Dust: one speck at most per cell of 2 % of the shorter edge, in a share `dust` of the cells; odd cells light.
  const cell = Math.max(6, Math.round(0.02 * short));
  const rows = Math.ceil(height / cell);
  return (x: number, y: number): [light: number, dark: number] => {
    let light = 0,
      dark = 0;
    for (const line of lines) {
      if (y < line.top || y > line.bottom) continue;
      const centre = line.x + wander * Math.sin((y / height) * 6.283 + line.phase);
      const cover = clamp(half + 0.5 - Math.abs(x - centre));
      if (line.light) light = Math.max(light, cover);
      else dark = Math.max(dark, cover);
    }
    if (op.dust > 0) {
      const cx = Math.floor(x / cell),
        cy = Math.floor(y / cell),
        n = cx * rows + cy;
      if (noise(n * 4, dustSeed ^ 0x5bd1e995) + 0.5 < op.dust) {
        const sx = (cx + 0.2 + 0.6 * (noise(n * 4 + 1, dustSeed) + 0.5)) * cell;
        const sy = (cy + 0.2 + 0.6 * (noise(n * 4 + 2, dustSeed) + 0.5)) * cell;
        const size = (0.6 + 1.4 * (noise(n * 4 + 3, dustSeed) + 0.5)) * half;
        const cover = clamp(size + 0.5 - Math.hypot(x - sx, y - sy));
        if (n % 2) light = Math.max(light, cover);
        else dark = Math.max(dark, cover);
      }
    }
    return [light, dark];
  };
}
function scratches(op: Scratches, source: PhotoRaster): Transform {
  const { width } = source;
  const marks = wear(op, width, source.height);
  return (r, g, b, p, o) => {
    const [light, dark] = marks((p % width) + 0.5, Math.floor(p / width) + 0.5);
    [r, g, b].forEach((v, c) => {
      const lit = lerp(lookup(decode, v), 1, op.amount * light);
      o[c] = lookup(encode, lit * (1 - op.amount * dark));
    });
  };
}
/**
 * One frame of a worn print running through a projector, as a layer to lay over a photograph graded without its
 * `scratches`: light marks are white and dark marks black, their alpha the cover times `amount`. Frames differ by
 * their dust and by small shakes of the scratches, never by the overall light, so playing them does not flicker.
 */
export function printFrame(op: Scratches, width: number, height: number, frame: number): PhotoRaster {
  if (op?.kind !== "scratches") throw new RangeError("Invalid scratches operation");
  parseRecipe({ version: 1, space: "srgb", enabled: true, dither: false, intensity: 1, operations: [op] });
  if (!isValidOutputSize({ width, height })) throw new RangeError("Unsupported photographic dimensions");
  if (!Number.isInteger(frame) || frame < 0) throw new RangeError("Invalid frame");
  const marks = wear(op, width, height, frame);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let p = 0; p < width * height; p++) {
    const [light, dark] = marks((p % width) + 0.5, Math.floor(p / width) + 0.5);
    const alpha = op.amount * Math.max(light, dark);
    if (alpha === 0) continue;
    const tone = light >= dark ? 255 : 0;
    data.set([tone, tone, tone, Math.round(alpha * 255)], p * 4);
  }
  return { width, height, data };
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
  const plate = colourPlate(input, width, height, op.key);
  return (r, g, b, p, out) => {
    if (grey(r, g, b) < op.key) { out.set(op.ink); return; }
    // The plate is cut wider than the photograph: past the frame it carries on with the edge colour.
    const x = Math.min(width - 1, Math.max(0, (p % width) - dx)), y = Math.min(height - 1, Math.max(0, Math.floor(p / width) - dy));
    const n = y * width + x;
    const i = 3 * plate[n]!;
    if (!data[4 * n + 3] || plate[n]! < 0) out.set(op.paper);
    else out.set([input[i]!, input[i + 1]!, input[i + 2]!]);
  };
}
/** The colour plate under the key: each key pixel borrows the colour of its nearest non-key pixel (chamfer distance), as a plate painted beneath the black never shows the photograph's lines. */
function colourPlate(rgb: Float32Array, width: number, height: number, key: number) {
  const size = width * height, from = new Int32Array(size).fill(-1), dist = new Float32Array(size).fill(Infinity);
  for (let p = 0; p < size; p++) if (grey(rgb[3 * p]!, rgb[3 * p + 1]!, rgb[3 * p + 2]!) >= key) { from[p] = p; dist[p] = 0; }
  chamferPass(from, dist, width, height, true);
  chamferPass(from, dist, width, height, false);
  return from;
}
const chamferSteps: [number, number, number][] = [[-1, 0, 1], [-1, -1, Math.SQRT2], [0, -1, 1], [1, -1, Math.SQRT2]];
/** One sweep of the chamfer distance, forward from the top left or backward from the bottom right. */
function chamferPass(from: Int32Array, dist: Float32Array, width: number, height: number, forward: boolean) {
  const size = width * height, sign = forward ? 1 : -1;
  for (let k = 0; k < size; k++) {
    const p = forward ? k : size - 1 - k, x = p % width, y = (p - x) / width;
    for (const [sx, sy, cost] of chamferSteps) {
      const nx = x + sign * sx, ny = y + sign * sy;
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
      const n = ny * width + nx;
      if (dist[n]! + cost < dist[p]!) { dist[p] = dist[n]! + cost; from[p] = from[n]!; }
    }
  }
}
/** Hue in degrees and chroma (max minus min) of encoded sRGB, as a colour picker reads them. */
function hueChroma(r: number, g: number, b: number) {
  const max = Math.max(r, g, b), chroma = max - Math.min(r, g, b);
  if (!chroma) return [0, 0] as const;
  let sector = (r - g) / chroma + 4;
  if (max === r) sector = ((g - b) / chroma + 6) % 6;
  else if (max === g) sector = (b - r) / chroma + 2;
  return [sector * 60, chroma] as const;
}
function key(op: Extract<Operation, { kind: "key" }>, source: PhotoRaster): Transform {
  const { width, height, data } = source;
  const short = Math.min(width, height);
  const dx = Math.round((op.offset?.[0] ?? 0) * short), dy = Math.round((op.offset?.[1] ?? 0) * short);
  return (r, g, b, p, out) => {
    // The ink goes under the key: working pixels darker than `under` print over it and keep their colour.
    if (op.under !== undefined && grey(r, g, b) < op.under) { out[0] = r; out[1] = g; out[2] = b; return; }
    // An offset slides the matte, read from the source wider than the frame, off the zone it was cut from.
    const x = Math.min(width - 1, Math.max(0, (p % width) - dx)), y = Math.min(height - 1, Math.max(0, Math.floor(p / width) - dy));
    const q = 4 * (y * width + x);
    const [hue, chroma] = hueChroma(data[q]! / 255, data[q + 1]! / 255, data[q + 2]! / 255);
    const turn = Math.abs(((hue - op.hue + 540) % 360) - 180);
    const matte = turn > op.range ? 0 : clamp((chroma - op.chroma) / 0.1 + 1);
    [r, g, b].forEach((v, c) => (out[c] = lerp(v, op.ink[c]!, matte)));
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
    case "split":
      return (r, g, b, _, o) => {
        const lin = [lookup(decode, r), lookup(decode, g), lookup(decode, b)] as const;
        const grey = lookup(encode, Y(lin[0], lin[1], lin[2]));
        // Three bands over encoded luminance: shadows below middle grey, highlights above, mids peaking at it.
        const low = clamp(1 - 2 * grey), high = clamp(2 * grey - 1), mid = 1 - low - high;
        for (let c = 0; c < 3; c++) o[c] = lookup(encode, lin[c]! * (low * op.shadows[c]! + mid * op.mids[c]! + high * op.highlights[c]!));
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
    case "flare": {
      const streak = flareStreak(rgb, source, op.threshold, op.length);
      return (r, g, b, p, o) => {
        const light = streak[p]! * op.amount;
        [r, g, b].forEach((v, c) => (o[c] = lookup(encode, lookup(decode, v) + light * op.ink[c]!)));
      };
    }
    case "ghosts": {
      const light = ghostLight(rgb, source, op);
      return (r, g, b, p, o) => [r, g, b].forEach((v, c) => (o[c] = lookup(encode, lookup(decode, v) + light[p]! * op.amount * op.ink[c]!)));
    }
    case "wide-angle":
      return wideAngle(op.amount, rgb, source);
    case "fisheye":
      return fisheye(op, rgb, source);
    case "blur":
      return blur(op, rgb, source);
    case "diffuse":
      return diffuse(op, rgb, source);
    case "motion":
      return motion(op, rgb, source);
    case "echo":
      return echo(op, rgb, source);
    case "mosaic":
      return mosaic(op, source);
    case "scanlines": {
      const pitch = Math.max(2, op.pitch * Math.min(source.width, source.height));
      return (r, g, b, p, o) => {
        const phase = (Math.floor(p / source.width) % pitch) / pitch;
        const gain = 1 - op.amount * (0.5 - 0.5 * Math.cos(2 * Math.PI * phase));
        [r, g, b].forEach((v, c) => (o[c] = lookup(encode, lookup(decode, v) * gain)));
      };
    }
    case "leak": {
      const short = Math.min(source.width, source.height);
      return (r, g, b, p, o) => {
        const dx = ((p % source.width) + 0.5 - op.origin[0] * source.width) / short;
        const dy = (Math.floor(p / source.width) + 0.5 - op.origin[1] * source.height) / short;
        const light = op.amount * clamp(1 - Math.hypot(dx, dy) / op.radius) ** 2;
        [r, g, b].forEach((v, c) => (o[c] = lookup(encode, lookup(decode, v) + light * op.ink[c]!)));
      };
    }
    case "scratches":
      return scratches(op, source);
    case "posterize":
      return posterize(op);
    case "halftone":
      return halftone(op, source);
    case "registration":
      return registration(op, rgb, source);
    case "key":
      return key(op, source);
    case "lut":
      return lutTransform(op);
  }
}
const optical = (op: Operation) => op.kind === "fisheye" || (op.kind === "wide-angle" && op.amount > 0);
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
    const mix = optical(op) ? 1 : weight;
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
  const lens = r.operations.some(optical);
  for (const op of r.operations) applyOperation(op, rgb, source, lens ? r.intensity : 1);
  const outputMix = lens ? 1 : r.intensity;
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
