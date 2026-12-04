import { clamp, fromLinear, toLinear, type Triple } from "../fields/colour.js";

/** Optical metaphors for a flat print. All coefficients are artistic choices. */
export const surfaces = {
  neutral: {
    construction: "Unmodified ground.",
    use: "Identity and faithful artwork.",
    limit: "No relief or reflection.",
    gloss: 0,
  },
  paper: {
    construction: "Fine fibres cross a soft, broad tooth.",
    use: "Edition margins and book bindings.",
    limit: "Fibre is procedural at one reference scale.",
    gloss: 0.03,
  },
  alloy: {
    construction: "Parallel tool marks interrupt a long highlight.",
    use: "Instrument scales and product mounts.",
    limit: "The highlight contains no reflected scene.",
    gloss: 0.54,
  },
  obsidian: {
    construction: "Oblique fracture planes break a hard sheen.",
    use: "Dark plinths and cut edges.",
    limit: "No transmission through glass.",
    gloss: 0.41,
  },
  frost: {
    construction: "Overlapping granular slopes scatter the highlight.",
    use: "Quiet separators and translucent-looking inserts.",
    limit: "The substrate remains opaque when its input is opaque.",
    gloss: 0.18,
  },
  canvas: {
    construction: "Warp and weft alternate at each crossing.",
    use: "Bindings and textile panels.",
    limit: "Fine threads merge when downsampled.",
    gloss: 0.06,
  },
  concrete: {
    construction: "Coarse aggregate interrupts a low-frequency swell.",
    use: "Plinths and architectural surrounds.",
    limit: "Aggregate has no cast shadow.",
    gloss: 0.04,
  },
  porcelain: {
    construction: "A continuous bowed plane carries a glaze.",
    use: "Pale proof surrounds and sample rails.",
    limit: "Glaze does not transmit subsurface light.",
    gloss: 0.38,
  },
  prism: {
    construction: "Repeating facets split the highlight into three colour weights.",
    use: "Folded colour studies.",
    limit: "Colour separation is an authored RGB shift.",
    gloss: 0.36,
  },
  carbon: {
    construction: "Paired diagonal tows cross a ribbed ground.",
    use: "Technical scales and dark equipment.",
    limit: "The weave is a periodic graphic.",
    gloss: 0.22,
  },
} as const;
export type Surface = keyof typeof surfaces;
export const defaultMaterialScale = 32;
export interface SurfaceRecipe {
  version: 1;
  material: Surface;
  invert?: boolean;
  relief: number;
  scale: number;
  light: { direction: number; diffusion: number; intensity: number };
}
export interface SurfaceRaster {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}
const unit = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object";

export function parseSurface(value: unknown): SurfaceRecipe {
  if (
    !record(value) ||
    value.version !== 1 ||
    typeof value.material !== "string" ||
    !Object.hasOwn(surfaces, value.material) ||
    (value.invert !== undefined && typeof value.invert !== "boolean") ||
    !unit(value.relief) ||
    typeof value.scale !== "number" ||
    !(value.scale >= 1 && value.scale <= 32)
  )
    throw new RangeError("Invalid version 1 surface or relief scale");
  const light = value.light;
  if (
    !record(light) ||
    typeof light.direction !== "number" ||
    !(light.direction >= 0 && light.direction <= 360) ||
    !unit(light.diffusion) ||
    !unit(light.intensity)
  )
    throw new RangeError("Invalid surface light");
  return {
    version: 1,
    material: value.material as Surface,
    ...(value.invert !== undefined && { invert: value.invert }),
    relief: value.relief,
    scale: value.scale,
    light: { direction: light.direction, diffusion: light.diffusion, intensity: light.intensity },
  };
}
const tau = Math.PI * 2;
const wave = (v: number) => Math.sin(tau * v);
const tooth = (v: number) => 2 * (v - Math.floor(v)) - 1;

