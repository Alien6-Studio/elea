import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../src/css/camera.css", import.meta.url), "utf8");
const moving = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"), css.indexOf("@media (prefers-reduced-motion: reduce)"));

test("every camera move is scaled by the motion factor, so it is still unless motion is on", () => {
  for (const name of ["push", "track", "exit", "turn"]) {
    assert.match(css, new RegExp(`@keyframes elea-camera-${name}\\s*\\{[^}]*var\\(--elea-motion, 0\\)`), name);
  }
});
test("scroll-linked moves run only with scroll timelines and without a reduced motion preference", () => {
  const scrolled = moving.slice(moving.indexOf("@supports (animation-timeline: view())"));
  for (const name of ["push", "pan", "rise", "track", "exit"]) assert.ok(scrolled.includes(`elea-camera-${name}`), name);
  assert.doesNotMatch(css.replace(moving, ""), /animation:/);
});
test("a tracking rig collapses to one screen when it cannot move", () => {
  assert.match(css, /\[data-elea-camera="track"\]\s*\{[^}]*block-size:\s*var\(--elea-camera-travel, 240svh\);[^}]*view-timeline:\s*--elea-camera block/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\[data-elea-camera="track"\]\s*\{\s*block-size:\s*100svh/);
  assert.match(css, /@supports not \(animation-timeline: view\(\)\)\s*\{\s*\[data-elea-camera="track"\]\s*\{\s*block-size:\s*100svh/);
  assert.match(css, /\[data-elea-camera-stage\]\s*\{[^}]*position:\s*sticky;[^}]*block-size:\s*100svh/);
});
test("a turn never runs faster than one revolution in 150 seconds", () => {
  assert.match(moving, /elea-camera-turn max\(var\(--elea-camera-period, 150s\), 150s\) linear infinite/);
});
test("a pan or a drift never shows an edge of its frame", () => {
  assert.match(css, /\[data-elea-camera="pan"\] > \* \{ inline-size: calc\(100% \* \(1 \+ var\(--elea-camera-pan, \.12\)\)\)/);
  assert.match(css, /translate: calc\(-100% \* var\(--elea-camera-pan, \.12\) \/ \(1 \+ var\(--elea-camera-pan, \.12\)\) \* var\(--elea-motion, 0\)\)/);
  assert.match(css, /--elea-camera-sway: min\(var\(--elea-camera-drift, 12px\), 12px\); inline-size: calc\(100% \+ 2 \* var\(--elea-camera-sway\)\)/);
});
test("a drift loops over 6 seconds or more and a breath over 4 seconds or more, both scaled by the motion factor", () => {
  assert.match(moving, /elea-camera-drift max\(var\(--elea-camera-period, 9s\), 6s\)/);
  assert.match(moving, /elea-camera-breathe max\(var\(--elea-camera-period, 6s\), 4s\)/);
  for (const name of ["pan", "drift", "breathe"]) assert.match(css, new RegExp(`@keyframes elea-camera-${name}\\s*\\{.*var\\(--elea-motion, 0\\)`), name);
});
test("a rise cranes up from the foot of its subject to its top and never shows an edge of its frame", () => {
  assert.match(css, /\[data-elea-camera="rise"\] > \* \{ block-size: calc\(100% \* \(1 \+ var\(--elea-camera-rise, \.12\)\)\)/);
  assert.match(css, /@keyframes elea-camera-rise \{ from \{ translate: 0 calc\(-100% \* var\(--elea-camera-rise, \.12\) \/ \(1 \+ var\(--elea-camera-rise, \.12\)\) \* var\(--elea-motion, 0\)\); \} \}/);
  assert.match(css, /:is\([^)]*\[data-elea-camera="rise"\][^)]*\)[^{]*\{ overflow: clip; \}/);
});
test("a stage leaves the travelling axis of a pan, a drift or a rise to the camera", () => {
  const layout = readFileSync(new URL("../../src/css/layout.css", import.meta.url), "utf8");
  assert.match(layout, /\[data-elea-stage\]:not\(\[data-elea-camera="pan"\], \[data-elea-camera="drift"\]\) > :is\(img, video, canvas\) \{ inline-size: 100%; \}/);
  assert.match(layout, /\[data-elea-stage\]:not\(\[data-elea-camera="rise"\]\) > :is\(img, video, canvas\) \{ block-size: 100%; \}/);
  assert.doesNotMatch(layout, /\[data-elea-stage\] > :is\(img, video, canvas\) \{[^}]*(inline|block)-size/);
});
