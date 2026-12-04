import { compileField, gradientField, rasterize, toDTCG, withPattern, type Field, type Layer, type Pattern } from "@alien6-studio/elea-tokens/fields";
import { getComposition } from "@alien6-studio/elea-tokens/fields/collection";
import { parseSurface, renderSurface, type Surface, type SurfaceRecipe } from "@alien6-studio/elea-tokens/materials";
import { parseRecipe, type PhotoRecipe } from "@alien6-studio/elea-media/photographic";
import { treatments } from "@alien6-studio/elea-media/photographic/collection";
import { editions, editionIds, type Edition } from "./editions.js";

export interface Composition {
  edition: Edition;
  source: string;
  variant: "spread" | "detail";
  enabled: boolean;
  surface: SurfaceRecipe;
  pattern: Pattern;
  field: { id: string; recipe: Field } | null;
  print: { id: string; recipe: PhotoRecipe } | null;
}
export interface Workspace {
  version: 2;
  slots: [Composition, Composition];
  active: 0 | 1;
  compare: boolean;
}
const settings: Record<Edition, [Surface, number, number, number, number, Composition["variant"]]> = {
  elevation: ["paper", 0.58, 18, 310, 0.65, "spread"],
  axis: ["alloy", 0.86, 22, 55, 0.19, "detail"],
  register: ["prism", 0.82, 4, 270, 0.22, "spread"],
  console: ["porcelain", 0.32, 7, 310, 0.7, "spread"],
};
export function namedField(id: string): Composition["field"] {
  const match = getComposition(id);
  return match ? { id, recipe: structuredClone(match.gradient) } : null;
}
export function namedPrint(id: string): Composition["print"] {
  const match = treatments.find((t) => t.id === id);
  return match ? { id, recipe: structuredClone(match.recipe) } : null;
}
function authoredPattern(field?: Field): Pattern {
  if (!field?.material && !field?.mosaic) return "none";
  return {
    ...(field.material && { material: structuredClone(field.material) }),
    ...(field.mosaic && { mosaic: structuredClone(field.mosaic) }),
  };
}
export function editionPreset(edition: Edition): Composition {
  const [material, relief, scale, direction, diffusion, variant] = settings[edition];
  return {
    edition,
    source: editions[edition].subject,
    variant,
    enabled: true,
    surface: { version: 1, material, relief, scale, light: { direction, diffusion, intensity: 1 } },
    field: namedField(editions[edition].field),
    pattern: structuredClone(editions[edition].pattern),
    print: namedPrint(editions[edition].print),
  };
}
export function newWorkspace(id: string | null): Workspace {
  const edition = editionIds.find((key) => key === id) ?? "elevation";
  return {
    version: 2,
    slots: [editionPreset(edition), editionPreset(edition === "axis" ? "elevation" : "axis")],
    active: 0,
    compare: false,
  };
}
function parseComposition(value: Composition, legacy: boolean): Composition {
  if (
    !value ||
    !editionIds.includes(value.edition) ||
    value.source !== editions[value.edition].subject ||
    !["spread", "detail"].includes(value.variant) ||
    typeof value.enabled !== "boolean"
  )
    throw new TypeError("Invalid composition");
  if (value.field !== null) {
    const layers = value.field.recipe.layers;
    if (
      !Array.isArray(layers) ||
      layers.length > 16 ||
      layers.some((l: Layer) =>
        l.kind === "mesh"
          ? l.rows.length > 32 || l.rows.some((r) => r.length > 32)
          : !["linear", "conic", "radial"].includes(l.kind) || l.stops.length > 64,
      )
    )
      throw new RangeError("Unsupported field extent");
    if (!getComposition(value.field.id)) throw new TypeError("Unknown field reference");
    compileField(value.field.recipe, { width: 1, height: 1 })(0.5, 0.5);
  }
  if (value.print !== null) {
    const printId = value.print.id;
    if (!treatments.some((t) => t.id === printId)) throw new TypeError("Unknown print reference");
    parseRecipe(value.print.recipe);
  }
  const pattern = legacy ? authoredPattern(value.field?.recipe) : value.pattern;
  const field = value.field && { ...value.field, recipe: gradientField(value.field.recipe) };
  const clean = field?.recipe ?? { ground: editions[value.edition].ground, layers: [] };
  compileField(withPattern(clean, pattern), { width: 1, height: 1 })(0.5, 0.5);
  return { ...value, field, pattern, surface: parseSurface(value.surface) };
}
export function readWorkspace(input: unknown): Workspace {
  const w = input as Omit<Workspace, "version"> & { version: number };
  if (
    (w?.version !== 1 && w?.version !== 2) ||
    !Array.isArray(w.slots) ||
    w.slots.length !== 2 ||
    !(w.active === 0 || w.active === 1) ||
    typeof w.compare !== "boolean"
  )
    throw new TypeError("Expected a version 1 or 2 studio pair");
  return {
    version: 2,
    active: w.active,
    compare: w.compare,
    slots: [parseComposition(w.slots[0], w.version === 1), parseComposition(w.slots[1], w.version === 1)],
  };
}
export const planeSize = { width: 256, height: 256 };
export function effectiveField(c: Composition): Field {
  const solid: Field = { ground: editions[c.edition].ground, layers: [] };
  return c.enabled ? withPattern(c.field?.recipe ?? solid, c.pattern) : solid;
}
export function basePlane(field: Field) {
  return { ...planeSize, data: rasterize(field, planeSize, "clip", false) };
}
export function finishPlane(base: ReturnType<typeof basePlane>, c: Composition) {
  return c.enabled ? renderSurface(base, c.surface) : base;
}
export function surfaceTokens(c: Composition) {
  return {
    ...toDTCG(effectiveField(c)),
    $extensions: { "com.alien6.elea.surface": { ...c.surface, material: c.enabled ? c.surface.material : "neutral" } },
  };
}

export function activePrint(c: Composition) {
  const print = c.print;
  return c.enabled && print?.recipe.enabled && print.recipe.intensity > 0 ? print : null;
}

export function ticket(c: Composition) {
  const material = c.enabled ? c.surface.material : "neutral";
  const printId = activePrint(c)?.id;
  const print = treatments.find((t) => t.id === printId)?.title;
  const intensity = c.print?.recipe.intensity ?? 1;
  const strength = intensity < 1 ? " · " + Math.round(intensity * 100) + "%" : "";
  return {
    materialLabel: material[0]!.toUpperCase() + material.slice(1),
    fieldLabel: (c.enabled && c.field && getComposition(c.field.id)?.title) || "Solid ground",
    printLabel: print ? print + strength : "Original",
  };
}
