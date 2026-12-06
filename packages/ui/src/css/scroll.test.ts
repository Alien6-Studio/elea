import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../src/css/scroll.css", import.meta.url), "utf8");
const moving = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"), css.indexOf("@keyframes"));

test("depth and marquee moves are scaled by the motion factor, so they are still unless motion is on", () => {
  for (const name of ["depth", "marquee"]) {
    assert.match(css, new RegExp(`@keyframes elea-scroll-${name}\\s*\\{[\\s\\S]*?var\\(--elea-motion, 0\\)`), name);
  }
});
test("depth and marquee run only without a reduced motion preference, depth only with scroll timelines", () => {
  assert.match(moving, /@supports \(animation-timeline: view\(\)\)\s*\{\s*\[data-elea-depth\]\s*\{[^}]*elea-scroll-depth[^}]*animation-timeline: view\(\)/);
  assert.match(moving, /\[data-elea-marquee-track\] \{ animation: elea-scroll-marquee/);
  const outside = css.replace(moving, "");
  assert.doesNotMatch(outside, /animation: elea-scroll-(depth|marquee)/);
});
test("a depth is held between -.5 and .5 of half a screen", () => {
  assert.match(css, /clamp\(-\.5, var\(--elea-depth, \.2\), \.5\) \* 50svh \* var\(--elea-motion, 0\)/);
  assert.match(css, /clamp\(-\.5, var\(--elea-depth, \.2\), \.5\) \* -50svh \* var\(--elea-motion, 0\)/);
});
test("a marquee loops over 20 seconds or more and stops under the pointer or the focus", () => {
  assert.match(moving, /elea-scroll-marquee max\(var\(--elea-marquee-period, 40s\), 20s\) linear infinite/);
  assert.match(moving, /\[data-elea-marquee\]:is\(:hover, :focus-within\) > \[data-elea-marquee-track\] \{ animation-play-state: paused; \}/);
  assert.match(css, /\[data-elea-marquee\] \{ overflow: clip;/);
});
test("a stack holds each child at its top while the next slides over it", () => {
  assert.match(css, /\[data-elea-stack\] > \* \{ position: sticky; inset-block-start: var\(--elea-stack-top, 0px\); \}/);
});
test("a progress bar follows the document scroll and is hidden where it cannot", () => {
  assert.match(css, /\[data-elea-progress\] \{ animation: elea-scroll-progress linear both; animation-timeline: scroll\(root block\); \}/);
  assert.match(css, /@supports not \(animation-timeline: scroll\(\)\) \{ \[data-elea-progress\] \{ display: none; \} \}/);
  assert.match(css, /\[data-elea-progress\] \{[^}]*pointer-events: none;/);
});
test("a light shift mixes its two lights by the scroll, scaled by the motion factor, and rests on the first", () => {
  assert.match(css, /@property --elea-light-progress \{ syntax: "<number>"; inherits: false; initial-value: 0; \}/);
  assert.match(css, /color-mix\(in oklab, var\(--elea-light-from, #d8462b\), var\(--elea-light-to, #2f7f8a\) calc\(var\(--elea-light-progress\) \* var\(--elea-motion, 0\) \* 100%\)\)/);
  assert.match(moving, /\}\s*\[data-elea-light-shift\]::after \{ animation: elea-scroll-light linear both; animation-timeline: view\(\);/);
  assert.doesNotMatch(css.replace(moving, ""), /animation: elea-scroll-light/);
  assert.match(css, /\[data-elea-light-shift\]::after \{[^}]*pointer-events: none;/);
});
test("a light shift positions its band without overriding a stack", () => {
  assert.match(css, /:where\(\[data-elea-light-shift\]\) \{ position: relative; \}/);
});

test("a running line keeps the page inset above and below, off the rules of its strip", () => {
  assert.match(css, /\[data-elea-marquee\] \{ overflow: clip; padding-block: var\(--elea-marquee-padding, var\(--elea-inset, /);
});
