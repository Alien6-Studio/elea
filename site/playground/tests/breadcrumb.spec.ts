import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Breadcrumb } from "@alien6-studio/elea-ui";
import { createRequire } from "node:module";

const parent = "Field notes from the letterpress workshop";
const title = "How the workshop chose a second paper stock for the corrected proofs of the illustrated botanical plates";

test("the compact disclosure opens ancestors in keyboard order and resets on navigation", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/playground/#/ui/breadcrumb");
  const trail = page.getByRole("navigation", { name: "Archive location" });
  const disclosure = trail.getByRole("button", { name: "Earlier pages" });
  await expect(trail.getByRole("listitem")).toHaveCount(3);
  await expect(trail.getByRole("link")).toHaveText([parent]);
  await disclosure.focus();
  await disclosure.press("Space");
  await expect(disclosure).toHaveAttribute("aria-expanded", "true");
  await expect(disclosure).toBeFocused();
  const nextLink = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  await disclosure.press(nextLink);
  const root = trail.getByRole("link", { name: "Library" });
  await expect(root).toBeFocused();
  await root.press(nextLink);
  const periodicals = trail.getByRole("link", { name: "Periodicals" });
  await expect(periodicals).toBeFocused();
  await periodicals.press("Enter");
  await expect(trail.locator('[aria-current="page"]')).toHaveText("Periodicals");
  await expect(disclosure).toHaveCount(0);
  await page.getByRole("button", { name: "Return to proof" }).click();
  await expect(disclosure).toHaveAttribute("aria-expanded", "false");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("resizing just the column folds a five-entry trail and limits only its current label", async ({ page }, info) => {
  await page.goto("/playground/#/ui/breadcrumb");
  const column = page.locator(".archive-location");
  const trail = page.getByRole("navigation", { name: "Archive location" });
  const current = trail.locator('[aria-current="page"]');
  const disclosure = trail.getByRole("button");
  const resizeColumn = (width: number) => column.evaluate((node, px) => { node.style.inlineSize = px + "px"; }, width);
  await resizeColumn(600);
  await expect(trail.getByRole("link")).toHaveCount(4);
  await expect(disclosure).toHaveCount(0);
  await expect(current).toHaveText(title);
  await trail.screenshot({ path: info.outputPath("wide.png") });

  await page.addStyleTag({ content: ".archive-location li { display: flex }" });
  await resizeColumn(500);
  await expect(trail.getByRole("link")).toHaveText([parent]);
  await expect(disclosure).toHaveAttribute("aria-expanded", "false");
  await trail.screenshot({ path: info.outputPath("compact.png") });
  await resizeColumn(200);
  const label = current.getByText(title, { exact: true });
  const lines = await label.evaluate(node => ({
    visible: node.getBoundingClientRect().height / parseFloat(getComputedStyle(node).lineHeight),
    fullHeight: node.scrollHeight, height: node.clientHeight,
  }));
  expect(lines.visible).toBeCloseTo(2, 1);
  expect(lines.fullHeight).toBeGreaterThan(lines.height);
  await expect(current).toMatchAriaSnapshot(`- text: ${title}`);
  const ancestor = trail.getByRole("link", { name: parent });
  const geometry = await ancestor.evaluate(link => {
    const range = document.createRange();
    range.selectNodeContents(link);
    const rects = Array.from(range.getClientRects());
    const separator = link.nextElementSibling!.getBoundingClientRect();
    return { starts: rects.map(rect => rect.left), firstTop: rects[0]!.top, separatorTop: separator.top,
      linkRight: link.getBoundingClientRect().right, separatorLeft: separator.left };
  });
  expect(geometry.starts.length).toBeGreaterThan(1);
  expect(Math.max(...geometry.starts) - Math.min(...geometry.starts)).toBeLessThan(1);
  expect(Math.abs(geometry.firstTop - geometry.separatorTop)).toBeLessThan(6);
  expect(geometry.separatorLeft).toBeGreaterThanOrEqual(geometry.linkRight);
  await disclosure.click();
  await expect(trail.getByRole("link")).toHaveCount(4);
  await column.screenshot({ path: info.outputPath("expanded.png") });
  await disclosure.click();
  await resizeColumn(600);
  await expect(disclosure).toHaveCount(0);
  await expect(trail.getByRole("link")).toHaveCount(4);
  await expect(label).not.toHaveCSS("display", "-webkit-box");
});

test("server-rendered count and line options remain independent at both widths", async ({ page }) => {
  const items = ["Root", "Second", "Third", parent, title].map((label, index) => ({
    id: String(index), href: "#", label, icon: label === parent ? createElement("svg", { width: 14, height: 14 }) : undefined,
  }));
  const common = { items, maxItems: 3, overflowLabel: "More" };
  await page.setContent([
    { label: "Count only", currentLines: 1 },
    { label: "Both modes", collapse: "auto" as const },
  ].map(props => renderToStaticMarkup(createElement(Breadcrumb, { ...common, ...props }))).join(""));
  await page.addStyleTag({ path: createRequire(import.meta.url).resolve("@alien6-studio/elea-ui/css/breadcrumb.css") });
  await page.addStyleTag({ content: "li { display: grid } nav { width: 240px; line-height: 20px; }" });
  const count = page.getByRole("navigation", { name: "Count only" });
  const both = page.getByRole("navigation", { name: "Both modes" });
  await expect(count.getByRole("link")).toHaveText(["Root"]);
  await expect(count.getByText(title)).toHaveCSS("height", "20px");
  await expect(both.getByRole("link")).toHaveText([parent]);
  const iconOffset = await both.getByRole("link", { name: parent }).evaluate(link => {
    const range = document.createRange();
    range.selectNodeContents(link.lastElementChild!);
    const firstLine = range.getClientRects()[0]!;
    const icon = link.querySelector("svg")!.getBoundingClientRect();
    return Math.abs((icon.top + icon.bottom - firstLine.top - firstLine.bottom) / 2);
  });
  expect(iconOffset).toBeLessThan(3);
  await expect(both.getByText(title)).not.toHaveCSS("display", "-webkit-box");
  await page.addStyleTag({ content: "nav { width: 600px }" });
  await expect(both.getByRole("link")).toHaveText(["Root"]);
  await expect(both.getByRole("button")).toHaveCount(1);
  await expect(count.getByText(title)).not.toHaveCSS("display", "-webkit-box");
});
