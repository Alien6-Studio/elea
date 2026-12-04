import { clamp, unit } from "./colour.js";
import type { Frame, Point } from "./model.js";

export const tileShapes = ["squares", "bricks", "triangles", "diamonds"] as const;
export type TileShape = (typeof tileShapes)[number];

export interface Mosaic {
  shape: TileShape;
  /** Grid units on the shorter frame edge. Bricks span two units, diamonds have unit diagonals. */
  cells: number;
  /** Fraction of the distance from each point to its tile's representative sample. */
  mix: number;
}

const stagger = (column: number, row: number) => ((column + row) % 2 === 0 ? 0.26 : -0.26);

function representative(shape: TileShape, u: number, v: number): Point {
  const column = Math.floor(u);
  const row = Math.floor(v);
  switch (shape) {
    case "squares":
      return { x: column + 0.5, y: row + 0.5 + stagger(column, row) };
    case "bricks": {
      const offset = row % 2;
      const brick = Math.floor((u - offset) / 2);
      return { x: 2 * brick + offset + 1, y: row + 0.5 + stagger(brick, row) };
    }
    case "triangles": {
      const reflected = (column + row) % 2 === 0;
      const localX = u - column;
      const lower = v - row > (reflected ? 1 - localX : localX);
      const cy = lower ? 2 / 3 : 1 / 3;
      return { x: column + (reflected ? cy : 1 - cy), y: row + cy };
    }
    case "diamonds": {
      const a = Math.floor(u + v) + 0.5;
      const b = Math.floor(v - u) + 0.5;
      return { x: (a - b) / 2, y: (a + b) / 2 };
    }
  }
}

export function mosaicCoordinates({ shape, cells, mix }: Mosaic, { width, height }: Frame) {
  if (!tileShapes.includes(shape) || !Number.isInteger(cells) || cells < 2 || cells > 80 || !unit(mix))
    throw new RangeError("Choose a tile shape, 2–80 grid units and a mix in [0,1]");
  if (mix === 0) return undefined;
  const pitch = Math.min(width, height) / cells;
  const sx = width / pitch;
  const sy = height / pitch;
  return (x: number, y: number): Point => {
    const tile = representative(shape, x * sx, y * sy);
    return { x: (1 - mix) * x + mix * clamp(tile.x / sx), y: (1 - mix) * y + mix * clamp(tile.y / sy) };
  };
}
