"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { UiLabels } from "./labels.js";

const LabelsContext = createContext<UiLabels | undefined>(undefined);

export interface LabelsProviderProps {
  /** A set such as `en` or `fr`, or one of the host's own. */
  labels: UiLabels;
  children: ReactNode;
}

/** Supplies component labels. Individual component props can override them. */
export function LabelsProvider({ labels, children }: Readonly<LabelsProviderProps>) {
  return <LabelsContext.Provider value={labels}>{children}</LabelsContext.Provider>;
}

/** The labels of one component: the provider's, overridden by those given to the component. */
export function useLabels<K extends keyof UiLabels>(component: K, given?: Partial<UiLabels[K]> | undefined, defaults?: UiLabels[K]): NonNullable<UiLabels[K]> {
  const provided = useContext(LabelsContext)?.[component];
  if (!provided && !given && !defaults) throw new Error(`The labels of ${component} are missing: pass \`labels\` or wrap the application in <LabelsProvider>.`);
  return { ...defaults, ...provided, ...given } as NonNullable<UiLabels[K]>;
}
