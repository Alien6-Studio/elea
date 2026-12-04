import type { Knot, Operation, PhotoRecipe, RGB } from "./recipe.js";

const curve = (...points: Knot[]): Operation => ({ kind: "curve", points });
const grade = (gain: RGB, saturation: number): Operation => ({ kind: "grade", gain, saturation });
const tone = (shadows: RGB, highlights: RGB): Operation => ({ kind: "tone", shadows, highlights });
const grain = (amount: number, seed: number): Operation => ({ kind: "grain", amount, seed });

function edition<Id extends string>(id: Id, family: string, title: string, note: string, ...operations: Operation[]) {
  const recipe: PhotoRecipe = { version: 1, space: "srgb", enabled: true, intensity: 1, dither: true, operations };
  return { id, family, title, note, recipe };
}

export const treatments = [
  edition(
    "silver-gelatin",
    "Silver",
    "Silver gelatin",
    "A cool white carries the highlights above a steep, charcoal toe.",
    tone([0.018, 0.023, 0.032], [0.98, 0.982, 0.97]),
    curve([0, 0], [0.2, 0.12], [0.55, 0.6], [0.85, 0.91], [1, 1]),
    grain(0.026, 311),
  ),
  edition(
    "soft-proof",
    "Silver",
    "Soft proof",
    "Warm paper compresses the brightest values. Open shadows retain a trace of sepia.",
    tone([0.09, 0.086, 0.076], [0.95, 0.91, 0.84]),
    curve([0, 0.03], [0.27, 0.32], [0.72, 0.73], [1, 0.94]),
  ),
  edition(
    "prussian-wash",
    "Cyanotype",
    "Prussian wash",
    "Prussian blue runs into pale cyan and the warm edge of paper.",
    tone([0.025, 0.13, 0.3], [0.89, 0.97, 0.94]),
    curve([0, 0], [0.28, 0.19], [0.7, 0.8], [1, 1]),
  ),
  edition(
    "blue-contact",
    "Cyanotype",
    "Blue contact",
    "Dense indigo holds shadow detail under a cooler, quieter blue midtone.",
    curve([0, 0.035], [0.3, 0.18], [0.75, 0.64], [1, 0.95]),
    tone([0.07, 0.055, 0.23], [0.79, 0.83, 0.94]),
    grain(0.033, 197),
  ),
  edition(
    "clay-proof",
    "Ochre",
    "Clay proof",
    "Yellow ochre opens the midtones while reds keep their separation from green.",
    grade([1.22, 0.98, 0.62], 0.7),
    curve([0, 0.04], [0.26, 0.27], [0.65, 0.73], [1, 0.97]),
  ),
  edition(
    "chalk-bypass",
    "Bleach",
    "Chalk bypass",
    "Reduced colour and a steep shoulder put edges and specular whites forward.",
    grade([1.02, 1.04, 1.03], 0.27),
    curve([0, 0], [0.28, 0.16], [0.6, 0.68], [0.91, 0.985], [1, 1]),
  ),
  edition(
    "lamp-edge",
    "Halation",
    "Lamp edge",
    "Light spreads from bright sources into neighbouring dark pixels with a red bias.",
    curve([0, 0.015], [0.38, 0.31], [0.8, 0.84], [1, 1]),
    { kind: "halation", threshold: 0.51, radius: 0.02, amount: 0.76 },
  ),
  edition(
    "amber-bloom",
    "Halation",
    "Amber bloom",
    "A broader warm spill and a soft shoulder join bright surfaces across a larger distance.",
    grade([1.12, 0.94, 0.81], 0.85),
    { kind: "halation", threshold: 0.34, radius: 0.045, amount: 0.58 },
    curve([0, 0.04], [0.55, 0.59], [1, 0.95]),
  ),
  edition(
    "blue-watch",
    "Nightfall",
    "Blue watch",
    "Blue-green shadows cool the frame. A luminance mask returns warmth to the lights.",
    grade([0.58, 0.79, 1.17], 0.75),
    { ...grade([1.48, 1.1, 0.77], 0.92), mask: [0.18, 0.66] },
    { kind: "vignette", amount: 0.38 },
  ),
  edition(
    "carbon-matte",
    "Matte",
    "Carbon matte",
    "Lifted blacks and grey highlights shorten the scale. Fine grain breaks up even skies.",
    curve([0, 0.15], [0.22, 0.245], [0.64, 0.62], [1, 0.9]),
    grade([0.97, 1.02, 1.04], 0.72),
    grain(0.023, 127),
  ),
  edition(
    "oxide-paper",
    "Matte",
    "Oxide paper",
    "A russet base rises beneath low values and gives way to pink-white highlights.",
    grade([1.29, 0.86, 0.78], 0.67),
    curve([0, 0.105], [0.31, 0.305], [0.7, 0.75], [1, 0.94]),
    grain(0.012, 811),
  ),
  edition(
    "register-print",
    "Chromatic Print",
    "Register print",
    "A three-dimensional ink table bends saturated corners toward teal, vermilion and citron.",
    {
      kind: "lut",
      size: 2,
      values: [
        0.045, 0.028, 0.08, 0.92, 0.18, 0.12, 0.18, 0.67, 0.29, 0.98, 0.86, 0.27, 0.16, 0.2, 0.67, 0.78, 0.32, 0.58,
        0.13, 0.77, 0.74, 0.99, 0.96, 0.88,
      ],
    },
    curve([0, 0], [0.24, 0.18], [0.68, 0.75], [1, 1]),
  ),
  edition(
    "lomo", "Cross-process", "Lomo",
    "Petrol shadows, saturated reds and honey-coloured lights fall into dark corners.",
    grade([0.85, 1.09, 1.17], 1.42),
    { ...grade([1.30, 1.05, 0.68], 1.06), mask: [0.09, 0.65] },
    curve([0, 0.016], [0.23, 0.135], [0.53, 0.59], [0.81, 0.91], [1, 0.985]),
    { kind: "vignette", amount: 0.78 }, grain(0.018, 273),
  ),
  edition(
    "wide-angle", "Optical", "Wide angle",
    "The centre expands gently and straight lines bow toward the edges of the frame.",
    { kind: "wide-angle", amount: 0.82 },
    { kind: "vignette", amount: 0.19 },
  ),
  edition(
    "redscale", "Cross-process", "Redscale",
    "Deep garnet shadows open into burnt orange and straw. Fine grain remains visible across the highlights.",
    { kind: "lut", size: 2, values: [
      0.07,0.015,0.035, 0.84,0.20,0.07, 0.66,0.31,0.09, 1,0.74,0.26,
      0.29,0.08,0.12, 0.81,0.28,0.15, 0.76,0.45,0.21, 1,0.91,0.64,
    ] },
    grain(0.025, 439),
  ),
] as const;

export type TreatmentId = (typeof treatments)[number]["id"];
