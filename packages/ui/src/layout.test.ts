import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(new URL("./css/layout.css", import.meta.url), "utf8");
const columns = [...css.matchAll(/\.elea-grid \{[^}]*grid-template-columns: repeat\((\d+), minmax\(0, 1fr\)\)/g)].map(match => Number(match[1]));

test("the ruling has four, eight and twelve equal columns and a nested grid takes its lines", () => {
  assert.deepEqual(columns, [4, 8, 12]);
  assert.deepEqual([...css.matchAll(/@media \(min-width: (\d+rem)\)/g)].map(match => match[1]), ["48rem", "72rem"]);
  assert.match(css, /\.elea-grid > \.elea-grid \{ grid-template-columns: subgrid; \}/);
});

test("a block takes the whole line by default, and each ruling offers every span and start it has columns for", () => {
  assert.match(css, /:where\(\.elea-grid > \*\) \{ grid-column: 1 \/ -1;/);
  // Only the base and the min-width blocks are rulings; a narrow block adapts other primitives
  css.split("@media").filter(block => !block.startsWith(" (max-width")).forEach((block, index) => {
    const count = columns[index]!;
    const tier = ["", "md-", "lg-"][index]!;
    const numbers = Array.from({ length: count }, (_, column) => column + 1);
    const spans = [...block.matchAll(/\.elea-col-([a-z]+-)?(\d+) \{ grid-column: auto \/ span (\d+); \}/g)];
    const starts = [...block.matchAll(/\.elea-start-([a-z]+-)?(\d+) \{ grid-column-start: (\d+); \}/g)];
    for (const rules of [spans, starts]) {
      assert.ok(rules.every(rule => (rule[1] ?? "") === tier && rule[2] === rule[3]), `${count} columns`);
      assert.deepEqual(rules.map(rule => Number(rule[2])), numbers, `${count} columns`);
    }
    // A start stated with a span at the same width wins: it comes after
    assert.ok(block.indexOf(`.elea-start-${tier}1 `) > block.indexOf(`.elea-col-${tier}${count} `), `${count} columns`);
  });
});

test("the frame and the gutter are stated once, where a host or another sheet reads them", () => {
  const root = /:root \{([^}]*)\}/.exec(css)![1]!;
  for (const name of ["width", "margin", "gutter"]) {
    assert.ok(root.includes(`--elea-layout-${name}: `), name);
    assert.ok(css.includes(`var(--elea-layout-${name})`), name);
  }
});

test("a rail states the measure it needs, and two columns hold it in the default frame", () => {
  assert.match(css, /@property --elea-layout-measure \{ syntax: "<length>"; inherits: false; initial-value: 0px; \}/);
  assert.match(css, /\.elea-grid__rail \{ --elea-layout-measure: 9rem; \}/);
  // Where each ruling begins its columns are narrowest: margins of 4.4vi and gutters of 2.4vi
  const rail = (viewport: number, count: number) => {
    const [frame, gutter] = [viewport - 2 * 0.044 * viewport, 0.024 * viewport];
    return (2 * (frame - (count - 1) * gutter)) / count + gutter;
  };
  assert.ok(rail(48, 8) >= 9);
  assert.ok(rail(72, 12) >= 9);
});

test("frame width can be inherited or reset to the locally configured content measure", () => {
  assert.match(css, /\[data-elea-width="full"\] \{ --elea-frame-size: 100%;/);
  assert.match(css, /\[data-elea-width="content"\] \{ --elea-frame-size: initial;/);
  assert.match(css, /inline-size: var\(--elea-frame-size, min\(var\(--elea-layout-width\)/);
});

test("the inset keeps copy off the edge of its block: 16px on a phone, up to 32px wide", () => {
  assert.match(css, /--elea-inset: clamp\(var\(--elea-space-4\), 1\.8vi, var\(--elea-space-8\)\);/);
});

test("every spacing token a sheet reads is one the scale defines", async () => {
  const { readdirSync } = await import("node:fs");
  const tokens = readFileSync(new URL("../../tokens/dist/elea.css", import.meta.url), "utf8");
  const defined = new Set([...tokens.matchAll(/(--elea-space-\d+):/g)].map(match => match[1]));
  const dir = new URL("./css/", import.meta.url);
  const used = readdirSync(dir).filter(name => name.endsWith(".css"))
    .flatMap(name => [...readFileSync(new URL(name, dir), "utf8").matchAll(/var\((--elea-space-\d+)/g)].map(match => `${name}: ${match[1]}`));
  assert.deepEqual(used.filter(entry => !defined.has(entry.split(": ")[1])), []);
});
