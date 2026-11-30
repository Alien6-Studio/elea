import { expect, test } from "@playwright/test";
import { componentGuides } from "../src/data/componentGuides.js";

const catalogue = "/playground/#/ui";

test("the gallery shows a visible placeholder for every guide", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(catalogue);
  const toggle = page.getByRole("switch", { name: "Show loading states" });
  const placeholders = page.locator(".gallery__preview > .catalog-loading-preview");
  await expect(placeholders).toHaveCount(0);
  await toggle.press("Space");
  await expect(toggle).toBeChecked();
  await expect(placeholders).toHaveCount(componentGuides.length);
  expect(await placeholders.evaluateAll(nodes => nodes.every(node => {
    const shape = node.querySelector(".elea-skeleton, .elea-skeleton-wrap--loading > *");
    const box = shape?.getBoundingClientRect();
    return node.getAttribute("aria-hidden") === "true" && !!box?.height && !!box?.width;
  }))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await toggle.press("Space");
  await expect(placeholders).toHaveCount(0);
});

test("loading sections link directly to the preview and source at phone widths", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  for (const [component, example] of [
    ["button", "ButtonSkeleton"], ["select", "FieldSkeleton"], ["dialog", "lines={3}"],
    ["code-block", "height={112}"], ["data-table", "TableSkeleton"], ["stepper", "StepperSkeleton"],
  ] as const) {
    await page.goto(`${catalogue}/${component}/loading-state?scheme=braise`);
    const loading = page.locator(".catalog-loading-guide");
    await expect(loading).toHaveJSProperty("open", true);
    await expect(loading.locator("summary")).toBeFocused();
    const source = loading.locator("pre");
    await expect(source).toBeVisible();
    await expect(source).toContainText(example);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
});
