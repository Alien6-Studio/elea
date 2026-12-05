import type { GraphicInks } from "./inks.js";

/** Quantised sRGB samples. Isotherm uses eight equal steps on a straight Oklab path. */
export const dataInks = {
  survey: {
    light: ["#176777", "#99472e", "#685290", "#4b6a37", "#865774", "#816117"],
    dark: ["#6fc4d0", "#f59f78", "#b8a4ed", "#a4c88a", "#eaa4c6", "#dec16a"],
  },
  estuary: ["#f3f5ef", "#ced9d4", "#a9bdba", "#86a2a0", "#638887", "#406f6f", "#185658"],
  balance: ["#8d482e", "#af7d68", "#cfb2a4", "#eeeae2", "#a9b6bb", "#668595", "#23556f"],
  isotherm: ["#23304e", "#35455d", "#495b6c", "#5e727b", "#738989", "#8aa198", "#a1baa7", "#b9d3b6", "#d1edc5"],
} as const;

/** A serialisable ink set. Pass host paper, text and rule colours for a themed publication. */
export function createDataInks(
  appearance: "light" | "dark" = "light",
  sequence: "estuary" | "isotherm" = "estuary",
  surface?: Pick<GraphicInks, "paper" | "ink" | "rule">,
): GraphicInks {
  const dark = appearance === "dark";
  return {
    ...(surface ?? {
      paper: dark ? "#171e24" : "#ffffff",
      ink: dark ? "#eff2f1" : "#202d31",
      rule: dark ? "#829297" : "#667579",
    }),
    series: dataInks.survey[appearance],
    sequential: dataInks[sequence],
    diverging: dataInks.balance,
  };
}
