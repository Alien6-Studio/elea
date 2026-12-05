import { test, expect } from "@playwright/test";

import { componentGuides } from "../src/data/componentGuides.js";

const catalog = "/playground/#/ui";

test("the catalogue combines category and search and recovers from an empty result", async ({ page }) => {
  await page.goto(catalog);
  const main = page.getByRole("main");
  const results = main.getByRole("status").filter({ hasText: /component guide/ });
  await expect(results).toHaveText(`${componentGuides.length} component guides`);
  await main.getByRole("button", { name: "Forms" }).click();
  const forms = componentGuides.filter(guide => guide.category === "Forms");
  await expect(results).toHaveText(`${forms.length} component guides`);
  await expect(main.getByRole("link", { name: "NumberInput", exact: true })).toBeVisible();
  const search = main.getByRole("searchbox", { name: "Search components" });
  await search.fill("radio");
  await expect(results).toHaveText("1 component guide");
  await expect(main.getByRole("link", { name: "RadioGroup", exact: true })).toBeVisible();
  await main.getByRole("button", { name: "Navigation" }).click();
  await expect(main.getByRole("heading", { name: "No components found" })).toBeVisible();
  await main.getByRole("button", { name: "Clear filters" }).press("Enter");
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");
  await expect(results).toHaveText(`${componentGuides.length} component guides`);
});

test("the mobile catalogue opens the Carousel guide and its three layouts fit the screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(catalog);
  await page.getByRole("button", { name: "Navigation", exact: true }).click();
  await page.getByRole("link", { name: "Carousel", exact: true }).click();
  const plates = page.getByRole("region", { name: "Single plate", exact: true });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const [name, count] of [["Single plate", 1], ["Contact sheet", 2], ["Filmstrip", 3]] as const) {
      const carousel = page.getByRole("region", { name, exact: true });
      const images = carousel.getByRole("img");
      await expect(images).toHaveCount(count);
      const bounds = await images.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
      expect(bounds[0].left).toBeGreaterThanOrEqual(0);
      expect(bounds[count - 1].right).toBeLessThanOrEqual(width);
      expect(bounds[count - 1].top).toBe(bounds[0].top);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  const first = await plates.getByRole("img").getAttribute("src");
  await plates.getByRole("button", { name: "Next plate" }).click();
  await expect(plates.getByRole("img")).not.toHaveAttribute("src", first!);
  await plates.getByRole("button", { name: "Previous plate" }).click();
  await expect(plates.getByRole("img")).toHaveAttribute("src", first!);
});

test("retired study links open the catalogue without adding a history entry", async ({ page }) => {
  await page.goto("/playground/#/theme");
  const studio = page.getByRole("heading", { name: "Theme studio", exact: true });
  await expect(studio).toBeVisible();
  for (const route of ["design-lab", "design-lab/components/obsidian/dark", "design-lab/resource-library?edition=precision"]) {
    await page.goto(`/playground/#/${route}`);
    await expect(page).toHaveURL(/#\/ui$/);
    await expect(page.getByRole("heading", { name: "Components", exact: true })).toBeVisible();
    await page.goBack();
    await expect(studio).toBeVisible();
  }
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`a disabled button link keeps its fill on hover in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto(`${catalog}/button?edition=precision`);
    const unavailable = page.getByRole("link", { name: "Unavailable link", exact: true });
    const available = page.getByRole("link", { name: "A link", exact: true });
    await expect(unavailable).toHaveAttribute("aria-disabled", "true");
    const restingFill = await unavailable.evaluate(element => getComputedStyle(element).backgroundColor);
    await unavailable.hover();
    const hoveredFill = await unavailable.evaluate(async (element) => {
      const style = getComputedStyle(element);
      await Promise.all(element.getAnimations().map(animation => animation.finished));
      return style.backgroundColor;
    });
    expect(hoveredFill).toBe(restingFill);

    const availableFill = await available.evaluate(element => getComputedStyle(element).backgroundColor);
    await available.hover();
    await expect(available).not.toHaveCSS("background-color", availableFill);
  });

  test(`an invalid Select has one error-coloured focus outline in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto(`${catalog}/select?edition=precision`);
    const language = page.getByRole("combobox", { name: "Publication language", exact: true });
    const error = page.getByRole("alert");
    await expect(error).toHaveText("Choose a language.");
    await expect(language).toHaveAttribute("aria-invalid", "true");
    const errorBorder = await language.evaluate(element => getComputedStyle(element).borderTopColor);
    await page.keyboard.press("Tab");
    await language.scrollIntoViewIfNeeded();
    await expect(language).toBeInViewport();
    await language.focus();
    await expect(language).toBeFocused();
    await expect(language).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
    await expect(language).toHaveCSS("outline-color", errorBorder);
    await expect(language).toHaveCSS("outline-width", "2px");
    await expect(language).toHaveCSS("outline-style", "solid");
    await expect(language).toHaveCSS("outline-offset", "-2px");
    await expect(language).toHaveCSS("box-shadow", "none");

    const demos = page.locator(".catalog-demos");
    await demos.evaluate((element: HTMLElement) => {
      element.style.setProperty("--elea-control-focus-outline", "3px dashed #258343");
    });
    await expect(language).toHaveCSS("outline-width", "3px");
    await expect(language).toHaveCSS("outline-style", "dashed");
    await demos.evaluate((element: HTMLElement) => element.style.removeProperty("--elea-control-focus-outline"));
    await language.press("ArrowDown");
    await expect(page.getByRole("option", { name: "Français" })).toBeVisible();
    await language.press("Enter");
    await expect(language).toHaveText("Français");
    await expect(language).not.toHaveAttribute("aria-invalid", "true");
    await expect(language).toBeFocused();
    await expect(language).toHaveCSS("outline-width", "2px");
    await expect(language).not.toHaveCSS("outline-color", errorBorder);
    await expect(error).toHaveCount(0);
  });
}

