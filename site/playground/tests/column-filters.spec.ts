import { expect, test } from "@playwright/test";

test("the archive checklist and both date sorts work in a narrow table", async ({ page }) => {
  await page.setViewportSize({ width: 580, height: 800 });
  await page.goto("/playground/#/ui/data-table/column-filters");
  await page.getByRole("checkbox", { name: "Adapt to container" }).uncheck();
  const table = page.getByRole("region", { name: "Archive register" });
  const subject = table.getByRole("combobox", { name: "Filter Subjects", exact: true });
  await subject.click();
  await table.getByRole("option", { name: "Water" }).click();
  const active = table.getByRole("combobox", { name: "Filter Subjects, 1 selected" });
  await expect(active).toHaveAttribute("data-active", "true");
  await active.press("Escape");
  await expect(active).toBeFocused();
  await expect(table.getByRole("rowheader")).toHaveText(["Tidal survey", "River notebook"]);
  await table.getByRole("button", { name: "Published", exact: true }).click();
  await expect(table.getByRole("rowheader").first()).toHaveText("River notebook");
  await table.getByRole("button", { name: "Collected", exact: true }).click();
  await expect(table.getByRole("rowheader").first()).toHaveText("Tidal survey");
  await active.click();
  await table.getByRole("button", { name: "Clear" }).click();
  await expect(table.getByRole("rowheader")).toHaveCount(3);
});

