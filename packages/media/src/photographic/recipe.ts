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
