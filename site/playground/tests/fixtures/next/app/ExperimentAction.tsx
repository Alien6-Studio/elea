"use client";

import { Button } from "@alien6-studio/elea-ui";
import { useExperiment, type ExperimentDefinition } from "@alien6-studio/elea-ui/experiments";

export type ActionVariant = { label: string; tone: "primary" | "secondary" };

export function ExperimentAction<Variants extends Readonly<Record<string, ActionVariant>>>(
  { definition }: { definition: ExperimentDefinition<Variants> },
) {
  const { snapshot, value } = useExperiment(definition);
  return <Button variant={value.tone} data-arm={snapshot.arm}>{value.label}</Button>;
}
