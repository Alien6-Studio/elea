import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { cssBackground, rasterize, type Field } from "@alien6-studio/elea-tokens/fields";

async function choose(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}
const study = "/research/light-and-chromatic-fields/";
test("calculated atlas and twelve review originals are readable without scripts", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL, viewport: { width: 390, height: 844 } });
  await page.goto(study + "atlas/");
  await expect(page.locator(".lf-family-index a")).toHaveCount(8);
  await expect(page.locator(".lf-plate:visible")).toHaveCount(36);
  const plate = page.locator(".lf-plate").first();
  await plate.scrollIntoViewIfNeeded();
  await expect.poll(() => plate.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(280);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("link", { name: "12 selected plates", exact: true }).click();
  await expect(page).toHaveURL(/atlas\/#selected-plates$/);
  await expect(page.locator(".lf-plate:visible")).toHaveCount(12);
  await expect(page.locator(".lf-plate")).toHaveCount(36);
  await expect(page.locator("main img[src$='.svg'], main svg")).toHaveCount(0);
  const corners = () => page.locator(".lf-plate:visible").evaluateAll((plates) =>
    new Set(plates.map((p) => Math.round(p.getBoundingClientRect().x))).size);
  expect(await corners()).toBe(2);
  await page.setViewportSize({ width: 1440, height: 900 });
  expect(await corners()).toBe(6);
  const selectedWidth = (await plate.boundingBox())!.width;
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download the 12 originals" }).click();
  expect((await download).suggestedFilename()).toBe("selected-plates.zip");
  await page.getByRole("link", { name: "All 36 plates" }).click();
  await expect(page.locator(".lf-plate:visible")).toHaveCount(36);
  expect(await corners()).toBe(6);
  expect((await plate.boundingBox())!.width).toBeCloseTo(selectedWidth);
  await expect(plate.getByRole("list", { name: /Centreline colours/ }).locator("code")).toHaveCount(5);
  await page.getByText("Browse by family").click();
  await page.locator(".lf-family-index").getByRole("link", { name: "Mineral", exact: true }).click();
  await expect(page.locator(".lf-plate:visible")).toHaveCount(4);
  expect(await corners()).toBe(4);
  await page.reload();
  await expect(page.locator(".lf-plate:visible")).toHaveCount(4);
  await page.getByRole("link", { name: "All 36 plates" }).click();
  await expect(page.locator(".lf-plate:visible")).toHaveCount(36);
  await page.close();
});

test("geometry, stop colour, material and exports respond to edits", async ({ page }) => {
  await page.goto(study + "laboratory/?plate=saffron-paper");
  const composition = page.getByRole("combobox", { name: "Composition", exact: true });
  await expect(composition).toContainText("Saffron paper");
  await expect(page.getByRole("tabpanel", { name: "Surface" }).locator(".elea-card__title")).toHaveText(
    "Saffron paper",
  );
  await page.getByRole("tab", { name: "Page", exact: true }).click();
  await expect(page.getByRole("tabpanel", { name: "Page" }).locator(".elea-hero__heading")).toHaveText("Saffron paper");
  await page.getByRole("tab", { name: "Graphic", exact: true }).click();
  await expect(page.locator(".lf-material-proof")).toBeVisible();
  await page.getByRole("tab", { name: "Field", exact: true }).click();
  const contrast = page.getByLabel("Region contrast");
  await expect(contrast).toContainText("1089 points");
  await expect(page.getByLabel("Print texture")).toBeChecked();
  await page.getByLabel("Print texture").uncheck();
  await expect(contrast).toContainText("analytic lower bound");
  await page.getByLabel("Print texture").check();
  await expect(contrast).toContainText("1089 points");
  const canvas = page.locator(".lf-stage canvas");
  const pixels = () => canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL());
  const before = await pixels();
  await page.getByLabel("Print texture").uncheck();
  await expect(contrast).toContainText("analytic lower bound");
  await expect.poll(async () => (await pixels()) !== before).toBe(true);
  await choose(page, "Interpolation", "oklch");
  await choose(page, "Geometry", "radial");
  await page.getByRole("slider", { name: /Horizontal radius/ }).press("ArrowLeft");
  await page.getByLabel("Ink 1", { exact: true }).fill("#443322");
  await page.getByRole("slider", { name: "Opacity 1", exact: true }).press("ArrowLeft");
  await page.getByLabel("Show contrast region").check();
  await expect(page.getByRole("tabpanel", { name: "Field", exact: true }).locator(".lf-probe")).toBeVisible();
  const tokenEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save DTCG" }).click();
  const token = await tokenEvent;
  const recipe = JSON.parse(await readFile((await token.path())!, "utf8")).field;
  expect(recipe["ramp-1"].$value[0].color.components[0]).toBeCloseTo(0x44 / 255);
  expect(recipe["ramp-1"].$value[0].color.alpha).toBeCloseTo(0.99);
  expect(recipe.$extensions["com.alien6.elea.chromatic-fields"].field.layers[0]).toMatchObject({
    kind: "radial",
    space: "oklch",
  });
  const pngEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save PNG" }).click();
  const png = await readFile((await (await pngEvent).path())!);
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1440, 800]);
  await choose(page, "Composition", "Glass landing");
  await expect(page.getByText("Bilinear mesh vertices")).toBeVisible();
  await page.getByLabel("Vertex 1 × 1", { exact: true }).fill("#663322");
  await page.reload();
  await expect(composition).toContainText("Glass landing");
});

