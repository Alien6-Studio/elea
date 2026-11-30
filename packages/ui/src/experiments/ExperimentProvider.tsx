"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { readExperiment, type ExperimentDefinition, type ExperimentSelection, type ExperimentSnapshot } from "./core.js";

const Experiments = createContext<ReadonlyMap<string, ExperimentSnapshot> | undefined>(undefined);

export interface ExperimentProviderProps {
  readonly initial?: ExperimentSnapshot | undefined;
  readonly children: ReactNode;
}

/** Keeps the initial server assignment for the lifetime of this boundary. */
export function ExperimentProvider({ initial, children }: ExperimentProviderProps) {
  const inherited = useContext(Experiments);
  const [snapshot] = useState(() => initial);
  const value = useMemo(() => snapshot ? new Map(inherited).set(snapshot.key, snapshot) : inherited, [inherited, snapshot]);
  return <Experiments.Provider value={value}>{children}</Experiments.Provider>;
}

/** Reads the nearest assignment for this experiment, or its declared fallback. */
export function useExperiment<Variants extends Readonly<Record<string, unknown>>>(
  definition: ExperimentDefinition<Variants>,
): ExperimentSelection<Variants> {
  return readExperiment(definition, useContext(Experiments)?.get(definition.key));
}