test("keyboard focus belongs to the catalogue navigation and to each button’s consumer styles", async ({ page }) => {
  await page.goto(`${catalog}/button`);
  const index = page.getByRole("navigation", { name: "Component index" }).getByRole("link", { name: "All components" });
  const primary = page.getByRole("button", { name: "Primary", exact: true });
  const outline = page.getByRole("button", { name: "Outline", exact: true });
  const disc = page.getByRole("button", { name: "Add", exact: true }).and(page.locator(".elea-button--disc"));
  await page.keyboard.press("Tab");
  await index.focus();
  await expect(index).toHaveCSS("outline-width", "2px");
  await expect(index).toHaveCSS("outline-offset", "3px");

  await primary.focus();
  const defaultRing = await primary.evaluate((button) => getComputedStyle(button).outlineColor);
  await disc.focus();
  await expect(disc).toHaveCSS("outline-color", defaultRing);

  await page.locator(".catalog-guide").evaluate((element) => {
    (element as HTMLElement).style.setProperty("--elea-color-focus", "#555d6a");
  });
  await expect(disc).toHaveCSS("outline-color", "rgb(85, 93, 106)");
  await expect(disc).toHaveCSS("outline-offset", "2px");

  await page.locator(".catalog-guide").evaluate((element) => {
    (element as HTMLElement).style.setProperty("--elea-control-focus-outline", "3px dashed #258343");
  });
  for (const [button, offset] of [[primary, "2px"], [disc, "2px"], [outline, "-2px"]] as const) {
    await button.focus();
    await expect(button).toHaveCSS("outline-color", "rgb(37, 131, 67)");
    await expect(button).toHaveCSS("outline-width", "3px");
    await expect(button).toHaveCSS("outline-style", "dashed");
    await expect(button).toHaveCSS("outline-offset", offset);
  }
  await expect(outline).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
});

test("the tab guide demonstrates keyboard navigation and exposes its example code", async ({ page }) => {
  await page.goto(catalog);
  await page.getByRole("link", { name: "Tabs", exact: true }).click();
  const list = page.getByRole("tablist", { name: "Article information" });
  await list.getByRole("tab", { name: "Details" }).focus();
  await page.keyboard.press("End");
  await expect(list.getByRole("tab", { name: "Revisions" })).toBeFocused();
  await expect(page.getByRole("tabpanel", { name: "Revisions" })).toContainText("Two revisions");
  await page.keyboard.press("ArrowRight");
  await expect(list.getByRole("tab", { name: "Details" })).toBeFocused();
  const code = page.locator("pre", { hasText: "<Tabs label" });
  await expect(code).toBeHidden();
  await page.getByText("View code", { exact: true }).first().click();
  await expect(code).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy code" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Component props" })).toContainText("keepMounted");
  await expect(page.getByRole("region", { name: "Component parts" })).toContainText("TabPanel");

  const segmented = page.getByRole("tablist", { name: "Article sections" });
  await expect(segmented).toHaveAttribute("data-elea-tabs", "segmented");
  await segmented.getByRole("tab", { name: "Details" }).press("ArrowRight");
  await expect(segmented.getByRole("tab", { name: "Revisions" })).toBeFocused();

  const composed = page.getByRole("tablist", { name: "Comments" });
  await expect(composed).toHaveAttribute("data-elea-tabs", "rail");
  await composed.getByRole("tab", { name: "Open 3" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(composed.getByRole("tab", { name: "Resolved 12" })).toBeFocused();
  await expect(page.getByRole("tabpanel", { name: "Resolved 12" })).toContainText("Twelve comments");
  await expect(page.getByRole("heading", { name: "Keyboard and accessibility" })).toBeVisible();
});

test("the radio guide submits the selected value with native form behaviour", async ({ page }) => {
  await page.goto(`${catalog}/radio-group`);
  const group = page.getByRole("group", { name: "Email delivery" });
  const weekly = group.getByRole("radio", { name: "Weekly digest" });
  await expect(weekly).toBeChecked();
  await weekly.focus();
  await expect(weekly).toHaveCSS("outline-style", "none");
  const choice = group.locator(".elea-radio").filter({ has: page.getByRole("radio", { name: "Weekly digest" }) });
  await expect(choice).toHaveCSS("outline-width", "2px");
  await expect(choice).toHaveCSS("outline-offset", "-2px");
  await page.keyboard.press("ArrowUp");
  await expect(group.getByRole("radio", { name: "Daily digest" })).toBeChecked();
  await expect(group.getByRole("radio", { name: "Every update" })).toBeDisabled();
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved delivery: daily");
});

test("a narrow viewport fits the catalogue and a guide with expanded code", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto(catalog);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: "Components" })).toBeVisible();
  const pageWidth = () => page.locator("body").evaluate((element) => element.scrollWidth);
  expect(await pageWidth()).toBeLessThanOrEqual(320);
  await main.getByRole("link", { name: "Tabs", exact: true }).click();
  for (const toggle of await main.getByText("View code", { exact: true }).all()) await toggle.click();
  await expect(main.getByRole("region", { name: "Component props" })).toBeVisible();
  expect(await pageWidth()).toBeLessThanOrEqual(320);
  await main.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Components" }).click();
  await expect(main.getByRole("searchbox", { name: "Search components" })).toBeVisible();
});

