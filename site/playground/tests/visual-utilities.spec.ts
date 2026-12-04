import { test, expect } from "@playwright/test";
import { newWorkspace } from "../src/pages/materials/workspace.js";
import { createHash } from "node:crypto";
import { rasterize } from "@alien6-studio/elea-tokens/fields";
import { getComposition } from "@alien6-studio/elea-tokens/fields/collection";
import { renderSurface } from "@alien6-studio/elea-tokens/materials";

test("the utility sheet, live surface and named masked photo use the published recipes", async ({ page }) => {
  await page.goto("/visual-utilities/");
  const demo = page.locator("#visual-utilities-example");
  const surface = demo.locator(".gradient-pumice");
  const photo = surface.locator("img");
  await expect(photo).toHaveAttribute("src", /^blob:/);
  await expect(photo).toHaveAccessibleName(/balcon|Laundry/);
  const hashes = await surface.evaluate(async (element) => {
    const css = getComputedStyle(element);
    const img = new Image();
    img.src = css.backgroundImage.slice(4, -1).replaceAll('"', "");
    await img.decode();
    const tile = document.createElement("canvas");
    tile.width = img.naturalWidth;
    tile.height = img.naturalHeight;
    tile.getContext("2d")!.drawImage(img, 0, 0);
    async function hash(canvas: HTMLCanvasElement) {
      const bytes = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
      return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), n => n.toString(16).padStart(2, "0")).join("");
    }
    const { width, height } = element.querySelector("canvas")!;
    return { width, height, tile: await hash(tile), material: await hash(element.querySelector("canvas")!), mask: getComputedStyle(element.querySelector("img")!).maskImage };
  });
  const frame = { width: 256, height: 256 };
  const data = rasterize(getComposition("pumice")!.gradient, frame);
  const plane = { width: hashes.width, height: hashes.height };
  const material = renderSurface({ ...plane, data: rasterize(getComposition("pumice")!.gradient, plane) }, { version: 1, material: "alloy", relief: 0.5, scale: 32,
    light: { direction: 60, diffusion: 0.3, intensity: 1 } });
  const hash = (bytes: Uint8ClampedArray) => createHash("sha256").update(bytes).digest("hex");
  expect(hashes.tile).toBe(hash(data));
  expect(hashes.material).toBe(hash(material.data));
  expect(hashes.mask).toContain("linear-gradient");
  await photo.evaluate(el => el.setAttribute("class", "mask-none"));
  await expect(photo).toHaveCSS("mask-image", "none");
});

test("the studio emits the active field, surface and print and respects bypass", async ({ page }) => {
  await page.goto("/research/materials-and-light/studio/?edition=axis");
  await page.getByText("Use these settings in a product", { exact: true }).click();
  const code = page.locator("details").filter({ hasText: "Use these settings in a product" }).locator("code");
  await expect(code).toContainText('gradient="pumice"');
  await expect(code).toContainText('material="alloy"');
  await expect(code).toContainText('treatment="chalk-bypass"');
  await page.getByRole("checkbox", { name: "Apply visual treatments" }).click();
  await expect(code).toContainText("<img src={src}");
  await expect(code).not.toContainText("MaterialSurface");

  const pair = newWorkspace("axis");
  const composition = pair.slots[0];
  composition.field!.recipe = { ground: "#224466", layers: [] };
  composition.print!.recipe = { ...composition.print!.recipe, intensity: 0.4, operations: [{ kind: "brightness", factor: 0.8 }] };
  await page.locator("input[type=file]").setInputFiles({
    name: "custom.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(pair)),
  });
  await expect(code).toContainText('gradient={{"ground":"#224466","layers":[]}}');
  await expect(code).toContainText('recipe={{"version":1');
  await expect(code).toContainText('"factor":0.8');
});
