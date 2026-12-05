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

test("the foreground stays usable while the overprint changes or its container narrows", async ({ page, browserName }) => {
  await page.goto("/visual-utilities/#between-windows");
  const spread = page.getByRole("article", { name: "Between windows" });
  const control = spread.getByRole("checkbox", { name: "Show overprint" });
  const credit = spread.getByRole("link", { name: /Photograph by Wilfredor/ });
  const layers = spread.locator("[data-elea-layers]");
  const lines = layers.locator("svg");
  const copy = spread.locator("header");
  const plate = spread.locator("figure");
  await expect(layers).toHaveAttribute("aria-hidden", "true");
  await expect(layers).toHaveCSS("pointer-events", "none");
  await expect(layers.locator(".window-photo")).toHaveAttribute("src", /^blob:/);
  await expect(layers.locator(".window-ink")).toHaveCSS("mix-blend-mode", "multiply");
  await expect(lines.locator("path")).toHaveCount(13);
  await expect(control).toBeChecked();
  const readingBox = await copy.boundingBox();
  const printBox = await plate.boundingBox();
  expect(readingBox!.y).toBeCloseTo(printBox!.y, 0);
  expect(readingBox!.x).toBeLessThan(printBox!.x);
  await control.focus();
  await control.press("Space");
  await expect(control).not.toBeChecked();
  await expect(control).toBeFocused();
  await expect(lines).toHaveCSS("opacity", "0");
  expect(await copy.boundingBox()).toEqual(readingBox);
  expect(await plate.boundingBox()).toEqual(printBox);
  await control.press(browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab");
  await expect(credit).toBeFocused();
  // A narrow embedding on the same desktop should behave like the phone layout.
  await spread.evaluate(el => { el.style.maxInlineSize = "20rem"; });
  await expect.poll(async () => (await plate.boundingBox())!.y - (await copy.boundingBox())!.y).toBeGreaterThan(0);
  expect(await spread.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(lines).toHaveCSS("transition-duration", "0s");
  await control.check();
  await expect(lines).toHaveCSS("opacity", "1");
});

test.describe("server-rendered spread", () => {
  test.use({ javaScriptEnabled: false, colorScheme: "dark", viewport: { width: 360, height: 780 } });
  test("the text, photograph and overprint control work on a phone before hydration", async ({ page }) => {
    await page.goto("/visual-utilities/#between-windows");
    const spread = page.getByRole("article", { name: "Between windows" });
    await expect(spread.getByRole("heading", { name: "Between windows" })).toBeVisible();
    await expect(spread.locator("figcaption")).toContainText("Laundry hangs");
    const printInk = await spread.evaluate(el => getComputedStyle(el).color);
    await expect(spread.locator('[data-elea-type="reading"]')).toHaveCSS("color", printInk);
    await expect(spread.getByRole("link")).toHaveAttribute("href", /^https:.*Building_Facade/);
    const photo = spread.locator("img");
    await expect(photo).toHaveAttribute("src", "/assets/photographs/architecture.png");
    expect(await photo.evaluate(el => el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0)).toBe(true);
    await spread.getByRole("checkbox", { name: "Show overprint" }).uncheck();
    await expect(spread.locator("svg")).toHaveCSS("opacity", "0");
    expect(await spread.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
});

test("documentation tables fit the reading column at desktop and phone widths", async ({ page }) => {
  await page.goto("/visual-utilities/#compose-an-editorial-spread");
  const article = page.locator(".docs-article");
  const paragraph = article.locator(".elea-paragraph").first();
  const tables = article.getByRole("table");
  const maskTable = article.getByRole("region", { name: "Class, Visible region", exact: true }).getByRole("table");
  const maskExample = article.locator("pre").filter({ hasText: "--elea-mask-start: 40%" });
  await expect(tables).toHaveCount(3);
  for (const width of [1440, 1342, 1152, 1024, 768, 600, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const prose = (await paragraph.boundingBox())!;
    for (const table of await tables.all()) {
      const box = (await table.boundingBox())!;
      expect(box.x).toBeCloseTo(prose.x, 0);
      expect(box.width).toBeCloseTo(prose.width, 0);
      expect(await table.evaluate(el => el.parentElement!.scrollWidth - el.parentElement!.clientWidth)).toBeLessThanOrEqual(1);
    }
    const exampleBox = (await maskExample.boundingBox())!;
    const maskBox = (await maskTable.boundingBox())!;
    expect(maskBox.x).toBeCloseTo(exampleBox.x, 0);
    expect(maskBox.x + maskBox.width).toBeCloseTo(exampleBox.x + exampleBox.width, 0);
    const inventory = tables.first();
    await expect(inventory.getByRole("columnheader")).toHaveCount(3);
    const firstValue = inventory.getByRole("cell", { name: "Geometry", exact: true });
    const adjacent = inventory.getByRole("cell").nth(1);
    const firstBox = (await firstValue.boundingBox())!;
    const nextBox = (await adjacent.boundingBox())!;
    if (prose.width <= 512) {
      expect(nextBox.y).toBeGreaterThanOrEqual(firstBox.y + firstBox.height - 1);
      expect(firstBox.width).toBeCloseTo(prose.width, 0);
    } else {
      expect(nextBox.y).toBeCloseTo(firstBox.y, 0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
