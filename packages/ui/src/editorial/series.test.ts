import "../test/dom.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { copyStyle, toggleCopy } from "./series.js";

const a = { ground: "#ff2a6d", blocks: ["#ffd400", "#00a8e8"], registration: { x: 0.0123456789, y: -0.02 } };
const b = { ground: "#00a8e8", blocks: ["#7bd500"], registration: { x: -0.01, y: 0.03 } };

test("a copy maps to custom properties, with an optional alternate state", () => {
  assert.deepEqual(copyStyle(a), {
    "--elea-copy-ground": "#ff2a6d",
    "--elea-copy-block": "#ffd400",
    "--elea-copy-x": "0.01235",
    "--elea-copy-y": "-0.02",
  });
  assert.equal(copyStyle(a, b)["--elea-copy-alt-ground"], "#00a8e8");
  assert.equal(copyStyle(a, b)["--elea-copy-alt-y"], "0.03");
  assert.throws(() => copyStyle({ ...a, blocks: [] }), RangeError);
  assert.throws(() => copyStyle({ ...a, registration: { x: NaN, y: 0 } }), RangeError);
});
test("toggling a cell changes its state and pressed flag, never its size", () => {
  const cell = document.createElement("button");
  assert.equal(toggleCopy(cell), true);
  assert.equal(cell.getAttribute("data-elea-state"), "alternate");
  assert.equal(cell.getAttribute("aria-pressed"), "true");
  assert.equal(toggleCopy(cell), false);
  assert.equal(cell.hasAttribute("data-elea-state"), false);
  assert.equal(cell.getAttribute("aria-pressed"), "false");
});
test("the stylesheet fixes the grid: same columns and gutter, interaction only recolours and translates", () => {
  const css = readFileSync(new URL("../../src/css/editorial.css", import.meta.url), "utf8");
  const series = css.slice(css.indexOf("/* Variant grid"));
  assert.match(series, /repeat\(var\(--elea-series-columns, 4\), minmax\(0, 1fr\)\)/);
  assert.match(series, /gap: var\(--elea-series-gutter, 2px\)/);
  assert.match(series, /transition: background-color, translate, color/);
  assert.doesNotMatch(series, /(width|height|inline-size|block-size|margin|padding|scale)\s*:[^;]*alt/);
});
