import assert from "node:assert/strict";
import { test } from "node:test";
import { getComposition } from "@alien6-studio/elea-tokens/fields/collection";
import { editionIds } from "./editions.js";
import {
  basePlane,
  editionPreset,
  effectiveField,
  finishPlane,
  namedField,
  newWorkspace,
  readWorkspace,
  surfaceTokens,
} from "./workspace.js";

test("each edition restores by value with its own print, material parameters and field extension", () => {
  for (const id of editionIds) {
    const w = newWorkspace(id),
      restored = readWorkspace(JSON.parse(JSON.stringify(w)));
    const a = restored.slots[0],
      b = w.slots[0];
    assert.deepEqual(restored, w);
    assert.deepEqual(finishPlane(basePlane(effectiveField(a)), a), finishPlane(basePlane(effectiveField(b)), b));
    assert.deepEqual(surfaceTokens(a).field.$extensions, surfaceTokens(b).field.$extensions);
    a.surface.light.direction = 0;
    assert.notEqual(a.surface.light.direction, b.surface.light.direction);
  }
});
test("unsupported versions, selections, dimensions, stops and photographic operations are rejected", () => {
  const w = newWorkspace(null),
    a = w.slots[0];
  const pair = (patch: object) => ({ ...w, slots: [{ ...a, ...patch }, w.slots[1]] });
  for (const candidate of [
    null,
    { ...w, version: 0 },
    { ...w, compare: "on" },
    { ...w, active: 3 },
    { ...w, slots: [] },
    pair({ edition: "bogus" }),
    pair({ variant: "other" }),
    pair({ surface: {} }),
    pair({ print: { id: "bad", recipe: {} } }),
    pair({ print: { ...a.print, recipe: { version: 2 } } }),
    pair({ field: { id: "unlisted", recipe: { ground: "#dddddd", layers: [] } } }),
    pair({ field: { ...a.field, recipe: { ground: "#dddddd", layers: new Array(17).fill({}) } } }),
    pair({ field: { ...a.field, recipe: { layers: [{ kind: "linear", stops: [] }] } } }),
  ])
    assert.throws(() => readWorkspace(candidate));
});
test("disabling a composition exports the actual neutral ground and keeps the selected recipes available", () => {
  const disabled = { ...editionPreset("axis"), enabled: false };
  const tokens = surfaceTokens(disabled);
  assert.equal(tokens.$extensions["com.alien6.elea.surface"].material, "neutral");
  assert.deepEqual(effectiveField(disabled), { ground: "#a6acaf", layers: [] });
  assert.equal(disabled.surface.material, "alloy");
  assert.notEqual(disabled.print, null);
});

test("version 1 imports preserve pixels and allow replacing the gradient independently", () => {
  const workspace = newWorkspace("register");
  const source = workspace.slots[0];
  const old = { ...source, field: { id: "pressure-bell", recipe: getComposition("pressure-bell")!.field } };
  const migrated = readWorkspace({ ...workspace, version: 1, slots: [old, old] });
  const a = migrated.slots[0];
  assert.equal(migrated.version, 3);
  assert.deepEqual(effectiveField(a), old.field.recipe);
  assert.deepEqual(a.field!.recipe, getComposition("pressure-bell")!.gradient);
  const b = { ...a, field: namedField("pumice") };
  assert.deepEqual(effectiveField(b).mosaic, old.field.recipe.mosaic);
  assert.deepEqual(effectiveField(b).material, old.field.recipe.material);
  assert.deepEqual(effectiveField({ ...b, pattern: "none" }), getComposition("pumice")!.gradient);
  assert.deepEqual(readWorkspace(JSON.parse(JSON.stringify(migrated))), migrated);
});

test("old named screens replay the original cut and recorded scale; new pairs start at 32", () => {
  const fresh = newWorkspace("axis");
  assert.equal(fresh.slots[0].surface.scale, 32);
  const saved = { ...fresh.slots[0], pattern: "numerals", surface: { ...fresh.slots[0].surface, scale: 4 } };
  const reopened = readWorkspace({ ...fresh, version: 2, slots: [saved, saved] }).slots[0];
  assert.equal(reopened.surface.scale, 4);
  assert.equal(effectiveField(reopened).material?.drawing, 1);
  assert.equal(effectiveField({ ...fresh.slots[0], pattern: "numerals" }).material?.drawing, 2);
});
