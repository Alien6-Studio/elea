import type { PhotographicImageProps } from "@alien6-studio/elea-media/photographic/image";
import type { SurfaceSample } from "./SurfacePreview.js";

export function printCode(photo: PhotographicImageProps, page: boolean) {
  const lines = [
    'import { ' + (page ? "PhotographicDirection, " : "") + 'PhotographicImage } from "@alien6-studio/elea-media/photographic/image";',
    'import "@alien6-studio/elea-tokens/visuals.css";',
  ];
  if (page) lines.push('import "./facade-print.css";');
  if (photo.style) lines.unshift('import type { CSSProperties } from "react";');
  if (photo.recipe) {
    lines.unshift('import type { PhotoRecipe } from "@alien6-studio/elea-media/photographic";');
    lines.push("", "const recipe: PhotoRecipe = " + JSON.stringify(photo.recipe, null, 2) + ";");
  }
  const settings = [
    ...(photo.treatment ? ["treatment=" + JSON.stringify(photo.treatment)] : []),
    ...(photo.recipe ? ["recipe={recipe}"] : []),
    ...(photo.intensity === undefined ? [] : ["intensity={" + photo.intensity + "}"]),
  ];
  const image = [
    "src={src} alt={alt}", "className=" + JSON.stringify(photo.className),
    ...(photo.style ? ["style={" + JSON.stringify(photo.style) + " as CSSProperties}"] : []),
  ];
  const jsx = page ? [
    "    <PhotographicDirection" + (settings.length ? " " + settings.join(" ") : "") + ">",
    '      <article className="facade-spread">',
    "        <header><span>Architecture</span><h3>Occupied elevation</h3></header>",
    "        <PhotographicImage " + image.join(" ") + " />",
    "        <footer>Windows, awnings and washing lines on a Hong Kong façade.</footer>",
    "      </article>", "    </PhotographicDirection>",
  ] : ["    <PhotographicImage", ...[image[0], ...settings, ...image.slice(1)].map(line => "      " + line), "    />"];
  return [...lines, "", "export function EditorialPrint({ src, alt }: { src: string; alt: string }) {",
    "  return (", ...jsx, "  );", "}"].join("\n");
}

export function surfaceCode({ gradient, pattern, material, invert, relief, scale, light }: SurfaceSample) {
  const lines = [
    'import { MaterialSurface } from "@alien6-studio/elea-media/material-surface";',
    'import "@alien6-studio/elea-tokens/visuals.css";',
    'import "./lit-surface.css";',
  ];
  if (typeof gradient !== "string") {
    lines.unshift('import type { Field } from "@alien6-studio/elea-tokens/fields";');
    lines.push("", "const field: Field = " + JSON.stringify(gradient, null, 2) + ";");
  }
  return [
    ...lines, "", "export function LitSurface() {", "  return (", "    <MaterialSurface",
    '      className="lit-surface__sample"',
    "      gradient=" + (typeof gradient === "string" ? JSON.stringify(gradient) : "{field}"),
    "      pattern=" + (typeof pattern === "string" ? JSON.stringify(pattern) : "{" + JSON.stringify(pattern) + "}"),
    ...(invert ? ["      invert"] : []),
    "      material=" + JSON.stringify(material),
    "      relief={" + relief + "} scale={" + scale + "}",
    "      light={{ direction: " + light.direction + ", diffusion: " + light.diffusion + ", intensity: " + light.intensity + " }}",
    "    />", "  );", "}",
  ].join("\n");
}
