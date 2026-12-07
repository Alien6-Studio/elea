import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../src/css/reveal.css", import.meta.url), "utf8");
const moving = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)") + 48);

test("every entrance runs only without a reduced motion preference and while an observer watches", () => {
  assert.ok(css.indexOf("[data-elea-") > css.indexOf("@media (prefers-reduced-motion: no-preference)"));
  for (const rule of moving.match(/[^{}]*\{[^}]*(opacity|translate):[^}]*\}/g) ?? []) assert.match(rule, /\[data-elea-revealing\]/);
});
test("every waiting state is scaled by the motion factor, so it shows in place unless motion is on", () => {
  for (const name of ["rise", "slide-axis", "smear"]) assert.match(css, new RegExp(`\\[data-elea-reveal="${name}"\\]:not\\(\\[data-elea-seen\\]\\)\\s*\\{[^}]*var\\(--elea-motion, 0\\)`), name);
  assert.match(css, /opacity: calc\(1 - var\(--elea-motion, 0\)\)/);
});
test("an entrance never lasts under 400ms, and a slide follows the axis of its composition", () => {
  assert.match(css, /transition-duration: max\(var\(--elea-reveal-duration, 1200ms\), 400ms\)/);
  assert.match(css, /cos\(var\(--elea-axis, 0deg\)\)[^;]*sin\(var\(--elea-axis, 0deg\)\)/);
});
test("an advance orders up to nine children", () => {
  for (let n = 2; n <= 9; n++) assert.match(css, new RegExp(`:nth-child\\(${n}\\) \\{ --elea-reveal-order: ${n - 1}; \\}`));
});
test("a smear arrives in stepped jerks, at least two, and its blur clears as it lands", () => {
  assert.match(css, /\[data-elea-reveal="smear"\] \{ --elea-reveal-ease: steps\(max\(var\(--elea-reveal-steps, 6\), 2\)\); \}/);
  assert.match(css, /transition-timing-function: var\(--elea-reveal-ease, cubic-bezier\(\.2, 0, 0, 1\)\)/);
  assert.match(css, /\[data-elea-reveal="smear"\]:not\(\[data-elea-seen\]\) \{[^}]*filter: blur\(calc\(var\(--elea-reveal-smear, 6px\) \* var\(--elea-motion, 0\)\)\)/);
});
test("a bloom stays in place and visible in monochrome, and its colour comes in", () => {
  assert.match(css, /\[data-elea-reveal="bloom"\]:not\(\[data-elea-seen\]\) \{ filter: grayscale\(var\(--elea-motion, 0\)\); \}/);
  assert.match(css, /:where\(:not\([^)]*\[data-elea-reveal="bloom"\]\)\) \{ opacity/);
});
