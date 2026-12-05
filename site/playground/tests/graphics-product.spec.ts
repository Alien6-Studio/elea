import { expect, test } from "@playwright/test";

const chartRoutes = [
  "line-chart",
  "area-chart",
  "bar-chart",
  "scatter-plot",
  "histogram",
  "heatmap",
  "interval-plot",
  "band-chart",
  "sparkline",
];
test("each public chart presents a keyboard target and exact values", async ({ page }) => {
  test.setTimeout(75_000);
  for (const slug of chartRoutes) {
    await page.goto("/playground/#/ui/" + slug);
    const heading = slug
      .split("-")
      .map((word) => word[0]!.toUpperCase() + word.slice(1))
      .join("");
    await expect(page.locator(".catalog-guide h1")).toHaveText(heading);
    const figure = page.locator(".demo__stage figure").first();
    const plot = figure.getByRole("button", { name: "Water temperature", exact: true });
    await plot.focus();
    await plot.press("Home");
    await expect(figure.getByRole("tooltip"), slug + " first observation").toBeVisible();
    await plot.press("End");
    await expect(figure.getByRole("tooltip")).toContainText(slug === "histogram" ? "Count" : "°C");
    await figure.locator("summary").click();
    await expect(figure.getByRole("table")).toBeVisible();
  }
});

test("client chart follows a nested ELEA scope and retains exact values across expressions", async ({
  page,
}) => {
  await page.goto("/playground/#/ui/line-chart");
  const demo = page
    .locator(".demo")
    .filter({ has: page.getByRole("heading", { name: "Series and presentation" }) });
  const figure = demo.locator("figure");
  const data = figure.locator("tbody");
  const before = await data.textContent();
  await demo.getByRole("combobox", { name: "Expression", exact: true }).click();
  await page.getByRole("option", { name: "Instrument", exact: true }).click();
  await expect(data).toHaveText(before!);
  await figure.evaluate((el) => {
    el.parentElement!.setAttribute("data-elea-appearance", "dark");
    el.setAttribute("data-elea-appearance", "light");
    (el as HTMLElement).style.setProperty("--elea-color-action-primary", "#874923");
    (el as HTMLElement).style.setProperty("--elea-color-action-primary-ink", "#b3d2c4");
  });
  const point = figure.locator(".elea-graphic-drawing g[clip-path] circle").first();
  await expect(point).toHaveCSS("fill", "rgb(135, 73, 35)");
  await figure.evaluate((el) => el.removeAttribute("data-elea-appearance"));
  await expect(point).toHaveCSS("fill", "rgb(179, 210, 196)");
  const plot = figure.getByRole("button", { name: "Water temperature", exact: true });
  await plot.focus();
  await plot.press("Home");
  await plot.press("ArrowRight");
  await expect(figure.getByRole("tooltip")).toContainText("16 °C");
  await page.setViewportSize({ width: 1150, height: 900 });
  await expect(figure.getByRole("tooltip")).toContainText("16 °C");
  await plot.press("Space");
  await expect(demo.getByText("Selected Inlet · row 2")).toBeVisible();
  await plot.press("Escape");
  await figure.getByRole("checkbox", { name: "Show series Inlet" }).uncheck();
  await expect(data.locator("tr")).toHaveCount(5);
  await figure.locator("summary").click();
  await expect(figure.getByRole("cell", { name: "11", exact: true })).toBeVisible();
  await demo.getByRole("combobox", { name: "Data state", exact: true }).click();
  await page.getByRole("option", { name: "error", exact: true }).click();
  await expect(demo.getByRole("alert")).toHaveText("Could not load chart");
});

test("production examples run with pointer, keyboard, intervals and opt-in Observe", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/playground/#/ui/graphics-products");
  const ledger = page.getByRole("region", { name: "Monthly ledger" });
  await expect(ledger.getByRole("row")).toHaveCount(7);
  await expect(page.locator("svg text").filter({ hasText: "Vent opened" })).toHaveCount(1);
  const figure = page.locator("figure").filter({ has: page.getByRole("button", { name: "Individual observations", exact: true }) });
  const plot = figure.getByRole("button", { name: "Individual observations", exact: true });
  await plot.focus();
  await plot.press("Home");
  await expect(figure.getByRole("tooltip")).toContainText("Lower 11 °C");
  const sampling = plot.locator(".elea-graphic-drawing g[clip-path] circle").first();
  await sampling.hover();
  await expect(figure.getByRole("tooltip")).toContainText("12.4 °C");
  await expect(page.getByText("0 in-memory events")).toBeVisible();
  await page.getByRole("button", { name: "Replay synthetic Observe events" }).click();
  await expect(page.getByText("6 in-memory events")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(errors).toEqual([]);
});

