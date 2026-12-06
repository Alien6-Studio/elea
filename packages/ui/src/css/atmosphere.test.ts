import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../src/css/atmosphere.css", import.meta.url), "utf8");

test("an atmosphere is a layer the reader never acts on", () => {
  assert.match(css, /\[data-elea-atmosphere\]::after\s*\{[^}]*position:\s*absolute;[^}]*pointer-events:\s*none/);
});
test("each atmosphere is drawn from the theme colour, with no image", () => {
  for (const name of ["haze", "beams", "rays", "pool"]) assert.match(css, new RegExp(`\\[data-elea-atmosphere="${name}"\\]::after\\s*\\{[^}]*gradient\\(`), name);
  assert.doesNotMatch(css, /url\(/);
  assert.match(css, /var\(--elea-atmosphere-color, var\(--elea-color-surface-default\)\)/);
});
test("beams are five shafts over a quarter turn", () => {
  assert.match(css, /tint\) 0 6deg, transparent 12deg 18deg/);
  assert.match(css, /#000 90deg, transparent 0/);
});
test("a pool lights the ground under the copy, around its source", () => {
  assert.match(css, /\[data-elea-atmosphere="pool"\]::after\s*\{[^}]*z-index:\s*-1;[^}]*radial-gradient\(ellipse [^}]*at var\(--elea-atmosphere-origin, 50% 0%\)/);
});
