import { expect, test } from "@playwright/test";

test("the percentage field keeps native validity, locale display and canonical form data", async ({ page }) => {
  await page.goto("/playground/#/ui/number-input");
  const field = page.getByRole("textbox", { name: "Print allowance" });
  await expect(field).toHaveValue("12,5");
  await expect(field).toHaveAccessibleDescription("Enter a rate from 0 to 100. %");
  const value = page.locator('input[type="hidden"][name="allowance"]');
  await field.fill("101");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  expect(await field.evaluate(node => (node as HTMLInputElement).checkValidity())).toBe(false);
  await expect(value).toHaveValue("");
  await field.fill("64.75");
  await field.press("Tab");
  await expect(field).toHaveValue("64,75");
  await expect(value).toHaveValue("64.75");
  await field.fill("");
  expect(await field.evaluate(node => (node as HTMLInputElement).checkValidity())).toBe(true);
  await expect(value).toHaveValue("");
});
