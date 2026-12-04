import { patternIds, type Pattern, type PatternId } from "@alien6-studio/elea-tokens/fields";
import { screenNames } from "../light/print.js";

function patternLabel(id: PatternId) {
  if (id in screenNames) return screenNames[id as keyof typeof screenNames];
  const shape = id.slice("mosaic-".length);
  return "Mosaic · " + shape;
}
export const patternOptions = [
  { value: "none", label: "None" },
  ...patternIds.map(value => ({ value, label: patternLabel(value) })),
];

export function savedPatternLabel(pattern: Exclude<Pattern, string>) {
  return [pattern.material && screenNames[pattern.material.kind], pattern.mosaic && ("Mosaic · " + pattern.mosaic.shape)]
    .filter(Boolean).join(" + ");
}
