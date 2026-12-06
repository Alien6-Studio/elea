// Contrast read from the rendered page: the ink is the computed colour, the ground is what the browser painted under
// the text once the text is made transparent. A photograph, a gradient or a texture under copy is measured as it is.
import type { Bitmap } from "./png.js";

export type Rgb = [number, number, number];

const channel = (c: number) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

/** WCAG relative luminance. */
export const luminance = ([r, g, b]: Rgb) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);

export function ratio(a: Rgb, b: Rgb) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** A translucent ink over its ground. */
export const over = ([r, g, b, a]: [number, number, number, number], [gr, gg, gb]: Rgb): Rgb =>
  [r * a + gr * (1 - a), g * a + gg * (1 - a), b * a + gb * (1 - a)];

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * The ground under a box, scaled by the device pixel ratio: the darkest and the lightest pixel past the 5 % tails
 * (so antialiasing and specks do not count) and the median. A ground that varies is judged at both ends.
 */
export function groundUnder(bitmap: Bitmap, box: Box, scale = 1): { dark: Rgb; light: Rgb; median: Rgb } | undefined {
  const x0 = Math.max(0, Math.floor(box.x * scale));
  const y0 = Math.max(0, Math.floor(box.y * scale));
  const x1 = Math.min(bitmap.width, Math.ceil((box.x + box.w) * scale));
  const y1 = Math.min(bitmap.height, Math.ceil((box.y + box.h) * scale));
  const step = Math.max(1, Math.floor(Math.sqrt(((x1 - x0) * (y1 - y0)) / 4096)));
  const pixels: { l: number; rgb: Rgb }[] = [];
  for (let y = y0; y < y1; y += step) {
    for (let x = x0; x < x1; x += step) {
      const i = (y * bitmap.width + x) * 4;
      const rgb: Rgb = [bitmap.data[i]!, bitmap.data[i + 1]!, bitmap.data[i + 2]!];
      pixels.push({ l: luminance(rgb), rgb });
    }
  }
  if (!pixels.length) return undefined;
  pixels.sort((a, b) => a.l - b.l);
  const at = (q: number) => pixels[Math.min(pixels.length - 1, Math.floor(q * pixels.length))]!.rgb;
  return { dark: at(0.05), light: at(0.95), median: at(0.5) };
}

/** The worst contrast of an ink against a ground read at its dark and light ends. */
export function worstContrast(ink: [number, number, number, number], ground: { dark: Rgb; light: Rgb; median: Rgb }) {
  const painted = over(ink, ground.median);
  return Math.min(ratio(painted, ground.dark), ratio(painted, ground.light));
}