test("the display guides show cards, avatars and separators with their fallbacks", async ({ page }) => {
  await page.goto(catalog);
  const main = page.getByRole("main");
  await main.getByRole("button", { name: "Display" }).click();
  await expect(main.getByRole("status").filter({ hasText: /component guide/ })).toHaveText(`${componentGuides.filter(guide => guide.category === "Display").length} component guides`);
  await main.getByRole("link", { name: "Card", exact: true }).click();
  const notebook = page.getByRole("figure", { name: "Vertical", exact: true });
  const cover = notebook.getByRole("img", { name: /crevasses/ });
  await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(notebook.locator(".elea-card__header")).toContainText("The glacier notebook");
  await expect(notebook.locator(".elea-card__footer").getByRole("link", { name: "Open notebook" })).toHaveAttribute("href", /#\/playground/);
  const interactive = page.locator(".elea-card--interactive").first();
  await page.keyboard.press("Tab");
  await interactive.getByRole("link").focus();
  await expect(interactive).toHaveCSS("outline-offset", "-2px");
  await expect(interactive).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  const box = (await interactive.boundingBox())!;
  await interactive.click({ position: { x: box.width - 6, y: box.height - 6 } });
  await expect(page).toHaveURL(/#\/ui\/button$/);

  await page.goto(`${catalog}/avatar`);
  await expect(page.getByRole("img", { name: "Grace Hopper" }).first()).toHaveText("GH");
  await expect(page.locator(".demo__stage img[alt='Ada Lovelace']")).toBeVisible();
  const editors = page.getByRole("group", { name: "Editors" });
  await expect(editors.locator(".elea-avatar")).toHaveCount(4);
  await expect(editors).toContainText("+2");

  await page.goto(`${catalog}/separator`);
  await expect(page.locator(".demo__stage .elea-separator", { hasText: "or" })).toBeVisible();
  const vertical = page.locator(".demo__stage .elea-separator--vertical").first();
  expect((await vertical.boundingBox())!.height).toBeGreaterThan(10);
});

test("editorial cards show their header and footer in both layouts", async ({ page }) => {
  await page.goto(`${catalog}/card/editorial-card`);
  const vertical = page.getByRole("figure", { name: "Vertical", exact: true });
  const horizontal = page.getByRole("figure", { name: "Horizontal", exact: true });
  const demo = page.locator(".demo", { has: horizontal });
  await demo.getByText("View code", { exact: true }).click();
  const source = demo.locator('pre[aria-label="Editorial card source"]');
  await expect(source).toContainText('<CardContent className="elea-grid">');
  await expect(source).toContainText("<CardFooter>");
  await expect(source).not.toContainText("<figure");
  await demo.getByText("View code", { exact: true }).click();
  for (const example of [vertical, horizontal]) {
    await expect(example.locator(".elea-card__header").getByRole("heading", { name: "The glacier notebook" })).toBeVisible();
    await expect(example.locator(".elea-card__footer").getByRole("link", { name: "Open notebook" })).toBeVisible();
    const card = (await example.locator(".elea-card").boundingBox())!;
    const image = (await example.getByRole("img").boundingBox())!;
    expect(image.x + image.width).toBeLessThan(card.x + card.width);
  }
  const heading = horizontal.getByRole("heading", { name: "The glacier notebook" });
  const image = horizontal.getByRole("img", { name: /crevasses/ });
  expect((await image.boundingBox())!.x).toBeGreaterThan((await heading.boundingBox())!.x);

  await page.setViewportSize({ width: 320, height: 760 });
  expect((await image.boundingBox())!.y).toBeGreaterThan((await heading.boundingBox())!.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("the feedback guides dismiss an alert, advance a progress bar and swap a skeleton for content", async ({ page }) => {
  await page.goto(`${catalog}/alert`);
  const alert = page.locator(".elea-alert", { hasText: "Two people are editing this article" });
  await alert.getByRole("button", { name: "Dismiss" }).click();
  await expect(alert).toHaveCount(0);
  await page.getByRole("button", { name: "Show the alert again" }).click();
  await expect(alert).toBeVisible();

  await page.goto(`${catalog}/progress`);
  const bar = page.getByRole("progressbar", { name: "Uploading images" });
  await expect(bar).toHaveAttribute("aria-valuetext", "3 of 8 files");
  await page.getByRole("button", { name: "Upload next file" }).click();
  await expect(bar).toHaveAttribute("aria-valuenow", "4");
  await expect(page.getByText("4 of 8 files")).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Preparing the export" })).not.toHaveAttribute("aria-valuenow");

  await page.goto(`${catalog}/save-status`);
  const autosave = page.locator(".demo", { hasText: "Lose the connection" });
  const status = autosave.getByRole("status");
  await expect(status).toHaveText("No changes yet");
  await autosave.getByRole("textbox", { name: "Standfirst" }).pressSequentially(" Again.");
  await expect(status).toHaveText("Saving");
  await expect(status).toHaveText(/^Saved at \d\d:\d\d$/);
  await autosave.getByRole("switch", { name: "Lose the connection" }).press("Space");
  await autosave.getByRole("textbox", { name: "Standfirst" }).pressSequentially(" More.");
  await expect(status).toHaveText("Not saved");
  await autosave.getByRole("switch", { name: "Lose the connection" }).press("Space");
  await autosave.getByRole("button", { name: "Retry" }).click();
  await expect(status).toHaveText(/^Saved at/);
  await expect(autosave.getByRole("button", { name: "Retry" })).toHaveCount(0);

  await page.goto(`${catalog}/content-comparison`);
  const colophon = page.locator(".elea-comparison", { hasText: "Colophon" });
  await expect(colophon.locator('[data-elea-change="changed"] strong ins.elea-change')).toHaveText("bound");
  await expect(colophon.locator('[data-elea-change="changed"] del.elea-change')).toHaveText("printed");
  await expect(colophon.locator('[data-elea-change="changed"] a')).toHaveAttribute("href", "/papers/munken");
  await expect(colophon.locator("del.elea-block")).toHaveText("First printing: 800 copies.");
  await expect(colophon.locator("ins.elea-block li")).toHaveCount(2);
  await page.getByRole("button", { name: "Compare with the published version" }).click();
  const review = page.getByRole("dialog", { name: "Draft and published version" });
  await expect(review.locator("ins.elea-change").first()).toHaveText("February");
  await expect(review.locator("li del.elea-change")).toHaveText(["One", "reading", "A camera at the foot of the icefall"]);
  await expect(review.locator('ins.elea-block[data-elea-block-type="quote"]')).toBeVisible();

  await page.goto(`${catalog}/skeleton`);
  const article = page.getByRole("article", { name: "Article preview" });
  await expect(article).toHaveAttribute("aria-busy", "true");
  await expect(article.locator(".elea-skeleton")).toHaveCount(5);
  await page.getByText("Loading", { exact: true }).click();
  await expect(article).toHaveAttribute("aria-busy", "false");
  await expect(article).toContainText("Cranes crossed the valley");
});

test("each companion skeleton has the box of its loaded component", async ({ page }) => {
  await page.goto(`${catalog}/skeleton`);
  const targets = { avatar: ".elea-avatar", button: ".elea-button", badge: ".elea-badge", field: ".elea-field", card: ".elea-card", table: ".elea-table" };
  for (const [pair, target] of Object.entries(targets)) {
    const boxes = page.locator(`[data-pair="${pair}"] ${target}`);
    await expect(boxes).toHaveCount(2);
    const [skeleton, loaded] = await Promise.all([boxes.nth(0).boundingBox(), boxes.nth(1).boundingBox()]);
    expect(skeleton!.height, `${pair} height`).toBeGreaterThan(10);
    expect(skeleton!.height, `${pair} height`).toBeCloseTo(loaded!.height, 1);
    expect(skeleton!.width, `${pair} width`).toBeCloseTo(loaded!.width, 1);
  }
  const parts = { field: ".elea-field__label, .elea-ui-input, .elea-field__help", card: '[class^="elea-card__"]', table: "tr" };
  for (const [pair, part] of Object.entries(parts)) {
    const sides = page.locator(`[data-pair="${pair}"] > *`);
    const heights = (side: number) => sides.nth(side).locator(part).evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().height * 10) / 10));
    const held = await heights(0);
    expect(held.length, `${pair} parts`).toBeGreaterThan(1);
    expect(held, `${pair} parts`).toEqual(await heights(1));
  }
});

test("a wrapping skeleton keeps the box of its children, and a region waits out its delay", async ({ page }) => {
  await page.goto(`${catalog}/skeleton`);
  const wrap = page.locator('[data-demo="wrap"]');
  // Offsets from the first box, so that scrolling the page between the two readings does not count.
  const boxes = () => wrap.locator(".elea-skeleton-wrap > *").evaluateAll((nodes) => {
    const origin = nodes[0]!.getBoundingClientRect();
    return nodes.map((node) => { const { x, y, width, height } = node.getBoundingClientRect(); return [x - origin.x, y - origin.y, width, height].map(Math.round); });
  });
  await expect(wrap.locator(".elea-skeleton-wrap--loading")).toHaveCount(4);
  await expect(wrap.getByRole("button")).toHaveCount(0);
  await expect(wrap.locator("strong")).toHaveCSS("color", "rgba(0, 0, 0, 0)");
  const loading = await boxes();
  await page.getByText("Loading the profile", { exact: true }).click();
  await expect(wrap.getByRole("button", { name: "Follow" })).toBeVisible();
  expect(await boxes()).toEqual(loading);
  await expect(page.locator('[data-demo="count"] .elea-skeleton--rect')).toHaveCount(3);
  const branded = page.locator('[data-demo="block-class"] .elea-skeleton');
  await expect(branded).toHaveCount(6);
  await expect(page.locator('[data-demo="block-class"] .catalog-skeleton-brand')).toHaveCount(6);
  for (const placeholder of await branded.all()) await expect(placeholder).toHaveCSS("border-radius", /^(9999px|3\.35544e\+07px)$/);

  const region = page.locator('[data-demo="region"]');
  const status = region.getByRole("status");
  await expect(region).toHaveAttribute("aria-busy", "false");
  await page.getByRole("button", { name: "Reload slowly" }).click();
  await expect(region).toHaveAttribute("aria-busy", "true");
  await expect(region.locator(".elea-skeleton").first()).toBeHidden();
  await expect(status).toHaveText("Loading orders");
  await expect(region.locator(".elea-skeleton").first()).toBeVisible();
  await expect(region.getByRole("cell", { name: "Shipped" })).toBeVisible();
  await expect(status).toHaveText("");
});

test("the new guides fit a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  for (const slug of ["card", "separator", "skeleton", "avatar", "alert", "progress", "save-status", "content-comparison", "table", "data-table", "accordion", "slider", "toast", "popover", "sheet"]) {
    await page.goto(`${catalog}/${slug}`);
    await expect(page.getByRole("region", { name: "Component props" }).first()).toBeVisible();
    expect(await page.locator("body").evaluate((element) => element.scrollWidth), slug).toBeLessThanOrEqual(320);
  }
});

