import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../src/css/footer.css", import.meta.url), "utf8");

test("the last row of a footer keeps the main row's distance from the bottom of the page", () => {
  assert.match(css, /\.elea-footer__main\s*\{\s*padding-block:\s*var\(--elea-space-8\)/);
  assert.match(css, /\.elea-footer > :last-child\s*\{\s*padding-block-end:\s*var\(--elea-space-8\)/);
});
