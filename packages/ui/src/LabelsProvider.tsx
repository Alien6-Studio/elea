"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { UiLabels } from "./labels.js";

const LabelsContext = createContext<UiLabels | undefined>(undefined);

export interface LabelsProviderProps {
  /** A set such as `en` or `fr`, or one of the host's own. */
  labels: UiLabels;
  children: ReactNode;
}

/** Supplies the labels of Pagination, MultiSelect, DateField, Calendar and PhoneInput once; a `labels` prop still wins. */
export function LabelsProvider({ labels, children }: Readonly<LabelsProviderProps>) {
  return <LabelsContext.Provider value={labels}>{children}</LabelsContext.Provider>;
}

/** The labels of one component: the provider's, overridden by those given to the component. */
export function useLabels<K extends keyof UiLabels>(component: K, given?: Partial<UiLabels[K]> | undefined): UiLabels[K] {
  const provided = useContext(LabelsContext)?.[component];
  if (!provided && !given) throw new Error(`The labels of ${component} are missing: pass \`labels\` or wrap the application in <LabelsProvider>.`);
  return { ...provided, ...given } as UiLabels[K];
}
