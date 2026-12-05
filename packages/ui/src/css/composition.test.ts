import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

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