test("the table guide sorts its rows and keeps a wide table inside its region", async ({ page }) => {
  await page.goto(`${catalog}/table`);
  const region = page.getByRole("region", { name: "Articles" });
  const words = region.getByRole("columnheader", { name: "Words" });
  await expect(words).toHaveAttribute("aria-sort", "descending");
  await expect(region.getByRole("rowheader").first()).toHaveText("A winter herbarium");
  await words.getByRole("button").click();
  await expect(words).toHaveAttribute("aria-sort", "ascending");
  await expect(region.getByRole("rowheader").first()).toHaveText("Cranes over the valley");
  await region.getByRole("button", { name: "Article" }).click();
  await expect(words).toHaveAttribute("aria-sort", "none");
  await expect(region.getByRole("rowheader").first()).toHaveText("A winter herbarium");
  await expect(page.locator("tr[data-selected]")).toHaveCount(1);
  const revisions = page.getByRole("region", { name: "Revisions" });
  await revisions.evaluate((element) => { element.scrollTop = 200; });
  const top = (await revisions.boundingBox())!.y;
  expect(Math.abs((await revisions.getByRole("columnheader", { name: "Editor" }).boundingBox())!.y - top)).toBeLessThan(2);
});

test("the calendar guide marks days with a dot and reads what they hold", async ({ page }) => {
  await page.goto(`${catalog}/calendar`);
  const grid = page.getByRole("grid", { name: "Editorial calendar" });
  const marked = grid.getByRole("button", { name: "Thursday, 10 February 2028, 2 articles due" });
  await expect(marked.locator(".elea-calendar__marker")).toHaveAttribute("data-tone", "warning");
  await grid.getByRole("button", { name: /^Wednesday, 9 February 2028/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(marked).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("2 articles due", { exact: true })).toBeVisible();
});

test("a table row opens its detail under it and returns the focus to its toggle", async ({ page }) => {
  await page.goto(`${catalog}/table`);
  const region = page.getByRole("region", { name: "Article details" });
  const toggle = region.getByRole("button", { name: "Details of Cranes over the valley" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const field = region.getByLabel("Title of Cranes over the valley");
  const row = page.locator(`#${await toggle.getAttribute("aria-controls")}`);
  expect((await row.locator("td").boundingBox())!.width).toBeGreaterThan((await region.locator("thead").boundingBox())!.width - 2);
  await field.focus();
  await region.getByRole("button", { name: "Done" }).click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
});

test("the data table guide sorts, selects, opens a row and exports the selection", async ({ page }) => {
  await page.goto(`${catalog}/data-table`);
  const ledger = page.locator(".elea-data-table").filter({ has: page.getByRole("region", { name: "Print runs" }) });
  const status = ledger.getByRole("status");
  await expect(status).toHaveText("5 print runs");
  await expect(ledger.getByRole("rowheader").first()).toHaveText("A winter herbarium");
  await ledger.getByRole("button", { name: "Sold" }).click();
  await expect(ledger.getByRole("rowheader").first()).toHaveText("Letters from the marsh");
  await expect(ledger.getByRole("rowheader").last()).toHaveText("A winter herbarium");
  const toggle = ledger.getByRole("button", { name: "Printing details of The salt almanac" });
  await toggle.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(ledger.locator(`[id="${await toggle.getAttribute("aria-controls")}"]`)).toHaveText("Printed by Atelier Morel, Lyon on Munken Print 115 g.");
  await toggle.press("Enter");
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await ledger.getByRole("checkbox", { name: "Select The salt almanac" }).check();
  await ledger.getByRole("checkbox", { name: "Select Letters from the marsh" }).check();
  await expect(status).toHaveText("2 of 5 print runs selected");
  const pending = page.waitForEvent("download");
  await ledger.getByRole("button", { name: "Export CSV" }).click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("print-runs.csv");
  const stream = await file.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk as Buffer);
  expect(Buffer.concat(chunks).toString("utf8")).toBe("\uFEFFEdition,Status,Copies,Sold\r\nLetters from the marsh,Shipped,600,571\r\nThe salt almanac,Shipped,1500,1102");
});

test("the data table guide searches, filters and pages the essays", async ({ page }) => {
  await page.goto(`${catalog}/data-table`);
  const list = page.locator(".elea-data-table").filter({ has: page.getByRole("region", { name: "Essays" }) });
  await expect(list.getByRole("status")).toHaveText("23 essays");
  await expect(list.getByRole("rowheader")).toHaveCount(8);
  await list.getByRole("button", { name: "Next" }).click();
  await expect(list.getByRole("rowheader").first()).toHaveText("Essay 09");
  await list.getByRole("searchbox", { name: "Search essays" }).fill("motion");
  await expect(list.getByRole("status")).toHaveText("6 essays");
  await expect(list.getByRole("rowheader").first()).toHaveText("Essay 03");
  await list.getByRole("searchbox", { name: "Search essays" }).fill("");
  await list.getByRole("button", { name: "Filters" }).click();
  await list.getByRole("button", { name: "Add a filter" }).click();
  await list.getByRole("textbox", { name: "Value of filter 1" }).fill("essay 2");
  await expect(list.getByRole("status")).toHaveText("4 essays");
  await list.getByRole("button", { name: "Columns" }).click();
  await list.getByRole("checkbox", { name: "Topic" }).uncheck();
  await expect(list.getByRole("columnheader", { name: "Topic" })).toHaveCount(0);
});

test("the accordion guide folds sections and moves between headings with the arrow keys", async ({ page }) => {
  await page.goto(`${catalog}/accordion`);
  const publish = page.getByRole("button", { name: "Who can publish an article?" });
  const history = page.getByRole("button", { name: "How long are revisions kept?" });
  await expect(publish).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("region", { name: "Who can publish an article?" })).toBeVisible();
  await expect(page.getByRole("region", { name: "How long are revisions kept?" })).toBeHidden();
  await publish.focus();
  await page.keyboard.press("ArrowDown");
  await expect(history).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(history).toHaveAttribute("aria-expanded", "true");
  await expect(publish).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("region", { name: "How long are revisions kept?" })).toContainText("Every revision of the last ninety days");
  await expect(page.getByRole("region", { name: "Who can publish an article?" })).toBeHidden();
  await page.getByRole("button", { name: "Billing" }).click();
  await expect(page.getByText("Open: members, billing")).toBeVisible();
  await expect(page.getByRole("button", { name: "Archive" })).toBeDisabled();
});

