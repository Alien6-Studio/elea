import { expect, test } from "@playwright/test";

test("Banner is searchable and its examples fit a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/playground/#/ui");
  const main = page.getByRole("main");
  await main.getByRole("button", { name: "Feedback", exact: true }).click();
  await main.getByRole("searchbox", { name: "Search components" }).fill("banner");
  await main.getByRole("link", { name: "Banner", exact: true }).click();
  await expect(main.getByRole("heading", { level: 1, name: "Banner" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Read release notes" })).toHaveAttribute("href", "/versions/");
  await expect(main.locator(".elea-banner__media img")).toHaveJSProperty("complete", true);
  expect(await main.locator(".elea-banner__media img").evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  const maintenance = main.getByRole("group", { name: "Maintenance notice" });
  await maintenance.getByRole("button", { name: "Hide maintenance notice" }).press("Enter");
  await expect(maintenance).toBeFocused();
  await expect(maintenance).not.toContainText("Publishing pauses");
  await maintenance.getByRole("button", { name: "Show maintenance notice" }).press("Enter");
  await expect(maintenance).toContainText("Publishing pauses");
  await expect(maintenance).toBeFocused();
  const maintenanceDemo = main.locator(".demo", {
    has: page.getByRole("group", { name: "Maintenance notice" }),
  });
  await maintenanceDemo.getByText("View code", { exact: true }).click();
  await expect(maintenanceDemo.locator("pre")).toContainText('import { Banner } from "@alien6-studio/elea-ui"');
  await expect(maintenanceDemo.locator("pre")).not.toContainText("useState");
  await main.getByRole("link", { name: "Open the notebook" }).click();
  await expect(page).toHaveURL(/#\/playground/);
});

test("CodeBlock is keyboard-focusable and selects literal source when copy fails", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async () => { throw new Error("Unavailable in this fixture"); } },
      configurable: true,
    });
  });
  await page.goto("/playground/#/ui/code-block");
  const example = page.locator(".demo__stage");
  const source = example.locator('pre[aria-label="Article markup"]');
  await expect(source.locator("code.language-html")).toContainText("<article");
  await expect(source.locator("article")).toHaveCount(0);
  await expect(source).toHaveAttribute("tabindex", "0");
  await source.focus();
  await expect(source).toBeFocused();
  expect(await source.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  const toolbar = example.locator(".elea-code-block__toolbar");
  const copy = toolbar.getByRole("button", { name: "Copy markup" });
  await expect(copy.locator("svg")).toHaveCount(1);
  await expect(copy).toHaveText("");
  expect((await toolbar.evaluate(node => getComputedStyle(node).backgroundImage)).match(/radial-gradient/g)).toHaveLength(3);
  await copy.press("Enter");
  await expect(example.getByRole("status")).toHaveText("Markup selected. Use your copy shortcut.");
  const text = await source.textContent();
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe(text);
  await page.getByText("View code", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Copy code", exact: true })).toBeVisible();
});
