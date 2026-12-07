import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { createBrowserCollector } from "./browser.js";
import type { ObserveCatalogV1, ObserveContextV1, ObserveEventV1, ObserveTargetV1 } from "./contract.js";
import { createEventValidator, createLocalObserve } from "./index.js";
import { createMotionLog, createMotionValidator, type MotionCatalogV1, type MotionEventV1 } from "./motion.js";
import { createMotionCollector } from "./motion-browser.js";

const context: ObserveContextV1 = { theme: null, appearance: null, density: null, experiment: null };
const target: ObserveTargetV1 = { surface: "demo", component: "button", slot: "save", role: "button", state: "ready", variant: null };
const catalog: ObserveCatalogV1 = {
  revision: "r1",
  entries: [{ target, context, kinds: ["interaction.activated", "task.outcome"], tasks: ["save"] }],
};
const activated = {
  schemaVersion: 1, kind: "interaction.activated", target, context, detail: { source: "browser-click", modality: "pointer" },
} as const satisfies ObserveEventV1;
const grant = { destination: "memory", purpose: "demo", kinds: ["interaction.activated"] } as const;

/** Captures the listeners a collector adds, to hand them the trusted events only a browser makes. */
function capture(element: Element) {
  const listeners = new Map<string, (event: unknown) => void>();
  const add = element.addEventListener.bind(element);
  element.addEventListener = ((type: string, listener: (event: unknown) => void, options?: unknown) => {
    listeners.set(type, listener);
    add(type, listener as EventListener, options as boolean);
  }) as typeof element.addEventListener;
  return listeners;
}

test("a context is refused for an invalid theme, appearance or experiment, a catalog for its rules or duplicates", () => {
  const validate = createEventValidator(catalog);
  assert.ok(validate(activated));
  for (const bad of [
    { ...context, theme: "Bad Theme" },
    { ...context, appearance: "dim" },
    { ...context, experiment: { key: "k", revision: "1" } },
  ]) assert.equal(validate({ ...activated, context: bad }), null);
  for (const modality of ["pointer", "keyboard", "unknown"]) {
    assert.ok(validate({ ...activated, detail: { source: "application-command", modality } }));
  }
  const task = (duration: unknown) => validate({
    ...activated, kind: "task.outcome", detail: { source: "application-task", task: "save", outcome: "failed", duration },
  });
  assert.ok(task("1-to-under-5s"));
  assert.equal(task("forever"), null);
  assert.equal(validate(new Proxy({}, { getPrototypeOf() { throw new Error("hostile"); } })), null);
  assert.throws(() => createEventValidator({ ...catalog, revision: "Not A Code" }), /revision/);
  assert.throws(() => createEventValidator({
    ...catalog, exposureRules: { half: { minimumIntersectionRatio: 0, minimumVisibleMs: 200 } },
  }), /exposure rule/);
  assert.throws(() => createEventValidator({ ...catalog, entries: [catalog.entries[0]!, catalog.entries[0]!] }), /Duplicate/);
});

test("the local log refuses a bad capacity and survives failing views, collectors and re-entrant grants", () => {
  assert.throws(() => createLocalObserve({ catalog, purpose: "demo", capacity: 2000 }), RangeError);
  let calls = 0;
  const failing = createLocalObserve({
    catalog, purpose: "demo", collectors: [{ attach: () => () => { throw new Error("stop"); } }],
  });
  failing.subscribe(() => { calls++; throw new Error("view"); });
  failing.setGrant(grant);
  failing.setGrant(null);
  assert.equal(calls, 2);

  // The clock withdraws the grant while an event is being recorded.
  let withdraw: (() => void) | undefined;
  const clocked = createLocalObserve({ catalog, purpose: "demo", now: () => { withdraw?.(); return 0; } });
  clocked.setGrant(grant);
  withdraw = () => { withdraw = undefined; clocked.setGrant(null); };
  assert.equal(clocked.record(activated), false);

  // A collector replaces the grant while it is being attached.
  let attaches = 0;
  const replaced = createLocalObserve({
    catalog, purpose: "demo",
    collectors: [{ attach: () => { if (attaches++ === 0) replaced.setGrant(grant); return () => {}; } }],
  });
  replaced.setGrant(grant);
  assert.equal(attaches, 2);
  assert.equal(replaced.active, true);

  // Detaching a collector disposes the log before the next grant is applied.
  const disposing = createLocalObserve({ catalog, purpose: "demo", collectors: [{ attach: () => () => disposing.dispose() }] });
  disposing.setGrant(grant);
  disposing.setGrant(grant);
  assert.equal(disposing.active, false);
});

