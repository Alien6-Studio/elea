import { expect, test, type Page } from "@playwright/test";

const study = "/research/computational-architecture/";
const lab = study + "laboratory/";
const longDay = "Saturdays during the school holidays";
const widthLimit = (page: Page) => page.getByRole("slider", { name: "Sheet width" });
async function choose(page: Page, field: string, value: string) {
  await page.getByRole("combobox", { name: field, exact: true }).click();
  await page.getByRole("option", { name: value, exact: true }).click();
}
const positions = (page: Page) => page.locator(".arch-sheet").evaluate(el => {
  const [a, b] = Array.from(el.children).map(c => c.getBoundingClientRect());
  return { together: a!.top === b!.top, fits: el.scrollWidth <= el.clientWidth,
    gap: a!.top === b!.top ? b!.left - a!.right : b!.top - a!.bottom };
});

test("the study presents the comparison and its limits without JavaScript", async ({ browser, baseURL }, info) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 1400, height: 900 } });
  try {
    await page.goto("/research/");
    await page.getByRole("link", { name: "Read the computational architecture study" }).click();
    await expect(page.getByRole("figure", { name: "Two opening-hours notices" })).toBeVisible();
    const headings = await page.locator("main h2").allTextContents();
    expect(headings.indexOf("Comparing six layout methods")).toBeGreaterThan(headings.indexOf("What earlier work can answer"));
    expect(headings.at(-1)).toBe("What transfers");
    expect(headings).not.toContain("Application to ELEA");
    expect(headings).not.toContain("Reproduce the study");
    await expect(page.getByRole("cell", { name: "397", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Cassowary project and papers" })).toHaveAttribute("href", /washington\.edu/);
    const rows = await page.locator(".arch-plate dl").evaluateAll(els => els.map(el =>
      el.firstElementChild!.getBoundingClientRect().top === el.lastElementChild!.getBoundingClientRect().top));
    expect(rows).toEqual([true, false]);
    await page.locator(".arch-plate").screenshot({ path: info.outputPath("two-day-labels.png") });
    await page.setViewportSize({ width: 320, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  } finally { await page.close(); }
});

test("study tables follow the text measure and keep every column reachable", async ({ page }, info) => {
  await page.goto(study);
  await page.evaluate(() => document.fonts.ready);
  const paragraph = page.locator(".docs-article .elea-paragraph").first();
  const tables = page.locator(".docs-article .elea-table");
  await expect(tables).toHaveCount(3);

  for (const width of [1440, 1152, 1024, 375, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const prose = await paragraph.boundingBox();
    for (const wrapper of await tables.all()) {
      const box = await wrapper.boundingBox();
      expect(box!.x).toBeCloseTo(prose!.x, 0);
      expect(box!.width).toBeCloseTo(prose!.width, 0);
      const overflow = await wrapper.evaluate(el => el.scrollWidth - el.clientWidth);
      if (width >= 1024) expect(overflow).toBeLessThanOrEqual(1);
      if (overflow > 1) {
        await wrapper.focus();
        await expect(wrapper).toBeFocused();
        const reachesEnd = await wrapper.evaluate(el => {
          el.scrollLeft = el.scrollWidth;
          const lastColumn = el.querySelector("thead th:last-child")!;
          return lastColumn.getBoundingClientRect().right <= el.getBoundingClientRect().right + 1;
        });
        expect(reachesEnd).toBe(true);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 1440 || width === 320) {
      const results = tables.last();
      await results.evaluate(el => { el.scrollLeft = 0; });
      await results.screenshot({ path: info.outputPath(`study-results-${width}.png`) });
    }
  }
});

test("a change of content can move the time without a change of pane or window", async ({ page }, info) => {
  await page.goto(lab);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole("status", { name: "Arrangement" })).toHaveText("Side by side in 320 px");
  expect(await positions(page)).toMatchObject({ together: true, fits: true });
  await choose(page, "Content volume", "Extended");
  await expect(page.getByRole("status", { name: "Arrangement" })).toHaveText("Stacked in 320 px");
  const layout = await positions(page);
  expect(layout).toMatchObject({ together: false, fits: true });
  expect(layout.gap).toBeCloseTo(12, 3);
  await expect(page.locator(".arch-sheet > :first-child")).toHaveText(longDay);
  await expect(page.locator(".arch-sheet > :last-child")).toHaveText("10:00–18:00");
  await page.locator(".arch-lab").screenshot({ path: info.outputPath("opening-hours.png") });
});

test("native wrapping and the equal-track bound change at their own measured thresholds", async ({ page }) => {
  await page.goto(lab);
  await choose(page, "Content volume", "Extended");
  await page.evaluate(() => document.fonts.ready);
  const [a, b] = await page.locator(".arch-probes > span").evaluateAll(els => els.map(el => el.getBoundingClientRect().width));
  await page.getByRole("button", { name: "Use measured text widths on sheet" }).click();
  const nativeBound = a! + b! + 12;
  const gridBound = 2 * Math.max(a!, b!) + 12;
  for (const bound of [nativeBound, gridBound]) {
    for (const w of [Math.ceil(bound) - 1, Math.ceil(bound)]) {
      await widthLimit(page).fill(String(w));
      expect(await positions(page)).toMatchObject({ together: w >= nativeBound, fits: true });
      const grid = page.locator(".ss-stage [data-elea-spatial-grid]");
      const columns = await grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
      expect(columns).toBe(w >= gridBound ? 2 : 1);
    }
  }
});

test("enlarged text stays readable in source order and the controls keep keyboard focus on reflow", async ({ page, browserName }, info) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(lab);
  const volume = page.getByRole("combobox", { name: "Content volume" });
  await volume.focus();
  await volume.press("Enter");
  await volume.press("End");
  await volume.press("Enter");
  await expect(volume).toHaveText("Extended");
  await page.addStyleTag({ content: ".arch-day, .arch-hours { font-size: 2rem }" });
  await expect(page.locator(".arch-demo figcaption")).toContainText("full text visible");
  await expect(volume).toBeFocused();
  expect(await positions(page)).toMatchObject({ together: false, fits: true });
  expect(await page.locator(".arch-sheet > :first-child").evaluate(e => e.clientHeight > parseFloat(getComputedStyle(e).lineHeight) * 2)).toBe(true);
  await page.keyboard.press(browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab");
  await expect(widthLimit(page)).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.locator(".arch-demo").screenshot({ path: info.outputPath("narrow-hours.png") });
});

test("an unbranded chart layout reproduces the reported counterexample with native Flexbox and Grid", async ({ page }) => {
  // Same five envelopes in source order. The page has no product stylesheet or planner.
  const widths = [168, 200, 200, 104, 88], heights = [48, 144, 144, 48, 28];
  const roles = widths.map((w, i) => `<div style="--basis:${w}px;height:${heights[i]}px"></div>`).join("");
  await page.setContent(`<style>
    section {width:592px;gap:20px;align-items:start}
    .flow {display:flex;flex-wrap:wrap}
    .flow > div {flex:1 0 var(--basis);min-width:0;max-width:100%}
    .paired {display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
    .paired > :first-child {grid-column:span 2}
  </style><section class="flow">${roles}</section><section class="paired">${roles}</section>`);
  const result = await page.locator("section").evaluateAll(sections => sections.map(section => {
    const rects = [...section.children].map(c => c.getBoundingClientRect());
    return { together: rects[1]!.top === rects[2]!.top, height: section.getBoundingClientRect().height };
  }));
  expect(result).toEqual([{ together: false, height: 308 }, { together: true, height: 280 }]);
});

test("the shared research navigation opens the three atlas plates without JavaScript", async ({ browser, baseURL }, info) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 1400, height: 900 } });
  try {
    await page.goto(study);
    const nav = page.getByRole("navigation", { name: "Computational architecture", exact: true });
    await expect(nav.getByRole("link")).toHaveText(["Study", "Atlas", "Laboratory"]);
    await nav.getByRole("link", { name: "Atlas", exact: true }).click();
    await expect(nav.getByRole("link", { name: "Atlas", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(page.locator("main h2")).toHaveText(["Two entries on a line", "Room for a city name", "Keep two charts together"]);
    const plates = page.locator("main .arch-comparison");
    await expect(plates).toHaveCount(3);
    await expect(plates.nth(1)).toContainText("City needs 272 px. Its slot is 256 px.");
    await expect(plates.nth(2).locator("figcaption span")).toHaveText(["308 px tall", "280 px tall"]);
    await expect(plates.nth(2).getByRole("img", { name: /Row 2, Chart A and Chart B/ })).toHaveCount(1);
    await plates.nth(2).screenshot({ path: info.outputPath("atlas-charts.png") });
    await page.setViewportSize({ width: 320, height: 780 });
    await expect(plates.nth(1).getByRole("img")).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await plates.nth(1).screenshot({ path: info.outputPath("atlas-form-narrow.png") });
    await nav.getByRole("link", { name: "Laboratory" }).click();
    await expect(page).toHaveURL(url => url.pathname === lab);
    await expect(page).toHaveTitle("Laboratory · Elea");
    await expect(page.getByRole("heading", { name: "Laboratory" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Laboratory" })).toHaveAttribute("aria-current", "page");
  } finally { await page.close(); }
});

test("the study uses the shared research navigation at desktop and mobile widths", async ({ browser, baseURL }, info) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    const research = page.getByRole("navigation", { name: "Research", exact: true });
    const studyNav = page.getByRole("navigation", { name: "Computational architecture", exact: true });
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/research/geometry-of-interfaces/atlas/");
      const studies = await research.getByRole("link").allTextContents();
      const alignment = (await research.boundingBox())!.x;
      await page.goto(study);
      for (const title of ["Study", "Atlas", "Laboratory"]) {
        await studyNav.getByRole("link", { name: title, exact: true }).click();
        await expect(research.getByRole("link")).toHaveText(studies);
        expect((await research.boundingBox())!.x).toBeCloseTo(alignment);
        await expect(research.getByRole("link", { name: "Computational architecture", exact: true })).toHaveAttribute("aria-current", title === "Study" ? "page" : "true");
        await expect(studyNav.locator('[aria-current="page"]')).toHaveText(title);
        await expect(page.getByRole("main")).toHaveCount(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        if (title === "Atlas") {
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.screenshot({path: info.outputPath("atlas-navigation-" + width + ".png")});
        }
      }
    }
  } finally { await page.close(); }
});

test("the editable cases expose the field threshold and the chart row change through its controls", async ({ page }, info) => {
  await page.goto(lab);
  await choose(page, "Composition", "Address form");
  const width = widthLimit(page);
  await expect(page.getByText("City needs 272 px. Its slot is 256 px.")).toBeVisible();
  await choose(page, "Content volume", "Concise");
  await expect(page.locator("[data-conflict]")).toHaveCount(0);
  await choose(page, "Content volume", "Extended");
  await width.fill("415");
  await expect(page.locator('[data-conflict="true"]')).toHaveCount(1);
  await width.fill("416");
  await expect(page.locator("[data-conflict]")).toHaveCount(0);
  await choose(page, "Composition", "Chart comparison");
  const heights = page.locator(".arch-diagram figcaption span");
  await expect(heights).toHaveText(["308 px tall", "280 px tall"]);
  await width.fill("608");
  await expect(heights).toHaveText(["212 px tall", "280 px tall"]);
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.locator(".arch-comparison").screenshot({ path: info.outputPath("lab-charts-narrow.png") });
});
