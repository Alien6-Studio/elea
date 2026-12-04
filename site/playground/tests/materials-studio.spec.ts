import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { basePlane, editionPreset, effectiveField, finishPlane, namedField } from "../src/pages/materials/workspace.js";
import { createHash } from "node:crypto";

const root = "/research/materials-and-light/";
async function choose(page: Page, name: string, option: string) {
  await page.getByRole("combobox", { name, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}
async function planePixels(page: Page, slot: string) {
  const link = page.getByRole("region", { name: "Composition " + slot, exact: true }).locator(".ml-plane-export");
  await expect(link).toBeVisible();
  return link.evaluate(async (el) => {
    const img = new Image();
    img.src = (el as HTMLAnchorElement).href;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const hash = await crypto.subtle.digest("SHA-256", ctx.getImageData(0, 0, img.width, img.height).data);
    return Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, "0")).join("");
  });
}
async function downloadJSON(page: Page, label: string) {
  const waiting = page.waitForEvent("download");
  await page.getByRole("button", { name: label }).click();
  return JSON.parse(await readFile((await (await waiting).path())!, "utf8"));
}
test("four static directions, nine opposing-light samples and the neutral control remain available without scripts", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 360, height: 800 } });
  await page.goto(root);
  await expect(page.locator(".ml-book img")).toHaveCount(10);
  await page.getByRole("link", { name: "four compositions", exact: true }).first().click();
  await expect(page.locator(".ml-board")).toHaveCount(4);
  expect(
    await page
      .locator(".ml-board img")
      .evaluateAll((els) => els.every((img) => (img as HTMLImageElement).naturalWidth > 0)),
  ).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.getByRole("link", { name: "Open Axial Works in studio" }).click();
  await expect(page).toHaveURL(/studio\/\?edition=axis/);
  await page.close();
});
test("the selected plane equals the public API, and an independent B survives file and local replay", async ({
  page,
}) => {
  await page.goto(root + "studio/?edition=axis");
  const preset = editionPreset("axis");
  const expected = (c: typeof preset) =>
    createHash("sha256")
      .update(finishPlane(basePlane(effectiveField(c)), c).data)
      .digest("hex");
  await expect.poll(() => planePixels(page, "A")).toBe(expected(preset));
  await page.getByRole("button", { name: "Copy A to B" }).click();
  await choose(page, "Material", "Carbon");
  await choose(page, "Pattern", "Dot screen");
  await page.getByRole("checkbox", { name: /Invert/ }).check();
  const changed = { ...preset, pattern: "halftone" as const, surface: { ...preset.surface, invert: true, material: "carbon" as const } };
  await expect.poll(() => planePixels(page, "B")).toBe(expected(changed));
  await expect.poll(() => planePixels(page, "A")).toBe(expected(preset));
  const workspace = await downloadJSON(page, "Download pair JSON");
  expect(workspace.slots[1].surface.material).toBe("carbon");
  expect(workspace.slots[1].pattern).toBe("halftone");
  expect(workspace.version).toBe(3);
  const tokens = await downloadJSON(page, "Download surface tokens");
  expect(tokens.$extensions["com.alien6.elea.surface"]).toEqual(changed.surface);
  await page.getByRole("button", { name: "Save pair locally" }).click();
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Material", exact: true })).toContainText("Carbon");
  await expect(page.getByRole("combobox", { name: "Pattern", exact: true })).toContainText("Dot screen");
  await page.getByLabel("Apply visual treatments").uncheck();
  await expect(page.locator('.ml-preview[aria-label="Composition B"] img')).toHaveAttribute(
    "src",
    "/assets/photographs/product.png",
  );
  await page
    .locator("input[type=file]")
    .setInputFiles({ name: "pair.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(workspace)) });
  await expect.poll(() => planePixels(page, "B")).toBe(expected(changed));
  await page
    .locator("input[type=file]")
    .setInputFiles({ name: "future.json", mimeType: "application/json", buffer: Buffer.from('{"version":4}') });
  await expect(page.getByText("Could not open this pair.", { exact: false })).toBeVisible();
  await expect.poll(() => planePixels(page, "B")).toBe(expected(changed));
});
test("changing direction, diffusion, field and photographic intensity produces a new proof", async ({ page }) => {
  await page.goto(root + "studio/?edition=register");
  const first = await planePixels(page, "A");
  await page.getByRole("slider", { name: /Light direction/ }).press("Home");
  await expect.poll(() => planePixels(page, "A")).not.toBe(first);
  const turned = await planePixels(page, "A");
  await page.getByRole("slider", { name: /Light diffusion/ }).press("End");
  await expect.poll(() => planePixels(page, "A")).not.toBe(turned);
  await choose(page, "Gradient", "Solid ground");
  await choose(page, "Material", "Neutral");
  await choose(page, "Photographic print", "Prussian wash");
  await expect(page.locator(".ml-preview img")).toHaveAttribute("src", /prussian-wash-night.webp/);
  await page.getByRole("slider", { name: /Print intensity/ }).press("ArrowLeft");
  await expect(page.locator(".ml-preview img")).toHaveAttribute("src", /^blob:/);
  await page.getByRole("slider", { name: /Print intensity/ }).press("Home");
  await expect(page.locator(".ml-preview img")).toHaveAttribute("src", "/assets/photographs/night.png");
  await page.getByRole("slider", { name: /Print intensity/ }).press("End");
  await expect(page.locator(".ml-preview img")).toHaveAttribute("src", /prussian-wash-night.webp/);
  await page.getByLabel("Apply visual treatments").uncheck();
  await expect(page.locator(".ml-preview img")).toHaveAttribute("src", "/assets/photographs/night.png");
});
test("restoring an edition pattern keeps the chosen gradient and finish", async ({ page }) => {
  await page.goto(root + "studio/?edition=axis");
  await choose(page, "Pattern", "None");
  await choose(page, "Gradient", "Blue Hour · West window");
  await choose(page, "Material", "Neutral");
  const composition = { ...editionPreset("axis"), field: namedField("west-window") };
  const expected = (pattern: typeof composition.pattern) =>
    createHash("sha256").update(basePlane(effectiveField({ ...composition, pattern })).data).digest("hex");
  await expect.poll(() => planePixels(page, "A")).toBe(expected("none"));
  await choose(page, "Pattern", "Edition · Film grain");
  await expect.poll(() => planePixels(page, "A")).toBe(expected(composition.pattern));
  await expect(page.getByRole("combobox", { name: "Material", exact: true })).toContainText("Neutral");
  await expect(page.getByRole("combobox", { name: "Gradient", exact: true })).toContainText("West window");
});
test("a missing Canvas context retains readable copy, the photograph and the editable pair", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", { value: () => null }),
  );
  await page.goto(root + "studio/?edition=elevation");
  await choose(page, "Material", "Frost");
  await expect(page.getByText("The surface preview uses its solid ground", { exact: false })).toBeVisible();
  await page.getByRole("slider", { name: /Print intensity/ }).press("ArrowLeft");
  await expect(page.locator(".ml-preview img")).toHaveAttribute("src", "/assets/photographs/architecture.png");
  await expect(page.getByText("The original photograph is displayed", { exact: false })).toBeVisible();
  expect((await downloadJSON(page, "Download pair JSON")).slots[0].surface.material).toBe("frost");
});
test("plate text sits on contrasting grounds in light and dark, with reduced motion at phone and desktop sizes", async ({
  page,
}) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.setViewportSize({ width: scheme === "light" ? 1440 : 360, height: 850 });
    await page.goto(root + "plates/");
    const ratios = await page
      .locator(".ml-board h2,.ml-folio a,.ml-board figcaption,.ml-ticket th,.ml-ticket td")
      .evaluateAll((els) => {
        const channels = (s: string) => s.match(/[.\d]+/g)!.map(Number);
        const luminance = (rgb: number[]) =>
          rgb.slice(0, 3).reduce((sum, c, i) => {
            const a = c / 255;
            return sum + [0.2126, 0.7152, 0.0722][i]! * (a <= 0.04045 ? a / 12.92 : ((a + 0.055) / 1.055) ** 2.4);
          }, 0);
        return els.map((el) => {
          const fg = luminance(channels(getComputedStyle(el).color));
          let p: Element | null = el;
          while (p && getComputedStyle(p).backgroundColor === "rgba(0, 0, 0, 0)") p = p.parentElement;
          const bg = luminance(p ? channels(getComputedStyle(p).backgroundColor) : [255, 255, 255]);
          return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
        });
      });
    expect(Math.min(...ratios)).toBeGreaterThanOrEqual(4.5);
    await page.goto(root + "studio/?edition=console");
    await page.getByLabel("Compare A and B").check();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      await page.evaluate(() => innerWidth),
    );
    expect(
      await page
        .locator(".ml-studio button")
        .first()
        .evaluate((el) => getComputedStyle(el).transitionDuration),
    ).toBe("0s");
  }
});

test("an existing research page keeps the studio assets out of its default request path", async ({ page }) => {
  const assets: string[] = [];
  page.on("request", (r) => assets.push(r.url()));
  await page.goto("/research/photographic-rendering/");
  await expect(page.getByRole("heading", { name: "Photographic Rendering", exact: true })).toBeVisible();
  expect(assets.filter((u) => /material-planes|materials-studio|assets\/materials.css/.test(u))).toEqual([]);
  await expect(page.locator(".ml-board,.ml-studio")).toHaveCount(0);
});