test("trusted clicks report their modality only from an enabled, innermost bound control", () => {
  const { window } = new JSDOM("<div><button>Save</button></div><button disabled>Off</button><section inert><button>In</button></section>");
  try {
    const [save, off, inside] = Array.from(window.document.querySelectorAll("button"));
    const outer = window.document.querySelector("div")!;
    const heard = [save!, off!, inside!, outer].map(capture);
    const records: ObserveEventV1[] = [];
    let fail = false;
    const collector = createBrowserCollector([save!, off!, inside!, outer].map(element => ({
      element, target: () => { if (fail) throw new Error("target"); return target; }, activation: true,
    })), () => context);
    const stop = collector.attach(["interaction.activated"], event => records.push(event));
    const click = (from: Element, pointerType?: string, path: Element[] = [from]) => ({ isTrusted: true, pointerType, composedPath: () => path });
    const [onSave, onOff, onInside, onOuter] = heard.map(listeners => listeners.get("click")!);
    onSave!(click(save!, "mouse", [save!, outer]));
    onSave!(click(save!));
    onSave!({ ...click(save!), isTrusted: false });
    onOuter!(click(outer, "mouse", [save!, outer]));
    onOff!(click(off!, "mouse"));
    onInside!(click(inside!, "mouse"));
    fail = true;
    onSave!(click(save!, "mouse"));
    fail = false;
    save!.remove();
    onSave!(click(save!, "mouse"));
    stop();
    assert.deepEqual(records.map(event => event.detail), [
      { source: "browser-click", modality: "pointer" }, { source: "browser-click", modality: "unknown" },
    ]);
  } finally {
    window.close();
  }
});

test("a resting mouse qualifies a hover, a touch or a short rest never does", async () => {
  const { window } = new JSDOM("<a href='/guide/'>Guide</a>", { pretendToBeVisual: true });
  try {
    const element = window.document.querySelector("a")!;
    const heard = capture(element);
    const records: ObserveEventV1[] = [];
    const stop = createBrowserCollector([{
      element, target: () => ({ ...target, role: "link", state: null }), hover: { key: "rest", rule: { minimumHoverMs: 5 } },
    }], () => context).attach(["hover.qualified"], event => records.push(event));
    const enter = heard.get("pointerenter")!;
    const leave = heard.get("pointerleave")!;
    const rest = () => new Promise(resolve => setTimeout(resolve, 20));
    enter({ isTrusted: true, pointerType: "touch" });
    await rest();
    enter({ isTrusted: true, pointerType: "mouse" });
    leave({});
    await rest();
    assert.equal(records.length, 0);
    enter({ isTrusted: true, pointerType: "mouse" });
    enter({ isTrusted: true, pointerType: "mouse" });
    await rest();
    stop();
    assert.deepEqual(records.map(event => event.detail), [{ source: "pointer-hover", rule: "rest" }]);
  } finally {
    window.close();
  }
});

test("a document without a window is not observed, an invalid exposure rule is refused and a late record restarts the dwell", async () => {
  const { window } = new JSDOM("<div>Preview</div>", { pretendToBeVisual: true });
  try {
    const detached = window.document.implementation.createHTMLDocument("").createElement("a");
    const stop = createBrowserCollector([{
      element: detached, target: () => target, hover: { key: "rest", rule: { minimumHoverMs: 5 } },
    }], () => context).attach(["hover.qualified"], () => {});
    stop();

    const element = window.document.querySelector("div")!;
    let callback: ((entries: IntersectionObserverEntry[]) => void) | undefined;
    let pending: IntersectionObserverEntry[] = [];
    class TestObserver {
      constructor(receive: typeof callback) { callback = receive; }
      observe() {}
      disconnect() {}
      takeRecords() { const taken = pending; pending = []; return taken; }
    }
    Object.defineProperty(window, "IntersectionObserver", { value: TestObserver });
    const bind = (minimumIntersectionRatio: number) => createBrowserCollector([{
      element, target: () => ({ ...target, role: "region", state: null }),
      exposure: { key: "half", rule: { minimumIntersectionRatio, minimumVisibleMs: 5 } },
    }], () => context);
    assert.throws(() => bind(2).attach(["exposure.qualified"], () => {}), /exposure rule/);

    const records: ObserveEventV1[] = [];
    const detach = bind(0.5).attach(["exposure.qualified"], event => records.push(event));
    const entry = { isIntersecting: true, intersectionRatio: 0.75, boundingClientRect: { width: 80, height: 40 } } as IntersectionObserverEntry;
    callback!([entry]);
    pending = [{ ...entry, isIntersecting: false }];
    await new Promise(resolve => setTimeout(resolve, 20));
    detach();
    assert.equal(records.length, 0);
  } finally {
    window.close();
  }
});

