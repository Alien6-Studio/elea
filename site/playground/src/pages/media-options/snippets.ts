import type { PhotographicImageProps } from "@alien6-studio/elea-media/photographic/image";
import type { SurfaceSample } from "./SurfacePreview.js";

export function printCode(photo: PhotographicImageProps) {
  const lines = [
    'import { PhotographicImage } from "@alien6-studio/elea-media/photographic/image";',
    'import "@alien6-studio/elea-tokens/visuals.css";',
  ];
  if (photo.style) lines.unshift('import type { CSSProperties } from "react";');
  if (photo.recipe) {
    lines.unshift('import type { PhotoRecipe } from "@alien6-studio/elea-media/photographic";');
    lines.push("", "const recipe: PhotoRecipe = " + JSON.stringify(photo.recipe, null, 2) + ";");
  }
  return [
    ...lines, "", "export function EditorialPrint({ src, alt }: { src: string; alt: string }) {",
    "  return (", "    <PhotographicImage", "      src={src} alt={alt}",
    ...(photo.treatment ? ["      treatment=" + JSON.stringify(photo.treatment)] : []),
    ...(photo.recipe ? ["      recipe={recipe}"] : []),
    ...(photo.intensity === undefined ? [] : ["      intensity={" + photo.intensity + "}"]),
    "      className=" + JSON.stringify(photo.className),
    ...(photo.style ? ["      style={" + JSON.stringify(photo.style) + " as CSSProperties}"] : []),
    "    />", "  );", "}",
  ].join("\n");
}

export function surfaceCode({ gradient, pattern, material, relief, scale, light }: SurfaceSample) {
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
    "      material=" + JSON.stringify(material),
    "      relief={" + relief + "} scale={" + scale + "}",
    "      light={{ direction: " + light.direction + ", diffusion: " + light.diffusion + ", intensity: " + light.intensity + " }}",
    "    />", "  );", "}",
  ].join("\n");
}
