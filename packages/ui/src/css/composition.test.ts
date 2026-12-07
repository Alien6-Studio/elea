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
  assert.match(css, /\[data-elea-stage\] \{ margin: 0; aspect-ratio: var\(--elea-stage, var\(--elea-direction-stage, 16 \/ 9\)\); inline-size: 100%; max-block-size: var\(--elea-stage-max, 88svh\); min-block-size: 0; overflow: clip; \}/);
  assert.match(css, /object-fit: cover; object-position: var\(--elea-stage-focus, 50% 50%\)/);
});
test("a fill stage takes the height of the copy beside it from 48rem and keeps its ratio on a phone", () => {
  const start = css.indexOf("@media (min-width: 48rem) {");
  const wide = css.slice(start, css.indexOf("\n}", start));
  assert.match(wide, /\[data-elea-stage\]\[data-elea-stage="fill"\] \{ aspect-ratio: auto; max-block-size: none; min-block-size: var\(--elea-stage-least, 12rem\); contain: size; \}/);
  // Stated twice, it outweighs the base stage rule that comes after it
  assert.ok(css.indexOf("[data-elea-stage] { margin: 0; aspect-ratio") > start);
});
test("a row of stages gives each stage a width in its ratio, so all share one height, and stacks them below its break", () => {
  assert.match(css, /\[data-elea-stage-row\] \{ display: flex; flex-wrap: wrap; gap: var\(--elea-stage-gap, 0px\); \}/);
  assert.match(css, /\[data-elea-stage-row\] > :is\(\[data-elea-stage\], \[data-elea-take\]\) \{ flex: var\(--elea-stage, 1\.7778\) 1 max\(0px, \(var\(--elea-stage-break, 560px\) - 100%\) \* 999\); min-inline-size: 0; \}/);
});
test("a take keeps its caption under its own stage, in a row or alone", () => {
  assert.match(css, /\[data-elea-take\] \{ display: grid; align-content: start; gap: var\(--elea-take-gap, var\(--elea-space-3\)\); \}/);
});
test("a cover sets copy over its picture inside an inset track of the frame, placed by custom properties, still while the camera moves", () => {
  assert.match(css, /\[data-elea-cover\] \{\s*--elea-cover-edge: var\(--elea-cover-inset, clamp\(16px, 4cqi, 64px\)\);\s*container-type: inline-size;\s*display: grid;\s*grid-template: \[edge-start\] var\(--elea-cover-edge\) \[copy-start\] minmax\(0, 1fr\) \[copy-end\] var\(--elea-cover-edge\) \[edge-end\] \/ \[edge-start\]/);
  assert.match(css, /\[data-elea-cover\] > :is\(img, video, canvas, picture\) \{ grid-area: edge;/);
  assert.match(css, /\[data-elea-cover\] > :not\(img, video, canvas, picture\) \{ grid-area: copy;[^}]*z-index: 1;[^}]*align-self: var\(--elea-cover-block, end\); justify-self: var\(--elea-cover-inline, start\);[^}]*animation: none; \}/);
});
test("the cover inset never rests on a margin of the copy, which a page reset would erase", () => {
  const cover = css.slice(css.indexOf("[data-elea-cover] {"), css.indexOf("/* Arch crop"));
  assert.doesNotMatch(cover, /[\s;{]margin(-[a-z-]+)?:/);
});
test("on a phone the copy of a cover that runs to the page's edges keeps the page margin and closes on the band's rhythm", () => {
  assert.match(css, /\[data-elea-cover="bleed"\] > :not\(img, video, canvas, picture\) \{ padding: 0 var\(--elea-layout-margin, var\(--elea-space-4\)\) var\(--elea-layout-rhythm, var\(--elea-space-6\)\); \}/);
});
test("under 48rem a cover lets its copy follow the picture, which keeps the stage ratio", () => {
  const narrow = css.slice(css.indexOf("@media (max-width: 47.99rem)", css.indexOf("[data-elea-cover] {")));
  assert.match(narrow, /\[data-elea-cover\] \{ grid-template: none; row-gap: var\(--elea-space-4\); \}/);
  assert.match(narrow, /\[data-elea-stage\]\[data-elea-cover\] \{ aspect-ratio: auto; max-block-size: none; \}/);
  assert.match(narrow, /\[data-elea-cover\] > :is\(img, video, canvas, picture\) \{ grid-area: auto; \}/);
  assert.match(narrow, /\[data-elea-stage\]\[data-elea-cover\] > :is\(img, video, canvas\) \{ aspect-ratio: var\(--elea-stage-narrow, var\(--elea-stage, var\(--elea-direction-stage, 16 \/ 9\)\)\); block-size: auto;/);
});
test("a band keeps one vertical rhythm from the space scale and lets an edge plate meet its edge", () => {
  assert.match(css, /--elea-layout-rhythm:\s*clamp\(var\(--elea-space-12\)/);
  assert.match(css, /\[data-elea-band\]\s*\{[^}]*row-gap:\s*calc\(var\(--elea-layout-rhythm\) \/ 2\);[^}]*padding-block:\s*var\(--elea-layout-rhythm\)/);
  assert.match(css, /\[data-elea-band\]\s*\{\s*box-sizing:\s*border-box;/);
  assert.match(css, /:where\(\[data-elea-band\] > \*\)\s*\{\s*margin-block:\s*0;/);
  assert.match(css, /\[data-elea-band\] > \[data-elea-plate\]:first-child\s*\{\s*margin-block-start:\s*calc\(-1 \* var\(--elea-layout-rhythm\)\)/);
  assert.match(css, /\[data-elea-band\] > \[data-elea-plate\]:last-child\s*\{\s*margin-block-end:\s*calc\(-1 \* var\(--elea-layout-rhythm\)\)/);
});
test("a bleed plate crosses the inset of a full frame and only there", () => {
  const scoped = css.slice(css.indexOf('@scope ([data-elea-width="full"])'));
  assert.match(scoped, /^@scope[^{]*\{[^@]*\.elea-frame > \[data-elea-plate="bleed"\] \{ margin-inline: calc\(-1 \* var\(--elea-layout-margin\)\); inline-size: auto; \}/);
  for (const side of ["start", "end"]) {
    assert.match(scoped, new RegExp(`\\.elea-frame \\[data-elea-plate="bleed-${side}"\\] \\{ margin-inline-${side}: calc\\(-1 \\* var\\(--elea-layout-margin\\)\\); inline-size: auto; \\}`), side);
  }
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

test("an oval crop and an instant mount frame a plate as a cased or instant print", () => {
  assert.match(css, /\[data-elea-crop="oval"\]\)\s*\{\s*border-radius:\s*50%/);
  assert.match(css, /\[data-elea-mount="instant"\]\)\s*\{[^}]*padding:\s*var\(--elea-mount-edge, 5\.5%\) var\(--elea-mount-edge, 5\.5%\) var\(--elea-mount-foot, 20%\)/);
  assert.match(css, /background:\s*var\(--elea-mount-paper, #f3f1ea\)/);
});

test("a print mount borders its picture and caption by the page inset, so the caption keeps it too", () => {
  assert.match(css, /\[data-elea-mount="print"\]\)\s*\{[^}]*padding:\s*var\(--elea-mount-edge, var\(--elea-inset, /);
});

test("the second hue of a theme reaches eyebrows, separators and edition links", () => {
  const read = (name: string) => readFileSync(new URL(`../../src/css/${name}`, import.meta.url), "utf8");
  assert.match(read("hero.css"), /\.elea-hero__eyebrow \{\s*color: var\(--elea-color-text-accent\);/);
  assert.match(read("separator.css"), /border: 0 solid var\(--elea-color-border-accent\)/);
  assert.match(read("editorial.css"), /\[data-elea-edition\] :where\(a:not\(\.elea-button\)\) \{[^}]*text-decoration-color: var\(--elea-color-border-accent\)/);
});
test("a take that bleeds keeps its caption inside the inset on the side its picture crosses", () => {
  assert.match(css, /\.elea-frame \[data-elea-take\]:is\(\[data-elea-plate="bleed"\], \[data-elea-plate="bleed-start"\]\) > :not\(\[data-elea-stage\]\) \{ padding-inline-start: var\(--elea-layout-margin\); \}/);
  assert.match(css, /\.elea-frame \[data-elea-take\]:is\(\[data-elea-plate="bleed"\], \[data-elea-plate="bleed-end"\]\) > :not\(\[data-elea-stage\]\) \{ padding-inline-end: var\(--elea-layout-margin\); \}/);
});
test("a phone frames its own shot: a narrow ratio and focus that fall back to the wide ones", () => {
  const narrow = css.slice(css.indexOf("A phone frames its own shot"), css.indexOf("A row of stages"));
  assert.match(narrow, /@media \(max-width: 47\.99rem\)/);
  assert.match(narrow, /aspect-ratio: var\(--elea-stage-narrow, var\(--elea-stage, var\(--elea-direction-stage, 16 \/ 9\)\)\)/);
  assert.match(narrow, /object-position: var\(--elea-stage-focus-narrow, var\(--elea-stage-focus, 50% 50%\)\)/);
  assert.match(css, /\[data-elea-stage\]\[data-elea-cover\] > :is\(img, video, canvas\) \{ aspect-ratio: var\(--elea-stage-narrow, /);
});
