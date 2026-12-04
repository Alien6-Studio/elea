import { expect, test, type Locator } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/playground/#/ui/select");
});

// An option can have a bounding box even when a scrolling ancestor clips its paint and pointer target.
async function hitOptions(list: Locator) {
  return list.getByRole("option").evaluateAll(rows => rows.filter(row => {
    const rect = row.getBoundingClientRect();
    return row.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2));
  }).map(row => row.textContent));
}

test("the select chevron has a full spacing step at the trailing edge in both directions", async ({ page }) => {
  const trigger = page.getByRole("combobox", { name: "Field type", exact: true });
  for (const dir of ["ltr", "rtl"] as const) {
    await page.locator("html").evaluate((root, direction) => root.setAttribute("dir", direction), dir);
    const gap = await trigger.evaluate((el) => {
      const field = el.getBoundingClientRect();
      const icon = el.querySelector(".elea-ui-select__chevron")!.getBoundingClientRect();
      return getComputedStyle(el).direction === "rtl" ? icon.left - field.left : field.right - icon.right;
    });
    expect(gap).toBeGreaterThanOrEqual(16);
  }
});

test("both options escape a single table row and follow horizontal and page scrolling", async ({ page }, info) => {
  const table = page.getByRole("region", { name: "Proof queue" });
  const button = table.getByRole("combobox");
  const list = table.getByRole("listbox");
  // A transformed scrollport would contain even a position:fixed descendant outside the top layer.
  await table.evaluate(wrapper => {
    wrapper.style.cssText = "width: 400px; overflow-x: auto; transform: translateZ(0)";
    wrapper.querySelector("table")!.style.width = "475px";
  });
  await button.evaluate(node => node.scrollIntoView({ block: "center", inline: "nearest" }));
  await button.click();
  await expect(list).toHaveAttribute("popover", "manual");
  await expect(list).not.toHaveAttribute("data-above", "");
  await expect.poll(() => hitOptions(list)).toEqual(["In review", "Ready to print"]);
  const original = (await list.boundingBox())!;
  const wrapper = (await table.boundingBox())!;
  expect(original.y + original.height).toBeGreaterThan(wrapper.y + wrapper.height);
  await page.screenshot({ path: info.outputPath("one-row-table.png"), clip: {
    x: Math.floor(wrapper.x), y: Math.floor(wrapper.y), width: Math.ceil(wrapper.width),
    height: Math.ceil(original.y + original.height - wrapper.y + 5),
  } });
  const x = await table.evaluate(node => node.scrollLeft);
  await table.evaluate((node, offset) => { node.scrollLeft = offset > 30 ? offset - 30 : offset + 30; }, x);
  await expect.poll(async () => Math.abs((await list.boundingBox())!.x - original.x)).toBeGreaterThan(20);
  expect((await list.boundingBox())!.x).toBeCloseTo((await button.boundingBox())!.x, 0);
  await button.evaluate(node => window.scrollBy({ top: node.getBoundingClientRect().bottom - innerHeight + 20, behavior: "instant" }));
  await expect(list).toHaveAttribute("data-above", "");
  const flipped = (await list.boundingBox())!;
  expect(flipped.y + flipped.height).toBeLessThanOrEqual((await button.boundingBox())!.y);
  await expect.poll(() => hitOptions(list)).toEqual(["In review", "Ready to print"]);
  await list.getByRole("option", { name: "Ready to print" }).click();
  await expect(button).toHaveText("Ready to print");
  await expect(button).toBeFocused();
  await expect(list).toHaveCount(0);
  await button.press("Space");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(list).toHaveCount(0);
});

test("a short window limits the list height and the active option scrolls into view", async ({ page }) => {
  const button = page.getByRole("combobox", { name: "Field type", exact: true });
  await page.setViewportSize({ width: 900, height: 250 });
  await button.focus();
  await button.evaluate(node => window.scrollBy({ top: node.getBoundingClientRect().top - 100, behavior: "instant" }));
  await button.press("ArrowDown");
  const list = page.getByRole("listbox", { name: "Field type" });
  await button.press("End");
  const last = list.getByRole("option", { name: "Duration" });
  await expect(button).toHaveAttribute("aria-activedescendant", (await last.getAttribute("id"))!);
  await expect(button).toBeFocused();
  const bounds = (await list.boundingBox())!;
  expect(bounds.y).toBeGreaterThanOrEqual(0);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(250);
  expect(await list.evaluate(node => node.clientHeight < node.scrollHeight && node.scrollTop > 0)).toBe(true);
  await expect.poll(() => hitOptions(list)).toContain("Duration");
  await button.press("Enter");
  await expect(button).toHaveText("Duration");
});

test("the list belongs to its modal and Escape dismisses one surface at a time", async ({ page }) => {
  const opener = page.getByRole("button", { name: "Open proof sheet" });
  await opener.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Proof sheet" });
  const button = dialog.getByRole("combobox", { name: "Proof status" });
  const list = dialog.getByRole("listbox");
  await button.press("Space");
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute("aria-controls", (await list.getAttribute("id"))!);
  await expect(list.getByRole("option", { selected: true })).toHaveText("In review");
  await button.press("Escape");
  await expect(list).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await expect(button).toBeFocused();
  await button.press("ArrowDown");
  await button.press("ArrowDown");
  await expect(button).toHaveAttribute("aria-activedescendant", (await list.getByRole("option", { name: "Ready to print" }).getAttribute("id"))!);
  await button.press("Enter");
  await expect(button).toHaveText("Ready to print");
  await button.press("Space");
  await list.getByRole("option", { name: "In review" }).click();
  await expect(button).toHaveText("In review");
  await button.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("a filter's clear button stays keyboard reachable in a native modal dialog", async ({ page, browserName }) => {
  const filter = page.locator(".desk-filters").first();
  await filter.evaluate(node => {
    const dialog = document.createElement("dialog");
    node.before(dialog);
    dialog.append(node);
    dialog.showModal();
  });
  const button = filter.getByRole("combobox", { name: /Desk/ });
  await button.press("Space");
  await button.press(browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab");
  const clear = filter.getByRole("button", { name: "Clear" });
  await expect(clear).toBeFocused();
  await clear.press("Escape");
  await expect(button).toBeFocused();
  await expect(page.getByRole("dialog")).toBeVisible();
  await button.press("Space");
  await filter.getByRole("option", { name: "News" }).click();
  await expect(button).toHaveAccessibleName(/Desk.*News/);
});

test("a trigger-width checklist follows the field as it resizes and wraps whole sentences", async ({ page }) => {
  const button = page.getByRole("combobox", { name: "Delivery notices" });
  await button.click();
  const list = page.getByRole("listbox", { name: "Delivery notices" });
  for (const width of [180, 236]) {
    await button.evaluate((node, px) => { node.style.width = px + "px"; }, width);
    await expect.poll(async () => Math.abs((await list.boundingBox())!.width - (await button.boundingBox())!.width)).toBeLessThan(1);
    const label = list.getByRole("option").nth(1).locator(".elea-ui-select__label");
    expect(await label.evaluate(node => {
      const text = document.createRange();
      text.selectNodeContents(node);
      return text.getClientRects().length;
    })).toBeGreaterThan(1);
    expect(await list.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  }
  await button.press("Home");
  await button.press("Space");
  await expect(list.getByRole("option", { name: "Unselect all" })).toHaveAttribute("aria-selected", "true");
});
