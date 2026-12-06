import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../src/css/texture.css", import.meta.url), "utf8");

test("a texture is a layer the reader never acts on, under the contents unless asked", () => {
  assert.match(css, /\[data-elea-texture\]::before\s*\{[^}]*position:\s*absolute;[^}]*z-index:\s*var\(--elea-texture-layer, -1\);[^}]*pointer-events:\s*none/);
  assert.match(css, /\[data-elea-texture\]\s*\{[^}]*isolation:\s*isolate/);
});
test("each texture is drawn from the current colour, with no image", () => {
  for (const name of ["grain", "halftone", "scanlines", "woven", "diamonds", "strata"]) assert.match(css, new RegExp(`\\[data-elea-texture="${name}"\\]::before\\s*\\{[^}]*gradient\\(`), name);
  assert.doesNotMatch(css, /url\(/);
  assert.match(css, /var\(--elea-texture-color, currentColor\)/);
});
test("a texture leaves ::after to an atmosphere on the same element", () => {
  assert.doesNotMatch(css, /data-elea-texture[^{]*::after/);
});