test("an R06 paint changes filled bars and the copied React recipe", async ({ page }) => {
  await page.goto("/playground/#/ui/bar-chart");
  const demo = page
    .locator(".demo")
    .filter({ has: page.getByRole("heading", { name: "Series and presentation" }) });
  const bars = demo.locator("svg [data-elea-field-fill]");
  const table = demo.locator("tbody");
  const original = await table.textContent();
  await demo.getByLabel("Use a printed field").check();
  await expect(bars.first()).toHaveCSS("fill", /url\(.*-fill/);
  await expect(demo.locator("svg pattern path").first()).toBeAttached();
  await expect(table).toHaveText(original!);
  await demo.locator(".catalog-source summary").click();
  await expect(demo.locator("pre").first()).toContainText("fill={<FieldPaint");
  await demo.getByLabel("Use a printed field").uncheck();
  await expect(bars).toHaveCount(0);
});

test("the product catalogue links data charts and keeps parametric plates in the research atlas", async ({
  page,
}) => {
  await page.goto("/playground/#/ui");
  const main = page.getByRole("main");
  await main.getByRole("button", { name: "Graphics", exact: true }).click();
  await expect(main.getByRole("link", { name: "LineChart", exact: true })).toBeVisible();
  for (const slug of ["orbital", "harmonic", "contour", "vector-field"]) {
    await expect(main.locator('a[href*="#/ui/' + slug + '"]')).toHaveCount(0);
  }
  await page.goto("/research/graphics-and-visualisation/atlas/");
  await expect(page.locator(".r7-plate:is(#orbital,#harmonic,#contour,#vector) figure svg")).toHaveCount(4);
  await page.goto("/graphics-api/");
  const captures = page.locator('img[src*="/graphics-products/"]');
  await expect(captures).toHaveCount(3);
  for (const capture of await captures.all()) {
    await capture.scrollIntoViewIfNeeded();
    await expect
      .poll(() => capture.evaluate((image) => (image as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(300);
  }
});

test("circular charts expose sectors, profiles and area measurements using the public components", async ({
  page,
}) => {
  for (const [slug, title, first] of [
    ["pie-chart", "Electricity supply", "46 GWh"],
    ["radar-chart", "Workshop profiles", "91 / 100"],
    ["polar-area-chart", "Departures by bearing", "18 departures"],
  ] as const) {
    await page.goto("/playground/#/ui/" + slug);
    const demo = page.locator(".demo").nth(1);
    const plot = demo.getByRole("button", { name: title, exact: true });
    await plot.focus();
    await plot.press("Home");
    await expect(demo.getByRole("tooltip")).toContainText(first);
    await plot.press("Space");
    await expect(demo.getByText(/^Selected /)).toBeVisible();
    if (slug === "pie-chart") {
      const field = demo.getByRole("slider", { name: "Inner radius" });
      await field.focus();
      await field.press("Home");
      await demo.locator(".catalog-source summary").click();
      await expect(demo.locator("pre").first()).toContainText("innerRadius={0}");
      const svg = plot.locator(".elea-graphic-drawing svg");
      await svg.scrollIntoViewIfNeeded();
      const coords = await svg.evaluate((node) => {
        const element = node as SVGSVGElement;
        const center = new DOMPoint(element.viewBox.baseVal.width / 2 + 12, 180 - 12).matrixTransform(
          element.getScreenCTM()!,
        );
        return { x: center.x, y: center.y };
      });
      await page.mouse.click(coords.x, coords.y);
      await expect(demo.getByRole("tooltip")).toContainText("Wind");
    }
    if (slug === "radar-chart") {
      await demo.getByRole("checkbox", { name: "Show series Workshop A" }).uncheck();
      await expect(demo.locator("tbody tr")).toHaveCount(5);
    }
    await demo.locator("figure summary").click();
    await expect(demo.getByRole("table")).toBeVisible();
  }
});

test("Data Inks changes the encoding and its code while compact charts retain their readings", async ({ page }) => {
  await page.goto("/playground/#/ui/heatmap");
  const demo = page.locator(".demo").filter({has:page.getByRole("heading", {name:"ELEA Data Inks"})});
  const figure = demo.locator("figure#data-ink-map");
  await figure.locator("summary").click();
  const values = figure.locator("tbody");
  const readings = await values.innerText();
  await demo.locator(".catalog-source summary").click();
  const code = demo.locator("pre").first();
  await expect(code).toContainText('"isotherm"');
  await demo.getByLabel("Compact presentation").uncheck();
  await expect(figure.getByRole("checkbox", {name:"Show series Inlet"})).toBeVisible();
  await expect(code).toContainText("compact={false}");
  await demo.getByRole("combobox", {name:"Ink ramp"}).click();
  await page.getByRole("option", {name:"Balance", exact:true}).click();
  await expect(code).toContainText("colourCentre={16}");
  await expect(figure.locator('svg [fill="#eeeae2"]').first()).toBeVisible();
  await expect(values).toHaveText(readings, {useInnerText:true});
  await demo.getByRole("combobox", {name:"Ink ramp"}).click();
  await page.getByRole("option", {name:"Survey", exact:true}).click();
  await expect(code).toContainText("<LineChart");
  await expect(figure.getByRole("button", {name:"Water temperature", exact:true})).toBeVisible();
});
