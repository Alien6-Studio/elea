import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { histogram, renderPhoto, type PhotoRaster, type PhotoRecipe } from "@alien6-studio/elea-media/photographic";
import { treatments } from "@alien6-studio/elea-media/photographic/collection";
import { photographs } from "../src/pages/photography/corpus.js";

export interface Distribution {
  bins: number[];
  median: number;
  endpoints: number;
}
export interface ProofRecord {
  source: Distribution;
  print: Distribution;
  digest: string;
}
export interface PhotoEdition {
  response: number[];
  proofs: Record<string, ProofRecord>;
}
const destination = new URL("../../.build/photo-proofs/", import.meta.url);

function distribution(raster: PhotoRaster): Distribution {
  const full = histogram(raster),
    bins: number[] = [];
  for (let i = 0; i < 256; i += 4) bins.push(full.slice(i, i + 4).reduce((a, b) => a + b, 0));
  const count = raster.width * raster.height;
  let sum = 0;
  const median = full.findIndex((n) => (sum += n) >= count / 2);
  return { bins, median, endpoints: (100 * (full[0]! + full[255]!)) / count };
}
function greyResponse(recipe: PhotoRecipe) {
  const ramp = Uint8ClampedArray.from({ length: 256 * 4 }, (_, i) => (i % 4 === 3 ? 255 : Math.floor(i / 4)));
  const operations = recipe.operations.filter((op) => !["halation", "vignette", "grain", "wide-angle"].includes(op.kind));
  const result = renderPhoto({ data: ramp, width: 256, height: 1 }, { ...recipe, dither: false, operations });
  return Array.from({ length: 64 }, (_, i) => {
    const start = 4 * Math.round((i * 255) / 63);
    return histogram({ data: result.data.subarray(start, start + 4), width: 1, height: 1 }).findIndex((n) => n > 0);
  });
}
export async function makeProofs() {
  await mkdir(destination, { recursive: true });
  const editions: Record<string, PhotoEdition> = Object.fromEntries(
    treatments.map((t) => [t.id, { proofs: {}, response: greyResponse(t.recipe) }]),
  );
  for (const photo of photographs) {
    const src = new URL("../../docs/assets/photographs/" + photo.id + ".png", import.meta.url);
    const { data, info } = await sharp(src.pathname).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const frame = { width: info.width, height: info.height, data: new Uint8ClampedArray(data) };
    const source = distribution(frame);
    for (const treatment of treatments) {
      const printed = renderPhoto(frame, treatment.recipe);
      const digest = createHash("sha256").update(printed.data).digest("hex");
      editions[treatment.id]!.proofs[photo.id] = { source, print: distribution(printed), digest };
      await sharp(Buffer.from(printed.data.buffer), { raw: { width: frame.width, height: frame.height, channels: 4 } })
        .webp({ lossless: true, effort: 2 })
        .toFile(new URL(treatment.id + "-" + photo.id + ".webp", destination).pathname);
    }
  }
  await writeFile(new URL("measurements.json", destination), JSON.stringify(editions));
  return editions;
}