const motionTarget: ObserveTargetV1 = { surface: "demo", component: "accordion", slot: "panel", role: "region", state: null, variant: null };
const motionCatalog: MotionCatalogV1 = { revision: "r1", entries: [{ target: motionTarget, context, intents: ["open"], properties: ["opacity", "fade"] }] };
const started: MotionEventV1 = {
  schemaVersion: 1, kind: "motion.phase", phase: "started", target: motionTarget, context,
  motion: { source: "model", intent: "open", property: "opacity", plannedMs: 200, elapsedMs: 0 },
};
const motionGrant = { destination: "memory", purpose: "test", phases: ["started", "completed", "interrupted", "cancelled"] } as const;

test("a motion catalog refuses a bad revision or entry, and an event an unknown or invalid target", () => {
  assert.throws(() => createMotionValidator({ ...motionCatalog, revision: "R 1" }), /revision/);
  assert.throws(() => createMotionValidator({ ...motionCatalog, entries: [{ ...motionCatalog.entries[0]!, intents: ["Open"] }] }), /entry/);
  const validate = createMotionValidator(motionCatalog);
  assert.equal(validate({ ...started, target: { ...motionTarget, role: "banner" } }), null);
  assert.equal(validate({ ...started, target: { ...motionTarget, slot: "other" } }), null);
});

test("the motion log survives failing views and collectors, and stays closed once disposed", () => {
  const failing = createMotionLog({ purpose: "test", catalog: motionCatalog, collectors: [{ attach: () => () => { throw new Error("stop"); } }] });
  let calls = 0;
  const unsubscribe = failing.subscribe(() => { calls++; throw new Error("view"); });
  failing.setGrant(motionGrant);
  failing.setGrant(null);
  assert.equal(calls, 2);
  unsubscribe();
  failing.dispose();
  failing.dispose();
  failing.setGrant(motionGrant);
  assert.equal(failing.active, false);
  failing.subscribe(() => { calls++; });
  failing.setGrant(null);
  assert.equal(calls, 2);

  const broken = createMotionLog({ purpose: "test", catalog: motionCatalog, collectors: [{ attach: () => { throw new Error("attach"); } }] });
  broken.setGrant(motionGrant);
  assert.equal(broken.active, false);
});

test("the DOM collector reads planned durations, keyframes and the Blink order of a retarget", async () => {
  const { window } = new JSDOM("<div id=panel><p></p></div>");
  try {
    const panel = window.document.getElementById("panel")!;
    const inner = panel.firstElementChild!;
    const animated = inner as unknown as { getAnimations?: () => unknown[] };
    let fail = false;
    const log = createMotionLog({
      purpose: "test", catalog: motionCatalog,
      collectors: [createMotionCollector([{
        element: panel, target: () => { if (fail) throw new Error("target"); return motionTarget; }, intent: "open",
      }], () => context)],
    });
    log.setGrant(motionGrant);
    const fire = (type: string, fields: Record<string, unknown>) => {
      const event = new window.Event(type, { bubbles: true });
      Object.assign(event, fields);
      inner.dispatchEvent(event);
    };
    const timing = (duration: unknown) => ({ getComputedTiming: () => ({ duration }) });
    animated.getAnimations = () => [{ transitionProperty: "opacity", effect: timing(240) }, { animationName: "fade", effect: timing("auto") }];
    fire("transitionstart", { propertyName: "opacity" });
    fire("animationstart", { animationName: "fade" });
    fire("animationend", { animationName: "fade", elapsedTime: 0.3 });
    animated.getAnimations = () => [{}];
    fire("transitionstart", { propertyName: "opacity", elapsedTime: "soon" });
    animated.getAnimations = () => { throw new Error("detached"); };
    fire("transitionstart", { propertyName: "opacity" });
    delete animated.getAnimations;
    // Blink cancels the running transition, then runs the new one, in the same frame.
    fire("transitioncancel", { propertyName: "opacity", elapsedTime: 0.09 });
    fire("transitionrun", { propertyName: "opacity" });
    fail = true;
    fire("transitionstart", { propertyName: "opacity" });
    fail = false;
    await new Promise(resolve => setTimeout(resolve, 40));
    assert.deepEqual(log.snapshot().map(({ event: { phase, motion } }) => [phase, motion.source, motion.plannedMs, motion.elapsedMs]), [
      ["started", "css-transition", 240, 0], ["started", "css-animation", null, 0], ["completed", "css-animation", null, 300],
      ["started", "css-transition", null, 0], ["started", "css-transition", null, 0], ["interrupted", "css-transition", null, 90],
    ]);
    log.dispose();
  } finally {
    window.close();
  }
});