test("a composed table keeps sort and filter as separate keyboard targets", async ({ page, browserName }) => {
  await page.goto("/playground/#/ui/table/header-actions");
  const table = page.getByRole("region", { name: "Edition status" });
  const sort = table.getByRole("button", { name: "Status", exact: true });
  await sort.scrollIntoViewIfNeeded();
  await expect(sort).toBeInViewport();
  await sort.focus();
  await sort.press(browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab");
  const filter = table.getByRole("combobox", { name: "Filter Status" });
  await expect(filter).toBeFocused();
  await filter.press("Enter");
  await expect(table.getByRole("option", { name: "Select all" })).toBeVisible();
  await filter.press("Home");
  await filter.press("Space");
  await expect(filter).toHaveAccessibleName("Filter Status, 2 selected");
  await table.getByRole("option", { name: "In print" }).click();
  await filter.press("Escape");
  await expect(table.getByRole("rowheader")).toHaveText(["Chalk seam"]);
  await expect(table.getByRole("columnheader", { name: /^Status/ })).toHaveAttribute("aria-sort", "ascending");
});

test("fixed and automatic columns keep the checklist under the pointer", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/playground/#/ui/data-table/column-filters");
  await page.addStyleTag({ content: ".elea-data-table thead th { text-transform: uppercase; letter-spacing: 3px; font-weight: 700 }" });
  const region = page.getByRole("region", { name: "Archive register" });
  const table = region.locator("table");
  const widths = () => table.locator("thead tr > *").evaluateAll(cells => cells.map(c => c.getBoundingClientRect().width));
  const trigger = region.getByRole("combobox", { name: /^Filter Subjects/ });
  const option = region.getByRole("option", { name: "Stone" });
  const x = (loc: typeof trigger) => loc.evaluate(el => el.getBoundingClientRect().x);
  await expect(table).toHaveCSS("table-layout", "fixed");
  await expect.poll(async () => { const [, a, b] = await widths(); return Math.round(a! / b! * 10); }).toBe(20);
  for (const sized of [true, false]) {
    if (!sized) await page.getByRole("checkbox", { name: "Use declared column widths" }).uncheck();
    await expect(table).toHaveCSS("table-layout", sized ? "fixed" : "auto");
    const initial = await widths();
    await trigger.click();
    await expect(table).toHaveCSS("table-layout", "fixed");
    await region.locator(".elea-ui-select__list--floating").evaluate(async el => {
      await Promise.all(el.getAnimations().map(animation => animation.finished));
    });
    const left = await x(trigger);
    const listLeft = await x(option);
    await expect(option).toHaveCSS("text-transform", "none");
    await expect(option).toHaveCSS("letter-spacing", "normal");
    await expect(option).toHaveCSS("font-weight", "400");
    await option.click();
    await expect(region.getByRole("rowheader")).toHaveText(["Quarry index"]);
    expect(await widths()).toEqual(initial);
    expect(await x(trigger)).toBeCloseTo(left, 0);
    expect(await x(option)).toBeCloseTo(listLeft, 0);
    await region.getByRole("button", { name: "Clear" }).click();
    await expect(table).toHaveCSS("table-layout", sized ? "fixed" : "auto");
  }
  await page.getByRole("checkbox", { name: "Use declared column widths" }).check();
  await page.getByRole("checkbox", { name: "Adapt to container" }).uncheck();
  await page.setViewportSize({ width: 390, height: 800 });
  await expect.poll(() => region.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  await expect(table).toHaveCSS("min-width", "672px");
});

test("paging and sorting keep declared widths and sort arrows reflect the active key", async ({ page }) => {
  await page.goto("/playground/#/ui/data-table/search-filter-and-page");
  const region = page.getByRole("region", { name: "Essays" });
  const widths = () => region.locator("thead tr > *").evaluateAll(cells => cells.map(c => c.getBoundingClientRect().width));
  await region.locator("thead").waitFor();
  const initial = await widths();
  await region.getByRole("button", { name: "Title", exact: true }).click();
  expect(await widths()).toEqual(initial);
  await page.getByRole("navigation", { name: "Pages of essays" }).getByRole("button", { name: "Next" }).click();
  expect(await widths()).toEqual(initial);
  await page.goto("/playground/#/ui/data-table/column-filters");
  const register = page.getByRole("region", { name: "Archive register" });
  const published = register.getByRole("button", { name: "Published" });
  const chevron = published.locator("svg");
  await expect(chevron).toHaveCSS("opacity", "0.45");
  await published.click();
  await expect(chevron).toHaveCSS("opacity", "1");
  const root = register.locator("..");
  await expect(root.getByRole("status")).toHaveText("3 records");
  await expect(root.getByText("3 archive records")).toBeVisible();
  expect(await root.locator(".elea-data-table__toolbar").evaluate(el => el.getBoundingClientRect().height)).toBeLessThanOrEqual(1);
});

test("container width folds ranked fields and exposes labelled cards with working controls", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/playground/#/ui/data-table/column-filters");
  await expect(page.getByRole("checkbox", { name: "Adapt to container" })).toBeChecked();
  const host = page.locator(".elea-data-table", { has: page.getByRole("region", { name: "Archive register" }) });
  const preview = page.getByRole("group", { name: "Preview width" });
  await preview.getByRole("button", { name: "540 px" }).click();
  await expect(host).toHaveAttribute("data-presentation", "folded");
  await expect(host.getByRole("columnheader")).toHaveText(["Record", "Subjects"]);
  await host.getByRole("button", { name: "Details of Tidal survey" }).click();
  const details = host.locator("tr.elea-data-table__detail");
  await expect(details.locator("dt")).toHaveText("Dates");
  await expect(details.locator("dd")).toContainText("2024-02-08");
  await host.getByRole("checkbox", { name: "Select Tidal survey", exact: true }).check();
  await preview.getByRole("button", { name: "360 px" }).click();
  await expect(host).toHaveAttribute("data-presentation", "cards");
  const cards = host.getByRole("listitem");
  await expect(cards).toHaveCount(3);
  await expect(cards.first().locator("dt")).toHaveText(["Record", "Subjects", "Dates"]);
  await expect(cards.first().getByRole("checkbox")).toBeChecked();
  const filter = host.getByRole("combobox", { name: /^Filter Subjects/ });
  await filter.focus();
  await filter.press("Enter");
  await host.getByRole("option", { name: "Water" }).click();
  await filter.press("Escape");
  await expect(cards).toHaveCount(2);
  await host.getByRole("button", { name: "Published", exact: true }).click();
  await expect(cards.first().locator("dd").first()).toHaveText("River notebook");
  await preview.getByRole("button", { name: "Available width" }).click();
  await expect(host.getByRole("rowheader")).toHaveText(["River notebook", "Tidal survey"]);
  await expect(host.getByRole("combobox", { name: "Filter Subjects, 1 selected" })).toBeVisible();
  await expect(host.getByRole("checkbox", { name: "Select Tidal survey", exact: true })).toBeChecked();
});

test("a phone opens directly on cards with sorting, selection and row details in reach", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/playground/#/ui/data-table/column-filters");
  const archive = page.getByRole("region", { name: "Archive register" });
  await expect(archive.getByRole("listitem")).toHaveCount(3);
  const ledger = page.getByRole("region", { name: "Print runs" });
  const cards = ledger.getByRole("listitem");
  await expect(cards).toHaveCount(5);
  await ledger.getByRole("button", { name: "Sold", exact: true }).click();
  const first = cards.first();
  await expect(first).toContainText("Letters from the marsh");
  await first.getByRole("checkbox").check();
  await first.getByRole("button", { name: "Printing details of Letters from the marsh" }).click();
  await expect(first).toContainText("Presses du Lac");
  await page.setViewportSize({ width: 320, height: 700 });
  await expect(first.getByRole("checkbox")).toBeChecked();
  for (const container of [archive, ledger]) {
    expect(await container.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth)).toBe(true);
  }
});
