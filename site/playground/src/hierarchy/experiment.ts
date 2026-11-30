import { defineExperiment } from "@alien6-studio/elea-ui/experiments";
import { designs } from "./specimens.js";

export const hierarchyExperiment = defineExperiment({
  key: "elea-visual-hierarchy-r1",
  revision: "r1",
  variants: designs,
  fallback: "ledger",
});
