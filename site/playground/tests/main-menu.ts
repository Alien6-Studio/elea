import { expect, type Page } from "@playwright/test";

/** Opens the main menu where the masthead folds it, so its links can be reached. */
export async function openMainMenu(page: Page) {
  const menu = page.getByRole("banner").getByRole("button", { name: "Menu", exact: true });
  await expect(menu).toBeVisible();
  if (await menu.getAttribute("aria-expanded") !== "true") await menu.click();
}