test("the slider guide moves with the keyboard and words its value", async ({ page }) => {
  await page.goto(`${catalog}/slider`);
  const volume = page.getByRole("slider", { name: "Volume" });
  await volume.focus();
  await page.keyboard.press("ArrowRight");
  await expect(volume).toHaveValue("41");
  await expect(page.locator(".demo__stage .elea-slider__value").first()).toHaveText("41");
  const width = page.getByRole("slider", { name: "Reading width" });
  await width.focus();
  await page.keyboard.press("End");
  await expect(width).toHaveAttribute("aria-valuetext", "96 characters");
  await expect(page.getByText("96 characters")).toBeVisible();
  await expect(page.getByRole("slider", { name: "Locked" })).toBeDisabled();
});

test("the toast guide shows, replaces and dismisses toasts without taking the focus", async ({ page }) => {
  await page.goto(`${catalog}/toast`);
  const region = page.getByRole("region", { name: "Notifications" });
  const success = page.getByRole("button", { name: "Success", exact: true });
  await success.click();
  await expect(success).toBeFocused();
  const toast = region.locator(".elea-toast--success");
  await expect(toast).toContainText("Article published");
  await page.getByRole("button", { name: "Danger", exact: true }).click();
  await expect(region.getByRole("alert")).toContainText("The article could not be saved");
  await region.getByRole("alert").getByRole("button", { name: "Dismiss" }).click();
  await expect(region.getByRole("alert")).toHaveCount(0);
  await page.getByRole("button", { name: "Archive the article" }).click();
  await expect(region.locator(".elea-toast--neutral .elea-toast__icon svg")).toBeVisible();
  await region.getByRole("button", { name: "Undo" }).click();
  await expect(region.getByText("Article restored")).toBeVisible();
  await expect(region.getByText("Article moved to the archive")).toHaveCount(0);
  await page.getByRole("button", { name: "Dismiss all" }).click();
  await expect(region.locator(".elea-toast")).toHaveCount(0);
  await page.getByRole("button", { name: "Export the articles" }).click();
  await expect(region.getByText("Preparing the export…")).toBeVisible();
  await expect(region.getByText("Export ready")).toBeVisible();
  await expect(region.locator(".elea-toast")).toHaveCount(1);
  await page.getByRole("button", { name: "top-center" }).click();
  await expect(region).toHaveClass(/elea-toasts--top-center/);
  expect((await region.locator(".elea-toast").first().boundingBox())!.y).toBeLessThan(200);
});

