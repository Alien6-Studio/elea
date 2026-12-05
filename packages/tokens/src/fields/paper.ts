import type { Colour } from "./colour.js";
import type { Field, Layer, Stop } from "./model.js";

export interface PaperAgeOptions {
  seed?: number;
  /** 0 is clean stock, 1 is heavily worn. Scales stain, fold and edge opacity. */
  wear?: number;
  /** Soft stains, 0 to 8. */
  stains?: number;
  /** Fold creases, 0 to 4, alternating across and down the sheet. */
  folds?: number;
  /** The tint of the wear, as `#RRGGBB`. */
  tint?: string;
}

function hash(index: number, seed: number) {
  let n = Math.imul(index ^ Math.imul(seed, 0x9e3779b1), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 0x100000000;
}
const alpha = (tint: string, a: number) => `${tint}${Math.round(Math.min(1, Math.max(0, a)) * 255).toString(16).padStart(2, "0")}`;

/**
 * An aged paper surface as a field: soft stains, fold creases and darkened edges laid over the stock colour.
 * It is made of ordinary gradient layers, so it goes through `compileField`, `rasterize` and `cssBackground`
 * like any field and needs no filter. Pure and deterministic in its arguments.
 */
export function paperAge(paper: Colour, options: PaperAgeOptions = {}): Field {
  const { seed = 0, wear = 0.5, stains = 3, folds = 2, tint = "#6b4a1e" } = options;
  if (!Number.isInteger(seed)) throw new RangeError("Expected an integer seed");
  if (!(wear >= 0 && wear <= 1)) throw new RangeError("Wear is between 0 and 1");
  if (!Number.isInteger(stains) || stains < 0 || stains > 8) throw new RangeError("Declare 0 to 8 stains");
  if (!Number.isInteger(folds) || folds < 0 || folds > 4) throw new RangeError("Declare 0 to 4 folds");
  if (!/^#[a-f\d]{6}$/i.test(tint)) throw new TypeError("Use #RRGGBB for the tint");
  const layers: Layer[] = [];
  for (let i = 0; i < stains; i++) {
    const r = 0.18 + hash(i, seed + 1) * 0.3;
    layers.push({
      kind: "radial",
      space: "srgb",
      centre: { x: hash(i + 100, seed), y: hash(i + 200, seed) },
      radii: { x: r, y: r * (0.6 + hash(i + 300, seed) * 0.6) },
      stops: [
        { position: 0, color: alpha(tint, 0.22 * wear) },
        { position: 1, color: alpha(tint, 0) },
      ],
    });
  }
  for (let i = 0; i < folds; i++) {
    const at = 0.25 + (hash(i + 400, seed) * 0.5 + i * 0.1) / (1 + i * 0.2);
    const edge = Math.min(0.98, at);
    const w = 0.0025;
    const stops: Stop[] = [
      { position: 0, color: alpha(tint, 0) },
      { position: edge - w * 3, color: alpha(tint, 0) },
      { position: edge - w, color: alpha(tint, 0.28 * wear) },
      { position: edge + w, color: alpha("#ffffff", 0.35 * wear) },
      { position: edge + w * 3, color: alpha("#ffffff", 0) },
      { position: 1, color: alpha("#ffffff", 0) },
    ];
    layers.push({ kind: "linear", space: "srgb", angle: i % 2 ? 0 : 90, stops });
  }
  layers.push({
    kind: "radial",
    space: "srgb",
    centre: { x: 0.5, y: 0.5 },
    radii: { x: 0.75, y: 0.75 },
    stops: [
      { position: 0.55, color: alpha(tint, 0) },
      { position: 1, color: alpha(tint, 0.4 * wear) },
    ],
  });
  return { ground: paper, layers };
}
