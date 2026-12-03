export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const right = (rect: Rect) => rect.x + rect.width;
const bottom = (rect: Rect) => rect.y + rect.height;
const area = (rect: Rect) => rect.width * rect.height;
export const contains = (rect: Rect, x: number, y: number) => x >= rect.x && x < right(rect) && y >= rect.y && y < bottom(rect);

export function assertRect(rect: Rect, positive = false): void {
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
