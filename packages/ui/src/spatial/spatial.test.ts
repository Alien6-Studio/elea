import assert from "node:assert/strict";
import { test } from "node:test";
import { compileSpatial, minimumFrame, parseSpatialModel, type SpatialModel } from "./index.js";
import { defineExperiment, resolveExperiment, readExperiment } from "../experiments/core.js";
import { createCodeSignalResolver } from "../experiments/code-signal.js";

const model: SpatialModel = {
  version: 1, id: "sample", unit: "px", gap: 12,
  regions: [{ id: "day", minInline: 96, minBlock: 24 }, { id: "time", minInline: 120, minBlock: 32 }],
  relations: [], alternatives: [{ id: "pair", tracks: 2, spans: [1, 1] }, { id: "stack", tracks: 1, spans: [1, 1] }],
};

test("inferred alternatives round-trip through v1 and use container-relative thresholds", () => {
  const regions = ["one", "two", "three", "four"].map(id => ({ id, minInline: 9 }));
  const declaration = { version: 1, id: "tiles", unit: "rem", gap: { token: "space.4" }, regions };
  const tokens = [{ path: "space.4", type: "dimension", value: "1rem" }];
  const sheet = compileSpatial(declaration, tokens);
  assert.deepEqual(sheet.transitions.map(t => t.at), [9, 19, 39]);
  assert.deepEqual(sheet.model.alternatives.map(a => a.tracks), [4, 2, 1]);
  assert.equal(sheet.css, compileSpatial(JSON.parse(JSON.stringify(sheet.model))).css);
  assert.equal(sheet.css.match(/@container /g)?.length, 2);
  assert.equal(sheet.solve(8).selected, null);
  const single = compileSpatial({ ...declaration, regions: regions.slice(0, 1) }, tokens);
  assert.ok(!single.css.includes("@container"));
});

test("inference shares unequal widths, keeps bound regions together and explains impossible declarations", () => {
  const auto = { version: 1, id: "pair", unit: "px", gap: 12,
    regions: [{ id: "specimen", minInline: 300 }, { id: "note", minInline: 144 }] };
  const pair = compileSpatial(auto);
  assert.equal(pair.solve(455).selected!.boxes.note!.x, 0);
  assert.equal(pair.solve(456).selected!.boxes.note!.width, 144);
  assert.equal(pair.solve(456).selected!.boxes.specimen!.width, 300);
  const regions = Array.from({ length: 5 }, (_, i) => ({ id: "r" + i, minInline: 100 }));
  const relations = [{ kind: "same-row", from: "r2", to: "r3" }];
  const sheet = compileSpatial({ ...auto, regions, relations });
  assert.equal(sheet.solve(212).selected!.boxes.r2!.y, sheet.solve(212).selected!.boxes.r3!.y);
  assert.equal(sheet.solve(211).selected, null);
  const aligned = compileSpatial({ ...auto, regions: regions.slice(0, 4), relations: [{ kind: "aligned-start", from: "r1", to: "r3" }] });
  assert.equal(aligned.solve(212).selected!.boxes.r3!.x, 112);
  const impossible = compileSpatial({ ...auto, regions, relations: [...relations, { ...relations[0], kind: "aligned-start" }] });
  assert.ok(impossible.solve(10000).candidates.every(c => c.conflicts.some(v => v.constraint === "same-row" || v.constraint === "aligned-start")));
  const many = compileSpatial({ ...auto, regions: Array.from({ length: 32 }, (_, i) => ({ id: "tile-" + i, minInline: 1 + i })) });
  assert.ok(many.model.alternatives.length <= 12);
  assert.ok(many.solve(1e7).selected);
});

test("a transported model yields identical CSS and decisions, including an impossible frame", () => {
  const input = JSON.parse(JSON.stringify(model));
  const compiled = compileSpatial(input);
  const copy = compileSpatial(JSON.parse(JSON.stringify(compiled.model)));
  input.regions[1].minInline = 0;
  assert.equal(compiled.css, copy.css);
  assert.deepEqual(compiled.transitions, [{ at: 120, alternative: "stack" }, { at: 252, alternative: "pair" }]);
  for (const [width, chosen] of [[0, null], [119.99, null], [120, "stack"], [251.99, "stack"], [252, "pair"], [252.01, "pair"], [1e7, "pair"]] as const) {
    const result = compiled.solve(width);
    assert.deepEqual(result, copy.solve(width));
    assert.equal(result.selected?.id ?? null, chosen);
    assert.ok(result.admissible.every(c => c.checks.every(check => check.satisfied)));
  }
  assert.match(compiled.solve(220).candidates[0]!.conflicts[0]!.explanation, /time needs 120px; its span provides 104px/);
  assert.deepEqual(Object.keys(compiled.solve(252).selected!.boxes), ["day", "time"]);
  assert.deepEqual(compiled.solve(252).selected!.boxes.time, { x: 132, y: 0, width: 120, height: 32 });
});

