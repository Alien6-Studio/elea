import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../src/css/placement.css", import.meta.url), "utf8");
const block = (query: string) => css.slice(css.indexOf(`@media (${query})`), css.indexOf("\n}\n", css.indexOf(`@media (${query})`)));

test("a row and a row span are stated at the widths where the columns are", () => {
  for (const [width, size] of [["48rem", "md"], ["72rem", "lg"]]) {
    const rules = block(`min-width: ${width}`);
    for (let row = 1; row <= 6; row++) assert.match(rules, new RegExp(`\\.elea-row-${size}-${row} \\{ grid-row-start: ${row}; \\}`));
    for (let span = 2; span <= 4; span++) assert.match(rules, new RegExp(`\\.elea-rowspan-${size}-${span} \\{ grid-row-end: span ${span}; \\}`));
  }
});
test("only the order classes change the reading on a phone", () => {
  const narrow = block("max-width: 47.99rem");
  assert.match(narrow, /\.elea-order-narrow-first \{ order: -1; \}/);
  assert.match(narrow, /\.elea-order-narrow-last \{ order: 1; \}/);
  assert.doesNotMatch(css, /\.elea-row-(?!md|lg)/);
});
test("an offset lies over its neighbours and has no narrow offset unless the page states one", () => {
  assert.match(css, /\[data-elea-offset\] \{[^}]*position: relative;[^}]*z-index: var\(--elea-offset-layer, 1\);[^}]*margin-block-start: var\(--elea-offset-block, 0px\);/);
  assert.match(css, /\[data-elea-offset\] \{ margin-block-start: var\(--elea-offset-narrow-block, 0px\); margin-inline-start: var\(--elea-offset-narrow-inline, 0px\); \}/);
});
test("a mat takes the ground where it is stated, not the picture's theme", () => {
  assert.match(css, /\[data-elea-mat\] \{ --elea-mat-ground: var\(--elea-mat-color, var\(--elea-color-surface-default\)\); \}/);
  assert.match(css, /outline: var\(--elea-mat-size, 10px\) solid var\(--elea-mat-ground\);/);
  assert.match(css, /outline-width: var\(--elea-mat-size-narrow, 6px\);/);
});
test("a block aligns on the page's axis: center everywhere, end from 48rem only, and an offset still wins", () => {
  assert.match(css, /\[data-elea-align="center"\] \{ text-align: center; \}/);
  assert.match(css, /\[data-elea-align="center"\] > :where\(\*\) \{ margin-inline: auto; \}/);
  const wide = css.slice(css.indexOf("@media (min-width: 48rem) {\n  [data-elea-align"));
  assert.match(wide.slice(0, wide.indexOf("\n}\n")), /\[data-elea-align="end"\] > :where\(\*\) \{ margin-inline-start: auto; \}/);
  assert.ok(css.indexOf("[data-elea-align") < css.indexOf("[data-elea-offset] {"));
});
