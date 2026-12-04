import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import {
  compileField,
  encodeRGB,
  mapGamut,
  qualifyRegion,
  rasterize,
  toLinear,
} from "@alien6-studio/elea-tokens/fields";
import { compositions } from "@alien6-studio/elea-tokens/fields/collection";

const frame = { width: 320, height: 180 };
const rectangle = { x: 0, y: 0, width: 1, height: 1 };
const ramp = (space, knots) => ({
  ground: "#000000",
  layers: [{ kind: "linear", angle: 90, space, stops: knots.map(([position, color]) => ({ position, color })) }],
});
const endpoints = [
  [0, "#000000"],
  [1, "#ffffff"],
];
const bytes = (rgb) => encodeRGB(rgb).map((channel) => Math.round(channel * 255));
const midpoint = Object.fromEntries(
  ["srgb", "srgb-linear", "oklab"].map((space) => {
    const sample = compileField(ramp(space, endpoints), frame);
    return [space, bytes(sample(0.5, 0.5).rgb)[0]];
  }),
);
const p3 = toLinear("display-p3", [1, 0.25, 0]);
const gamut = Object.fromEntries(["clip", "reduce-chroma"].map((mode) => [mode, bytes(mapGamut(p3, mode))]));
const spike = [
  [0, "#000000"],
  [0.36, "#000000"],
  [0.374, "#ffffff"],
  [0.375, "#000000"],
  [1, "#000000"],
];
const neutral = ramp("srgb", [
  [0, "#141414"],
  [1, "#1c1c1c"],
]);
function banding(dither) {
  const width = 512,
    height = 16;
  const data = rasterize(neutral, { width, height }, "clip", dither);
  let changes = 0,
    sum = 0;
  for (let x = 0; x < width; x++) {
    sum += data[4 * x];
    if (x > 0 && data[4 * x] !== data[4 * (x - 1)]) changes++;
  }
  return { changesAcrossFirstRow: changes, firstRowMean: sum / width };
}
function benchmark(title) {
  const field = compositions.find((c) => c.title === title).field;
  const draw = () => rasterize(field, frame, "clip", true);
  const reference = createHash("sha256").update(draw()).digest("hex");
  const times = [];
  for (let pass = 0; pass < 5; pass++) {
    const start = performance.now();
    const pixels = draw();
    times.push(performance.now() - start);
    if (createHash("sha256").update(pixels).digest("hex") !== reference)
      throw new Error("Raster changed across passes");
  }
  return { title, medianMs: +times.sort((a, b) => a - b)[2].toFixed(2), sha256: reference };
}
console.log(
  JSON.stringify(
    {
      node: process.version,
      os: process.platform,
      arch: process.arch,
      frame,
      midpoint,
      gamut,
      narrowLight: ["srgb-linear", "srgb"].map((space) =>
        qualifyRegion(ramp(space, spike), frame, rectangle, "#ffffff", 4.5, 9),
      ),
      flat: banding(false),
      dithered: banding(true),
      benchmarks: ["Indigo ledger", "Occultation", "Sounding line"].map(benchmark),
    },
    null,
    2,
  ),
);
