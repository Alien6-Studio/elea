import { channels, contrast } from "../../../../packages/tokens/src/contrast.js";

export { contrast };

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ColourRegion {
  readonly rect: Rect;
  readonly ink: string;
}

const right = (rect: Rect) => rect.x + rect.width;
const bottom = (rect: Rect) => rect.y + rect.height;
const area = (rect: Rect) => rect.width * rect.height;
const contains = (rect: Rect, x: number, y: number) => x >= rect.x && x < right(rect) && y >= rect.y && y < bottom(rect);

function assertRect(rect: Rect, positive = false): void {
  if (![rect.x, rect.y, right(rect), bottom(rect)].every(Number.isFinite)
    || rect.width < 0 || rect.height < 0 || (positive && !(area(rect) > 0 && Number.isFinite(area(rect))))) {
    throw new RangeError("Expected finite rectangle bounds and valid dimensions");
  }
}

/** Free rectangles partition the frame. Overlapping occupied boxes are counted once. */
export function measureSpace(frame: Rect, occupied: readonly Rect[]) {
  assertRect(frame, true);
  const clipped = occupied.flatMap(rect => {
    assertRect(rect);
    const x = Math.max(frame.x, rect.x);
    const y = Math.max(frame.y, rect.y);
    const width = Math.min(right(frame), right(rect)) - x;
    const height = Math.min(bottom(frame), bottom(rect)) - y;
    return width > 0 && height > 0 ? [{ x, y, width, height }] : [];
  });
  const edges = [...new Set([frame.y, bottom(frame), ...clipped.flatMap(rect => [rect.y, bottom(rect)])])].sort((a, b) => a - b);
  const empty: Rect[] = [];
  for (let i = 1; i < edges.length; i++) {
    const y = edges[i - 1]!;
    const height = edges[i]! - y;
    let remainingX = frame.x;
    const spans = clipped.filter(rect => rect.y <= y && bottom(rect) > y).sort((a, b) => a.x - b.x);
    for (const rect of spans) {
      if (rect.x > remainingX) empty.push({ x: remainingX, y, width: rect.x - remainingX, height });
      remainingX = Math.max(remainingX, right(rect));
    }
    if (remainingX < right(frame)) empty.push({ x: remainingX, y, width: right(frame) - remainingX, height });
  }
  const freeArea = empty.reduce((sum, rect) => sum + area(rect), 0);
  const emptyByThird = Array.from({ length: 3 }, (_, third) => {
    const height = frame.height / 3;
    const start = frame.y + third * height;
    const free = empty.reduce((sum, rect) => sum + Math.max(0, Math.min(start + height, bottom(rect)) - Math.max(start, rect.y)) * rect.width, 0);
    return free / (height * frame.width);
  });
  return { empty, freeArea, occupiedFraction: Math.max(0, 1 - freeArea / area(frame)), emptyByThird };
}

/** Signed residuals against a declared guide pair. A positive residual is to the right or below. */
export function alignment(rect: Rect, guide: Readonly<{ x: number; y: number }>) {
  return { x: rect.x - guide.x, y: rect.y - guide.y };
}

/** Euclidean separation of two axis-aligned boxes, zero for contact or overlap. */
export function separation(a: Rect, b: Rect) {
  return Math.hypot(Math.max(0, a.x - right(b), b.x - right(a)), Math.max(0, a.y - bottom(b), b.y - bottom(a)));
}

/** Dimension-only check. A rendered target can require the spacing and exceptions in WCAG 2.5.8. */
export function targetDimensions(rect: Rect, reference = 24) {
  assertRect(rect);
  if (!Number.isFinite(reference) || reference <= 0) throw new RangeError("Expected a positive target reference");
  return { width: rect.width, height: rect.height, fitsReference: Math.min(rect.width, rect.height) >= reference };
}

type Lab = readonly [number, number, number];
const linear = (channel: number) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

/** CSS Color 4 linear sRGB to Oklab for opaque six-digit sRGB swatches. */
function oklab(ink: string): Lab {
  if (!/^#[a-f\d]{6}$/i.test(ink)) throw new TypeError("Expected opaque #RRGGBB colour");
  const [r, g, b] = channels(ink).map(channel => linear(channel / 255)) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}

const distance = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export function colourDifference(a: string, b: string) {
  return distance(oklab(a), oklab(b));
}

export interface ContrastCell {
  readonly x: number;
  readonly y: number;
  readonly value: number;
}

/** Samples the topmost region at each cell centre and compares it with its mean surround. */
export function sampleContrast(frame: Rect, background: string, regions: readonly ColourRegion[], columns = 32, rows = 24) {
  assertRect(frame, true);
  if (![columns, rows].every(count => Number.isInteger(count) && count >= 2 && count <= 96)) {
    throw new RangeError("Expected two to 96 samples per axis");
  }
  const fill = oklab(background);
  const layers = [...regions].reverse().map(({ rect, ink }) => {
    assertRect(rect);
    return { rect, lab: oklab(ink) };
  });
  const width = frame.width / columns;
  const height = frame.height / rows;
  const samples = Array.from({ length: columns * rows }, (_, index) => {
    const x = frame.x + (index % columns + 0.5) * width;
    const y = frame.y + (Math.floor(index / columns) + 0.5) * height;
    return { x, y, lab: layers.find(({ rect }) => contains(rect, x, y))?.lab ?? fill };
  });

  // A summed-area table per channel keeps the cost of each surround independent of its radius.
  const stride = columns + 1;
  const table = [0, 1, 2].map(channel => {
    const sums = new Float64Array(stride * (rows + 1));
    samples.forEach(({ lab }, index) => {
      const position = (Math.floor(index / columns) + 1) * stride + index % columns + 1;
      sums[position] = lab[channel]! + sums[position - 1]! + sums[position - stride]! - sums[position - stride - 1]!;
    });
    return sums;
  });
  return {
    width, height,
    map(radius: number): ContrastCell[] {
      if (!Number.isInteger(radius) || radius < 1 || radius > 96) throw new RangeError("Expected a positive sample radius up to 96");
      return samples.map(({ x, y, lab }, index) => {
        const col = index % columns;
        const row = Math.floor(index / columns);
        const x0 = Math.max(0, col - radius);
        const y0 = Math.max(0, row - radius);
        const x1 = Math.min(columns, col + radius + 1);
        const y1 = Math.min(rows, row + radius + 1);
        const count = (x1 - x0) * (y1 - y0) - 1;
        const mean = table.map((sums, channel) =>
          (sums[y1 * stride + x1]! - sums[y0 * stride + x1]! - sums[y1 * stride + x0]! + sums[y0 * stride + x0]! - lab[channel]!) / count,
        ) as [number, number, number];
        return { x, y, value: distance(lab, mean) };
      });
    },
  };
}

/** Mean sampled contrast inside a declared role box, absent when no sample centre lands inside. */
export function roleContrast(cells: readonly ContrastCell[], rect: Rect) {
  const inside = cells.filter(cell => contains(rect, cell.x, cell.y));
  return inside.length ? inside.reduce((sum, cell) => sum + cell.value, 0) / inside.length : null;
}
