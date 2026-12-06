import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync, readFileSync } from "node:fs";

const css = readFileSync(new URL("../../src/css/layout.css", import.meta.url), "utf8");

test("a tilted axis is one angle shared by rotated bars and band cuts, with no viewport units", () => {
  assert.match(css, /\[data-elea-axis\]\)\s*\{[^}]*--elea-axis:\s*15deg;[^}]*container-type:\s*inline-size/);
  assert.match(css, /\[data-elea-tilt\]\)\s*\{[^}]*rotate:\s*calc\(-1 \* var\(--elea-axis\)\)/);
  assert.match(css, /--elea-cut-depth:\s*calc\(100cqi \* tan\(var\(--elea-axis\)\)\)/);
  for (const side of ["bottom", "top", "both"]) assert.match(css, new RegExp(`data-elea-cut="${side}"\\]\\)\\s*\\{\\s*clip-path:\\s*polygon`));
  const axisBlock = css.slice(css.indexOf("One tilted axis"), css.indexOf("Arch crop"));
  assert.doesNotMatch(axisBlock, /\d(vw|vh|vmin|vmax)\b/);
});
test("an arch crop rounds the top by a share of the height", () => {
  assert.match(css, /\[data-elea-crop="arch"\]\)\s*\{[^}]*border-radius:\s*50% 50% 0 0 \/ var\(--elea-arch-rise, 40%\)/);
});
test("a bleeding figure is sized from its frame and offset past an edge", () => {
  assert.match(css, /\[data-elea-layers\] > \[data-elea-bleed\]\)\s*\{[^}]*block-size:\s*calc\(var\(--elea-fill, 0\.86\) \* 100%\)/);
  assert.match(css, /translate:\s*calc\(var\(--elea-bleed-x, 0\) \* 100%\) calc\(var\(--elea-bleed-y, 0\) \* 100%\)/);
  assert.match(css, /\[data-elea-bleed="start"\]\)\s*\{\s*justify-self:\s*start/);
});
test("a stage holds one ratio under a height limit and covers it around its focus", () => {
  assert.match(css, /\[data-elea-stage\] \{ margin: 0; aspect-ratio: var\(--elea-stage, 16 \/ 9\); inline-size: 100%; max-block-size: var\(--elea-stage-max, 88svh\); overflow: clip; \}/);
  assert.match(css, /object-fit: cover; object-position: var\(--elea-stage-focus, 50% 50%\)/);
});
test("a band keeps one vertical rhythm from the space scale and lets an edge plate meet its edge", () => {
  assert.match(css, /--elea-layout-rhythm:\s*clamp\(var\(--elea-space-12\)/);
  assert.match(css, /\[data-elea-band\]\s*\{[^}]*row-gap:\s*calc\(var\(--elea-layout-rhythm\) \/ 2\);[^}]*padding-block:\s*var\(--elea-layout-rhythm\)/);
  assert.match(css, /\[data-elea-band\]\s*\{\s*box-sizing:\s*border-box;/);
  assert.match(css, /:where\(\[data-elea-band\] > \*\)\s*\{\s*margin-block:\s*0;/);
  assert.match(css, /\[data-elea-band\] > \[data-elea-plate\]:first-child\s*\{\s*margin-block-start:\s*calc\(-1 \* var\(--elea-layout-rhythm\)\)/);
  assert.match(css, /\[data-elea-band\] > \[data-elea-plate\]:last-child\s*\{\s*margin-block-end:\s*calc\(-1 \* var\(--elea-layout-rhythm\)\)/);
});
test("every space token the ui sheets name exists in the scale", () => {
  const tokens = readFileSync(new URL("../../../tokens/dist/elea.css", import.meta.url), "utf8");
  const defined = new Set(tokens.match(/--elea-space-[\w-]+(?=:)/g));
  const sheets = new URL("../../src/css/", import.meta.url);
  for (const name of readdirSync(sheets).filter(file => file.endsWith(".css"))) {
    for (const used of readFileSync(new URL(name, sheets), "utf8").match(/--elea-space-[\w-]+/g) ?? []) {
      assert.ok(defined.has(used), `${name} names ${used}, which the scale does not define`);
    }
  }
});
