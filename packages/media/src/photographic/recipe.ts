export type RGB = readonly [number, number, number];
export type Knot = readonly [number, number];
/** Where a lens effect spares the picture: a level `band` or a round `spot` about `centre` (fractions of the
 * frame), untouched within `extent` and at full effect `falloff` further out (both fractions of the short edge). */
export interface Sharp {
  shape: "band" | "spot";
  centre: Knot;
  extent: number;
  falloff: number;
}
export type Operation = (
  | { kind: "curve"; points: readonly Knot[] }
  | { kind: "brightness"; factor: number }
  | { kind: "grade"; gain: RGB; saturation: number }
  | { kind: "tone"; shadows: RGB; highlights: RGB }
  | { kind: "split"; shadows: RGB; mids: RGB; highlights: RGB }
  | { kind: "lut"; size: number; values: readonly number[] }
  | { kind: "grain"; amount: number; seed: number }
  | { kind: "wide-angle"; amount: number }
  | { kind: "vignette"; amount: number }
  | { kind: "halation"; threshold: number; radius: number; amount: number }
  /** Anamorphic flare: light above `threshold` streaks sideways in `ink`, falling to a third every `length` of the width. */
  | { kind: "flare"; threshold: number; length: number; ink: RGB; amount: number }
  /** Spherical flare: light above `threshold` returns as `count` hexagonal ghosts of `size` on its axis through the centre. */
  | { kind: "ghosts"; threshold: number; count: number; size: number; ink: RGB; amount: number }
  /** Flat inks by luminance band: `cuts` ascend in (0, 1) and `inks` has one more entry than `cuts`. */
  | { kind: "posterize"; cuts: readonly number[]; inks: readonly RGB[] }
  /** A hard, antialiased dot screen whose coverage follows the darkness of each pixel. `pitch` is one cell
   * as a fraction of the short edge; `angle` is in degrees. */
  | { kind: "halftone"; pitch: number; angle: number; ink: RGB; paper: RGB }
  /** Keeps pixels darker than `key` fixed as `ink` and slides the colour beneath by `offset` (fractions of
   * the short edge). Where the slid colour would be a key pixel the `paper` shows, as in a misregistered print. */
  | { kind: "registration"; offset: Knot; key: number; ink: RGB; paper: RGB }
  /** A colour matte: pixels of the original photograph whose hue lies within `range` degrees of `hue` and whose
   * chroma reaches `chroma` take `ink`, fading in over the next tenth of chroma. Read from the source, so an
   * earlier operation cannot move it: a backdrop or a garment gets its own flat colour after a posterize. */
  | { kind: "key"; hue: number; range: number; chroma: number; ink: RGB; offset?: Knot; under?: number }
  /** Defocus in linear light, `radius` a fraction of the short edge; `sharp` keeps a band (tilt-shift) or a spot. */
  | { kind: "blur"; radius: number; sharp?: Sharp }
  /** A streak along `angle` (degrees) over `length` (fraction of the short edge), as a slow shutter draws it. */
  | { kind: "motion"; length: number; angle: number; sharp?: Sharp }
  /** Soft focus: light spreads over `radius` into darker neighbours, never darkening them. */
  | { kind: "diffuse"; radius: number; amount: number }
  /** A barrel projection up to about 83 degrees off axis; `circle` keeps only the image circle, black around it. */
  | { kind: "fisheye"; amount: number; circle: boolean }
  /** A second exposure of the same frame, moved by `offset`, scaled and optionally mirrored, added as light. */
  | { kind: "echo"; offset: Knot; scale: number; mirror: boolean; amount: number }
  /** Dark level lines every `pitch` (fraction of the short edge), as a video raster shows them. */
  | { kind: "scanlines"; pitch: number; amount: number }
  /** A random mosaic of colour filters, one ink per grain of `pitch`, as in a screen plate. */
  | { kind: "mosaic"; pitch: number; inks: readonly RGB[]; amount: number; seed: number }
  /** Coloured light fogging the film from `origin` (fractions of the frame) over `radius` (of the short edge). */
  | { kind: "leak"; origin: Knot; radius: number; ink: RGB; amount: number }
  /** Worn print: `count` vertical scratches and a speck of dust in a share `dust` of small cells, placed from `seed`. */
  | { kind: "scratches"; count: number; dust: number; amount: number; seed: number }
) & { mask?: Knot };

export interface PhotoRecipe {
  version: 1;
  space: "srgb";
  enabled: boolean;
  intensity: number;
  dither: boolean;
  operations: readonly Operation[];
}
export type ImageDirection = { kind: "photograph"; recipe?: PhotoRecipe | false } | { kind: "faithful" };

/** Callers classify assets explicitly. A missing classification always preserves the source. */
export function resolveTreatment(asset?: ImageDirection, direction?: PhotoRecipe) {
  return asset?.kind === "photograph" ? (asset.recipe ?? direction) || undefined : undefined;
}

const between = (n: unknown, lo: number, hi: number): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= lo && n <= hi;
const unit = (n: unknown) => between(n, 0, 1);
const numbers = (a: unknown, length: number, max = 1): a is number[] =>
  Array.isArray(a) && a.length === length && Array.from(a).every((n) => between(n, 0, max));

const validSharp = (s: Sharp | undefined) =>
  s === undefined ||
  ((s.shape === "band" || s.shape === "spot") && numbers(s.centre, 2) && between(s.extent, 0, 2) && between(s.falloff, 0.001, 2));

