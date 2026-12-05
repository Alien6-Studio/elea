import { inlineChartPalettes, inlineConstructionPalette } from "./inks.js";
import { cartesianScene, type InlinePalette } from "./chart.js";
import { circularScene } from "./circular.js";
import type { ChartPresentation } from "./chart-presentation.js";
import { isCircularKind, isChart, type Graphic, type Chart } from "./model.js";
export function chartScene(spec: Chart, palette?: InlinePalette, presentation: ChartPresentation = {}) {
  return isCircularKind(spec.kind) ? circularScene(spec, palette, presentation) : cartesianScene(spec, palette, presentation);
}
import { constructionScene } from "./constructions.js";
import { sceneSVG } from "./svg.js";
export { sceneSVG } from "./svg.js";

export function createGraphic(spec: Graphic) {
  return isChart(spec) ? chartScene(spec) : constructionScene(spec);
}
/** Resolve an embedded figure against the host's semantic CSS tokens. */
export function createInlineGraphic(spec: Graphic, dark = false) {
  if (spec.inks || spec.appearance) return createGraphic(spec);
  if (isChart(spec)) return chartScene(spec, inlineChartPalettes[dark ? "dark" : "light"]);
  return constructionScene(spec, inlineConstructionPalette);
}
export function parseGraphic(json: string): Graphic {
  const spec = JSON.parse(json) as Graphic;
  createGraphic(spec);
  return spec;
}
/** Self-contained inline or downloadable SVG. Pass a unique prefix when composing figures in one document. */
export function exportSVG(spec: Graphic, id = "elea-graphic"): string {
  return sceneSVG(createGraphic(spec), id);
}
export function exportReact(spec: Graphic) {
  createGraphic(spec);
  const value = JSON.stringify(spec, null, 2)
    .replaceAll("<", String.raw`\u003c`)
    .replaceAll("\u2028", String.raw`\u2028`)
    .replaceAll("\u2029", String.raw`\u2029`);
  return `import { GraphicFigure } from "@alien6-studio/elea-graphics/react";\nimport type { Graphic } from "@alien6-studio/elea-graphics";\n\nconst graphic = ${value} satisfies Graphic;\n\nexport default function Figure() {\n  return <GraphicFigure spec={graphic} />;\n}\n`;
}
