// Write SVG to standard output. Rasterisation is an optional, separate step.
import { parseArgs } from "node:util";
import { lightPlate, reliefCoverage, weavePlate } from "../../../../packages/ui/instruments/plates.mjs";

const [instrument, ...args] = process.argv.slice(2);
let output;
if (instrument === "light") {
  const { values } = parseArgs({ args, options: {
    angle: { type: "string", default: "0" }, distance: { type: "string", default: "1.9" },
  } });
  output = lightPlate(Number(values.angle), Number(values.distance));
} else if (instrument === "weave") {
  const { values } = parseArgs({ args, options: {
    winding: { type: "string", default: "2:3" }, threads: { type: "string", default: "83" },
    phase: { type: "string", default: "90" },
  } });
  output = weavePlate({ winding: values.winding, threads: Number(values.threads), phase: Number(values.phase) });
} else if (instrument === "ink") {
  const { values } = parseArgs({ args, options: {
    source: { type: "string" }, weight: { type: "string", default: "0.62" },
  } });
  const weight = Number(values.weight);
  if (!values.source || !(weight >= 0 && weight <= 1)) throw new RangeError("Supply --source and a weight between 0 and 1");
  const { default: sharp } = await import("sharp");
  const { data, info } = await sharp(values.source).autoOrient().toColourspace("srgb").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const paper = [246, 232, 200], ink = [20, 32, 67];
  for (let pixel = 0; pixel < info.width * info.height; pixel++) {
    const at = pixel * 4;
    const tone = (0.2126 * data[at] + 0.7152 * data[at + 1] + 0.0722 * data[at + 2]) / 255;
    const coverage = reliefCoverage(tone, pixel % info.width, Math.floor(pixel / info.width), weight);
    for (let c = 0; c < 3; c++) data[at + c] = Math.round(paper[c] + coverage * (ink[c] - paper[c]));
  }
  output = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
} else {
  throw new Error("Choose light [--angle --distance], weave [--winding --threads --phase] or ink --source file [--weight]");
}
process.stdout.write(output);
