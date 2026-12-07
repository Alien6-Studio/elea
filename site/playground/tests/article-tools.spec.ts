import { expect, test } from "@playwright/test";

test("a study part shows its trail and links back to the study", async ({ page }) => {
  await page.goto("/research/composition-of-interfaces/atlas/");
  const trail = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(trail.getByRole("link")).toHaveText(["Research", "Composition of interfaces"]);
  await expect(trail.locator("[aria-current=page]")).toHaveText("Atlas");
  await trail.getByRole("link", { name: "Composition of interfaces" }).click();
  await expect(page).toHaveURL(/\/research\/composition-of-interfaces\/$/);
  await expect(page.getByRole("navigation", { name: "Breadcrumb" }).locator("[aria-current=page]")).toHaveText("Composition of interfaces");
});

test("the guides link to the previous and the next one", async ({ page }) => {
  await page.goto("/getting-started/");
  const pager = page.getByRole("navigation", { name: "Guides in order" });
  await expect(pager.getByRole("link", { name: "Guide 1", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(pager.getByRole("link").first()).toBeDisabled();
  await pager.getByRole("link", { name: "Content" }).click();
  await expect(page).toHaveURL(/\/content\/$/);
  await expect(pager.getByRole("link", { name: "Guide 2", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(pager.getByRole("link").first()).toHaveAccessibleName("Getting started");
  await pager.getByRole("link", { name: "Guide 4", exact: true }).click();
  await expect(page).toHaveURL(/\/graphics-api\/$/);
  await pager.getByRole("link", { name: "Gradients API" }).click();
  await expect(page).toHaveURL(/\/gradients\/$/);
  const visualGuide = page.getByRole("navigation", { name: "Documentation", exact: true })
    .getByRole("link", { name: "Visual utilities", exact: true });
  await visualGuide.click();
  await expect(page).toHaveURL(/\/visual-utilities\/$/);
  await expect(visualGuide).toHaveAttribute("aria-current", "page");
  await expect(pager.getByRole("link").first()).toHaveAccessibleName("Gradients API");
  await pager.getByRole("link", { name: "Photographic API" }).click();
  await expect(page).toHaveURL(/\/photographic-api\/$/);
  await pager.getByRole("link", { name: "Guide 8", exact: true }).click();
  await expect(page).toHaveURL(/\/spatial-engine\/$/);
  await pager.getByRole("link", { name: "Guide 10", exact: true }).click();
  await expect(page).toHaveURL(/\/check\/$/);
  await pager.getByRole("link", { name: "Guide 11", exact: true }).click();
  await expect(page).toHaveURL(/\/versions\/$/);
});

test.describe("copying a code sample", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "Clipboard permissions are granted in Chromium only");
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("copies the sample, names the action and confirms it", async ({ page }) => {
    await page.goto("/getting-started/");
    const copy = page.getByRole("button", { name: "Copy code" }).first();
    await copy.focus();
    await expect(page.getByRole("tooltip")).toHaveText("Copy to the clipboard");
    await copy.press("Enter");
    await expect(page.getByText("Code copied")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText()))
      .toBe("npm install @alien6-studio/elea-tokens @alien6-studio/elea-content-viewer");
  });
});

test.describe("on a narrow screen", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the contents of a guide open in a sheet and lead to a heading", async ({ page }) => {
    await page.goto("/getting-started/");
    await expect(page.locator(".docs-rail")).toBeHidden();
    await page.getByRole("button", { name: "On this page" }).click();
    const sheet = page.getByRole("dialog", { name: "On this page" });
    await sheet.getByRole("link", { name: "Fit the host page" }).click();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/#fit-the-host-page$/);
    const heading = page.getByRole("heading", { name: "Fit the host page" });
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
  });
});

test("the contents button stays out of a wide page", async ({ page }) => {
  await page.goto("/getting-started/");
  await expect(page.locator(".docs-rail")).toBeVisible();
  await expect(page.getByRole("button", { name: "On this page" })).toBeHidden();
});
