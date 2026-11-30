import { expect, test } from "@playwright/test";

const study = "/research/visual-hierarchy/";

test("the study links to four named atlas plates and the laboratory", async ({ page }) => {
  await page.goto(study);
  await expect(page.getByRole("heading", { name: "Rules for a design system" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Measured gaps" }).getByRole("img")).toBeVisible();
  await page.getByRole("navigation", { name: "Visual Hierarchy", exact: true }).getByRole("link", { name: "Atlas" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Visual Hierarchy Atlas" })).toBeVisible();
  await expect(page.locator("main .geo-plate h3")).toHaveText([
    "The same area, a different neighbour", "One pair, two contrasts", "When the surround crosses an edge", "Where the order changes",
  ]);
  await expect(page.locator("main .geo-plate").getByRole("img")).toHaveCount(4);
  await expect(page.locator("main .geo-plate").nth(2)).toContainText("Radius 3 · 48 neighbours");
  await page.getByRole("link", { name: "Open the laboratory" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Visual Hierarchy Laboratory" })).toBeVisible();
});

test("the working notice exposes the revised room and measures its live target", async ({ page }) => {
  await page.goto(study + "laboratory/");
  await page.getByRole("radio", { name: "Working interface" }).check();
  await expect(page.getByLabel("Rendered action A")).toHaveText(/\d+ × \d+ CSS px/);
  await expect(page.getByLabel("Rendered action B")).toHaveText(/\d+ × \d+ CSS px/);
  for (const label of ["A", "B"]) {
    const specimen = page.getByRole("article", { name: "Working composition " + label });
    const action = specimen.getByRole("button", { name: "View room" });
    await action.press("Enter");
    const directions = page.getByRole("dialog", { name: "Upstairs studio" });
    await expect(directions).toContainText("Listening room, 14:00");
    await page.keyboard.press("Escape");
    await expect(directions).toBeHidden();
    await expect(action).toBeFocused();
  }
});

test("keyboard edits change only the selected specimen and update its readings", async ({ page }) => {
  await page.goto(study + "laboratory/");
  const table = page.getByRole("table", { name: "Composition measurements" });
  const type = table.getByRole("row", { name: "Title to field label size" });
  await expect(type.getByRole("cell")).toHaveText(["4.17", "3.67"]);
  await page.getByText("Edit composition A", { exact: true }).press("Enter");
  await page.getByRole("slider", { name: "Title size A" }).press("ArrowRight");
  await expect(type.getByRole("cell")).toHaveText(["4.33", "3.67"]);
  await page.getByRole("radio", { name: "Near surround" }).check();
  await expect(page.getByText("Local contrast in ΔEOK.", { exact: false })).toBeVisible();
  await expect(page.getByRole("img", { name: /Composition A.*Near surround/ })).toBeVisible();
  await page.getByRole("radio", { name: "Wide surround" }).check();
  await expect(page.getByRole("img", { name: /Composition B.*Wide surround/ })).toBeVisible();

  const target = table.getByRole("row", { name: /Model action width/ });
  await expect(target.getByRole("cell")).toHaveText(["128 × 32", "128 × 22"]);
  await page.getByRole("combobox", { name: "Density A" }).click();
  await page.getByRole("option", { name: "Compact", exact: true }).click();
  await expect(target.getByRole("cell")).toHaveText(["128 × 22", "128 × 22"]);
});

test("both plates and the measurements fit a dark phone with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto(study + "laboratory/");
  const a = page.getByRole("img", { name: /Composition A/ });
  const b = page.getByRole("img", { name: /Composition B/ });
  await expect(a).toBeVisible();
  await expect(b).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect(b.locator("[data-motion=transition]").first()).toHaveCSS("transition-duration", "0s");
  const row = page.getByRole("row", { name: /24 × 24 reference/ });
  await expect(row.getByRole("cell")).toHaveText(["Fits", "Below"]);
  const readings = page.getByRole("region", { name: "Composition readings" });
  await readings.focus();
  await expect(readings).toBeFocused();
});
