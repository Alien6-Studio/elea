import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { expect, test } from "@playwright/test";
import { createDocument, RICH_HTML_POLICY } from "@alien6-studio/elea-content";
import { Table } from "@alien6-studio/elea-ui";
import { ContentView } from "@alien6-studio/elea-content-viewer/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const resolve = createRequire(import.meta.url).resolve;
// The fixture uses only trusted markup. The viewer unit tests exercise the default sanitizer.
const sanitizer = { policy: RICH_HTML_POLICY, sanitize: (html: string) => html };
const headings = Array.from({ length: 10 }, (_, index) => `<th>Column ${index + 1}</th>`).join("");
const table = `<table><thead><tr>${headings}</tr></thead></table>`;
const raw = createDocument([{ id: "imported", type: "raw", data: { html: table } }]);

for (const [type, data] of [["HTML string", table], ["raw block", raw]] as const) {
  test(`a wide table from ${type} scrolls inside the viewer`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const css = await Promise.all([
      readFile(resolve("@alien6-studio/elea-tokens/elea.css"), "utf8"),
      readFile(resolve("@alien6-studio/elea-content-viewer/styles.css"), "utf8"),
    ]);
    const html = renderToStaticMarkup(createElement(ContentView, { data, sanitizer }));
    await page.setContent(`<meta name="viewport" content="width=device-width, initial-scale=1"><style>${css.join("\n")}\nbody { margin: 0; }</style>${html}`);
    const rendered = page.getByRole("table");
    const headers = rendered.getByRole("columnheader");
    await expect(headers).toHaveCount(10);
    const firstWordLines = await headers.first().evaluate(header => {
      const word = document.createRange();
      word.setStart(header.firstChild!, 0);
      word.setEnd(header.firstChild!, "Column".length);
      return word.getClientRects().length;
    });
    expect(firstWordLines).toBe(1);
    const overflow = await rendered.evaluate(element => {
      const container = element.parentElement!;
      container.scrollLeft = container.scrollWidth;
      return { viewport: document.documentElement.scrollWidth, scroll: container.scrollLeft };
    });
    expect(overflow.viewport).toBe(320);
    expect(overflow.scroll).toBeGreaterThan(0);
  });
}

test("the standalone UI table wraps its headings and identifiers in a narrow host", async ({ page }) => {
  const sheets = await Promise.all(["@alien6-studio/elea-tokens/elea.css", "@alien6-studio/elea-ui/css/table.css"]
    .map(entry => readFile(resolve(entry), "utf8")));
  const identifier = "2026-".repeat(4) + "A".repeat(80);
  const html = renderToStaticMarkup(createElement(Table, { label: "Registered works" },
    createElement("thead", null, createElement("tr", null,
      createElement("th", null, "Registered work identifier"), createElement("th", null, "Current publication status"))),
    createElement("tbody", null, createElement("tr", null, createElement("td", null, identifier), createElement("td", null, "Available")))));
  await page.setContent('<style>' + sheets.join("\n") + '</style><article style="display:grid;width:245px">' + html + '</article>');
  const table = page.getByRole("table");
  const width = await table.evaluate(el => el.getBoundingClientRect().width);
  expect(width).toBe(245);
  expect(await table.getByRole("cell", { name: identifier }).evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});