test("the article opens the same editable mosaic and exports the new geometry", async ({ page }) => {
  await page.goto(study);
  const figure = page.getByRole("figure", { name: "One colour field, before and after screening" });
  const faceted = figure.locator("canvas:not([data-unprinted])");
  await expect(faceted).toBeVisible();
  await expect(figure.locator("canvas[data-unprinted]")).toBeVisible();
  const pixels = (canvas: HTMLCanvasElement) => canvas.toDataURL();
  const original = await faceted.evaluate(pixels);
  const unprinted = await figure.locator("canvas[data-unprinted]").evaluate(pixels);
  expect(unprinted).not.toBe(original);
  await figure.getByRole("link", { name: "Vary the screen in the laboratory" }).click();
  await expect(page.getByRole("combobox", { name: "Composition", exact: true })).toContainText("Occultation");
  const editable = page.locator(".lf-stage canvas");
  await expect.poll(() => editable.evaluate(pixels)).toBe(original);
  await page.getByLabel("Print texture").uncheck();
  await expect.poll(() => editable.evaluate(pixels)).toBe(unprinted);
  await page.getByLabel("Print texture").check();
  await choose(page, "Tile shape", "bricks");
  await page.getByRole("slider", { name: "Grid units on short edge" }).press("ArrowRight");
  await page.getByRole("slider", { name: "Faceting" }).press("ArrowLeft");
  await expect.poll(async () => (await editable.evaluate(pixels)) !== original).toBe(true);
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save DTCG" }).click();
  const saved = JSON.parse(await readFile((await (await pending).path())!, "utf8"));
  const recipe = saved.field.$extensions["com.alien6.elea.chromatic-fields"].field;
  expect(recipe.mosaic).toMatchObject({ shape: "bricks", cells: 25 });
  expect(recipe.mosaic.mix).toBeCloseTo(0.21);
  await expect(page.locator(".lf-caption")).toContainText("bricks · 25 grid units on the short edge · 21%");
  expect(recipe.material).toMatchObject({ kind: "diamonds", frequency: 38 });
  await choose(page, "Tile shape", "continuous");
  await expect(page.getByRole("slider", { name: "Faceting" })).toHaveCount(0);
});

test("browser accepts exported native gradients in every declared interpolation space", async ({ page }) => {
  const gradients: string[] = [];
  for (const space of ["srgb", "srgb-linear", "display-p3", "oklab", "oklch"] as const) {
    const shared = {
      space,
      stops: [
        { position: 0, color: "#ffcc66" },
        { position: 1, color: "#182938" },
      ],
    };
    const centre = { x: 0.22, y: 0.65 };
    const layers: Field["layers"] = [
      { kind: "linear", angle: 32, ...shared },
      { kind: "radial", centre, radii: { x: 0.5, y: 0.23 }, ...shared },
      { kind: "conic", centre, angle: 16, ...shared },
    ];
    for (const layer of layers) gradients.push(cssBackground({ ground: "#231a40", layers: [layer] })!);
  }
  expect(
    await page.evaluate((values) => values.filter((value) => !CSS.supports("background", value)), gradients),
  ).toEqual([]);
});

test("native linear, elliptic and conic geometry agrees with reference samples", async ({ page }) => {
  const size = { width: 96, height: 64 };
  const stops = [
    { position: 0, color: "#202020" },
    { position: 1, color: "#e0e0e0" },
  ];
  const centre = { x: 0.26, y: 0.71 };
  const planes: Field["layers"] = [
    { kind: "linear", angle: 47, space: "srgb", stops },
    { kind: "radial", centre, radii: { x: 0.69, y: 0.55 }, space: "srgb", stops },
    { kind: "conic", centre, angle: 30, space: "srgb", stops },
  ];
  for (const layer of planes) {
    const field = { ground: "#ffffff", layers: [layer] };
    const reference = rasterize(field, size);
    await page.setContent('<div id="field"></div>');
    const target = page.locator("#field");
    await target.evaluate(
      (el, background) => Object.assign((el as HTMLElement).style, { background, width: "96px", height: "64px" }),
      cssBackground(field)!,
    );
    const png = await target.screenshot({ scale: "css" });
    const samples = await page.evaluate(async (source) => {
      const image = new Image();
      image.src = "data:image/png;base64," + source;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      return [
        [4, 7],
        [24, 18],
        [50, 32],
        [77, 41],
        [91, 58],
      ].map(([x, y]) => ({ x, y, byte: ctx.getImageData(x!, y!, 1, 1).data[0]! }));
    }, png.toString("base64"));
    for (const { x, y, byte } of samples) {
      expect(Math.abs(byte - reference[(y! * size.width + x!) * 4]!), layer.kind).toBeLessThanOrEqual(3);
    }
  }
});

