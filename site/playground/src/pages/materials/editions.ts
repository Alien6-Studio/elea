import { getComposition } from "@alien6-studio/elea-tokens/fields/collection";
import { photographs, type Photograph } from "../photography/corpus.js";
export const editions = {
  elevation: {
    title: "Occupied elevation",
    subject: "architecture",
    field: "red-earth", pattern: getComposition("red-earth")!.pattern,
    print: "soft-proof",
    ground: "#cdb997",
  },
  axis: { title: "Axial Works", subject: "product", field: "pumice", pattern: getComposition("pumice")!.pattern, print: "chalk-bypass", ground: "#a6acaf" },
  register: {
    title: "Counterphase",
    subject: "night",
    field: "heat-shelf", pattern: getComposition("heat-shelf")!.pattern,
    print: "register-print",
    ground: "#d46f3a",
  },
  console: {
    title: "Proof desk",
    subject: "nature",
    field: "borrowed-daylight", pattern: getComposition("borrowed-daylight")!.pattern,
    print: "carbon-matte",
    ground: "#60746e",
  },
} as const;
export type Edition = keyof typeof editions;
export const editionIds = Object.keys(editions) as Edition[];

export function subjectFor(id: Edition): Photograph {
  return photographs.find((p) => p.id === editions[id].subject)!;
}