test("a toast stays distinguishable with system colours", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto(`${catalog}/toast?edition=editorial`);
  await page.getByRole("button", { name: "Danger", exact: true }).click();
  const toast = page.getByRole("region", { name: "Notifications" }).getByRole("alert");
  await expect(toast).toHaveCSS("outline-style", "solid");
  await expect(toast).toHaveCSS("outline-width", "1px");
  await expect(toast.getByRole("button", { name: "Dismiss" })).toBeVisible();
});

test("the popover guide opens a form, keeps the page usable and returns the focus", async ({ page }) => {
  await page.goto(`${catalog}/popover`);
  const invite = page.getByRole("button", { name: "Invite" });
  await invite.click();
  const panel = page.getByRole("dialog", { name: "Invite a reader" });
  const email = panel.getByRole("textbox", { name: "Email" });
  await expect(email).toBeFocused();
  await expect(email).toHaveCSS("outline-width", "2px");
  await expect(email).toHaveCSS("outline-offset", "-2px");
  await expect(email).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  await expect(email).toHaveCSS("box-shadow", "none");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(invite).toBeFocused();
  await invite.click();
  await email.fill("reader@example.org");
  await panel.getByRole("button", { name: "Send" }).click();
  await expect(panel).toBeHidden();
  await expect(page.getByText("Last invitation: reader@example.org")).toBeVisible();
  const top = page.getByRole("button", { name: "Top end" });
  await top.click();
  const revision = page.getByRole("dialog", { name: "Last revision" });
  const triggerBox = (await top.boundingBox())!;
  // The panel grows into place, so its edges are read once the entrance has settled.
  await expect.poll(async () => { const box = (await revision.boundingBox())!; return Math.abs(box.x + box.width - (triggerBox.x + triggerBox.width)) < 1; }).toBe(true);
  const panelBox = (await revision.boundingBox())!;
  expect(panelBox.y + panelBox.height).toBeLessThanOrEqual(triggerBox.y);
  await page.getByRole("button", { name: "Filters" }).click();
  await expect(revision).toBeHidden();
  await expect(page.getByText("The popover is open. Showing: drafts")).toBeVisible();
  await page.getByRole("checkbox", { name: "Published" }).check();
  await page.getByRole("heading", { name: "Props", exact: true }).click();
  await expect(page.getByText("The popover is closed. Showing: drafts, published")).toBeVisible();
});

