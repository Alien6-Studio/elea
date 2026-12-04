import { textures, type Texture } from "./material.js";
import { tileShapes, type TileShape } from "./mosaic.js";
import type { Field } from "./model.js";

export type FieldPattern = Pick<Field, "material" | "mosaic">;
export type PatternId = Texture | `mosaic-${TileShape}`;
export type Pattern = PatternId | "none" | FieldPattern;
const mosaics = tileShapes.map(shape => [`mosaic-${shape}` as const, shape] as const);
export const patternIds: readonly PatternId[] = [...textures, ...mosaics.map(([id]) => id)];

/** The continuous colour field, including mesh geometry and the original layer order. */
export function gradientField({ ground, layers }: Field): Field {
  return { ground, layers };
}

/** Replace the screen and mosaic independently of the colour field and the lit finish. */
function applyPattern(field: Field, pattern: Pattern): Field {
  const gradient = gradientField(field);
  if (pattern === "none") return gradient;
  if (typeof pattern === "string") {
    const mosaic = mosaics.find(([id]) => id === pattern);
    if (mosaic) return { ...gradient, mosaic: { shape: mosaic[1], cells: 24, mix: 1 } };
    if (!textures.includes(pattern as Texture)) throw new RangeError("Unknown field pattern");
    return { ...gradient, material: { kind: pattern as Texture, drawing: 2, frequency: 32, strength: 0.32,
      seed: 1, scale: "short-edge", fade: 0.09, ink: "#20242a" } };
  }
  if (!pattern || (!pattern.material && !pattern.mosaic)) throw new TypeError("Expected a print screen or mosaic");
  if (pattern.material) gradient.material = pattern.material;
  if (pattern.mosaic) gradient.mosaic = pattern.mosaic;
  return gradient;
}

/** White ink affects only printed marks. Mosaics and the underlying gradient retain their colours. */
export function withPattern(field: Field, pattern?: Pattern, invert = false): Field {
  const result = pattern === undefined ? field : applyPattern(field, pattern);
  return invert && result.material ? { ...result, material: { ...result.material, ink: "#ffffff" } } : result;
}
