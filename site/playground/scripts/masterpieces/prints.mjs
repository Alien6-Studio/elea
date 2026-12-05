import { reliefPlates } from "../../../docs/assets/masterpieces/relief.mjs";
import { reliefCoverage, screenCoverage } from "../../../../packages/ui/instruments/ink.mjs";
export { reliefCoverage } from "../../../../packages/ui/instruments/ink.mjs";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { trace } from "../../../../packages/ui/instruments/orbits.mjs";
import { writeFile } from "node:fs/promises";
const dest = fileURLToPath(
  new URL("../../../docs/assets/masterpieces/", import.meta.url),
);
async function filamentPrint(index, count, spread, detail = false) {
  let paths = "";
  trace(
    index,
    count,
    0,
    (points, color) => {
      paths +=
        '<path stroke="' +
        (detail ? "#482f51" : color) +
        '" d="M' +
        points
          .map(([x, y]) => (x * 1100).toFixed(2) + " " + (y * 820).toFixed(2))
          .join("L") +
        'Z"/>';
    },
    700,
    spread,
  );
  const view = detail ? ' viewBox="362 294 328 245"' : "";
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="820"' +
    view +
    ' fill="none" stroke-width="' +
    (detail ? 0.66 : 1.16) +
    '">' +
    paths +
    "</svg>";
  return sharp(Buffer.from(svg), { density: 110 })
    .webp({ quality: 93, alphaQuality: 94 })
    .toBuffer();
}
// Sample luminance before the ink screen. Derivatives retain the portrait
// and its provenance separately, so a reader can always lift the printing pass.
const size = 1152;
const inks = {
  carbon: [[237, 228, 210], [35, 28, 30], 5.8, false],
  carmine: [[255, 105, 66], [108, 20, 37], 6.9, false],
  negative: [[249, 206, 171], [37, 32, 89], 8.3, true],
};
async function portraitTones() {
  return sharp(dest + "../photographs/portrait.png")
    .resize(size, size)
    .greyscale()
    .raw()
    .toBuffer();
}
async function screenPrint(data, [paper, inkColor, pitch, negative]) {
  const out = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const k = y * size + x;
      const amount = screenCoverage(data[k] / 255, x, y, pitch, negative);
      for (let ch = 0; ch < 3; ch++)
        out[k * 3 + ch] = paper[ch] * (1 - amount) + inkColor[ch] * amount;
    }
  return sharp(out, { raw: { width: size, height: size, channels: 3 } })
    .webp({ quality: 90 })
    .toBuffer();
}
export async function printStudies() {
  const tones = await portraitTones(),
    images = {};
  for (const [name, ink] of Object.entries(inks))
    images[name] = await screenPrint(tones, ink);
  for (const [i, name] of ["trefoil", "cinquefoil", "rosette"].entries())
    images[name] = await filamentPrint(i, 83, 1);
  return images;
}

// Cut the two figures on their actual source contours, retaining the archives.
// The lines change thickness with the source luminance, as in a relief print.
async function reliefCut(name, { source, width, height, viewBox, outline, pigment, paper, crop }) {
  const tones = await sharp(dest + source)
    .resize(width, height, { fit: "fill" })
    .greyscale()
    .raw()
    .toBuffer();
  const colors = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x,
        value = tones[i] / 255;
      const coverage = reliefCoverage(value, x, y);
      for (let k = 0; k < 3; k++)
        colors[i * 3 + k] = paper[k] * (1 - coverage) + pigment[k] * coverage;
    }
  const silhouette = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      '" height="' +
      height +
      '" viewBox="' +
      viewBox +
      '" preserveAspectRatio="none"><path fill="white" d="' +
      outline +
      '"/></svg>',
  );
  const cut = await sharp(colors, { raw: { width, height, channels: 3 } })
    .ensureAlpha()
    .composite([{ input: silhouette, blend: "dest-in" }])
    .png()
    .toBuffer();
  await sharp(cut)
    .extract(crop)
    .webp({ quality: 88 })
    .toFile(dest + name + ".webp");
}

async function renderEdition() {
  await writeFile(
    dest + "negative.webp",
    await screenPrint(await portraitTones(), inks.negative),
  );
  await writeFile(
    dest + "first-separation.webp",
    await filamentPrint(0, 13, 0.28, true),
  );
  await writeFile(
    dest + "half-separation.webp",
    await filamentPrint(0, 83, 0.5),
  );

  for (const [name, plate] of Object.entries(reliefPlates)) {
    await reliefCut(name, plate);
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await renderEdition();