type Slope = (u: number, v: number) => readonly [number, number];
const slopes: Record<Exclude<Surface, "neutral">, Slope> = {
  paper: (u, v) => [0.19 * wave(u + v * 0.17), 0.23 * wave(2.3 * v + 0.2 * wave(u))],
  alloy: (u, v) => [0.04 * wave(u * 0.3), 0.74 * wave(2 * v + 0.12 * wave(u * 0.2))],
  obsidian: (u, v) => [0.75 * tooth(u * 0.35 + v * 0.18), 0.36 * tooth(v * 0.33 - u * 0.26)],
  frost: (u, v) => [0.47 * wave(1.7 * u + wave(v)), 0.41 * wave(1.9 * v + wave(u * 0.8))],
  canvas: (u, v) => [0.6 * wave(u) * wave(v * 0.5), 0.6 * wave(v) * wave(u * 0.5 + 0.25)],
  concrete: (u, v) => [0.5 * tooth(u + 0.27 * wave(v)) + 0.2 * wave(v * 0.2), 0.38 * tooth(v * 1.1 + wave(u * 0.8))],
  porcelain: (u, v) => [0.28 * wave(u * 0.1 + v * 0.06), 0.18 * wave(v * 0.13)],
  prism: (u, v) => [0.8 * tooth(0.65 * u + 0.28 * v), 0.25 * tooth(v * 0.4)],
  carbon: (u, v) => [0.52 * wave(u + v) * wave((v - u) * 0.5), 0.4 * wave(v - u) * wave((v + u) * 0.5)],
};
const decoded = Array.from({ length: 256 }, (_, i) => toLinear("srgb", [i / 255, 0, 0])[0]);
function validateRaster({ width, height, data }: SurfaceRaster) {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width * height > 16_777_216 ||
    !(data instanceof Uint8ClampedArray) ||
    data.length !== width * height * 4
  )
    throw new RangeError("Invalid RGBA8 plane");
}

/** A grazing directional source and a fixed viewer above the plane. Azimuth is clockwise from up. */
export function renderSurface(source: SurfaceRaster, settings: SurfaceRecipe): SurfaceRaster {
  validateRaster(source);
  const recipe = parseSurface(settings);
  const { material } = recipe;
  const result = { width: source.width, height: source.height, data: new Uint8ClampedArray(source.data) };
  if (material !== "neutral" && recipe.relief > 0 && recipe.light.intensity > 0) {
    applyLighting(result, material, recipe);
  }
  return result;
}

function applyLighting(
  { width, height, data }: SurfaceRaster,
  material: Exclude<Surface, "neutral">,
  { relief, scale, light, invert }: SurfaceRecipe,
) {
  const angle = ((light.direction % 360) * Math.PI) / 180,
    dx = Math.sin(angle),
    dy = -Math.cos(angle);
  const spread = 1 - light.diffusion,
    gloss = surfaces[material].gloss;
  const response = slopes[material],
    short = Math.min(width, height);
  for (let pixel = 0; pixel < width * height; pixel++) {
    const i = 4 * pixel;
    const x = pixel % width;
    const y = Math.floor(pixel / width);
    if (data[i + 3] === 0) continue;
    const nx = (x + 0.5) / width - 0.5,
      ny = (y + 0.5) / height - 0.5;
    const [sx, sy] = response(((x + 0.5) * scale) / short, ((y + 0.5) * scale) / short);
    const facing = (sx * dx + sy * dy) / Math.hypot(sx, sy, 1);
    const position = nx * dx + ny * dy;
    const modulation = relief * light.intensity * spread * (0.6 * facing + 0.55 * position);
    // White relief deposits light in the recesses of the same drawing.
    const deposit = invert ? Math.max(0, -modulation) : 0;
    const gain = invert ? 1 - deposit : 1 + modulation;
    const lobe = clamp(0.5 + position * 0.8 + 0.44 * facing);
    const shine = relief * light.intensity * gloss * (0.018 * light.diffusion + spread * lobe ** (2 + 6 * spread));
    const split = material === "prism" ? facing * spread * 0.75 : 0;
    const rgb: Triple = [
      decoded[data[i]!]! * gain + deposit + shine * (1 + split),
      decoded[data[i + 1]!]! * gain + deposit + shine,
      decoded[data[i + 2]!]! * gain + deposit + shine * (1 - split),
    ];
    const encoded = fromLinear("srgb", rgb);
    for (let c = 0; c < 3; c++) data[i + c] = 255 * clamp(encoded[c]!);
  }
}
