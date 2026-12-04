import { expect, test } from "@playwright/test";

test("the archive checklist and both date sorts work in a narrow table", async ({ page }) => {
  await page.setViewportSize({ width: 580, height: 800 });
  await page.goto("/playground/#/ui/data-table/column-filters");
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
