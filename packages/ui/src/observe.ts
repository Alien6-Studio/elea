import { scopeOf } from "./scope.js";

/** The shape of the design context that Alien6 Observe records; it is declared here so that neither package needs the other. */
export interface EleaObserveContext {
  readonly theme: string | null;
  readonly appearance: "light" | "dark" | null;
  readonly density: string | null;
  readonly experiment: null;
}

const autoAppearance = (dark: boolean) => (dark ? "dark" : "light");

/**
 * The theme, appearance and density an element shows, from its nearest ELEA scopes. An `auto`
 * appearance follows the colour scheme of the system. It reads attributes only, so it neither
 * records nor sends anything.
 */
export function eleaObserveContext(element: Element): EleaObserveContext {
  const scope = scopeOf(element);
  const appearance = scope["data-elea-appearance"];
  const dark = typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
  return {
    theme: scope["data-elea-theme"] ?? null,
    appearance: appearance === "auto" ? autoAppearance(dark) : appearance ?? null,
    density: scope["data-elea-density"] ?? null,
    experiment: null,
  };
}
