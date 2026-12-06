import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../src/css/separator.css", import.meta.url), "utf8");

test("a rule is drawn in the text colour at the start, the end or between children", () => {
  assert.match(css, /\[data-elea-rule\] \{ --_elea-rule: var\(--elea-rule, 1px solid color-mix\(in srgb, currentColor 22%, transparent\)\); \}/);
  assert.match(css, /\[data-elea-rule~="start"\] \{ border-block-start: var\(--_elea-rule\); padding-block-start: var\(--elea-rule-space, var\(--elea-space-3\)\); \}/);
  assert.match(css, /\[data-elea-rule~="end"\] \{ border-block-end: var\(--_elea-rule\);/);
  assert.match(css, /\[data-elea-rule~="between"\] > \* \+ \* \{ border-block-start: var\(--_elea-rule\);/);
});