test("a click in a popover does not activate the row it is declared in", async ({ page }) => {
  await page.goto(`${catalog}/popover`);
  const row = page.locator('[data-demo="row"]');
  await row.getByRole("button", { name: "Rename" }).click();
  const panel = page.getByRole("dialog", { name: "Rename" });
  await panel.getByRole("textbox", { name: "Title" }).fill("Cranes at dawn");
  // In the padding of the panel, below its rounded corner.
  await panel.click({ position: { x: 4, y: 32 } });
  await panel.getByRole("button", { name: "Done" }).click();
  await expect(panel).toBeHidden();
  await expect(row.getByText("Cranes at dawn")).toBeVisible();
  await expect(page.getByText("The row was opened 0 times.")).toBeVisible();
  await row.getByText("Cranes at dawn").click();
  await expect(page.getByText("The row was opened 1 times.")).toBeVisible();
});

test("one confirmation serves every row of a scrolling list without being cut", async ({ page }) => {
  await page.goto(`${catalog}/popover`);
  const scroller = page.locator(".catalog-popover-scroll");
  const last = page.getByRole("button", { name: "Delete Changelog" });
  await last.scrollIntoViewIfNeeded();
  await last.focus();
  await page.keyboard.press("Enter");
  const panel = page.getByRole("alertdialog", { name: "Delete Changelog?" });
  const keep = panel.getByRole("button", { name: "Keep" });
  const confirm = panel.getByRole("button", { name: "Delete" });
  await expect(keep).toBeFocused();
  expect(await panel.evaluate((element) => element.matches(":popover-open"))).toBe(true);
  // The panel leaves the box of the scrolling container, and every edge of it is still painted.
  await expect.poll(async () => panel.evaluate((element) => element.getAnimations().length)).toBe(0);
  const clip = (await scroller.boundingBox())!;
  const box = (await panel.boundingBox())!;
  expect(box.y + box.height > clip.y + clip.height || box.y < clip.y).toBe(true);
  expect(await panel.evaluate((element) => {
    const { left, top, right, bottom } = element.getBoundingClientRect();
    const [x, y] = [(left + right) / 2, (top + bottom) / 2];
    const edges = [[left + 2, y], [right - 2, y], [x, top + 2], [x, bottom - 2]];
    return top >= 0 && left >= 0 && bottom <= window.innerHeight && right <= window.innerWidth && edges.every(([px, py]) => element.contains(document.elementFromPoint(px!, py!)));
  })).toBe(true);
  await page.keyboard.press("Tab");
  await expect(confirm).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(keep).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(confirm).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(last).toBeFocused();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);

  const first = page.getByRole("button", { name: "Delete Field notes" });
  await first.click();
  const other = page.getByRole("alertdialog", { name: "Delete Field notes?" });
  await other.getByRole("button", { name: "Delete" }).click();
  await expect(other.getByRole("button", { name: "Keep" })).toBeDisabled();
  await expect(other.getByRole("button", { name: "Delete" })).toBeDisabled();
  await expect(other.getByRole("button", { name: "Delete" })).toHaveAttribute("aria-busy", "true");
  await expect(other).toBeHidden();
  await expect(first).toHaveCount(0);
  await expect(page.getByText("5 articles.")).toBeVisible();
});

test("a popover stays inside the viewport at its bottom and right edges, and follows its anchor", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 520 });
  await page.goto(`${catalog}/popover`);
  const inside = async (panel: import("@playwright/test").Locator) => {
    await expect.poll(async () => panel.evaluate((element) => element.getAnimations().length)).toBe(0);
    const box = (await panel.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
    expect(box.y + box.height).toBeLessThanOrEqual(520);
    return box;
  };
  // Bottom edge: the anchor sits on the last pixels of the viewport, so the panel opens above it.
  const archive = page.locator('button[aria-haspopup="dialog"]', { hasText: "Archive" });
  await archive.evaluate((element) => window.scrollBy(0, element.getBoundingClientRect().bottom - window.innerHeight + 4));
  await archive.click();
  const panel = page.getByRole("alertdialog", { name: "Archive this article?" });
  const box = await inside(panel);
  const anchor = (await archive.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(anchor.y);
  await expect(panel).toHaveAttribute("data-side", "top");
  // It follows the anchor when the page scrolls, and closes once the anchor is out of sight. The button moves a little under the pointer, hence the margin.
  await page.mouse.wheel(0, 40);
  await expect.poll(async () => { const now = (await panel.boundingBox())!; const at = (await archive.boundingBox())!; return Math.abs(now.y + now.height + 8 - at.y) < 3; }).toBe(true);
  await page.mouse.wheel(0, -2000);
  await expect(panel).toBeHidden();
  await expect(page.getByText("Last answer: Archive cancelled.")).toBeVisible();
  // Right edge: a virtual anchor on the last pixels of the zone, at the right of a narrow viewport.
  const zone = page.getByRole("button", { name: "Click anywhere in this area" });
  await zone.scrollIntoViewIfNeeded();
  const area = (await zone.boundingBox())!;
  await zone.click({ position: { x: area.width - 3, y: area.height / 2 } });
  const position = page.getByRole("dialog", { name: "Position" });
  await inside(position);
  await page.keyboard.press("Escape");
  await expect(position).toBeHidden();
});

