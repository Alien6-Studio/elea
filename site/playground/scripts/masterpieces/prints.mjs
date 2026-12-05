import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { trace } from "../../../docs/assets/masterpieces/orbits.mjs";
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
      const k = y * size + x,
        light = data[k] / 255,
        angle = 0.31;
      const u =
        ((x * Math.cos(angle) + y * Math.sin(angle)) * 2 * Math.PI) / pitch;
      const v =
        ((y * Math.cos(angle) - x * Math.sin(angle)) * 2 * Math.PI) / pitch;
      const screen = 0.5 + 0.24 * (Math.cos(u) + Math.cos(v));
      const amount = Math.max(
        0,
        Math.min(1, ((negative ? light : 1 - light) - screen) * 3.2 + 0.49),
      );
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

// Mix a continuous ink tone with the relief lines, at source coordinates so a
// cropped proof has the same screen phase as the edition.
export function reliefCoverage(value, x, y, toneWeight = 0.62) {
  const screen = 0.5 + 0.46 * Math.sin((x * 0.26 + y) * 1.47 + 0.9 * Math.sin(x * 0.019) + 0.6 * value);
  const tone = Math.max(0, Math.min(1, (0.89 - value) / 0.77));
  const hatch = Math.max(0, Math.min(1, (tone - screen) * 3.2 + 0.5));
  return toneWeight * tone + (1 - toneWeight) * hatch;
}

// Cut the two figures on their actual source contours, retaining the archives.
// The lines change thickness with the source luminance, as in a relief print.
async function reliefCut(
  source,
  width,
  height,
  viewBox,
  outline,
  pigment,
  paper,
  crop,
  name,
) {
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

  await reliefCut(
    "../photographs/portrait.png",
    1024,
    1024,
    "0 0 320 320",
    "M 117 20 Q 146 -1 168 17 Q 183 21 187 44 Q 194 64 180 77 L 172 83 Q 170 99 161 107 L 160 115 Q 180 128 191 146 Q 213 155 219 184 L 227 215 Q 255 210 275 219 Q 314 231 314 288 L 320 320 H 10 L 13 237 Q 15 190 35 159 Q 49 144 70 132 Q 74 105 93 98 L 114 94 L 111 78 Q 94 72 96 53 Q 91 33 117 20 Z",
    [20, 32, 67],
    [246, 232, 200],
    { left: 30, top: 15, width: 990, height: 1009 },
    "collins-cut",
  );
  await reliefCut(
    "cockpit.webp",
    1300,
    900,
    "0 0 650 450",
    "M 143 224 L 150 215 210 199 219 199 239 231 Q 254 218 263 232 L 279 230 280 235 270 239 Q 284 254 274 268 L 258 256 276 290 270 300 214 324 254 339 260 332 299 356 Q 283 384 267 388 Q 214 365 187 329 L 165 303 Q 157 283 169 288 L 175 287 148 246 Z",
    [139, 34, 24],
    [255, 183, 123],
    { left: 280, top: 390, width: 326, height: 400 },
    "checklist-cut",
  );

  await reliefCut(
    "cockpit.webp",
    1041,
    683,
    "0 0 650 450",
    "M0 0H650V450H0Z",
    [48, 28, 83],
    [251, 203, 166],
    { left: 0, top: 0, width: 1041, height: 683 },
    "cockpit-ink",
  );
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await renderEdition();
