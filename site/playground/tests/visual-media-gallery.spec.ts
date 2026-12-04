import { expect, test, type Page } from "@playwright/test";
import { treatments } from "@alien6-studio/elea-media/photographic/collection";
import { compositions } from "@alien6-studio/elea-tokens/fields/collection";
import { surfaces } from "@alien6-studio/elea-tokens/materials";

const catalogue = "/playground/#/ui";

async function openSource(page: Page) {
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {
    configurable: true, value: { writeText: async (code: string) => { document.documentElement.dataset.copied = code; } },
  }));
  const panel = page.locator(".demo .catalog-source");
  await panel.locator("summary").click();
  return panel.locator("pre code").first();
}

async function expectCurrentCopy(page: Page) {
  const panel = page.locator(".demo .catalog-source");
  const current = await panel.locator("pre code").first().innerText();
  await panel.getByRole("button", { name: "Copy code", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-copied", current);
}

test("the photographic guide applies every print to one image and copies the active JSX", async ({ page }) => {
  await page.goto(catalogue);
  await page.getByRole("button", { name: "Media", exact: true }).click();
  await expect(page.locator(".gallery__card")).toHaveCount(3);
  const card = page.locator(".gallery__card").filter({ hasText: "PhotographicImage" });
  await expect(card.locator("img")).toHaveAttribute("src", /^blob:/);
  await card.getByRole("link").click();
  const stage = page.locator(".demo__stage");
  const photo = stage.locator("img");
  await expect(photo).toHaveCount(1);
  const prints = stage.getByRole("group", { name: "Print", exact: true });
  await expect(prints.getByRole("radio")).toHaveCount(treatments.length + 2);
  const code = await openSource(page);
  for (const treatment of treatments) {
    await prints.getByRole("radio", { name: treatment.title, exact: true }).check();
    await expect(code).toContainText('treatment="' + treatment.id + '"');
    await expect(photo).toHaveAttribute("src", /^blob:/);
  }
  await prints.getByRole("radio", { name: "Lomo", exact: true }).check();
  await stage.getByLabel("Preview as a page composition").check();
  await expect(stage.getByRole("heading", { name: "Occupied elevation" })).toBeVisible();
  await expect(photo).toHaveCount(1);
  await expect(photo).toHaveAttribute("src", /^blob:/);
  await expect(code).toContainText('<PhotographicDirection treatment="lomo"');
  await stage.getByLabel("Preview as a page composition").uncheck();
  await prints.getByRole("radio", { name: "Original", exact: true }).check();
  await expect(photo).toHaveAttribute("src", /architecture.*\.png$/);
  await expect(code).not.toContainText("treatment=");
  await expect(code).not.toContainText("recipe={");
  await prints.getByRole("radio", { name: "Silver gelatin" }).check();
  await expect(photo).toHaveAttribute("src", /^blob:/);
  const intensity = stage.getByRole("slider", { name: "Print intensity" });
  await intensity.press("Home");
  await expect(photo).toHaveAttribute("src", /architecture.*\.png$/);
  await expect(code).toContainText("intensity={0}");
  const masks = stage.getByRole("group", { name: "Edge mask" });
  await expect(masks.getByRole("radio")).toHaveCount(6);
  for (const edge of ["top", "right", "bottom", "left"]) {
    await masks.getByRole("radio", { name: "Fade " + edge }).check();
    await expect(photo).toHaveCSS("mask-image", /linear-gradient/);
    await expect(photo).toHaveClass("mask-fade-" + edge);
    await expect(code).toContainText('className="mask-fade-' + edge + '"');
  }
  await stage.getByRole("slider", { name: "Fade starts at" }).press("Home");
  await expect(photo).toHaveCSS("--elea-mask-start", "0%");
  await expect(code).toContainText('"--elea-mask-start":"0%"');
  await expectCurrentCopy(page);
  await masks.getByRole("radio", { name: "Circle" }).check();
  await expect(photo).toHaveCSS("mask-image", /radial-gradient/);
  await masks.getByRole("radio", { name: "None" }).check();
  await expect(photo).toHaveCSS("mask-image", "none");
  await prints.getByRole("radio", { name: "Custom recipe" }).check();
  const editor = stage.getByRole("textbox", { name: "Photographic recipe (JSON)" });
  const recipe = JSON.parse(await editor.inputValue());
  await editor.fill("{}");
  await stage.getByRole("button", { name: "Apply to preview" }).click();
  await expect(stage.getByRole("alert")).toBeVisible();
  await editor.fill(JSON.stringify({ ...recipe, intensity: 1, operations: [{ kind: "brightness", factor: 0.6 }] }));
  await stage.getByRole("button", { name: "Apply to preview" }).click();
  await expect(photo).toHaveCSS("filter", "brightness(0.6)");
  await expect(code).toContainText('"factor": 0.6');
  await expect(code).not.toContainText("treatment=");
  await expectCurrentCopy(page);
});

test("material and gradient options drive the live surface and lighting controls", async ({ page }) => {
  await page.goto(catalogue);
  await page.getByRole("searchbox", { name: "Search components" }).fill("MaterialSurface");
  await page.getByRole("link", { name: "MaterialSurface", exact: true }).click();
  const stage = page.locator(".demo__stage");
  const sample = stage.locator(".lit-surface__sample");
  const canvas = sample.locator("canvas");
  const pixels = () => canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  const materials = stage.getByRole("group", { name: "Material", exact: true });
  const gradients = stage.getByRole("group", { name: "Gradient", exact: true });
  await expect(materials.getByRole("radio")).toHaveCount(Object.keys(surfaces).length);
  expect(await materials.getByRole("radio").evaluateAll(nodes => nodes.map(n => (n as HTMLInputElement).value))).toEqual(Object.keys(surfaces));
  expect(await gradients.getByRole("radio").evaluateAll(nodes => nodes.map(n => (n as HTMLInputElement).value))).toEqual([...compositions.map(c => c.id), "solid", "custom"]);
  await expect(gradients.locator(".media-options__sample").first()).toHaveCSS("background-image", /url\(/);
  await expect(stage.getByRole("slider")).toHaveCount(5);
  const code = await openSource(page);
  const patterns = stage.getByRole("group", { name: "Pattern", exact: true });
  await expect(patterns.getByRole("radio", { name: "None", exact: true })).toBeChecked();
  await expect(materials.getByRole("radio", { name: "Neutral" })).toBeChecked();
  await expect(stage.getByRole("slider", { name: "Material scale" })).toHaveValue("32");
  const smooth = await pixels();
  await patterns.getByRole("radio", { name: "Dot screen" }).check();
  await expect.poll(pixels).not.toBe(smooth);
  await expect(code).toContainText('pattern="halftone"');
  const darkInk = await pixels();
  await stage.getByRole("checkbox", { name: /Invert/ }).check();
  await expect.poll(pixels).not.toBe(darkInk);
  await expect(code).toContainText("      invert");
  await stage.getByRole("checkbox", { name: /Invert/ }).uncheck();
  await gradients.getByRole("radio", { name: "Solid ground", exact: true }).check();
  await expect(patterns.getByRole("radio", { name: "Dot screen" })).toBeChecked();
  await expect(code).toContainText('"ground": "#958c7a"');
  await expect(code).toContainText("gradient={field}");
  await gradients.getByRole("radio", { name: "Heat shelf", exact: true }).check();
  await patterns.getByRole("radio", { name: "None", exact: true }).check();
  await expect.poll(pixels).toBe(smooth);
  await materials.getByRole("radio", { name: "Prism" }).check();
  const first = await pixels();
  const light = stage.getByRole("slider", { name: "Light direction" });
  await light.press("Home");
  await expect.poll(pixels).not.toBe(first);
  await expect(code).toContainText("direction: 0");
  await materials.getByRole("radio", { name: "Neutral" }).check();
  await expect(light).toBeDisabled();
  await materials.getByRole("radio", { name: "Carbon" }).check();
  await expect(light).toBeEnabled();
  await gradients.getByRole("radio", { name: "West window" }).check();
  await expect(sample).toHaveClass(/gradient-west-window/);
  const caption = stage.locator("figcaption");
  await expect(caption).toHaveText("West window · Carbon");
  await expect(code).toContainText('material="carbon"');
  await expect(code).toContainText('gradient="west-window"');
  await stage.getByRole("slider", { name: "Diffusion" }).press("End");
  await stage.getByRole("slider", { name: "Light intensity" }).press("Home");
  await stage.getByRole("slider", { name: "Relief" }).press("Home");
  await stage.getByRole("slider", { name: "Material scale" }).press("End");
  await expect(code).toContainText("relief={0} scale={32}");
  await expect(code).toContainText("diffusion: 1, intensity: 0");
  await expectCurrentCopy(page);
  await gradients.getByRole("radio", { name: "Custom field" }).check();
  const editor = stage.getByRole("textbox", { name: "Gradient field (JSON)" });
  const initialCustom = await pixels();
  await editor.fill("{}");
  await stage.getByRole("button", { name: "Apply to preview" }).click();
  await expect(stage.getByRole("alert")).toBeVisible();
  expect(await pixels()).toBe(initialCustom);
  await editor.fill('{"ground":"#00aa11","layers":[]}');
  await stage.getByRole("button", { name: "Apply to preview" }).click();
  await expect.poll(pixels).not.toBe(initialCustom);
  await expect(code).toContainText('"ground": "#00aa11"');
  await expectCurrentCopy(page);
});

test("the photographic preview, controls and code stack at every navigation breakpoint", async ({ page }) => {
  for (const width of [1342, 1024, 768, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(catalogue + "/photographic-image");
    const toggle = page.getByRole("button", { name: "Browse components" });
    if (width < 768) await toggle.click();
    const link = page.getByRole("navigation", { name: "Component index" }).getByRole("link", { name: "PhotographicImage" });
    await expect(link).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const fits = await link.evaluate(anchor => {
      const text = document.createRange();
      text.selectNodeContents(anchor.querySelector("span")!);
      const lines = text.getClientRects();
      const bounds = anchor.getBoundingClientRect();
      return lines.length === 1 && lines[0]!.right <= bounds.right && lines[0]!.left >= bounds.left;
    });
    expect(fits, `Component label at ${width}px`).toBe(true);
    const stage = page.locator(".demo__stage");
    const photo = stage.locator("img");
    await expect(photo).toHaveAttribute("src", /^blob:/);
    const options = stage.getByRole("group", { name: "Print", exact: true });
    const [image, prints, demo, source] = await Promise.all([
      photo.boundingBox(), options.boundingBox(), stage.boundingBox(), page.locator(".demo > .catalog-source").boundingBox(),
    ]);
    expect(prints!.y).toBeGreaterThanOrEqual(image!.y + image!.height);
    expect(Math.abs(prints!.width - image!.width)).toBeLessThan(1);
    expect(source!.y).toBeGreaterThanOrEqual(demo!.y + demo!.height - 1);
    expect(Math.abs(source!.width - demo!.width)).toBeLessThan(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
