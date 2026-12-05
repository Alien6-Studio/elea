import { clamp, unit, type Colour } from "./colour.js";
import { printScreen } from "./screens.js";
import type { Frame } from "./model.js";

export const textures = ["engraving", "currents", "aquatint", "halftone", "strata", "woven",
  "rings", "numerals", "diamonds", "scanlines", "triangles"] as const;
export type Texture = (typeof textures)[number];
export interface Material {
  kind: Texture;
  /** Absent in original screen recipes. */
  drawing?: 1 | 2;
  frequency: number;
  strength: number;
  seed: number;
  ink?: Colour;
  scale?: "short-edge";
  /** Fraction of the height over which the screen fades at each end. */
  fade?: number;
  /** Screen angle in degrees, applied to drawing 2. Absent keeps the screen upright. */
  angle?: number;
  /** Fraction of each cell the halftone dot covers, from 0 to 0.78. Drawing 2 only; absent keeps the breathing dot. */
  coverage?: number;
}
// Five rows of three print dots for each numeral, from 0 to 9.
const digits = [
  "111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001",
  "111100111001111", "111100111101111", "111001010010010", "111101111101111", "111101111001111",
];

function numeral(u: number, v: number, seed: number) {
  const col = Math.floor(fract(u) * 4);
  const row = Math.floor(fract(v) * 6);
  if (col === 3 || row === 5) return 0;
  const digit = Math.floor(grain(Math.floor(u), Math.floor(v), seed) * digits.length);
  return Number(digits[digit]![row * 3 + col]);
}
const tau = 2 * Math.PI;
const fract = (x: number) => x - Math.floor(x);
const ridge = (x: number) => Math.max(0, 1 - 4 * Math.abs(fract(x) - 0.5));
function grain(x: number, y: number, seed: number) {
  let bits = Math.imul(x ^ seed, 1597334677) ^ Math.imul(y, 3812015801);
  bits = Math.imul(bits ^ (bits >>> 16), 2246822507);
  return ((bits ^ (bits >>> 13)) >>> 0) / 4294967296;
}

function triangle(u: number, v: number) {
  const x = Math.abs(fract(u + 0.5 * (Math.floor(v) % 2)) - 0.5);
  const local = fract(v);
  const height = Math.floor(u + v - local) % 2 === 0 ? local : 1 - local;
  return clamp(Math.min(height - 0.12, 0.86 - height, height * 0.54 - x) * 9);
}

/** Fraction of the ground visible through the screen at a normalized frame position. */
export function engraving(material: Material, frame: Frame) {
  const { kind, frequency, strength, seed } = material;
  if (!textures.includes(kind) || !Number.isInteger(seed) || !unit(strength) || !(frequency >= 1 && frequency <= 512))
    throw new RangeError("Invalid material settings");
  const fade = material.fade ?? 0;
  if (!unit(fade) || fade > 0.5) throw new RangeError("Screen fade must be between zero and half the height");
  const side = material.scale === "short-edge" ? Math.min(frame.width, frame.height) : frame.height;
  if (material.drawing !== undefined && material.drawing !== 1 && material.drawing !== 2) throw new RangeError("Unknown screen drawing");
  const { angle = 0, coverage } = material;
  if (!Number.isFinite(angle) || (coverage !== undefined && !(coverage >= 0 && coverage <= Math.PI / 4)))
    throw new RangeError("Invalid screen angle or coverage");
  if ((angle || coverage !== undefined) && material.drawing !== 2)
    throw new RangeError("Screen angle and coverage need drawing 2");
  const revised = material.drawing === 2 ? printScreen(kind, seed, frequency / side, coverage) : undefined;
  const cos = Math.cos((angle * Math.PI) / 180), sin = Math.sin((angle * Math.PI) / 180);
  const phase = fract(seed * 0.61803398875);
  const mark = (x: number, y: number) => {
    const u = x * frequency,
      v = y * frequency;
    if (revised) return angle ? revised(u * cos + v * sin, v * cos - u * sin) : revised(u, v);
    switch (kind) {
      case "engraving":
        return ridge(u * 0.72 + v + phase);
      case "currents":
        return ridge(v * 0.85 + 0.65 * Math.sin(x * 5 + phase) + 0.24 * Math.sin(x * 10 + y * 5));
      case "aquatint":
        return grain(Math.floor(u * 3), Math.floor(v * 3), seed) ** 3;
      case "halftone":
        return clampDot(fract(u + (Math.floor(v) % 2) * 0.5) - 0.5, fract(v) - 0.5);
      case "strata":
        return ridge(v * 0.55 + 3.5 * Math.sin(x * 3.1 + y * 2 + phase) + Math.sin(x * 8.3 - y * 2));
      case "rings":
        return Math.max(0, 1 - 10 * Math.abs(Math.hypot(fract(u + phase) - 0.5, fract(v) - 0.5) - 0.31));
      case "numerals":
        return numeral(u + phase, v * 0.7, seed);
      case "diamonds":
        return clamp(10 * (0.43 - Math.abs(fract(u + phase) - 0.5) - Math.abs(fract(v) - 0.5)));
      case "triangles":
        return triangle(u + phase, v);
      case "scanlines":
        return ridge(v + phase);
      case "woven":
        return (ridge(u + 0.15 * Math.sin(y * tau)) + ridge(v + phase)) * 0.5;
    }
  };
  return (x: number, y: number) => {
    const t = fade ? clamp(Math.min(y, 1 - y) / fade) : 1;
    const envelope = t * t * (3 - 2 * t);
    return 1 - strength * envelope * mark(x * frame.width / side, y * frame.height / side);
  };
}
function clampDot(x: number, y: number) {
  return Math.min(1, Math.max(0, (0.32 - Math.hypot(x, y)) * 10));
}
