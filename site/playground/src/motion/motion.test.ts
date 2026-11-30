import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { eleaEasings, launchVelocity, retarget, stateAt, velocityJump, type Model } from "./index.js";

const curve: Model = { kind: "curve", bezier: eleaEasings.standard, duration: 0.5 };
const spring: Model = { kind: "spring", stiffness: 144, dampingRatio: 0.6 };

test("the easings are those of the theme", () => {
  const tokens = JSON.parse(readFileSync(new URL("../../../../packages/tokens/tokens/elea.tokens.json", import.meta.url), "utf8"));
  for (const [name, value] of Object.entries(eleaEasings)) assert.deepEqual(value, tokens.motion.easing[name].$value, name);
});

test("a thing starts at rest and arrives at the destination", () => {
  for (const model of [curve, spring]) {
    const segments = retarget(model, [], 0, 1);
    assert.equal(stateAt(model, segments, 0).position, 0);
    assert.ok(Math.abs(stateAt(model, segments, 10).position - 1) < 1e-6);
  }
});

test("a spring keeps its speed when the destination changes, a curve restarts from rest", () => {
  const time = 0.15;
  for (const [model, jumps] of [[spring, false], [curve, true]] as const) {
    const first = retarget(model, [], 0, 1);
    const before = stateAt(model, first, time);
    const segments = retarget(model, first, time, 0);
    assert.ok(Math.abs(stateAt(model, segments, time).position - before.position) < 1e-9);
    assert.ok(before.velocity > 0.5);
    const jump = velocityJump(model, segments);
    assert.ok(jump !== null);
    if (jumps) assert.ok(jump > 0.5, `curve jump ${jump}`); else assert.ok(jump < 1e-9, `spring jump ${jump}`);
  }
});

test("the launch speed of a curve is its initial slope over the duration", () => {
  assert.equal(launchVelocity({ ...curve, bezier: [0.25, 0.5, 0.5, 1] }, { time: 0, from: 0, to: 1, velocity: 0 }), 2 / 0.5);
});

test("going back in time keeps only the movements that had started", () => {
  const segments = retarget(spring, retarget(spring, [], 0, 1), 0.4, 0);
  assert.equal(retarget(spring, segments, 0.1, 0.5).length, 2);
});
