import { expect, test, type Page } from "@playwright/test";

const panel = (page: Page) => page.getByRole("complementary", { name: "Observe on this page" });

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
  await expect(page.getByRole("contentinfo").getByRole("button", { name: "Observing this page" })).toBeVisible();

  page.on("request", request => { if (request.method() !== "GET") requests.push(request.url()); });
  await page.getByTestId("theme-toggle").click();
  // The page stays usable beside the open panel, which lists the records as they occur
  await page.getByRole("button", { name: "Copy code" }).first().click();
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

  // Resting the pointer over a zone names the zone; passing over it or pointing elsewhere records nothing
  await page.locator(".site-repo").hover();
  await page.getByRole("heading", { level: 1 }).hover();
  await page.waitForTimeout(600);
  await page.locator("#elea-site-query").hover();
  await expect(sequence.getByRole("button", { name: /Hover · Search/ })).toHaveCount(1);
  await expect(sequence.getByRole("button", { name: /Hover · Repository/ })).toHaveCount(0);
  await sequence.getByRole("button", { name: /Hover · Search/ }).click();
  const hover = JSON.parse(await panel(page).locator("#site-observe-record").innerText());
  expect(hover.detail).toEqual({ source: "pointer-hover", rule: "pointer-rest-400ms" });

  await panel(page).getByRole("button", { name: "Stop and clear" }).click();
  await expect(panel(page).getByRole("status")).toHaveText("Collection off");
  await expect(sequence).toHaveCount(0);
});

test("the panel, the choice and the records follow the visitor to the next page", async ({ page }) => {
  await page.goto("/getting-started/");
  await openPanel(page);
  await panel(page).getByRole("button", { name: "Start observing" }).click();
  await page.getByTestId("theme-toggle").click();
  await page.getByRole("navigation", { name: "Guides in order" }).getByRole("link", { name: "Content" }).click();
  await expect(page).toHaveURL(/\/content\/$/);
  await expect(panel(page).getByRole("status")).toHaveText(/^Collection on · \d+ records$/);
  await expect(panel(page).getByRole("button", { name: /Activation · Light or dark/ })).toHaveCount(1);
  // The link that left the page was recorded on the way out
  await expect(panel(page).getByRole("button", { name: /Activation · Next guide/ })).toHaveCount(1);

  // The zones rendered after the page loaded are observed as well
  await page.getByRole("button", { name: "Copy code" }).first().click();
  await expect(panel(page).getByRole("button", { name: /Activation · Copy code/ })).toHaveCount(1);

  await panel(page).getByRole("button", { name: "Stop and clear" }).click();
  expect(await page.evaluate(() => sessionStorage.getItem("elea-site-observe-records"))).toBeNull();
  await panel(page).getByRole("button", { name: "Close" }).click();
  await expect(panel(page)).toHaveCount(0);
  await expect(page.getByRole("contentinfo").getByRole("button", { name: "Observe this page" })).toBeFocused();
});

test("the menus, the links and the blocks of an article report by their function", async ({ page }) => {
  await page.goto("/getting-started/");
  await openPanel(page);
  await panel(page).getByRole("button", { name: "Start observing" }).click();
  const sequence = panel(page).getByRole("list", { name: "Recorded sequence" });

  await page.locator(".docs-toc a").first().click();
  await expect(sequence.getByRole("button", { name: /Activation · On this page · link/ })).toHaveCount(1);
  await page.locator(".docs-article pre").first().hover();
  await expect(sequence.getByRole("button", { name: /Hover · Page · code sample/ })).toHaveCount(1);
  await page.locator(".docs-article .elea-paragraph a").first().hover();
  await expect(sequence.getByRole("button", { name: /Hover · Page · link/ })).toHaveCount(1);
  await page.locator(".docs-guidebar__links a").first().hover();
  await expect(sequence.getByRole("button", { name: /Hover · Section menu/ })).toHaveCount(1);
  await page.getByRole("contentinfo").getByRole("link", { name: "Versions and changes" }).hover();
  await expect(sequence.getByRole("button", { name: /Hover · Footer link/ })).toHaveCount(1);

  // The panel itself is not observed
  await sequence.getByRole("button", { name: /Hover · Footer link/ }).click();
  await expect(sequence.getByRole("button", { name: /Page · button/ })).toHaveCount(0);
  const record = JSON.parse(await panel(page).locator("#site-observe-record").innerText());
  expect(record.target).toMatchObject({ slot: "footer-link", role: "link" });
});

test("the playground is observed as the rest of the site, without reading what is typed", async ({ page }) => {
  await page.goto("/getting-started/");
  await openPanel(page);
  await panel(page).getByRole("button", { name: "Start observing" }).click();
  await page.locator("#site-navigation").getByRole("link", { name: "Components" }).click();
  await expect(page).toHaveURL(/\/playground\/#\/ui/);

  // The choice and the records made on a guide follow into the playground
  await expect(panel(page).getByRole("status")).toHaveText(/^Collection on · \d+ records$/);
  const sequence = panel(page).getByRole("list", { name: "Recorded sequence" });
  await expect(sequence.getByRole("button", { name: /Activation · Menu · Components/ })).toHaveCount(1);

  await page.getByRole("searchbox", { name: /component/i }).fill("observed-secret");
  await page.getByRole("searchbox", { name: /component/i }).fill("");
  await page.locator(".catalog-filters button").nth(1).click();
  await expect(sequence.getByRole("button", { name: /Activation · Page · button/ })).toHaveCount(1);
  await expect(sequence.getByRole("button", { name: /Focus · Page · field/ }).first()).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("elea-site-observe-records") ?? "")).not.toContain("observed-secret");
  expect(await panel(page).innerText()).not.toContain("observed-secret");

  // A page of the playground that replaces the previous one is observed in turn
  await page.locator("#site-navigation").getByRole("link", { name: "Colours" }).click();
  await expect(page).toHaveURL(/#\/colours/);
  await page.getByRole("tab", { name: "Reference" }).click();
  await expect(sequence.getByRole("button", { name: /Activation · Page · tab/ })).toHaveCount(1);
  await expect(sequence.getByRole("button", { name: /Footer reached/ })).toHaveCount(0);
});
