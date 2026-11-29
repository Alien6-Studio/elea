import { expect, test, type Page } from "@playwright/test";

const panel = (page: Page) => page.getByRole("dialog", { name: "Observe on this page" });

async function openPanel(page: Page) {
  await page.getByRole("contentinfo").getByRole("button", { name: /^Observ/ }).click();
  await expect(panel(page)).toBeVisible();
}

test("the site records nothing until the visitor starts the observation", async ({ page }) => {
  await page.goto("/getting-started/");
  await page.getByTestId("theme-toggle").click();
  await openPanel(page);
  await expect(panel(page).getByRole("status")).toHaveText("Collection off");
  await expect(panel(page).getByRole("list", { name: "Recorded sequence" })).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem("elea-site-observe"))).toBeNull();
});

test("the visitor observes their own use of the page, then clears it", async ({ page }) => {
  const requests: string[] = [];
  await page.goto("/getting-started/");
  await openPanel(page);
  await panel(page).getByRole("button", { name: "Start observing" }).click();
  await expect(panel(page).getByRole("status")).toHaveText("Collection on · 0 records");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("contentinfo").getByRole("button", { name: "Observing this page" })).toBeVisible();

  page.on("request", request => { if (request.method() !== "GET") requests.push(request.url()); });
  await page.getByTestId("theme-toggle").click();
  await page.getByRole("button", { name: "Copy code" }).first().click();
  await openPanel(page);
  const sequence = panel(page).getByRole("list", { name: "Recorded sequence" });
  await expect(sequence.getByRole("button", { name: /Activation · Light or dark/ })).toHaveCount(1);
  await expect(sequence.getByRole("button", { name: /Activation · Copy code/ })).toHaveCount(1);
  await sequence.getByRole("button", { name: /Activation · Light or dark/ }).click();
  const record = JSON.parse(await panel(page).locator("#site-observe-record").innerText());
  expect(record).toMatchObject({
    kind: "interaction.activated",
    target: { surface: "site", slot: "appearance", role: "button" },
    // The record carries the appearance the control was used in
    context: { theme: "site", appearance: "light" },
  });
  expect(requests).toEqual([]);
  await page.keyboard.press("Escape");

  // Resting the pointer over a zone names the zone; passing over it or pointing elsewhere records nothing
  await page.locator(".site-repo").hover();
  await page.getByRole("heading", { level: 1 }).hover();
  await page.waitForTimeout(600);
  await page.locator("#elea-site-query").hover();
  await page.waitForTimeout(600);
  await openPanel(page);
  await expect(sequence.getByRole("button", { name: /Hover · Repository/ })).toHaveCount(0);
  await sequence.getByRole("button", { name: /Hover · Search/ }).click();
  const hover = JSON.parse(await panel(page).locator("#site-observe-record").innerText());
  expect(hover.detail).toEqual({ source: "pointer-hover", rule: "pointer-rest-400ms" });

  await panel(page).getByRole("button", { name: "Stop and clear" }).click();
  await expect(panel(page).getByRole("status")).toHaveText("Collection off");
  await expect(sequence).toHaveCount(0);
});

test("the choice follows the visitor to the next page with an empty record", async ({ page }) => {
  await page.goto("/getting-started/");
  await openPanel(page);
  await panel(page).getByRole("button", { name: "Start observing" }).click();
  await page.keyboard.press("Escape");
  await page.getByTestId("theme-toggle").click();
  await page.getByRole("navigation", { name: "Guides in order" }).getByRole("link", { name: "Guide 4" }).click();
  await expect(page).toHaveURL(/\/observe\/$/);
  await openPanel(page);
  await expect(panel(page).getByRole("status")).toHaveText(/^Collection on · \d+ records?$/);
  await expect(panel(page).getByRole("button", { name: /Activation · Light or dark/ })).toHaveCount(0);
});
