import type { Knot, Operation, PhotoRecipe, RGB, Sharp } from "./recipe.js";

const curve = (...points: Knot[]): Operation => ({ kind: "curve", points });
const grade = (gain: RGB, saturation: number): Operation => ({ kind: "grade", gain, saturation });
const tone = (shadows: RGB, highlights: RGB): Operation => ({ kind: "tone", shadows, highlights });
const grain = (amount: number, seed: number): Operation => ({ kind: "grain", amount, seed });
const vignette = (amount: number): Operation => ({ kind: "vignette", amount });
const blur = (radius: number, sharp?: Sharp): Operation => ({ kind: "blur", radius, ...(sharp ? { sharp } : {}) });
const band = (y: number, extent: number, falloff: number): Sharp => ({ shape: "band", centre: [0.5, y], extent, falloff });
const spot = (extent: number, falloff: number): Sharp => ({ shape: "spot", centre: [0.5, 0.5], extent, falloff });

// A 9-node cube from a map of encoded sRGB values; red runs fastest.
function cube(map: (r: number, g: number, b: number) => RGB): Operation {
  const size = 9, values: number[] = [], clamp = (x: number) => Math.min(1, Math.max(0, x));
  for (let b = 0; b < size; b++)
    for (let g = 0; g < size; g++)
      for (let r = 0; r < size; r++)
        for (const v of map(r / (size - 1), g / (size - 1), b / (size - 1))) values.push(Math.round(clamp(v) * 1000) / 1000);
  return { kind: "lut", size, values };
}
const contrast = (x: number, k: number) => Math.min(1, Math.max(0, 0.5 + (x - 0.5) * k));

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
    { ...grade([1.3, 1.05, 0.68], 1.06), mask: [0.09, 0.65] },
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
      0.07,0.015,0.035, 0.84,0.2,0.07, 0.66,0.31,0.09, 1,0.74,0.26,
      0.29,0.08,0.12, 0.81,0.28,0.15, 0.76,0.45,0.21, 1,0.91,0.64,
    ] },
    grain(0.025, 439),
  ),
] as const;

export type TreatmentId = (typeof treatments)[number]["id"];

