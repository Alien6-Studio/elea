import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { encodeOpaquePNG } from "../../../scripts/opaque-png.mjs";
import { rasterize, toDTCG } from "@alien6-studio/elea-tokens/fields";
import { compositions, reviewTitles } from "@alien6-studio/elea-tokens/fields/collection";

import { printColours, printFrame, screenNames } from "../../playground/src/pages/light/print.ts";

const typeface = readFileSync(
  new URL(import.meta.resolve("@alien6-studio/elea-tokens/fonts/ELEASans-Variable.woff2")),
).toString("base64");
const folder = process.argv[2];
if (!folder) throw new Error("Provide an output directory for the plates");
mkdirSync(folder, { recursive: true });
const save = (name, data) => writeFileSync(join(folder, name), data);
const review = new Set(reviewTitles);

function png(field, width, height) {
  return encodeOpaquePNG(rasterize(field, { width, height }, "clip", true), width, height);
}
const esc = (value) =>
  String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
function plateFile(c, number, width, height) {
  const bytes = png(c.field, width, height);
  const { swatches, titleInk } = printColours(c.field);
  const bar = swatches.map(({ position, hex, ink }, i) => {
    const y = i * printFrame.height / swatches.length;
    return `<rect x="0" y="${y}" width="72" height="${printFrame.height / swatches.length}" fill="${hex}"/><g fill="${ink}" class="key"><text x="5" y="${y + 18}">${position}%</text><text x="5" y="${y + 34}">${hex}</text></g>`;
  }).join("");
  const id = c.id;
  const widthWithKey = 72 + printFrame.width;
  const heightWithFoot = printFrame.height + 46;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${widthWithKey}" height="${heightWithFoot}" viewBox="0 0 ${widthWithKey} ${heightWithFoot}"><title>${esc(c.title)} — ${esc(c.family)}</title><desc>${esc(c.note)} The swatches sample the vertical centreline before the ink screen.</desc>
<style>@font-face{font-family:Elea;src:url(data:font/woff2;base64,${typeface}) format("woff2");font-weight:100 900}text{font-family:Elea,sans-serif}.key text{font-size:11px;font-variant-numeric:tabular-nums}</style>
<rect width="${widthWithKey}" height="${heightWithFoot}" fill="#f3f0e9"/>${bar}
<image x="72" width="${printFrame.width}" height="${printFrame.height}" href="data:image/png;base64,${bytes.toString("base64")}"/>
<text transform="translate(115 ${printFrame.height / 2}) rotate(-90)" text-anchor="middle" fill="${titleInk}" font-size="48" letter-spacing="-2">${esc(c.title)}</text>
<text x="${widthWithKey - 8}" y="25" text-anchor="end" fill="${swatches[0].ink}" font-size="12">${esc(screenNames[c.field.material.kind])}</text>
<text x="6" y="${printFrame.height + 27}" font-size="15">${esc(c.family)} · ${esc(c.use)}</text><text x="${widthWithKey - 6}" y="${printFrame.height + 27}" font-size="13" text-anchor="end">ELEA · ${number}/${compositions.length}</text></svg>`;
  save(id + ".svg", svg);
  save(id + ".json", JSON.stringify(toDTCG(c.field), null, 2) + "\n");
  return id;
}
const files = [];
for (const [i, c] of compositions.entries()) {
  const picked = review.has(c.title);
  const id = plateFile(c, String(i + 1).padStart(2, "0"), printFrame.width * (picked ? 2 : 1), printFrame.height * (picked ? 2 : 1));
  files.push(id + ".svg", id + ".json");
  const preview = id + "-preview.png";
  save(preview, png(c.field, printFrame.width, printFrame.height));
  files.push(preview);
}
const lead = compositions.find((c) => c.title === "Occultation");
save("occultation-wide.png", png(lead.field, 1152, 640));
const { material: _ink, ...base } = lead.field;
save("occultation-unprinted.png", png(base, 1152, 640));
files.push("occultation-wide.png", "occultation-unprinted.png");
save("assets.txt", files.join("\n") + "\n");
save("selected.txt", compositions.filter((c) => review.has(c.title)).map((c) => c.id).join("\n") + "\n");
