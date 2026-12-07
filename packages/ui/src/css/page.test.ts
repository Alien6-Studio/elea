import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../src/css/page.css", import.meta.url), "utf8");

test("a composed page resets at zero specificity, so every primitive overrides it", () => {
  const selectors = css.replaceAll(/\/\*[\s\S]*?\*\//g, "").match(/^[^{}@]+(?=\{)/gm) ?? [];
  for (const selector of selectors.filter(rule => rule.includes("data-elea-page"))) {
    for (const part of selector.split(/,(?![^(]*\))/)) assert.match(part.trim(), /^:where\(/, part);
  }
  assert.match(css, /:where\(\[data-elea-page\]\) \{\s*margin: 0;\s*overflow-x: clip;/);
});
test("navigation and listed data drop their markers, and focus is always drawn", () => {
  assert.match(css, /:where\(nav, header, footer\) :where\(ul, ol\),\s*:where\(\[data-elea-page\]\) :where\(ul, ol\)\[role="list"\] \{ padding: 0; list-style: none; \}/);
  assert.match(css, /:focus-visible \{\s*outline: 2px solid var\(--elea-color-focus\);/);
});
test("the skip link waits off screen until the keyboard reaches it", () => {
  assert.match(css, /\.elea-skip \{[^}]*position: absolute;[^}]*translate: 0 calc\(-100% - 2 \* var\(--elea-space-3\)\);/);
  assert.match(css, /\.elea-skip:focus-visible \{ translate: none; \}/);
});
test("the bar and the footer keep the page margin", () => {
  assert.match(css, /--elea-navbar-padding-inline: var\(--elea-layout-margin, /);
  assert.match(css, /--elea-footer-padding: var\(--elea-layout-margin, /);
  const navbar = readFileSync(new URL("../../src/css/navbar.css", import.meta.url), "utf8");
  assert.match(navbar, /padding: var\(--elea-navbar-padding-block, var\(--elea-space-2\)\) var\(--elea-navbar-padding-inline, var\(--elea-space-4\)\);/);
});
test("a bar over the opening picture lies clear on it from 48rem and takes its own line on a phone", () => {
  const navbar = readFileSync(new URL("../../src/css/navbar.css", import.meta.url), "utf8");
  assert.match(navbar, /@media \(min-width: 48rem\) \{\s*\.elea-navbar\[data-elea-over\] \{\s*position: absolute;\s*inset: 0 0 auto;[^}]*background: none;\s*color: var\(--elea-navbar-over-ink, #fff\);/);
});
test("the blocks a grid item stacks stand a flow apart, after the margin reset, and spaced primitives keep their own gap", () => {
  const flow = css.indexOf(":where(.elea-grid > :not(");
  assert.ok(flow > css.indexOf(":where(h1, h2, h3, h4, h5, h6, p, figure, blockquote, dl, dd, ol, ul) { margin: 0; }"));
  assert.match(css, /:where\(\.elea-grid > :not\(\[data-elea-take\], \[data-elea-stage\], \[data-elea-cell\], \[data-elea-actions\], \[data-elea-rows\]\)\) > :where\(\* \+ \*\) \{\s*margin-block-start: var\(--elea-flow, var\(--elea-space-4\)\);/);
});
test("a button without a size class is md, so its label never touches its edge", () => {
  const button = readFileSync(new URL("../../src/css/button.css", import.meta.url), "utf8");
  const base = button.slice(button.indexOf(".elea-button {"), button.indexOf("}", button.indexOf(".elea-button {")));
  assert.match(base, /padding: var\(--elea-space-2\) var\(--elea-control-padding-inline, var\(--elea-space-4\)\);/);
  assert.ok(button.indexOf(".elea-button--sm {") > button.indexOf(".elea-button {"), "a size class still overrides the default");
});
test("a wordmark sets its mark on the line of its name, as tall as its letters", () => {
  assert.match(css, /\[data-elea-wordmark\] \{ display: inline-flex; align-items: center; gap: \.2em; white-space: nowrap; \}/);
  assert.match(css, /\[data-elea-wordmark\] > :where\(svg, img\) \{ flex: none; inline-size: auto; block-size: \.9em; \}/);
  assert.ok(css.indexOf("[data-elea-wordmark] >") > css.indexOf(":where(img, picture, video, canvas, svg) { display: block;"), "the mark is set after the page reset of pictures");
});
