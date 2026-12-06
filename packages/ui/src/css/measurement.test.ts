import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../src/css/measurement.css", import.meta.url), "utf8");
const editorial = readFileSync(new URL("../../src/css/editorial.css", import.meta.url), "utf8");

test("a column bar is its value between 0 and 1 of the shared height", () => {
  assert.match(css, /\.elea-measurement__columns > li \{[^}]*grid-template-rows: auto var\(--elea-measurement-height, 12rem\) auto;/);
  assert.match(css, /\.elea-measurement__bar \{[^}]*block-size: calc\(clamp\(0, var\(--elea-measurement-value, 0\), 1\) \* 100%\);/);
});
test("an empty column draws a dotted floor in the accent", () => {
  assert.match(css, /\.elea-measurement__columns > \[data-empty\] \{ color: var\(--elea-measurement-empty, var\(--elea-color-text-accent\)\); \}/);
  assert.match(css, /\[data-empty\] \.elea-measurement__bar \{[^}]*block-size: 2px;[^}]*repeating-linear-gradient\(90deg, currentColor/);
});
test("an intertitle keeps the stage ratio, centres its lines and takes a theme surface", () => {
  const rule = editorial.match(/\[data-elea-section="intertitle"\] \{[^}]*\}/)?.[0] ?? "";
  assert.match(rule, /aspect-ratio: var\(--elea-stage, var\(--elea-direction-stage, 16 \/ 9\)\);/);
  assert.match(rule, /place-content: center;/);
  assert.match(rule, /color-mix\(in srgb, var\(--elea-color-surface-default\) 25%, #000\)/);
  assert.doesNotMatch(rule, /overflow/);
});
test("rows share one column ruling through subgrid, each opened by a rule", () => {
  assert.match(css, /\[data-elea-rows\] \{[^}]*display: grid;[^}]*grid-template-columns: var\(--elea-rows-columns, minmax\(0, 1fr\)\);[^}]*list-style: none;/);
  assert.match(css, /\[data-elea-rows\] > \* \{[^}]*grid-column: 1 \/ -1;[^}]*grid-template-columns: subgrid;[^}]*border-block-start: var\(--elea-rule,/);
  assert.match(css, /\[data-elea-rows\] \{ grid-template-columns: var\(--elea-rows-columns-narrow, minmax\(0, 1fr\)\); \}/);
});
