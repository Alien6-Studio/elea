import sharp from "sharp";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { exposure } from "./aperture.mjs";
import { reliefCoverage } from "./prints.mjs";
import { trace } from "../../../../packages/ui/instruments/orbits.mjs";

const assets = fileURLToPath(new URL("../../../docs/assets/masterpieces/", import.meta.url));

// Three panels use the same scale within each proof. The six-pixel gutter is
// outside the measurement area.
async function triptych(name, panels, width, height, background) {
  const inputs = await Promise.all(panels.map(async (panel, i) => ({
    input: await sharp(panel).resize(width, height).png().toBuffer(),
    left: i * (width + 6),
    top: 0,
  })));
  await sharp({ create: { width: 3 * width + 12, height, channels: 3, background } })
    .composite(inputs).webp({ lossless: true }).toFile(assets + name + ".webp");
}

async function measureBeam() {
  const rows = [], panels = [];
  for (let step = 0; step <= 32; step++) {
    const degrees = -24 + 1.5 * step;
    const { data, info } = await exposure(degrees, true)
      .resize(660, 420).removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true });
    let total = 0, moment = 0;
    for (let i = 0; i < data.length; i++) {
      total += data[i];
      moment += data[i] * ((i % info.width) + 0.5);
    }
    rows.push({ degrees, areaPercent: 100 * total / (255 * info.width * info.height), centroidX: moment / total });
    if (degrees === -24 || degrees === 0 || degrees === 24) {
      panels.push(await sharp(data, {raw: info}).png().toBuffer());
    }
  }
  await triptych("study-beam", panels, 330, 210, "#c8c0ab");
  return { width: 660, height: 420, frames: 7, rows };
}

async function measureInk() {
  const crop = { left: 338, top: 125, width: 224, height: 160 };
  const tones = await sharp(assets + "../photographs/portrait.png")
    .resize(1024, 1024).greyscale().extract(crop).raw().toBuffer();
  async function print(weight, phaseOffset) {
    const pixels = tones.map((tone, i) => {
      const x = crop.left + i % crop.width, y = crop.top + Math.floor(i / crop.width);
      return Math.round(255 * (1 - reliefCoverage(tone / 255, x, y + phaseOffset, weight)));
    });
    return sharp(pixels, { raw: { width: crop.width, height: crop.height, channels: 1 } }).png().toBuffer();
  }
  const weights = [0, 0.62, 1];
  const plates = await Promise.all(weights.map(weight => print(weight, 0)));
  const shifted = await Promise.all(weights.map(weight => print(weight, 1)));
  const rows = [];
  for (const width of [224, 112, 56, 28]) {
    const sample = plate => sharp(plate).resize(width, null, { kernel: "lanczos3" }).greyscale().raw().toBuffer();
    const reference = await sample(plates[2]);
    for (const [i, weight] of weights.entries()) {
      const a = await sample(plates[i]), b = await sample(shifted[i]);
      let error = 0, shift = 0;
      for (let k = 0; k < reference.length; k++) {
        error += Math.abs(a[k] - reference[k]);
        shift += Math.abs(a[k] - b[k]);
      }
      rows.push({ cropWidth: width, toneWeight: weight,
        meanAbsoluteGreyError: error / a.length, meanGreyChangeOneRowPhaseShift: shift / a.length });
    }
  }
  await triptych("study-ink", plates, 224, 160, "#e8dfcb");
  return { sourceSize: [1024, 1024], crop, referenceToneWeight: 1, rows };
}

function phaseFrame(degrees) {
  const lines = [];
  trace(0, 83, 0, (points, color) => lines.push({ points, color }), 420,
    (1 - Math.cos(degrees * Math.PI / 180)) / 2);
  return lines;
}
async function measurePhase() {
  const width = 1100, height = 820;
  const rows = [];
  for (const [first, second] of [[45, 315], [90, 270], [135, 225], [90, 180]]) {
    const a = phaseFrame(first), b = phaseFrame(second);
    let largest = 0;
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < a[i].points.length; j++) {
        const [x, y] = a[i].points[j], [u, v] = b[i].points[j];
        largest = Math.max(largest, Math.hypot((x - u) * width, (y - v) * height));
      }
    }
    rows.push({ firstDegrees: first, secondDegrees: second, maxDisplacementPx: largest });
  }
  const panels = [90, 180, 270].map(degrees => {
    const paths = phaseFrame(degrees).map(({points, color}) => {
      const d = points.map(([x, y]) => (x * width).toFixed(2) + "," + (y * height).toFixed(2)).join("L");
      return '<path stroke="' + color + '" d="M' + d + 'Z"/>';
    });
    return Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="820" fill="none" stroke-width="1.8"><rect width="100%" height="100%" fill="#181523"/>' + paths.join("") + "</svg>");
  });
  await triptych("study-phase", panels, 330, 246, "#54465c");
  return { width, height, filaments: 83, samplesPerFilament: 421, rows };
}

const readings = { aperture: await measureBeam(), impressions: await measureInk(), resonance: await measurePhase() };
await writeFile(assets + "studio-measurements.json", JSON.stringify(readings, null, 2) + "\n");
