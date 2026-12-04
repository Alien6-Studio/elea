import { surfaces, renderSurface, type Surface } from "@alien6-studio/elea-tokens/materials";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { editionIds } from "../src/pages/materials/editions.js";
import { basePlane, editionPreset, effectiveField, finishPlane } from "../src/pages/materials/workspace.js";

export async function makePlanes() {
  const directory = new URL("../../.build/material-planes/", import.meta.url);
  await mkdir(directory, { recursive: true });
  for (const id of editionIds) {
    const c = editionPreset(id),
      plane = finishPlane(basePlane(effectiveField(c)), c);
    await sharp(Buffer.from(plane.data), { raw: { width: plane.width, height: plane.height, channels: 4 } })
      .png()
      .toFile(new URL(id + ".png", directory).pathname);
  }
  const base = basePlane({ ground: "#958c7a", layers: [] });
  for (const material of Object.keys(surfaces) as Surface[]) {
    const samples = [45, 225].map((direction) =>
      renderSurface(base, {
        version: 1,
        material,
        scale: 12,
        relief: 0.85,
        light: { direction, intensity: 1, diffusion: 0.2 },
      }),
    );
    const { width, height } = base;
    const pixels = Buffer.alloc(2 * width * height * 4);
    samples.forEach((plane, side) => {
      for (let y = 0; y < height; y++)
        pixels.set(plane.data.subarray(y * width * 4, (y + 1) * width * 4), 4 * width * (2 * y + side));
    });
    await sharp(pixels, { raw: { width: width * 2, height, channels: 4 } })
      .png()
      .toFile(new URL("compare-" + material + ".png", directory).pathname);
  }
  const files = [...editionIds, ...Object.keys(surfaces).map((name) => "compare-" + name)].map((id) => id + ".png");
  await writeFile(new URL("manifest.json", directory), JSON.stringify(files));
}
