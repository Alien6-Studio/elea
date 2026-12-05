import { clamp } from "./colour.js";
import type { Texture } from "./material.js";

const fract = (x: number) => x - Math.floor(x);
const wave = (x: number) => Math.sin(2 * Math.PI * x);

// Centre lines on a 10 × 14 type grid. The open four, flagged one and curved
// shoulders keep the figures distinct at small optical sizes.
const figures = [
  [[6,1, 8,2, 9,5, 9,9, 8,12, 6,13, 4,13, 2,12, 1,9, 1,5, 2,2, 4,1, 6,1]],
  [[2,4, 5,1, 5,13], [2,13, 8,13]],
  [[1,4, 2,2, 4,1, 7,1, 9,3, 9,5, 8,7, 2,12, 1,13, 9,13]],
  [[1,2, 4,1, 7,1, 9,3, 8,5, 6,7, 4,7], [6,7, 8,8, 9,10, 8,12, 6,13, 3,13, 1,12]],
  [[8,13, 8,1, 7,1, 1,9, 10,9]],
  [[9,1, 2,1, 1,7, 4,6, 6,6, 8,7, 9,9, 9,10, 8,12, 6,13, 3,13, 1,12]],
  [[8,1, 5,2, 2,5, 1,8, 1,10, 2,12, 4,13, 6,13, 8,12, 9,10, 8,8, 6,7, 3,7, 1,9]],
  [[1,1, 9,1, 9,2, 6,7, 4,13]],
  [[5,7, 2,5, 2,3, 3,1, 7,1, 8,3, 8,5, 5,7, 2,9, 1,11, 3,13, 7,13, 9,11, 8,9, 5,7]],
  [[2,13, 5,12, 8,9, 9,6, 9,4, 8,2, 6,1, 4,1, 2,2, 1,4, 2,6, 4,7, 7,7, 9,5]],
];
const glyphWidth = 48, glyphHeight = 64;
const decimalPlaces = [100, 10, 1] as const;
function cutType() {
  return figures.map(paths => {
    const distances = new Float32Array(glyphWidth * glyphHeight).fill(Infinity);
    for (const path of paths) {
      for (let n = 2; n < path.length; n += 2) {
        const ax = path[n - 2]!, ay = path[n - 1]!;
        const dx = path[n]! - ax, dy = path[n + 1]! - ay;
        for (let y = 0; y < glyphHeight; y++) for (let x = 0; x < glyphWidth; x++) {
          const px = (x + 0.5) * 14 / glyphWidth - 2 - ax;
          const py = (y + 0.5) * 18 / glyphHeight - 2 - ay;
          const t = clamp((px * dx + py * dy) / (dx * dx + dy * dy));
          const i = y * glyphWidth + x;
          distances[i] = Math.min(distances[i]!, Math.hypot(px - t * dx, py - t * dy));
        }
      }
    }
    return distances;
  });
}
let typeCase: ReturnType<typeof cutType> | undefined;

// Screen coordinates count cells on the short edge. Feathering tracks the output
// pixel footprint, so the same plate can be read in a strip or a large proof.
export function printScreen(kind: Texture, seed: number, footprint: number, coverage?: number) {
  const phase = fract(seed * 0.61803398875);
  const feather = Math.min(0.18, Math.max(0.012, footprint));
  const edge = (distance: number) => clamp(0.5 - distance / feather);
  const rule = (position: number, halfWidth: number) => edge(Math.abs(fract(position) - 0.5) - halfWidth);
  if (kind === "numerals") {
    const glyphs = typeCase ??= cutType();
    return (u: number, v: number) => {
      // Three figures per register, with an em-space between groups.
      const col = Math.floor(u), row = Math.floor(v / 1.33);
      if (col % 4 === 3) return 0;
      const serial = (seed + 37 * row + Math.floor(col / 4) * 13) % 1000;
      const numeral = Math.floor(Math.abs(serial) / decimalPlaces[col % 4]!) % 10;
      const x = Math.floor(fract(u) * glyphWidth);
      const y = Math.floor(fract(v / 1.33) * glyphHeight);
      const distance = glyphs[numeral]![y * glyphWidth + x]!;
      return clamp(0.5 + (0.74 - distance) / Math.max(0.42, 14 * footprint));
    };
  }
  return (u: number, v: number) => {
    const row = Math.floor(v), offset = u + (row % 2) * 0.5 + phase;
    const x = fract(offset) - 0.5, y = fract(v) - 0.5;
    const breath = wave(u / 23 + phase) * wave(v / 31);
    switch (kind) {
      case "engraving": {
        const line = (u + v * 0.6) * 0.84 + 0.09 * wave(v / 19);
        return Math.max(rule(line, 0.065), 0.46 * rule(line + 0.22, 0.032));
      }
      case "currents": return rule(v + 0.47 * wave(u / 22 + phase) + 0.17 * wave(u / 11 + v / 27), 0.065 + 0.025 * breath);
      case "strata": return rule(v * 0.73 + 0.87 * wave(u / 27 + v / 36) + 0.13 * wave(u / 9 + phase), 0.085 + 0.045 * breath);
      case "halftone": return edge(Math.hypot(x, y) - (coverage === undefined ? 0.235 + 0.09 * breath : Math.sqrt(coverage / Math.PI)));
      case "rings": return edge(Math.abs(Math.hypot(x, y) - 0.29) - 0.047);
      case "diamonds": {
        const d = Math.abs(x) + Math.abs(y);
        return (Math.floor(offset) + row) % 3 === 0 ? edge(Math.abs(d - 0.31) - 0.052) : edge(d - 0.24);
      }
      case "triangles": {
        const h = (Math.floor(offset) + row) % 2 ? y : -y;
        return edge(Math.max(h - 0.24, Math.abs(x) * 0.866 - h * 0.5 - 0.15));
      }
      case "woven": {
        const warp = rule(u + 0.035 * wave(v / 2), 0.115);
        const weft = rule(v + phase, 0.09);
        return (Math.floor(u) + row) % 2 ? Math.max(warp, 0.42 * weft) : Math.max(weft, 0.42 * warp);
      }
      case "scanlines": return Math.max(rule(v + phase, 0.065), 0.28 * rule(v + phase + 0.27, 0.028));
      case "aquatint": {
        const dot = Math.imul(Math.floor(u * 3) + seed, 1597334677) ^ Math.imul(Math.floor(v * 3), 3812015801);
        const hash = Math.imul(dot ^ (dot >>> 16), 2246822507) >>> 0;
        const radius = 0.06 + 0.21 * ((hash >>> 16) / 65535);
        const cx = 0.27 + 0.46 * ((hash & 255) / 255);
        const cy = 0.27 + 0.46 * (((hash >>> 8) & 255) / 255);
        return edge(Math.hypot(fract(u * 3) - cx, fract(v * 3) - cy) - radius);
      }
    }
  };
}
