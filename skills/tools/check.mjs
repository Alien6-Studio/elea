#!/usr/bin/env node
// Checks every direction against ELEA itself: ELEA must build each theme and accept each recipe,
// the text pairs it produces must reach the direction's contrast, and each skill must point to its direction.
// Usage: node tools/check.mjs [id ...]   exit 1 on any failure.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { directions, loadElea, recipe, themes } from "./lib.mjs";

const E = await loadElea();

const KINDS = ["photographic", "graphic"];
const STAGE = /^\d+(\.\d+)?:\d+(\.\d+)?$/;
let failures = 0;

for (const { id, dir, direction: d } of directions(process.argv.slice(2))) {
  const fail = (msg) => { failures++; console.log(`${id}: ${msg}`); };
  const pairs = [];

  if (d.id !== id) fail(`id "${d.id}" differs from its folder`);
  if (!KINDS.includes(d.kind)) fail(`kind must be one of ${KINDS.join(", ")}`);
  for (const key of ["operation", "credit"]) if (typeof d[key] !== "string" || !d[key]) fail(`${key} is required`);
  if (!Array.isArray(d.chapters) || !d.chapters.length) fail("at least one chapter is required");

  const skill = join(dir, "SKILL.md");
  if (!existsSync(skill)) fail("SKILL.md missing");
  else {
    const text = readFileSync(skill, "utf8");
    if (!new RegExp(`^name: ${id}$`, "m").test(text)) fail("SKILL.md front matter name differs from the folder");
    if (!text.includes("direction.json")) fail("SKILL.md does not point to direction.json");
  }

  for (const [name, ops] of Object.entries(d.recipes ?? {}))
    try { E.parseRecipe(recipe(ops)); } catch { fail(`recipe ${name}: ELEA rejects it`); }

  const ids = new Set();
  for (const c of d.chapters ?? []) {
    if (ids.has(c.id)) fail(`chapter ${c.id} is declared twice`);
    ids.add(c.id);
    if (c.recipe !== null && !d.recipes?.[c.recipe]) fail(`chapter ${c.id}: unknown recipe ${c.recipe}`);
    if (!STAGE.test(c.stage ?? "")) fail(`chapter ${c.id}: stage must read "w:h"`);
  }
  if (d.kind === "photographic" && !d.chapters?.every((c) => c.recipe)) fail("a photographic direction grades every chapter");

  for (const t of themes(d, E)) {
    let built;
    try { built = E.makeBrandTheme(t.input, t.name); } catch (e) { fail(`${t.name}: ELEA rejects the theme (${e.message})`); continue; }
    const value = (name) => built.css.match(new RegExp(`--elea-brand-${d.appearance}-color-${name}: [^;]*?(#[0-9a-f]{6})`))?.[1];
    const surface = value("surface-default");
    for (const text of ["text-default", "text-muted"]) pairs.push([t.name, text, value(text), surface, d.measures.contrastText]);
    for (const role of ["primary", "secondary"]) {
      const r = built.roles?.[role]?.[d.appearance];
      if (!r) continue;
      pairs.push([t.name, `${role} fill`, r.text, r.fill, d.measures.contrastText]);
      pairs.push([t.name, `${role} container`, r.onContainer, r.container, d.measures.contrastText]);
    }
  }
  for (const [theme, label, fg, bg, min] of pairs) {
    if (!fg || !bg) { fail(`${theme} ${label}: colour not found in the theme`); continue; }
    const ratio = E.contrast(fg, bg);
    if (ratio < min) fail(`${theme} ${label}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1, below ${min}:1`);
  }

  console.log(`${id}: ${d.chapters?.length ?? 0} chapter(s), ${Object.keys(d.recipes ?? {}).length} recipe(s), ${pairs.length} contrast pair(s), missing in ELEA: ${d.missing?.length ?? 0}`);
}
console.log(failures ? `FAIL ${failures}` : "OK");
process.exit(failures ? 1 : 0);
