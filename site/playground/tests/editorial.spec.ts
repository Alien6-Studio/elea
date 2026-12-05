import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { textContrast } from "./contrast";
import { PhaseReading } from "../src/components/PhaseReading";

test("the public editorial API composes all six sections across widths and editions", async ({ page }) => {
  await page.goto("/research/studio-editions/");
  const base = new URL("/assets/", page.url()).href;
  for (const [width, edition] of [[320, "aperture"], [960, "impressions"], [1920, "resonance"]] as const) {
    await page.setViewportSize({ width, height: 800 });
    const main = renderToStaticMarkup(createElement(PhaseReading, { assets: base + "masterpieces", edition }));
    const sheets = ["elea.css", "type-roles.css", "editorial-type.css", "elea-ui.css"];
    await page.setContent(sheets.map(s => '<link rel="stylesheet" href="' + base + s + '">').join("")
      + '<style>body{margin:0}</style>' + main);
    const masthead = page.getByRole("heading", { name: "One turn." });
    await expect(masthead).toHaveCSS("font-size", Math.min(240, Math.max(48, width / 8)) + "px");
    await expect(page.locator("[data-elea-section]")).toHaveCount(6);
    await expect(page.locator("[data-elea-section=opening]")).toHaveCSS("min-block-size", "800px");
    expect(await page.locator("body").evaluate(el => el.scrollWidth)).toBe(width);
    if (edition === "impressions") {
      await page.evaluate(() => document.fonts.ready);
      expect(await masthead.evaluate(el => getComputedStyle(el).fontFamily)).toContain("Source Serif 4");
      expect(await page.evaluate(() => document.fonts.check('48px "Source Serif 4"'))).toBe(true);
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("[data-elea-cue=parallax]")).toHaveCSS("animation-name", "none");
    await expect(page.locator("[data-elea-cue=pin]")).toHaveCSS("position", "static");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    if (width >= 960) await expect(page.locator("[data-elea-cue=pin]")).toHaveCSS("position", "sticky");
  }
});

test("Research serves the film and preserves its poster under reduced motion", async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/research/studio-editions/");
  const video = page.locator("video[data-elea-ambient]");
  await video.scrollIntoViewIfNeeded();
  await expect(video).toHaveAttribute("controls", "");
  expect(await video.evaluate((el: HTMLVideoElement) => el.paused && el.currentTime === 0)).toBe(true);
  for (const attr of ["poster", "src"]) {
    const url = await video.getAttribute(attr);
    expect((await request.get(new URL(url!, page.url()).href)).ok()).toBe(true);
  }
  const edition = page.getByRole("article", { name: "One cycle on film" });
  await expect(edition.getByRole("heading", { name: "Which way?" })).toBeVisible();
  for (const paragraph of await edition.locator("p").all()) {
    expect(await textContrast(paragraph)).toBeGreaterThanOrEqual(4.5);
  }
});

test("a reader can withdraw and turn every sheet with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/research/studio-editions/make-a-plate/");
  await page.getByRole("link", { name: "Gathering", exact: true }).last().click();
  const work = page.getByRole("article", { name: "Gathering" });
  const next = work.getByRole("button", { name: "Next sheet" });
  const previous = work.getByRole("button", { name: "Previous sheet" });
  const flip = work.getByRole("button", { name: "Turn the sheet" });
  await expect(previous).toBeDisabled();
  await expect(work.getByRole("img", { name: /outer face, pages 16 and 1/ })).toBeVisible();
  await expect(next).toBeEnabled();
  for (let sheet = 2; sheet <= 4; sheet++) {
    await next.press("Enter");
    await expect(work.locator("figcaption")).toContainText("Sheet " + sheet + " of 4");
  }
  await expect(next).toBeDisabled();
  await flip.press("Space");
  await expect(flip).toHaveAttribute("aria-pressed", "true");
  await expect(work.locator("figcaption")).toContainText("pages 8 and 9");
  await previous.press("Enter");
  await expect(work.locator("figcaption")).toContainText("pages 6 and 11");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("numeric table cells keep digits and separators on one line below 22rem", async ({ page }) => {
  await page.goto("/playground/#/ui/table");
  const table = page.getByRole("table", { name: "Words written this week" });
  for (const width of [340, 280, 210]) {
    await table.evaluate((el, width) => { el.parentElement!.style.inlineSize = width + "px"; }, width);
    const numbers = table.locator("td[data-numeric]");
    await expect(numbers).toHaveCount(5);
    for (const cell of await numbers.all()) {
      await expect(cell).toHaveCSS("white-space", "nowrap");
      const lines = await cell.evaluate(el => {
        const text = document.createRange();
        text.selectNodeContents(el);
        return new Set([...text.getClientRects()].map(rect => rect.top)).size;
      });
      expect(lines).toBe(1);
    }
    await expect(table.locator("td").first()).toHaveCSS("white-space", "normal");
  }
});
