import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import type { ObserveContextV1, ObserveTargetV1 } from "./contract.js";
import { createMotionLog, createMotionValidator, type MotionCatalogV1, type MotionEventV1, type MotionGrantV1 } from "./motion.js";
import { createMotionCollector } from "./motion-browser.js";

const context: ObserveContextV1 = { theme: null, appearance: null, density: null, experiment: null };
const target: ObserveTargetV1 = { surface: "demo", component: "accordion", slot: "panel", state: null, variant: null, role: "region" };
const catalog: MotionCatalogV1 = { revision: "r1", entries: [{ target, context, intents: ["open", "close"], properties: ["block-size", "opacity"] }] };
const grant = (phases: MotionGrantV1["phases"] = ["intent", "started", "completed", "interrupted", "cancelled"]): MotionGrantV1 => ({ purpose: "test", destination: "memory", phases });
const event = (phase: MotionEventV1["phase"], over: Partial<MotionEventV1["motion"]> = {}): MotionEventV1 => ({
  schemaVersion: 1, kind: "motion.phase", phase, target, context,
  motion: { source: "model", intent: "open", property: "block-size", plannedMs: 200, elapsedMs: phase === "intent" ? null : 0, ...over },
});

test("the validator keeps what the catalog declares and refuses the rest", () => {
  const validate = createMotionValidator(catalog);
  assert.ok(validate(event("started")));
  assert.ok(validate(event("intent", { plannedMs: null })));
  assert.equal(validate(event("intent", { elapsedMs: 0 })), null);
  assert.equal(validate(event("completed", { elapsedMs: null })), null);
  assert.equal(validate(event("completed", { elapsedMs: 60_001 })), null);
  assert.equal(validate(event("completed", { elapsedMs: 1.5 })), null);
  assert.equal(validate(event("started", { intent: "select" })), null);
  assert.equal(validate(event("started", { property: "color" })), null);
  assert.equal(validate(event("started", { source: "magic" as never })), null);
  assert.equal(validate({ ...event("started"), extra: 1 }), null);
  assert.throws(() => createMotionValidator({ ...catalog, entries: [catalog.entries[0]!, catalog.entries[0]!] }), /Duplicate/);
});

test("nothing is kept without a grant, and a grant selects the phases", () => {
  let time = 1000;
  const log = createMotionLog({ purpose: "test", catalog, now: () => time });
  assert.equal(log.record(event("started")), false);
  log.setGrant({ ...grant(["completed"]), purpose: "other" });
  assert.equal(log.active, false);
  log.setGrant(grant(["completed"]));
  time = 1250.4;
  assert.equal(log.record(event("started")), false);
  assert.equal(log.record(event("completed", { elapsedMs: 200 })), true);
  assert.deepEqual(log.snapshot().map(({ index, atMs }) => [index, atMs]), [[1, 250]]);
  log.setGrant(null);
  assert.deepEqual(log.snapshot(), []);
});

test("the log is bounded and keeps the latest records", () => {
  const log = createMotionLog({ purpose: "test", catalog, capacity: 2 });
  log.setGrant(grant());
  for (const phase of ["started", "completed", "started"] as const) log.record(event(phase, { elapsedMs: 0 }));
  assert.deepEqual(log.snapshot().map(({ index }) => index), [2, 3]);
  assert.throws(() => createMotionLog({ purpose: "test", catalog, capacity: 0 }), RangeError);
});

test("the DOM collector tells a completed, an interrupted and a cancelled transition apart", async () => {
  const { window } = new JSDOM("<div id=panel><p></p></div>");
  try {
    const panel = window.document.getElementById("panel")!;
    const inner = panel.firstElementChild!;
    const log = createMotionLog({
      purpose: "test", catalog,
      collectors: [createMotionCollector([{ element: panel, target: () => target, intent: "open" }], () => context)],
    });
    const fire = (type: string, from: Element, property: string, elapsedTime = 0) => {
      const e = new window.Event(type, { bubbles: true });
      Object.assign(e, { propertyName: property, elapsedTime });
      from.dispatchEvent(e);
    };
    fire("transitionstart", inner, "block-size");
    assert.equal(log.snapshot().length, 0, "inert until granted");

    log.setGrant(grant());
    fire("transitionrun", inner, "block-size");
    fire("transitionstart", inner, "block-size");
    fire("transitionend", inner, "block-size", 0.2);
    // A retarget: the browser cancels the running transition, then runs the new one.
    fire("transitionrun", inner, "block-size");
    fire("transitionstart", inner, "block-size");
    fire("transitioncancel", inner, "block-size", 0.08);
    fire("transitionrun", inner, "block-size");
    // A plain cancellation: nothing takes over.
    fire("transitionstart", inner, "opacity");
    fire("transitioncancel", inner, "opacity", 0.05);
    assert.equal(log.snapshot().filter(({ event }) => event.phase === "cancelled").length, 0, "decided at the next frame");
    await new Promise(resolve => setTimeout(resolve, 40));

    assert.deepEqual(log.snapshot().map(({ event: { phase, motion } }) => [phase, motion.property, motion.elapsedMs]), [
      ["started", "block-size", 0], ["completed", "block-size", 200],
      ["started", "block-size", 0], ["interrupted", "block-size", 80],
      ["started", "opacity", 0], ["cancelled", "opacity", 50],
    ]);
    assert.ok(log.snapshot().every(({ event }) => event.motion.source === "css-transition" && event.motion.intent === "open"));

    // The order of Gecko: the new transition is reported before the cancellation of the one it replaces.
    const before = log.snapshot().length;
    fire("transitionrun", inner, "block-size");
    fire("transitionstart", inner, "block-size");
    fire("transitioncancel", inner, "block-size", 0.12);
    await new Promise(resolve => setTimeout(resolve, 40));
    assert.deepEqual(log.snapshot().slice(before).map(({ event: { phase, motion } }) => [phase, motion.elapsedMs]), [["started", 0], ["interrupted", 120]]);

    log.setGrant(null);
    fire("transitionstart", inner, "block-size");
    assert.equal(log.snapshot().length, 0, "detached after the grant is withdrawn");
  } finally {
    window.close();
  }
});