test("the atlas actions inherit the site profile and the lab works on a dark phone", async ({ page }) => {
  await page.goto(study + "atlas/");
  const button = page.getByRole("link", { name: "Open laboratory", exact: true });
  const corners = () => button.evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
  await choose(page, "Site theme", "Ponctuation");
  const font = (el: Element) => getComputedStyle(el).fontFamily;
  const siteFont = await button.evaluate(font);
  await expect.poll(() => page.locator("p.lf-all").evaluate(font)).toBe(siteFont);
  await expect.poll(() => page.locator(".lf-swatches code").first().evaluate(font)).toBe(siteFont);
  const original = await corners();
  await choose(page, "Site theme", "Rasance");
  await expect.poll(corners).not.toBe(original);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await button.click();
  await expect(page.getByRole("combobox", { name: "Site theme", exact: true })).toContainText("Rasance");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("tab", { name: "Surface", exact: true }).click();
  await expect(
    page.getByRole("tabpanel", { name: "Surface" }).getByRole("link", { name: "Open full plate" }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("the study uses the research article layout and the atlas paints its fields inline", async ({ page }) => {
  await page.goto(study);
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
  const comparison = page.getByRole("figure", { name: "Black to white in three colour spaces" });
  await expect(comparison.locator("code")).toHaveText(["127.5 / 255", "187.5 / 255", "99.1 / 255"]);
  const toc = page.getByRole("navigation", { name: "On this page" });
  await toc.getByRole("link", { name: "Controlled comparisons" }).click();
  await expect(page).toHaveURL(/#controlled-comparisons$/);
  await page.getByRole("navigation", { name: "Light & Chromatic Fields" }).getByRole("link", { name: "Light Atlas" }).click();
  const field = page.locator("#plate-west-window canvas");
  await field.scrollIntoViewIfNeeded();
  await expect.poll(() => field.evaluate((canvas) => {
    const pixel = (canvas as HTMLCanvasElement).getContext("2d")?.getImageData(250, 216, 1, 1).data;
    return pixel?.[3];
  })).toBe(255);
});

test("the atlas keeps plate edges and actions level at every catalogue width", async ({ page }) => {
  await page.goto(study + "atlas/");
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const hash of ["all-families", "selected-plates", "mineral"]) {
      await page.evaluate((id) => { location.hash = id; }, hash);
      const offsets = await page.locator(".lf-plate:visible").evaluateAll((plates) => {
        const rows = new Map<number, number[][]>();
        for (const plate of plates) {
          const card = plate.querySelector(".elea-card")!.getBoundingClientRect();
          const key = Math.round(card.top);
          const row = rows.get(key) ?? [];
          row.push([card.bottom, plate.querySelector(".elea-card__footer")!.getBoundingClientRect().top]);
          rows.set(key, row);
        }
        return [...rows.values()].flatMap((row) => [0, 1].map((i) => {
          const values = row.map((item) => item[i]!);
          return Math.max(...values) - Math.min(...values);
        }));
      });
      expect(Math.max(...offsets), width + "px / " + hash).toBeLessThanOrEqual(1);
    }
  }
});

test("Edit field preserves the atlas portrait, swatches, screen name and exported format", async ({ page }) => {
  await page.goto(study + "atlas/#plate-salt-pan");
  const plate = page.locator("#plate-salt-pan");
  const original = plate.locator("canvas");
  await expect(original).toBeVisible();
  const pixels = (canvas: HTMLCanvasElement) => canvas.toDataURL();
  const image = await original.evaluate(pixels);
  const swatches = await plate.locator(".lf-swatches code").allTextContents();
  await plate.getByRole("link", { name: "Edit field" }).click();
  const tab = page.getByRole("tabpanel", { name: "Plate", exact: true });
  await expect.poll(() => tab.locator("canvas").evaluate(pixels)).toBe(image);
  await expect(tab.locator(".lf-swatches code")).toHaveText(swatches);
  await expect(page.getByRole("combobox", { name: "Mark", exact: true })).toContainText("Film grain");
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save PNG" }).click();
  const png = await readFile((await (await pending).path())!);
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([560, 3360]);
  await page.reload();
  await expect(tab).toBeVisible();
});