function validOperation(op: Operation) {
  if (!op || typeof op !== "object") return false;
  if (op.mask !== undefined && !(numbers(op.mask, 2) && op.mask[0] < op.mask[1])) return false;
  switch (op.kind) {
    case "curve":
      return (
        Array.isArray(op.points) &&
        op.points.length >= 2 &&
        op.points.length <= 256 &&
        Array.from(op.points).every((p, i) => numbers(p, 2) && (!i || p[0]! > op.points[i - 1]![0])) &&
        op.points[0]![0] === 0 &&
        op.points.at(-1)![0] === 1
      );
    case "grade":
      return numbers(op.gain, 3, 4) && between(op.saturation, 0, 3);
    case "brightness":
      return between(op.factor, 0, 4);
    case "tone":
      return numbers(op.shadows, 3) && numbers(op.highlights, 3);
    case "split":
      return numbers(op.shadows, 3, 4) && numbers(op.mids, 3, 4) && numbers(op.highlights, 3, 4);
    case "grain":
      return unit(op.amount) && between(op.seed, 0, 0xffffffff) && Number.isInteger(op.seed);
    case "wide-angle":
    case "vignette":
      return unit(op.amount);
    case "halation":
      return unit(op.amount) && between(op.threshold, 0, 0.99) && between(op.radius, 0.001, 0.1);
    case "flare":
      return unit(op.amount) && between(op.threshold, 0, 0.99) && between(op.length, 0.01, 1) && numbers(op.ink, 3);
    case "ghosts":
      return unit(op.amount) && between(op.threshold, 0, 0.99) && Number.isInteger(op.count) && between(op.count, 1, 8) && between(op.size, 0.005, 0.3) && numbers(op.ink, 3);
    case "posterize":
      return (
        Array.isArray(op.cuts) &&
        op.cuts.length >= 1 &&
        op.cuts.length <= 7 &&
        Array.from(op.cuts).every((c, i) => between(c, 0, 1) && c > 0 && c < 1 && (!i || c > op.cuts[i - 1]!)) &&
        Array.isArray(op.inks) &&
        op.inks.length === op.cuts.length + 1 &&
        Array.from(op.inks).every((ink) => numbers(ink, 3))
      );
    case "halftone":
      return between(op.pitch, 0.004, 0.25) && between(op.angle, -180, 180) && numbers(op.ink, 3) && numbers(op.paper, 3);
    case "registration":
      return (
        Array.isArray(op.offset) &&
        op.offset.length === 2 &&
        Array.from(op.offset).every((n) => between(n, -0.1, 0.1)) &&
        unit(op.key) &&
        numbers(op.ink, 3) &&
        numbers(op.paper, 3)
      );
    case "key":
      return (
        between(op.hue, 0, 360) &&
        between(op.range, 1, 180) &&
        between(op.chroma, 0.01, 0.9) &&
        numbers(op.ink, 3) &&
        (op.offset === undefined || (Array.isArray(op.offset) && op.offset.length === 2 && Array.from(op.offset).every((n) => between(n, -0.1, 0.1)))) &&
        (op.under === undefined || unit(op.under))
      );
    case "blur":
      return between(op.radius, 0.001, 0.1) && validSharp(op.sharp);
    case "motion":
      return between(op.length, 0.002, 0.2) && between(op.angle, -180, 180) && validSharp(op.sharp);
    case "diffuse":
      return between(op.radius, 0.001, 0.1) && unit(op.amount);
    case "fisheye":
      return unit(op.amount) && typeof op.circle === "boolean";
    case "echo":
      return (
        Array.isArray(op.offset) &&
        op.offset.length === 2 &&
        Array.from(op.offset).every((n) => between(n, -0.5, 0.5)) &&
        between(op.scale, 0.5, 2) &&
        typeof op.mirror === "boolean" &&
        unit(op.amount)
      );
    case "scanlines":
      return between(op.pitch, 0.002, 0.05) && unit(op.amount);
    case "mosaic":
      return (
        between(op.pitch, 0.001, 0.05) &&
        Array.isArray(op.inks) &&
        op.inks.length >= 2 &&
        op.inks.length <= 4 &&
        Array.from(op.inks).every((ink) => numbers(ink, 3)) &&
        unit(op.amount) &&
        between(op.seed, 0, 0xffffffff) &&
        Number.isInteger(op.seed)
      );
    case "leak":
      return numbers(op.origin, 2) && between(op.radius, 0.05, 2) && numbers(op.ink, 3) && unit(op.amount);
    case "scratches":
      return (
        Number.isInteger(op.count) &&
        between(op.count, 0, 64) &&
        unit(op.dust) &&
        unit(op.amount) &&
        between(op.seed, 0, 0xffffffff) &&
        Number.isInteger(op.seed)
      );
    case "lut":
      return Number.isInteger(op.size) && between(op.size, 2, 33) && numbers(op.values, 3 * op.size ** 3);
    default:
      return false;
  }
}

/** Checks untrusted JSON without coercing numbers or accepting unknown versions. */
export function parseRecipe(value: unknown): PhotoRecipe {
  const r = value as PhotoRecipe;
  if (
    r?.version !== 1 ||
    r.space !== "srgb" ||
    typeof r.enabled !== "boolean" ||
    typeof r.dither !== "boolean" ||
    !unit(r.intensity) ||
    !Array.isArray(r.operations) ||
    r.operations.length > 32 ||
    !Array.from(r.operations).every(validOperation)
  ) {
    throw new TypeError("Invalid photographic recipe (version 1, sRGB)");
  }
  return r;
}

export function cssPhotoFilter(recipe: PhotoRecipe): string | null {
  const r = parseRecipe(recipe);
  if (!r.enabled || !r.intensity || (!r.operations.length && !r.dither)) return "none";
  const op = r.operations[0];
  if (
    !r.dither &&
    r.operations.length === 1 &&
    op?.kind === "brightness" &&
    !op.mask &&
    (r.intensity === 1 || op.factor <= 1)
  )
    return `brightness(${1 + (op.factor - 1) * r.intensity})`;
  return null;
}
