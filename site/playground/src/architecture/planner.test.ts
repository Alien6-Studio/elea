import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileSpatial } from "@alien6-studio/elea-ui/spatial";
import { families, settings, variant } from "./briefs.js";
import { methods, runCorpus, wrap } from "./corpus.js";
import { assess, dominates, select, solve, type Candidate } from "./planner.js";

const hours = families[0]!;

test("each named plan begins fitting exactly at its derived bound and preserves every role in order", () => {
  for (const f of families) for (const setting of settings) for (const plan of f.plans) {
    const brief = variant(f, setting);
    const { threshold } = assess(brief, plan, 800);
    for (const delta of [-.01, 0, .01]) {
      const reading = assess(brief, plan, threshold + delta);
      assert.equal(reading.conflicts.length === 0, delta >= 0);
      assert.deepEqual(Object.keys(reading.boxes), brief.regions.map(r => r.id));
      for (const [i, a] of Object.values(reading.boxes).entries()) {
        for (const b of Object.values(reading.boxes).slice(i + 1)) {
          assert.ok(a.y + a.height <= b.y || (a.y === b.y && a.x + a.width <= b.x + 1e-8));
        }
      }
    }
  }
});

test("a long day label explains the deficit and each constraint has a different boundary", () => {
  const brief = variant(hours, "Long label");
  const equal = assess(brief, hours.plans[1]!, 320);
  assert.deepEqual(equal.conflicts, [{ region: "day", required: 224, available: 154 }]);
  assert.equal(equal.threshold, 460);
  assert.equal(solve(brief, hours.plans, 223).frontier.length, 0);
  assert.equal(wrap(brief, 355).boxes.hours!.y, 44);
  assert.equal(wrap(brief, 356).boxes.hours!.y, 0);
  assert.equal(wrap(hours.brief, 228).boxes.hours!.y, 0);
  assert.throws(() => assess(brief, { ...hours.plans[0]!, spans: [1] }, 800), /span per region/);
  assert.throws(() => assess({ ...brief, proximityPairs: [["day", "missing"]] }, hours.plans[0]!, 800), /Invalid/);
});

test("equal, dominated and incomparable vectors have distinct outcomes", () => {
  const stack = hours.plans[0]!;
  const a = assess(hours.brief, stack, 640);
  const b: Candidate = { ...a, losses: { ...a.losses, measure: a.losses.measure + 1 } };
  const c: Candidate = { ...b, losses: { ...b.losses, height: b.losses.height - 1 } };
  assert.ok(dominates(a, b));
  assert.ok(!dominates(a, a) && !dominates(a, c) && !dominates(c, a));
  assert.equal(select([a, c], "height"), c);
  assert.equal(select([a, c], "measure"), a);
  assert.equal(solve(hours.brief, [stack, { ...stack, name: "Equal" }], 640).frontier.length, 2);
});

test("a chart comparison is a counterexample to wrapping always giving the shortest page", () => {
  const charts = families[2]!;
  const flow = wrap(charts.brief, 592).boxes;
  assert.notEqual(flow.first!.y, flow.second!.y);
  assert.equal(Math.max(...Object.values(flow).map(r => r.y + r.height)), 308);
  const winner = select(solve(charts.brief, charts.plans, 592).frontier)!;
  assert.equal(winner.losses.height, 280);
  assert.equal(winner.boxes.first!.y, winner.boxes.second!.y);
});

test("the published evidence uses the same feasible frames for every height comparison", () => {
  const { summary } = runCorpus();
  const study = readFileSync(new URL("../../../docs/research/computational-architecture.md", import.meta.url), "utf8");
  for (const method of methods) {
    const s = summary[method], number = (n: number) => n.toLocaleString("en-US");
    const cells = [method, number(s.frames - s.failed), s.avoidable, s.peakDeficit.toFixed(1), (s.height / s.common).toFixed(1),
      number(s.changes) + " / " + number(s.validSteps)];
    assert.ok(study.includes("| " + cells.join(" | ") + " |"), "Published figures for " + method);
    assert.equal(s.frames, 1170);
    assert.equal(s.common, 749);
    assert.equal(s.failed - s.avoidable, s.frames - s.possible);
  }
  assert.equal(summary["Per-brief rules"].height, summary["Finite search"].height);
  assert.ok(summary["Intrinsic wrap"].height < summary["Finite search"].height);
  assert.ok(summary["Intrinsic wrap"].chartsTogether < summary["Finite search"].chartsTogether);
});

test("version 1 preserves the R05.1 regional bounds in all nine reference briefs", () => {
  for (const family of families) for (const setting of settings) {
    const brief = variant(family, setting);
    const compiled = compileSpatial({
      version: 1, id: "reference", unit: "px", gap: brief.gap, relations: [],
      regions: brief.regions.map(r => ({ id: r.id, minInline: r.minWidth, minBlock: r.height })),
      alternatives: family.plans.map((p, i) => ({ id: "plan-" + i, tracks: p.tracks, spans: p.spans })),
    });
    for (const [i, plan] of family.plans.entries()) {
      const bound = assess(brief, plan, 1024).threshold;
      for (const width of [bound - .01, bound, bound + .01]) {
        const candidate = compiled.solve(width).candidates[i]!;
        assert.equal(candidate.minimum, bound);
        assert.equal(candidate.conflicts.length === 0, width >= bound);
      }
    }
  }
});