// The underlying techniques: one film process, lens or shutter each, faithful to how it forms the image.
// Aesthetics (a cinematographer, a treatment above) compose these; the system serves them by id.
export const techniques = [
  edition(
    "chrome-slide", "Slide film", "Chrome slide",
    "Hard sun on a mid-century reversal film: saturated reds, clean deep shadows, almost no grain.",
    curve([0, 0], [0.25, 0.18], [0.75, 0.82], [1, 1]), grade([1.05, 1, 0.94], 1.28), grain(0.018, 1935),
  ),
  edition(
    "instant-square", "Instant", "Instant square",
    "Lifted teal blacks, cream highlights and a soft edge, as a peel-apart or integral print develops.",
    curve([0, 0.08], [0.5, 0.52], [1, 0.92]), tone([0.06, 0.14, 0.14], [1, 0.97, 0.9]), grade([1, 1, 1], 0.9),
    { kind: "diffuse", radius: 0.004, amount: 0.25 }, vignette(0.3), grain(0.02, 1972),
  ),
  edition(
    "instant-mini", "Instant", "Instant mini",
    "A brighter, cooler instant print with open shadows and light corners.",
    curve([0, 0.06], [0.5, 0.56], [1, 0.95]), grade([0.97, 1, 1.04], 0.95), vignette(0.2), grain(0.015, 1998),
  ),
  edition(
    "light-leak", "Instant", "Light leak",
    "Orange light fogs the film from one corner of the frame.",
    { kind: "leak", origin: [1, 0], radius: 0.7, ink: [1, 0.55, 0.25], amount: 0.35 }, vignette(0.3), grain(0.02, 1973),
  ),
  edition(
    "surveillance", "Video", "Surveillance",
    "A wide, soft, nearly colourless video frame with raster lines and heavy noise.",
    { kind: "wide-angle", amount: 0.4 }, blur(0.002), curve([0, 0.04], [0.5, 0.55], [1, 0.9]),
    grade([0.95, 1.05, 0.95], 0.15), { kind: "scanlines", pitch: 0.006, amount: 0.35 }, grain(0.08, 1984),
  ),
  edition(
    "screen-plate", "Screen plate", "Screen plate",
    "Colour seen through a random mosaic of orange, green and violet grains, soft and dark at the edges.",
    curve([0, 0.05], [0.5, 0.5], [1, 0.93]), grade([1.02, 1, 0.97], 0.8),
    { kind: "mosaic", pitch: 0.004, inks: [[0.95, 0.45, 0.2], [0.35, 0.75, 0.3], [0.45, 0.35, 0.9]], amount: 0.6, seed: 1907 },
    { kind: "diffuse", radius: 0.006, amount: 0.3 }, vignette(0.4),
  ),
  edition(
    "double-exposure", "Exposure", "Double exposure",
    "A second, mirrored and enlarged exposure of the same frame is added as light over a near monochrome.",
    { kind: "echo", offset: [0.08, 0], scale: 1.15, mirror: true, amount: 0.45 },
    curve([0, 0.02], [0.5, 0.48], [1, 1]), grade([1, 1, 1.03], 0.3), grain(0.03, 1862),
  ),
  edition(
    "silver-plate", "Silver plate", "Silver plate",
    "A cool mirror-silver monochrome with a soft glow and a heavy, oval falloff.",
    grade([1, 1, 1], 0), curve([0, 0.03], [0.4, 0.34], [0.85, 0.86], [1, 0.95]),
    tone([0.08, 0.075, 0.07], [0.9, 0.93, 0.96]), { kind: "diffuse", radius: 0.008, amount: 0.35 }, vignette(0.65), grain(0.012, 1839),
  ),
  edition(
    "false-colour-infrared", "Infrared", "False-colour infrared",
    "What reflects green prints red, red prints green and the sky stays deep.",
    cube((r, g, b) => [contrast(g * 1.15, 1.2), r * 0.9, b * 0.95]),
  ),
  edition(
    "pinhole", "Lens", "Pinhole",
    "Everything equally soft, a wide view and a deep fall-off to the corners.",
    { kind: "wide-angle", amount: 0.25 }, blur(0.006), curve([0, 0.04], [0.5, 0.5], [1, 0.95]),
    grade([1.03, 1, 0.95], 0.78), vignette(0.88), grain(0.05, 1850),
  ),
  edition(
    "soft-focus", "Lens", "Soft focus",
    "Light spreads into the shadows around every bright edge; nothing is darkened.",
    { kind: "diffuse", radius: 0.022, amount: 0.6 }, { kind: "halation", threshold: 0.8, radius: 0.02, amount: 0.25 },
    curve([0, 0.06], [0.5, 0.54], [1, 0.97]), grade([1.02, 1, 0.98], 0.85),
  ),
  edition(
    "tilt-shift", "Lens", "Tilt-shift",
    "One level band stays sharp and the rest defocuses, with saturated colour, so the scene reads as a model.",
    blur(0.02, band(0.55, 0.08, 0.28)), curve([0, 0], [0.3, 0.25], [0.75, 0.82], [1, 1]), grade([1.03, 1, 0.97], 1.38),
  ),
  edition(
    "telephoto", "Lens", "Telephoto",
    "A sharp centre against a wide, even defocus, as a long lens separates its subject.",
    blur(0.025, spot(0.18, 0.18)), curve([0, 0.02], [0.5, 0.5], [1, 0.97]), grade([1.05, 1, 0.92], 1.05),
  ),
  edition(
    "macro", "Lens", "Macro",
    "A small sharp spot in a deep defocus, as at life-size magnification.",
    blur(0.035, spot(0.08, 0.12)), grade([1, 1, 1], 1.15),
  ),
  edition(
    "fisheye", "Lens", "Fisheye",
    "A full-frame barrel projection bends every straight line around the centre.",
    { kind: "fisheye", amount: 0.85, circle: false }, grade([1, 1, 1], 1.2),
  ),
  edition(
    "fisheye-circle", "Lens", "Circular fisheye",
    "The whole view fits a disc and the corners turn black.",
    { kind: "fisheye", amount: 0.85, circle: true }, grade([1, 1, 1], 1.2),
  ),
  edition(
    "panning", "Shutter", "Panning",
    "A slow shutter follows the subject: the centre holds while the background streaks level.",
    { kind: "motion", length: 0.09, angle: 0, sharp: spot(0.16, 0.12) }, curve([0, 0], [0.3, 0.24], [0.75, 0.82], [1, 1]),
  ),
  edition(
    "long-exposure", "Shutter", "Long exposure",
    "A tripod and a long shutter: a lower band holds still while everything moving above it streaks.",
    { kind: "motion", length: 0.08, angle: 0, sharp: band(0.62, 0.1, 0.18) }, curve([0, 0.02], [0.5, 0.5], [1, 0.98]),
  ),
] as const;

export type TechniqueId = (typeof techniques)[number]["id"];
