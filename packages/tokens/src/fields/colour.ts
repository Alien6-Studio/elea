import { channels } from "../contrast.js";

export type Triple = readonly [number, number, number];
export type Space = "srgb" | "srgb-linear" | "display-p3" | "oklab" | "oklch";
export interface ColourValue {
  readonly colorSpace: Space;
  readonly components: Triple;
  readonly alpha?: number;
}
export type Colour = ColourValue | string;
export interface Pixel {
  rgb: Triple;
  alpha: number;
}
export type GamutMap = "clip" | "reduce-chroma";

const spaces = new Set<Space>(["srgb", "srgb-linear", "display-p3", "oklab", "oklch"]);
export const isSpace = (space: Space) => spaces.has(space);
export const unit = (value: number) => value >= 0 && value <= 1;
export const clamp = (value: number) => Math.min(1, Math.max(0, value));
const map = (v: Triple, f: (x: number) => number): Triple => [f(v[0]), f(v[1]), f(v[2])];
export const degrees = (angle: number) => ((angle % 360) + 360) % 360;
const rad = Math.PI / 180;
const decode = (x: number) =>
  Math.abs(x) <= 0.04045 ? x / 12.92 : Math.sign(x) * ((Math.abs(x) + 0.055) / 1.055) ** 2.4;
const encode = (x: number) =>
  Math.abs(x) <= 0.0031308 ? 12.92 * x : Math.sign(x) * (1.055 * Math.abs(x) ** (1 / 2.4) - 0.055);
export const encodeRGB = (v: Triple) => map(v, encode);

export function colourValue(input: Colour): Required<ColourValue> {
  if (typeof input === "string") {
    if (!/^#[a-f\d]{6}([a-f\d]{2})?$/i.test(input)) throw new TypeError("Use #RRGGBB or #RRGGBBAA");
    const [r, g, b] = channels(input);
    return {
      colorSpace: "srgb",
      components: [r! / 255, g! / 255, b! / 255],
      alpha: input.length === 9 ? Number.parseInt(input.slice(7), 16) / 255 : 1,
    };
  }
  const { colorSpace, components, alpha = 1 } = input;
  if (!isSpace(colorSpace) || components.length !== 3 || !components.every(Number.isFinite) || !unit(alpha)) {
    throw new RangeError("Invalid colour coordinates or alpha");
  }
  if (colorSpace === "oklab" || colorSpace === "oklch") {
    if (!unit(components[0]) || (colorSpace === "oklch" && components[1] < 0))
      throw new RangeError("Invalid lightness or chroma");
  } else if (!components.every(unit)) throw new RangeError("RGB input channels must be in [0,1]");
  if (colorSpace === "oklch")
    return { colorSpace, components: [components[0], components[1], degrees(components[2])], alpha };
  return { colorSpace, components, alpha };
}

// D65 primaries. The intermediate working space is unbounded, linear-light sRGB.
function labToRGB([l, a, b]: Triple): Triple {
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ];
}
function rgbToLab([r, g, b]: Triple): Triple {
  const x = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const y = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const z = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z,
    1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z,
    0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z,
  ];
}

export function toLinear(space: Space, v: Triple): Triple {
  switch (space) {
    case "srgb-linear":
      return v;
    case "srgb":
      return map(v, decode);
    case "display-p3": {
      const [r, g, b] = map(v, decode);
      return [
        1.2249401763 * r - 0.2249401763 * g,
        -0.0420569547 * r + 1.0420569547 * g,
        -0.0196375546 * r - 0.0786360456 * g + 1.0982736002 * b,
      ];
    }
    case "oklab":
      return labToRGB(v);
    case "oklch":
      return labToRGB([v[0], v[1] * Math.cos(v[2] * rad), v[1] * Math.sin(v[2] * rad)]);
  }
}
export function fromLinear(space: Space, v: Triple): Triple {
  switch (space) {
    case "srgb-linear":
      return v;
    case "srgb":
      return encodeRGB(v);
    case "display-p3": {
      const [r, g, b] = v;
      return encodeRGB([
        0.8224619687 * r + 0.1775380313 * g,
        0.0331941989 * r + 0.9668058011 * g,
        0.0170826307 * r + 0.0723974407 * g + 0.9105199286 * b,
      ]);
    }
    case "oklab":
      return rgbToLab(v);
    case "oklch": {
      const [l, a, b] = rgbToLab(v);
      return [l, Math.hypot(a, b), degrees(Math.atan2(b, a) / rad)];
    }
  }
}

export function pixel(input: Colour): Pixel {
  const c = colourValue(input);
  const rgb = toLinear(c.colorSpace, c.components);
  if (!rgb.every(Number.isFinite)) throw new RangeError("Colour conversion overflow");
  return { rgb, alpha: c.alpha };
}

export function mapGamut(rgb: Triple, mode: GamutMap): Triple {
  if (rgb.every(unit)) return rgb;
  if (mode === "clip") return map(rgb, clamp);
  const [l, chroma, h] = fromLinear("oklch", rgb);
  let lo = 0,
    hi = chroma;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (toLinear("oklch", [clamp(l), mid, h]).every(unit)) lo = mid;
    else hi = mid;
  }
  return map(toLinear("oklch", [clamp(l), lo, h]), clamp);
}

export const luminance = ([r, g, b]: Triple) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
export const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
