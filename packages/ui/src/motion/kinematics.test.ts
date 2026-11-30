import assert from "node:assert/strict";
import { test } from "node:test";
import { cubicBezier, derivatives, profileOf, settlingTime, springAt, springCurve, springProfile, toLinear } from "./kinematics.js";

const close = (actual: number, expected: number, tolerance = 1e-3) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);

const standard = cubicBezier(0.2, 0, 0, 1);
const exit = cubicBezier(0.4, 0, 1, 1);
const spring = cubicBezier(0.34, 1.2, 0.64, 1);

test("a cubic Bézier curve starts at 0, ends at 1 and is the identity when its handles are on the diagonal", () => {
  assert.equal(standard(0), 0);
  assert.equal(standard(1), 1);
  const linear = cubicBezier(1 / 3, 1 / 3, 2 / 3, 2 / 3);
  for (const progress of [0.1, 0.5, 0.9]) close(linear(progress), progress, 1e-6);
  assert.throws(() => cubicBezier(1.2, 0, 0, 1), RangeError);
});

test("the ELEA standard curve rests at both ends and never goes back, the exit curve arrives at speed", () => {
  const standardProfile = profileOf(standard);
  assert.equal(standardProfile.monotonic, true);
  assert.equal(standardProfile.restsAtBothEnds, true);
  assert.equal(standardProfile.overshoot, 0);
  const exitProfile = profileOf(exit);
  assert.equal(exitProfile.restsAtBothEnds, false);
  close(exitProfile.endVelocity, 1.67, 0.05);
});

test("the ELEA spring curve overshoots by about 1.2 percent and starts at three and a half mean speeds", () => {
  const profile = profileOf(spring);
  close(profile.overshoot, 0.0125, 0.002);
  assert.equal(profile.monotonic, false);
  close(profile.startVelocity, 1.2 / 0.34, 0.1);
});

test("the derivatives of x² are 2x and 2", () => {
  const { velocity, acceleration } = derivatives(progress => progress * progress, 0.5);
  close(velocity, 1, 1e-6);
  close(acceleration, 2, 1e-3);
});

test("the overshoot of an underdamped spring at rest follows exp(-πζ/√(1-ζ²))", () => {
  const params = { stiffness: 170, damping: 14, mass: 1 };
  const { dampingRatio, overshoot } = springProfile(params);
  assert.ok(dampingRatio < 1);
  let peak = 0;
  for (let time = 0; time < 3; time += 0.0005) peak = Math.max(peak, springAt(params, 0, 1, time).position);
  close(peak - 1, overshoot, 1e-4);
});

test("a critically damped or overdamped spring never overshoots", () => {
  for (const damping of [2 * Math.sqrt(100), 40]) {
    const params = { stiffness: 100, damping, mass: 1 };
    for (let time = 0; time < 5; time += 0.01) assert.ok(springAt(params, 0, 1, time).position <= 1 + 1e-9);
    assert.equal(springProfile(params).overshoot, 0);
  }
});

test("a spring starts where it is told, with the velocity it is told, and the acceleration obeys the model", () => {
  for (const damping of [5, 20, 40]) {
    const params = { stiffness: 100, damping, mass: 1 };
    const start = springAt(params, 0.2, 1, 0, 3);
    close(start.position, 0.2, 1e-9);
    close(start.velocity, 3, 1e-9);
    close(start.acceleration, -100 * (0.2 - 1) - damping * 3, 1e-9);
    const later = springAt(params, 0.2, 1, 0.3, 3);
    const h = 1e-5;
    close((springAt(params, 0.2, 1, 0.3 + h, 3).position - springAt(params, 0.2, 1, 0.3 - h, 3).position) / (2 * h), later.velocity, 1e-4);
  }
});

test("retargeting a spring keeps its position and its velocity", () => {
  const params = { stiffness: 120, damping: 12, mass: 1 };
  const moving = springAt(params, 0, 1, 0.25);
  const retargeted = springAt(params, moving.position, 0, 0, moving.velocity);
  close(retargeted.position, moving.position, 1e-12);
  close(retargeted.velocity, moving.velocity, 1e-12);
  assert.ok(retargeted.acceleration !== moving.acceleration, "the acceleration changes with the destination");
});

test("a spring settles, and a spring without damping does not", () => {
  const time = settlingTime({ stiffness: 100, damping: 10, mass: 1 });
  assert.ok(time !== null && time > 0.5 && time < 2);
  assert.equal(settlingTime({ stiffness: 100, damping: 0, mass: 1 }), null);
  assert.throws(() => springProfile({ stiffness: 0, damping: 1, mass: 1 }), RangeError);
});

test("a spring curve spans progress 0 to 1 and ends within the tolerance", () => {
  const curve = springCurve({ stiffness: 100, damping: 10, mass: 1 });
  close(curve(0), 0, 1e-9);
  close(curve(1), 1, 0.011);
});

test("a linear() easing has the requested points, starts at 0 and ends at 1", () => {
  const css = toLinear(spring, 8);
  const values = css.slice("linear(".length, -1).split(", ").map(Number);
  assert.equal(values.length, 8);
  assert.equal(values[0], 0);
  assert.equal(values.at(-1), 1);
  assert.ok(Math.max(...values) > 1);
  assert.throws(() => toLinear(spring, 1), RangeError);
});
