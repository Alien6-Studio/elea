export type RGB = readonly [number, number, number];
export type Knot = readonly [number, number];
export type Operation = (
  | { kind: "curve"; points: readonly Knot[] }
  | { kind: "brightness"; factor: number }
  | { kind: "grade"; gain: RGB; saturation: number }
  | { kind: "tone"; shadows: RGB; highlights: RGB }
  | { kind: "lut"; size: number; values: readonly number[] }
  | { kind: "grain"; amount: number; seed: number }
  | { kind: "wide-angle"; amount: number }
  | { kind: "vignette"; amount: number }
  | { kind: "halation"; threshold: number; radius: number; amount: number }
  /** Flat inks by luminance band: `cuts` ascend in (0, 1) and `inks` has one more entry than `cuts`. */
  | { kind: "posterize"; cuts: readonly number[]; inks: readonly RGB[] }
  /** A hard, antialiased dot screen whose coverage follows the darkness of each pixel. `pitch` is one cell
   * as a fraction of the short edge; `angle` is in degrees. */
  | { kind: "halftone"; pitch: number; angle: number; ink: RGB; paper: RGB }
  /** Keeps pixels darker than `key` fixed as `ink` and slides the colour beneath by `offset` (fractions of
   * the short edge). Where the slid colour would be a key pixel the `paper` shows, as in a misregistered print. */
  | { kind: "registration"; offset: Knot; key: number; ink: RGB; paper: RGB }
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
    case "grain":
      return unit(op.amount) && between(op.seed, 0, 0xffffffff) && Number.isInteger(op.seed);
    case "wide-angle":
    case "vignette":
      return unit(op.amount);
    case "halation":
      return unit(op.amount) && between(op.threshold, 0, 0.99) && between(op.radius, 0.001, 0.1);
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
