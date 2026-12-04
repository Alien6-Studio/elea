import { compileField, encodeRGB, luminance, mapGamut, type Field, type Texture } from "@alien6-studio/elea-tokens/fields";

export const wideFrame = { width: 576, height: 320 };
// The same portrait crop is sampled in the atlas, its static fallback and the downloadable originals.
export const printFrame = { width: 280, height: 1680 };
export function printColours(field: Field) {
  const { material: _screen, ...drawing } = field;
  const sample = compileField(drawing, printFrame);
  function colour(x: number, y: number) {
    const rgb = mapGamut(sample(x, y).rgb, "clip");
    const hex = "#" + encodeRGB(rgb).map((n) => Math.round(n * 255).toString(16).padStart(2, "0")).join("");
    return { hex, ink: luminance(rgb) > 0.179 ? "#111111" : "#ffffff" };
  }
  return {
    swatches: [0, 25, 50, 75, 100].map((position) => ({ position, ...colour(0.5, position / 100) })),
    titleInk: colour(0.12, 0.52).ink,
  };
}

export const screenNames: Record<Texture, string> = {
  engraving: "Hatching", currents: "Flow lines", aquatint: "Film grain", halftone: "Dot screen",
  strata: "Contours", woven: "Crosshatch", rings: "Ring screen", numerals: "Numerals",
  diamonds: "Diamond dots", scanlines: "Scanlines", triangles: "Triangle dots",
};
