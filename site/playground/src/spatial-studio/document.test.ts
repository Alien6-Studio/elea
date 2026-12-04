import assert from "node:assert/strict";
import { test } from "node:test";
import {
  emptyWorkspace, families, makeStudyWorkspace, makeWorkspace, readWorkspace, studyCases, withVolume,
} from "./document.js";

test("saved workspaces round-trip with their active region, layers and notes", () => {
  const sheets = [emptyWorkspace(), ...families.map(family => makeWorkspace(family)),
    ...studyCases.map(plate => makeStudyWorkspace(plate))];
  for (const sheet of sheets) {
    sheet.activeRegion = sheet.notes[1]!.id;
    sheet.layers = ["Grid", "Relations"];
    sheet.notes[0]!.text = "My field note";
    const saved = JSON.parse(JSON.stringify(sheet));
    assert.deepEqual(readWorkspace(saved), sheet);
    saved.layers.push("Grid");
    assert.deepEqual(readWorkspace(saved).layers, sheet.layers);
  }
});

test("import rejects unknown sheets, missing regions and malformed notes", () => {
  const sheet = emptyWorkspace();
  for (const family of [undefined, "unknown", "toString"]) {
    assert.throws(() => readWorkspace({ ...sheet, family }), /workspace settings/);
  }
  assert.throws(() => readWorkspace({ ...sheet, activeRegion: "missing" }), /Select a region/);
  assert.throws(() => readWorkspace({ ...sheet, notes: [] }), /one note per region/);
  for (const note of [null, { ...sheet.notes[0], id: "missing" }, { ...sheet.notes[0], preferredInline: -1 }]) {
    assert.throws(() => readWorkspace({ ...sheet, notes: [note, sheet.notes[1]] }), /region names/);
  }
});

test("changing study volume updates defaults while retaining edited text and dimensions", () => {
  const sheet = makeStudyWorkspace("hours", "concise");
  const expanded = withVolume(sheet, "extended");
  assert.deepEqual(withVolume(expanded, "concise"), sheet);
  assert.ok(expanded.model.regions[0]!.minInline > sheet.model.regions[0]!.minInline);
  assert.notEqual(expanded.notes[0]!.text, sheet.notes[0]!.text);
  const edited = { ...sheet, notes: sheet.notes.map(note => ({ ...note, text: "Custom" })),
    model: { ...sheet.model, regions: sheet.model.regions.map(region => ({ ...region, minInline: 333 })) } };
  const changed = withVolume(edited, "extended");
  assert.deepEqual(changed.notes, edited.notes);
  assert.deepEqual(changed.model, edited.model);
});
