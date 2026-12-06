import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../src/css/mosaic.css", import.meta.url), "utf8");

test("a mosaic is a dense grid of cells with no gutter, rows that copy may grow", () => {
  assert.match(css, /\[data-elea-mosaic\] \{[^}]*grid-template-columns: repeat\(var\(--elea-mosaic-columns, 12\), minmax\(0, 1fr\)\);[^}]*grid-auto-rows: minmax\(var\(--elea-mosaic-row, 8rem\), auto\);[^}]*grid-auto-flow: dense;[^}]*gap: var\(--elea-mosaic-gap, 0px\);/);
});
test("a cell spans its columns and rows from an optional start, and a photograph covers it", () => {
  assert.match(css, /\[data-elea-mosaic\] > \* \{ grid-column: var\(--elea-col, auto\) \/ span var\(--elea-cols, 4\); grid-row: var\(--elea-row, auto\) \/ span var\(--elea-rows, 2\);/);
  assert.match(css, /\[data-elea-mosaic\] > \* > :is\(img, video, picture, canvas\) \{[^}]*object-fit: cover; object-position: var\(--elea-stage-focus, 50% 50%\);/);
});
test("below its break every cell of a mosaic takes the full width", () => {
  assert.match(css, /@container \(max-width: 47\.99rem\) \{\s*\[data-elea-mosaic\] > \* \{ grid-column: 1 \/ -1;/);
});
test("below its break a patch moves to the outer edge of its cell, clear of the copy", () => {
  assert.match(css, /@container \(max-width: 47\.99rem\) \{[^@]*\[data-elea-patch\] \{ inset-inline-start: var\(--elea-patch-x-narrow, 100%\); \}/);
  // Same specificity as the patch itself, so the narrow block must come after it.
  assert.ok(css.indexOf("@container (max-width: 47.99rem)") > css.indexOf("[data-elea-patch] {"));
});
test("a patch is a solid accent block centred on a point of its cell, which the reader never acts on", () => {
  assert.match(css, /\[data-elea-patch\], \[data-elea-stroke\] \{ position: absolute; z-index: 1; pointer-events: none; \}/);
  assert.match(css, /\[data-elea-patch\] \{[^}]*inset-inline-start: var\(--elea-patch-x, 100%\);[^}]*translate: -50% -50%;[^}]*background: var\(--elea-patch-color, var\(--elea-color-border-accent\)\);/);
});
test("a line patch is the same block drawn as an outline, a frame laid over the subject", () => {
  assert.match(css, /\[data-elea-patch="line"\] \{ box-sizing: border-box; background: none; border: var\(--elea-patch-line, 1px\) solid var\(--elea-patch-color, var\(--elea-color-border-accent\)\); \}/);
});
test("a stroke is drawn from gradients in the accent, dry at both ends, with no image", () => {
  assert.match(css, /\[data-elea-stroke\] \{[^}]*background: linear-gradient\(var\(--elea-stroke-angle, -28deg\)[^}]*mask-composite: intersect;/);
  assert.doesNotMatch(css, /url\(/);
});
test("a mosaic clips what passes its sides so the page never scrolls sideways, and lets patches cross its top and bottom", () => {
  assert.match(css, /\[data-elea-mosaic\] \{[^}]*overflow-x: clip;/);
  assert.doesNotMatch(css, /overflow(-y)?: (clip|hidden)/);
});
test("slices cut a frame into vertical strips parted by gaps, fewer below the break, with whole outer edges", () => {
  assert.match(css, /\[data-elea-slices\] \{[^}]*--elea-slice-n: var\(--elea-slices, 6\);/);
  assert.match(css, /\[data-elea-slices\] \{[^}]*mask: repeating-linear-gradient\(90deg, #000 0 calc\(100% \/ var\(--elea-slice-n\) - var\(--elea-slice-gap\)\), transparent 0 calc\(100% \/ var\(--elea-slice-n\)\)\) 0 0 \/ calc\(100% \+ var\(--elea-slice-gap\)\) 100% no-repeat;/);
  assert.match(css, /@media \(max-width: 47\.99rem\) \{ \[data-elea-slices\] \{ --elea-slice-n: var\(--elea-slices-narrow, 3\); \} \}/);
});
test("a cell of copy stacks its blocks inside its padding and sets its actions at its foot", () => {
  assert.match(css, /\[data-elea-cell\] \{ display: flex; flex-direction: column; gap: var\(--elea-cell-gap, var\(--elea-space-3\)\); padding: var\(--elea-cell-padding, var\(--elea-inset, /);
  assert.match(css, /\[data-elea-cell="center"\] \{ justify-content: center; \}/);
  assert.match(css, /\[data-elea-cell="row"\] \{ flex-flow: row wrap; justify-content: space-between;/);
  assert.match(css, /\[data-elea-actions\] \{ display: flex; flex-wrap: wrap; gap: var\(--elea-space-2\); \}/);
  assert.match(css, /\[data-elea-cell\] > \[data-elea-actions\] \{ margin-block-start: auto; \}/);
});
