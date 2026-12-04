import { CodeBlock } from "@alien6-studio/elea-ui";
import { getComposition } from "@alien6-studio/elea-tokens/fields/collection";
import { treatments } from "@alien6-studio/elea-media/photographic/collection";
import { activePrint, effectiveField, type Composition } from "./workspace.js";

function imageCode(c: Composition) {
  const print = activePrint(c);
  if (!print) return { jsx: '<img src={src} alt={alt} />' };
  const preset = treatments.find((item) => item.id === print.id);
  const named = preset && JSON.stringify({ ...print.recipe, intensity: 1 }) === JSON.stringify(preset.recipe);
  const settings = named
    ? `treatment="${print.id}" intensity={${print.recipe.intensity}}`
    : `recipe={${JSON.stringify(print.recipe)}}`;
  return {
    entry: 'import { PhotographicImage } from "@alien6-studio/elea-media/photographic/image";',
    jsx: `<PhotographicImage src={src} alt={alt} ${settings} />`,
  };
}

function patternProp(pattern: Composition["pattern"]) {
  if (pattern === "none") return "";
  const value = JSON.stringify(pattern);
  return typeof pattern === "string" ? ` pattern=${value}` : ` pattern={${value}}`;
}

function surfaceCode(c: Composition) {
  const field = effectiveField(c);
  const catalogField = c.field && getComposition(c.field.id);
  const named = c.enabled && catalogField && JSON.stringify(catalogField.gradient) === JSON.stringify(c.field?.recipe);
  const { material, relief, scale, light } = c.surface;
  const flat = material === "neutral" || relief === 0 || light.intensity === 0;
  if (!c.enabled || (!c.field && flat && c.pattern === "none")) {
    return { open: `<div style={{ backgroundColor: ${JSON.stringify(field.ground)} }}>`, close: "</div>" };
  }
  if (flat && named && c.pattern === "none") return {
    entry: 'import "@alien6-studio/elea-tokens/visuals.css";',
    open: `<div className="gradient-${catalogField.id}">`, close: "</div>",
  };
  const ground = c.field?.recipe ?? { ground: field.ground, layers: [] };
  const gradient = named ? JSON.stringify(catalogField.id) : `{${JSON.stringify(ground)}}`;
  const pattern = patternProp(c.pattern);
  return {
    entry: 'import { MaterialSurface } from "@alien6-studio/elea-media/material-surface";',
    open: `<MaterialSurface gradient=${gradient}${pattern}${c.surface.invert ? " invert" : ""} material="${material}"\n      relief={${relief}} scale={${scale}} light={${JSON.stringify(light)}}>`,
    close: "</MaterialSurface>",
  };
}

function productCode(c: Composition) {
  const image = imageCode(c);
  const surface = surfaceCode(c);
  const imports = [surface.entry, image.entry].filter(Boolean);
  return [
    ...imports, "", "export function ProductImage({ src, alt }: { src: string; alt: string }) {",
    "  return (", "    " + surface.open, "      " + image.jsx, "    " + surface.close, "  );", "}",
  ].join("\n").trimStart();
}
export function ProductExample({ composition }: Readonly<{ composition: Composition }>) {
  return (
    <details>
      <summary>Use these settings in a product</summary>
      <CodeBlock code={productCode(composition)} language="tsx" copyLabels={{ copy: "Copy JSX", copied: "Copied", selected: "Code selected", failed: "Copy unavailable" }} />
      <a href="/visual-utilities/">Visual utilities and image components</a>
    </details>
  );
}