test("incompatible structural relations have witnesses even in an arbitrarily wide frame", () => {
  const relations = (["aligned-start", "same-row"] as const).map(kind => ({ kind, from: "day", to: "time" }));
  const c = compileSpatial({ ...model, relations });
  assert.deepEqual(c.transitions, []);
  const r = c.solve(1e7);
  assert.equal(r.selected, null);
  assert.deepEqual(r.candidates.map(c => c.conflicts.map(v => v.constraint)), [["aligned-start"], ["same-row"]]);
  assert.match(r.candidates[1]!.conflicts[0]!.explanation, /row 1; time uses row 2/);
  assert.ok(!c.css.includes("@container"));
});

test("parse rejects malformed, unsafe and out-of-scope declarations", () => {
  for (const input of [null, [], { ...model, version: 2 }, { ...model, order: "visual" },
    { ...model, id: 'a"]{}' }, { ...model, unit: "vw" }, { ...model, gap: Infinity },
    { ...model, regions: [] }, { ...model, regions: [model.regions[0], model.regions[0]] },
    { ...model, regions: [{ id: "a", minInline: 65537, minBlock: 0 }] },
    { ...model, relations: [{ kind: "same-row", from: "day", to: "absent" }] },
    { ...model, relations: [{ kind: "unknown", from: "day", to: "time" }] },
    ...[{ tracks: 13, spans: [1, 1] }, { tracks: 2, spans: [2, 1] }, { tracks: 2, spans: [1] },
      { tracks: 2, spans: [1, 2] }, { tracks: 2, spans: [-1, 1] }].map(a => ({ ...model, alternatives: [{ id: "invalid", ...a }] })),
    { ...model, alternatives: [model.alternatives[0], model.alternatives[0]] }, { ...model, alternatives: null }]) {
    assert.throws(() => parseSpatialModel(input));
  }
  for (const args of [[-1, 1, 1, 0], [1, 0, 1, 0], [1, 3, 2, 0], [Infinity, 1, 1, 0]] as const) {
    assert.throws(() => minimumFrame(args[0], args[1], args[2], args[3]));
  }
  const c = compileSpatial(model);
  for (const width of [-1, NaN, Infinity, 1e7 + 1]) assert.throws(() => c.solve(width));
  assert.throws(() => parseSpatialModel({ id: "incomplete" }), /Missing model.version/);
});

test("token binding resolves authored dimensions before calculating CSS and thresholds", () => {
  const tokens = [{ path: "space.3", type: "dimension", value: "0.75rem" }];
  const declaration = { ...model, unit: "rem", gap: { token: "space.3" } };
  const compiled = compileSpatial(declaration, tokens);
  assert.equal(compiled.model.gap, 0.75);
  assert.equal(compiled.transitions.at(-1)!.at, 240.75);
  assert.equal(compileSpatial(JSON.parse(JSON.stringify(compiled.model))).css, compiled.css);
  for (const bad of [[], [...tokens, ...tokens], [{ ...tokens[0]!, type: "color" }],
    [{ ...tokens[0]!, value: "12px" }], [{ ...tokens[0]!, value: "var(--gap)" }]]) {
    assert.throws(() => compileSpatial(declaration, bad));
  }
});

test("priority removes shadowed rules and zero-length tracks still reserve their gutters", () => {
  const regions = model.regions.map(r => ({ ...r, minInline: 0, minBlock: 0 }));
  const c = compileSpatial({ ...model, regions });
  assert.deepEqual(c.transitions, [{ at: 0, alternative: "stack" }, { at: 12, alternative: "pair" }]);
  assert.equal(c.solve(11).candidates[0]!.conflicts[0]!.constraint, "gutters");
  assert.equal(c.solve(12).selected!.id, "pair");
  const priority = compileSpatial({ ...model, alternatives: [...model.alternatives].reverse() });
  assert.equal(priority.solve(400).admissible.length, 2);
  assert.deepEqual(priority.transitions, [{ at: 120, alternative: "stack" }]);
});

test("Code Signal snapshots select complete model values before CSS compilation", async () => {
  const experiment = defineExperiment({ key: "spatial-proof", revision: "v1", fallback: "roomy",
    variants: { roomy: model, compact: { ...model, id: "compact", gap: 4 } } });
  const provider = createCodeSignalResolver({ origin: "https://signal.example.test", apiKey: "fixture",
    request: async url => {
      assert.equal(String(url), "https://signal.example.test/sdk/v1.2/experiments/spatial-proof/variant?userId=synthetic");
      return Response.json({ variantKey: "compact" });
    } });
  const chosen = readExperiment(experiment, await resolveExperiment(experiment, "synthetic", provider));
  assert.equal(compileSpatial(chosen.value).transitions.at(-1)!.at, 244);
  assert.equal(chosen.experiment?.arm, "compact");
  const fallback = readExperiment(experiment);
  assert.equal(compileSpatial(fallback.value).transitions.at(-1)!.at, 252);
  assert.equal(fallback.experiment, null);
});
