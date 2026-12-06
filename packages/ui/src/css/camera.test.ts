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
  for (const name of ["push", "track", "exit"]) assert.ok(scrolled.includes(`elea-camera-${name}`), name);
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
