import type { Colour } from "./colour.js";

export interface SeriesCopy {
  index: number;
  /** Background colour; never the one of the copy to the left or above. */
  ground: Colour;
  /** The flat blocks laid on the key, none equal to the ground or to each other. */
  blocks: readonly Colour[];
  /** Offset between key and colour layers as fractions of the image short edge, different for every copy. */
  registration: { x: number; y: number };
}
export interface SeriesOptions {
  /** Cells per row; the left and upper neighbours are the ones checked. Defaults to `count`, a single row. */
  columns?: number;
  seed?: number;
  /** Flat blocks per copy, 1 to 3. */
  blocks?: number;
  /** Registration magnitude bounds, as fractions of the short edge. */
  registration?: { min: number; max: number };
}

function hash(index: number, seed: number) {
  let n = Math.imul(index ^ Math.imul(seed, 0x9e3779b1), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 0x100000000;
}
const goldenAngle = Math.PI * (3 - Math.sqrt(5));

/** N variants of one key from a palette: neighbouring grounds always differ and every copy is registered differently. Pure and deterministic in its arguments. */
export function series(palette: readonly Colour[], count: number, options: SeriesOptions = {}): SeriesCopy[] {
  const { columns = count, seed = 0, blocks = 2, registration = { min: 0.01, max: 0.04 } } = options;
  if (!Number.isInteger(count) || count < 1 || count > 1024) throw new RangeError("Declare between 1 and 1024 copies");
  if (!Number.isInteger(columns) || columns < 1) throw new RangeError("Declare a positive column count");
  if (!Number.isInteger(seed)) throw new RangeError("Expected an integer seed");
  if (!Number.isInteger(blocks) || blocks < 1 || blocks > 3) throw new RangeError("Declare one to three flat blocks");
  if (new Set(palette.map((c) => JSON.stringify(c))).size !== palette.length) throw new RangeError("Palette colours must be distinct");
  if (palette.length < Math.max(3, blocks + 1)) throw new RangeError("The palette needs three colours and one more than the blocks");
  if (!(registration.min >= 0 && registration.max >= registration.min && registration.max <= 0.1))
    throw new RangeError("Registration bounds ascend within 0 and 0.1");
  const grounds: number[] = [];
  return Array.from({ length: count }, (_, index) => {
    const taken = new Set([index % columns ? grounds[index - 1] : undefined, index >= columns ? grounds[index - columns] : undefined]);
    const open = palette.map((_, i) => i).filter((i) => !taken.has(i));
    const ground = open[Math.floor(hash(index, seed) * open.length)]!;
    grounds.push(ground);
    const rest = palette.map((_, i) => i).filter((i) => i !== ground);
    const start = Math.floor(hash(index + 0x10000, seed) * rest.length);
    const inks = Array.from({ length: blocks }, (_, k) => palette[rest[(start + k) % rest.length]!]!);
    // Golden-angle headings never repeat, so no two copies share an offset.
    const heading = index * goldenAngle + hash(seed, 7) * 2 * Math.PI;
    const size = registration.min + (registration.max - registration.min) * (0.5 + 0.5 * Math.sin(index * 1.7 + seed));
    return {
      index,
      ground: palette[ground]!,
      blocks: inks,
      registration: { x: Math.cos(heading) * size, y: Math.sin(heading) * size },
    };
  });
}
