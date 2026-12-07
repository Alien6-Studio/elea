import assert from "node:assert/strict";
import { test } from "node:test";
import { collectVocabulary, extendVocabulary, knowsClass, knowsProperty, knowsValue } from "./vocabulary.js";
import { vocabulary } from "./test/vocabulary.js";

test("stylesheets close attribute values, scripts and open rules leave them open", () => {
  assert.deepEqual(vocabulary.attributes["elea-ground"], ["ink", "paper"]);
  assert.deepEqual(vocabulary.attributes["elea-tone"], ["quiet"]);
  for (const open of ["elea-stage", "elea-reveal", "elea-size", "elea-state", "elea-ready", "elea-key", "elea-index"]) assert.equal(vocabulary.attributes[open], null, open);
});

test("classes, BEM elements and run-time prefixes are known; package names are not classes", () => {
  assert.ok(knowsClass(vocabulary, "elea-grid"));
  assert.ok(knowsClass(vocabulary, "elea-card__title"));
  assert.ok(knowsClass(vocabulary, "elea-col-7"));
  assert.ok(!knowsClass(vocabulary, "elea-ui"));
  assert.ok(!knowsClass(vocabulary, "elea-made-up"));
});

test("properties and property prefixes are known", () => {
  assert.ok(knowsProperty(vocabulary, "elea-color-text"));
  assert.ok(knowsProperty(vocabulary, "elea-span-3"));
  assert.ok(knowsProperty(vocabulary, "elea-space-4"));
  assert.ok(!knowsProperty(vocabulary, "elea-colour"));
});

test("values are checked word by word, open and empty values pass", () => {
  assert.ok(knowsValue(vocabulary, "elea-ground", "ink"));
  assert.ok(!knowsValue(vocabulary, "elea-ground", "chalk"));
  assert.ok(knowsValue(vocabulary, "elea-tone", " "));
  assert.ok(knowsValue(vocabulary, "elea-reveal", "fade"));
});

test("a theme extends the vocabulary, and a value it opens stays open", () => {
  const theme = collectVocabulary([{ path: "direction.css", text: `.elea-dp-hero {} [data-elea-ground="chalk"] {} [data-elea-tone^="x"] {} [data-elea-mood="dark"] {}` }]);
  const both = extendVocabulary(vocabulary, theme);
  assert.ok(knowsClass(both, "elea-dp-hero"));
  assert.deepEqual(both.attributes["elea-ground"], ["chalk", "ink", "paper"]);
  assert.equal(both.attributes["elea-tone"], null);
  assert.deepEqual(both.attributes["elea-mood"], ["dark"]);
});

test("a script names classes, and the classes it completes at run time are prefixes", () => {
  const read = collectVocabulary([{ path: "a.js", text: "const a = \"elea-card\", b = `elea-col-${n}`, c = \"elea-tab-\";" }]);
  assert.deepEqual(read.classes, ["elea-card"]);
  assert.deepEqual(read.classPrefixes, ["elea-col-", "elea-tab-"]);
});
