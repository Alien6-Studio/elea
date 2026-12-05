import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { exportSVG, parseGraphic, type Chart } from "@alien6-studio/elea-graphics";
import { colorThemes } from "@alien6-studio/elea-tokens/palette";

const root = "/research/graphics-and-visualisation/";
async function choose(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}
async function download(page: Page, name: string) {
  const wait = page.waitForEvent("download");
  await page.getByRole("button", { name, exact: true }).click();
  return readFile((await (await wait).path())!, "utf8");
}

test("server publication exposes all thirteen figures, their provenance and values with scripts disabled", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 360, height: 800 } });
  try {
    await page.goto(root + "atlas/");
    await expect(page.locator(".r7-atlas figure .elea-graphic-drawing > svg")).toHaveCount(13);
    const lead = page.locator(".r7-lead figure");
    await expect(lead.locator("figcaption")).toContainText("Synthetic · Tidal stations");
    await lead.locator("summary").first().focus();
    await page.keyboard.press("Enter");
    await expect(lead.getByRole("table")).toBeVisible();
    await expect(lead.getByRole("columnheader", { name: "Lower" })).toBeVisible();
    await lead.getByText("Read remaining values (48)").click();
    await expect(lead.locator("pre")).toContainText("Inner basin");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await page.locator("#vector a").click();
    await expect(page).toHaveURL(/laboratory\/\?plate=vector$/);
  } finally {
    await page.close();
  }
});
test("editions preserve values, axes and gaps; a full-size composition follows the active paper and zoom", async ({
  page,
}) => {
  await page.goto(root + "laboratory/");
  await choose(page, "Dataset", "Thermal bench");
  await choose(page, "Horizontal scale", "utc");
  await choose(page, "Value scale", "log");
  await choose(page, "Horizontal window", "First half");
  await choose(page, "Paper", "dark");
  await page.getByLabel("Annotation text").fill("Probe datum");
  await page.getByRole("button", { name: "Add annotation" }).click();
  await page.getByRole("checkbox", { name: "Compare expressions" }).focus();
  await page.keyboard.press("Space");
  const figures = page.locator(".r7-comparison figure");
  await expect(figures).toHaveCount(3);
  const rows = await figures.evaluateAll((nodes) => nodes.map((el) => el.querySelector("tbody")?.textContent));
  expect(new Set(rows).size).toBe(1);
  const drawings = await figures.evaluateAll((nodes) =>
    nodes.map((el) => el.querySelector("g[clip-path] circle")?.getAttribute("cx")),
  );
  expect(new Set(drawings).size).toBe(1);
  const fig = figures.first();
  await fig.locator(".elea-graphic-values > summary").focus();
  await page.keyboard.press("Enter");
  await fig.getByRole("button", { name: "Next" }).click();
  await expect(fig.locator("output")).toContainText("51–98");
  await expect(fig.getByRole("table")).toContainText("Missing");
  const spec = JSON.parse(await download(page, "Save JSON")) as Chart;
  expect(spec.series).toHaveLength(2);
  expect(spec.xScale).toBe("utc");
  expect(spec.yScale).toBe("log");
  expect(spec.xDomain![1] - spec.xDomain![0]).toBe(12 * 3600000);
  expect(spec.annotations?.[0]?.label).toBe("Probe datum");
  expect(spec.appearance).toBe("dark");
  await page.getByRole("checkbox", { name: "Compare expressions" }).uncheck();
  expect(await download(page, "Export SVG")).toBe(exportSVG(spec));
  await page.getByText("React code · Uncertainty band", { exact: true }).click();
  await expect(page.locator(".r7-studio pre code")).toContainText("Probe datum");
  await page.getByRole("checkbox", { name: "Chamber B" }).uncheck();
  expect(await page.locator(".r7-studio pre code").innerText()).not.toContain("Chamber B");
});
test("a construction changes geometry, reads the R06 library, and reproduces its exact SVG after JSON import", async ({
  page,
}) => {
  await page.goto(root + "laboratory/?plate=harmonic");
  const svg = page.locator(".r7-preview svg");
  const first = await svg.locator("g[clip-path] path").first().getAttribute("d");
  await page.getByRole("slider", { name: "Frequency", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(svg.locator("g[clip-path] path").first()).not.toHaveAttribute("d", first!);
  const themed = JSON.parse(await download(page, "Save JSON")) as import("@alien6-studio/elea-graphics").Construction;
  expect(themed.gradient).toBeUndefined();
  expect(themed.inks?.series).toEqual(["#edbb28", "#232321", "#739397"]);
  const transparent = await download(page, "Export SVG");
  expect(transparent).toBe(exportSVG(themed));
  expect(transparent).not.toContain('<rect width="100%"');
  await choose(page, "Colour field", "west-window");
  await choose(page, "Print screen", "halftone");
  const recipe = await download(page, "Save JSON");
  const expected = exportSVG(parseGraphic(recipe));
  await choose(page, "Construction", "orbital");
  await page
    .locator(".r7-studio input[type=file]")
    .setInputFiles({ name: "plate.json", mimeType: "application/json", buffer: Buffer.from(recipe) });
  await expect(page.getByText("Opened plate.json")).toBeVisible();
  expect(await download(page, "Export SVG")).toBe(expected);
  await page
    .locator(".r7-studio input[type=file]")
    .setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from('{"version":3}') });
  await expect(page.locator(".r7-actions output")).toContainText("version");
  expect(await download(page, "Export SVG")).toBe(expected);
});
test("compact atlas respects theme, reduced motion and reader width", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto(root + "atlas/");
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  const drawing = page.locator("#tide svg");
  await expect(drawing.locator('rect[width="100%"]')).toHaveCSS("fill", "rgb(21, 21, 21)");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(await drawing.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await page.setViewportSize({ width: 1440, height: 850 });
  await expect.poll(() => drawing.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(400);
});
test("the component gallery uses the public adapter and updates the portable example", async ({ page }) => {
  await page.goto("/playground/#/ui/graphic-figure");
  await expect(page.locator(".catalog-guide h1")).toHaveText("GraphicFigure");
  await choose(page, "Expression", "Instrument");
  await page.getByText("View code", { exact: true }).first().click();
  await expect(page.locator(".catalog-source").first()).toContainText('"expression": "Instrument"');
  await expect(page.getByRole("region", { name: "Component props" })).toContainText("responsive");
  await page.getByRole("link", { name: "Open Graphics Studio" }).click();
  await expect(page).toHaveURL(/graphics-and-visualisation\/laboratory\//);
});
test("the research index opens the study, its inline figure and the three browser captures", async ({ page }) => {
  await page.goto("/research/");
  await page.getByRole("link", { name: /Graphics & Visualisation/ }).first().click();
  await expect(page).toHaveURL(/research\/graphics-and-visualisation\/$/);
  await expect(page.locator("figure.elea-graphic .elea-graphic-drawing > svg")).toHaveCount(1);
  await page.getByRole("link", { name: "Qualification and browser captures" }).click();
  const captures = page.locator('img[src*="/graphics/"]');
  await expect(captures).toHaveCount(3);
  for (const image of await captures.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(300);
  }
});

test("the tide opens in matched station strips and the overlay shares the same records",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(root+"laboratory/?plate=envelope");
  const graphic=page.locator(".r7-preview .elea-graphic-drawing > svg");
  await expect(graphic.locator("svg[overflow=hidden]")).toHaveCount(2);
  await expect(graphic).toContainText("45 / 49 readings");
  const saved=JSON.parse(await download(page,"Save JSON")) as Chart;
  expect(saved.bandLayout).toBe("strips"); expect(saved.width).toBeLessThan(390);
  await choose(page,"Band layout","Overlay");
  await expect(graphic.locator("svg[overflow=hidden]")).toHaveCount(0);
  const overlay=JSON.parse(await download(page,"Save JSON")) as Chart;
  expect(overlay.series).toEqual(saved.series);
  await choose(page,"Band layout","Matched strips");
  expect(await download(page,"Export SVG")).toBe(exportSVG(saved));
});

test("article, atlas and saved studio inks follow the selected site theme", async ({ page }) => {
  const swatch = (colour: string) => colour.match(/\d+/g)!.map(Number)
    .map(channel => channel.toString(16).padStart(2, "0")).join("");
  await page.goto(root);
  const point = page.locator("figure svg[overflow=hidden] circle").first();
  const paper = page.locator('figure rect[width="100%"]').first();
  await expect(paper).toHaveCSS("fill", "rgb(255, 255, 255)");
  const original = await point.evaluate(node => getComputedStyle(node).fill);

  await choose(page, "Site theme", "Grand bain");
  await expect(point).not.toHaveCSS("fill", original);
  await page.locator("[data-site-theme-toggle]:visible").first().click();
  await expect(paper).toHaveCSS("fill", "rgb(21, 21, 21)");
  const nightInk = await point.evaluate(node => getComputedStyle(node).fill);

  await page.goto(root + "atlas/");
  const station = page.locator(".r7-lead svg[overflow=hidden] circle").first();
  await expect(station).toHaveCSS("fill", nightInk);
  const orbital = page.locator("#orbital .elea-graphic-drawing > svg");
  await expect(orbital.locator(':scope > rect[width="100%"]')).toHaveCount(0);
  const primary = await page.evaluate(() => getComputedStyle(document.documentElement)
    .getPropertyValue("--elea-brand-dark-color-action-primary-ink").trim());
  const orbitalInk = await orbital.locator("g[clip-path] path").first().evaluate(node => getComputedStyle(node).stroke);
  expect("#" + swatch(orbitalInk)).toBe(primary);
  await page.locator(".r7-lead a").click();
  const saved = JSON.parse(await download(page, "Save JSON")) as Chart;
  expect(saved.inks?.series[0]).toBe("#" + swatch(nightInk));
  expect(saved.appearance).toBe("dark");
  expect(await download(page, "Export SVG")).toBe(exportSVG(saved));

  await choose(page, "Paper", "light");
  await expect(page.locator('.r7-preview rect[width="100%"]').first()).toHaveCSS("fill", "rgb(255, 255, 255)");
  await choose(page, "Paper", "Page");
  await expect(page.locator('.r7-preview rect[width="100%"]').first()).toHaveCSS("fill", "rgb(21, 21, 21)");
});

test("the opening chart and all eight data plates use the selected profile for marks and keys", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(root + "atlas/");
  for (const profile of Object.values(colorThemes).filter(profile => "profile" in profile)) {
    await choose(page, "Site theme", profile.name);
    for (const mode of ["light", "dark"] as const) {
      const failures = await page.evaluate(({ mode, colours }) => {
        const theme = getComputedStyle(document.documentElement);
        const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
        // Engines serialize sRGB mixtures differently. Compare the rendered sRGB bytes.
        const pixels = (paint: string) => {
          ctx.fillStyle = paint;
          ctx.fillRect(0, 0, 1, 1);
          return ctx.getImageData(0, 0, 1, 1).data.slice(0, 3).join(",");
        };
        const expected = (["primary", "secondary"] as const).map(role => pixels(mode === "light"
          ? colours[role] : theme.getPropertyValue("--elea-color-action-" + role + "-ink").trim()));
        const errors: string[] = [];
        const check = (scope: Element, selector: string, property: "fill" | "stroke", colours: string[], label: string) => {
          const paints = new Set(Array.from(scope.querySelectorAll(selector), el => getComputedStyle(el)[property]));
          const actual = new Set([...paints].map(pixels));
          if (actual.size !== colours.length || !colours.every(c => actual.has(c))) errors.push(label);
        };
        const lead = document.querySelector(".r7-lead .elea-graphic-drawing > svg")!;
        check(lead, "svg[overflow] circle", "fill", expected, "envelope points");
        check(lead, 'svg[overflow] path[fill="none"]', "stroke", expected, "envelope traces");
        const plates = document.querySelector(".r7-atlas .r7-grid")!.querySelectorAll(".r7-plate");
        if (plates.length !== 8) errors.push("expected eight data plates");
        for (const plate of plates) {
          const svg = plate.querySelector(".elea-graphic-drawing > svg")!;
          const body = svg.querySelector("g[clip-path]")!;
          const key = ":scope > g:not([clip-path])";
          const filled = '[fill]:not([fill="none"])';
          if (plate.id === "gauges") {
            const swatches = [...svg.querySelectorAll(key + " > rect")].map(el => pixels(getComputedStyle(el).fill));
            const cells = [...body.querySelectorAll("rect")].map(el => pixels(getComputedStyle(el).fill));
            if (swatches[6] !== expected[0] || new Set(swatches.slice(0, 7)).size !== 7 ||
                !cells.length || cells.some(cell => !swatches.includes(cell))) errors.push("heatmap ramp");
          } else {
            const series = plate.id === "profile" ? expected.slice(0, 1) : expected;
            check(body, filled, "fill", series, plate.id + " marks");
            check(svg, key + " > :is(path,rect,circle)" + filled, "fill", series, plate.id + " keys");
            if (["tide", "profile", "soundings"].includes(plate.id))
              check(body, 'path[fill="none"]', "stroke", series, plate.id + " traces");
          }
        }
        return errors;
      }, { mode, colours: profile.colours });
      expect(failures, profile.name + " " + mode).toEqual([]);
      await page.locator("[data-site-theme-toggle]:visible").first().click();
    }
  }
});