test("the sheet guide docks a modal panel to each edge and scrolls its body", async ({ page }) => {
  await page.goto(`${catalog}/sheet`);
  const opener = page.getByRole("button", { name: "Edit details" });
  await opener.click();
  const sheet = page.getByRole("dialog", { name: "Article details" });
  await expect(sheet.getByRole("button", { name: "Close" })).toBeFocused();
  const viewport = page.viewportSize()!;
  await expect.poll(async () => { const box = (await sheet.boundingBox())!; return Math.round(box.x + box.width); }).toBe(viewport.width);
  expect((await sheet.boundingBox())!.height).toBe(viewport.height);
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(opener).toBeFocused();
  await page.getByRole("button", { name: "bottom", exact: true }).click();
  const revisions = page.getByRole("dialog", { name: "Revisions" });
  await expect.poll(async () => { const box = (await revisions.boundingBox())!; return Math.round(box.y + box.height); }).toBe(viewport.height);
  expect((await revisions.boundingBox())!.height).toBeLessThanOrEqual(viewport.height * 0.4 + 1);
  expect(await revisions.locator(".elea-sheet__body").evaluate((body) => body.scrollHeight > body.clientHeight)).toBe(true);
  await page.mouse.click(viewport.width / 2, 20);
  await expect(revisions).toBeHidden();
  await page.getByRole("button", { name: "start", exact: true }).click();
  await expect.poll(async () => (await revisions.boundingBox())!.x).toBe(0);
});

test("a confirmation collects a value with the answer", async ({ page }) => {
  await page.goto(`${catalog}/popover`);
  await page.getByRole("button", { name: "Reject", exact: true }).click();
  const reject = page.getByRole("alertdialog", { name: "Reject this article?" });
  const reason = reject.getByRole("textbox", { name: "Reason" });
  await expect(reason).toBeFocused();
  await reason.fill("  Off topic ");
  await reason.press("Enter");
  await expect(reject).toBeHidden();
  await expect(page.getByText('Received: "Off topic".')).toBeVisible();

  await page.getByRole("button", { name: "Refuse", exact: true }).click();
  const refuse = page.getByRole("alertdialog", { name: "Refuse the request" });
  const confirm = refuse.getByRole("button", { name: "Refuse" });
  await expect(confirm).toBeDisabled();
  await expect(confirm).toHaveAccessibleDescription("Comment");
  const comment = refuse.getByRole("textbox", { name: "Comment" });
  await comment.fill("Missing sources");
  await comment.press("Enter");
  await expect(refuse).toBeVisible();
  await comment.press("Control+Enter");
  await expect(refuse).toBeHidden();
  await expect(page.getByText("Received: \"Missing sources")).toBeVisible();

  await page.goto(`${catalog}/dialog`);
  await page.getByRole("button", { name: "Delete project" }).click();
  const remove = page.getByRole("dialog", { name: "Delete this project?" });
  const name = remove.getByRole("textbox");
  await expect(name).toBeFocused();
  await name.fill("field-note");
  await expect(remove.getByRole("button", { name: "Delete" })).toBeDisabled();
  await name.fill("field-notes");
  await remove.getByRole("button", { name: "Delete" }).click();
  await expect(remove).toBeHidden();
  await expect(page.getByText("Deleted: field-notes.")).toBeVisible();
});

test("pagination shows the labels of previous and next where there is room for them", async ({ page }) => {
  await page.goto(`${catalog}/pagination`);
  const wide = page.getByRole("navigation", { name: "Pagination", exact: true }).last();
  const next = wide.getByRole("button", { name: "Next" });
  await expect(next).toHaveText("Next›");
  await expect(next.locator(".elea-pagination__label")).toBeVisible();
  await expect(wide.getByRole("button", { name: "Previous" })).toHaveText("‹Previous");
  const narrow = page.getByRole("navigation", { name: "Pagination in a narrow container" });
  await expect(narrow.getByRole("button", { name: "Next" }).locator(".elea-pagination__label")).toBeHidden();
  await expect(narrow.getByRole("button", { name: "Next" }).locator(".elea-pagination__arrow")).toBeVisible();
  await narrow.getByRole("button", { name: "Next" }).click();
  await expect(narrow.getByRole("button", { name: "Page 4" })).toHaveAttribute("aria-current", "page");
});

test("select filters read their label and value, and clear from the list", async ({ page }) => {
  await page.goto(`${catalog}/select`);
  const dark = page.locator('.desk-filters[data-elea-appearance="dark"]');
  const status = dark.getByRole("combobox", { name: "Status 2" });
  await expect(status).toHaveText("Status2");
  const desk = dark.getByRole("combobox", { name: "Desk Culture" });
  await desk.click();
  await page.getByRole("option", { name: "Science" }).click();
  await expect(dark.getByRole("combobox", { name: "Desk Science" })).toBeVisible();
  await dark.getByRole("combobox", { name: "Desk Science" }).click();
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(dark.getByRole("combobox", { name: "Desk" })).toHaveText("Desk");
  await status.click();
  await page.getByRole("option", { name: "Draft" }).click();
  await expect(dark.getByRole("combobox", { name: "Status 3" })).toBeVisible();
});

test("a time field steps its minutes and keeps the date beside it as one value", async ({ page }) => {
  await page.goto("/playground/#/ui/time-field");
  const main = page.getByRole("main");
  await main.getByRole("textbox", { name: "Minute" }).press("ArrowUp");
  await expect(main.locator("output[aria-label=Appointment]")).toHaveText("2028-02-28T09:45");
  await main.getByRole("combobox", { name: "AM or PM" }).selectOption("pm"); // 21:45 is past the 18:00 limit
  await expect(main.locator("output[aria-label=Appointment]")).toHaveText("No appointment");
});
