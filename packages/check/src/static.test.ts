import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCss, checkHtml, linkedSheets, tags } from "./static.js";
import { vocabulary } from "./test/vocabulary.js";

const rules = (findings: { rule: string }[]) => findings.map((f) => f.rule);

test("a page sheet keeps layout, type and depth to ELEA", () => {
  const css = `.hero { grid-column: 1 / 7; z-index: 2; font-size: 4rem; position: absolute; margin-top: -2rem }
.copy { margin: 0 auto; position: relative; padding: var(--elea-space-4) }`;
  const findings = checkCss(css, "page.css", vocabulary);
  assert.deepEqual(rules(findings), Array(5).fill("style/reserved"));
  assert.ok(findings.every((f) => f.line === 1));
});

test("literal colours are found, tokens, trigonometry, names and comments are not", () => {
  const css = `/* red */ .a { color: #a8322a; background: rgb(0 0 0 / 50%); border-color: color-mix(in oklch, var(--elea-color-text), white) }
.b { rotate: calc(tan(1) * 1deg); font-family: "Snow White"; --x-red: 1; background: url(red.png) }
:root { --elea-color-text: #000 }`;
  const findings = checkCss(css, "page.css", vocabulary);
  assert.deepEqual(findings.map((f) => f.message.split(",")[0]), ["color uses #a8322a", "background uses rgb(0 0 0 / 50%)", "border-color uses white"]);
});

test("ELEA names in a sheet exist", () => {
  const css = `.elea-made-up [data-elea-ground="chalk"] [data-elea-nope] .elea-grid { color: var(--elea-colour); --elea-nope: 1 }
@media (width > 40rem) { .x { gap: 1rem } }`;
  assert.deepEqual(rules(checkCss(css, "page.css", vocabulary)), ["vocabulary/class", "vocabulary/value", "vocabulary/attribute", "vocabulary/property", "vocabulary/property"]);
  const quoted = `[data-elea-ground='paper'] [data-elea-ground=ink] [data-elea-ground = "chalk" ] [data-elea-ground~=slate] [data-elea-ground i] [data-elea-groundx] { gap: 0 }`;
  assert.deepEqual(checkCss(quoted, "page.css", vocabulary).map((f) => f.message), ['data-elea-ground="chalk" is not a value ELEA styles', 'data-elea-ground="slate" is not a value ELEA styles', "data-elea-groundx is not an ELEA attribute"]);
});

test("a sheet with no rule to close, or a run of words with no value, is read in one pass", () => {
  const long = "a".repeat(200_000);
  const started = performance.now();
  assert.deepEqual(checkCss(`${long} { ${long}`, "page.css", vocabulary), []);
  assert.deepEqual(checkCss(`.x { ${long} }`, "page.css", vocabulary), []);
  assert.deepEqual(checkCss(`[data-elea-ground=${" ".repeat(50_000)}x { gap: 0 }`, "page.css", vocabulary), []);
  assert.ok(performance.now() - started < 1000);
});

test("too many rules is composing what ELEA composes", () => {
  const css = Array.from({ length: 4 }, (_, i) => `.r${i} { padding: 0 }`).join("\n");
  assert.deepEqual(rules(checkCss(css, "page.css", vocabulary, { maxRules: 3 })), ["style/rules"]);
  assert.deepEqual(checkCss(css, "page.css", vocabulary, { maxRules: 4 }), []);
  assert.deepEqual(checkCss(`@font-face { font-family: x }\n${css}`, "page.css", vocabulary, { maxRules: 4 }), []);
});

test("a page uses known attributes, values and classes, and inline styles carry custom properties only", () => {
  const html = `<!doctype html><!-- <div data-elea-nope> -->
<main class="elea-grid elea-made-up page" data-elea-ground="chalk" data-elea-nope data-elea-stage="4/5">
<div style="--elea-span-2: 1; --hue: 3; grid-area: a; color: red" data-elea-reveal='fade' class=elea-card__title></div>
<script>const s = "<div data-elea-nope>";</script>
<style>.x { z-index: 3 }</style>
</main>`;
  const findings = checkHtml(html, "index.html", vocabulary);
  assert.deepEqual(rules(findings), ["vocabulary/class", "vocabulary/value", "vocabulary/attribute", "style/inline", "style/inline", "style/reserved"]);
  assert.deepEqual(findings.map((f) => f.line), [2, 2, 2, 3, 3, 5]);
  assert.match(findings[1]!.message, /\(ink, paper\)$/);
});

test("tags survive unclosed markup, and linked sheets are read from link elements", () => {
  assert.deepEqual(tags("<p a=1 <b>").map((t) => t.name), ["p"]);
  assert.deepEqual(tags("<!-- open").length, 0);
  assert.deepEqual(tags("<script>never closed").map((t) => t.name), ["script", "/script"]);
  const html = `<link rel="stylesheet" href="a.css"><link rel="preload" href="b.css"><link rel="alternate stylesheet" href="c.css"><link rel=stylesheet>`;
  assert.deepEqual(linkedSheets(html), ["a.css", "c.css"]);
});
