import { FakeIntersectionObserver } from "./test/dom.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { applyInputMask } from "./inputMask.js";
import { eleaObserveContext } from "./observe.js";
import { isAnchorGone, showInTopLayer } from "./panelPosition.js";
import { eleaReveal } from "./reveal.js";
import { observeAmbientFilm } from "./editorial/ambient.js";
import { bindReaderSteps } from "./editorial/reader.js";
import { defineExperiment, ExperimentProvider, useExperiment } from "./experiments/index.js";
import { springCurve } from "./motion/kinematics.js";
import { en, fr } from "./labels.js";
import { compileSpatial, parseSpatialModel } from "./spatial/index.js";

test("a caret before every digit stays at the start after the mask adds its separators", () => {
  const input = document.createElement("input");
  input.value = "12";
  input.setSelectionRange(0, 0);
  applyInputMask(input, "#-#", "");
  assert.equal(input.value, "1-2");
  assert.equal(input.selectionStart, 0);
});

test("an input type without a caret is formatted with the caret taken at the end", () => {
  const input = document.createElement("input");
  input.type = "email";
  input.value = "1234";
  assert.equal(input.selectionStart, null);
  applyInputMask(input, "##-##", "");
  assert.equal(input.value, "12-34");
});

test("an auto appearance follows the colour scheme of the system, or reads as light without one", () => {
  const host = document.createElement("div");
  host.setAttribute("data-elea-appearance", "auto");
  const probe = document.createElement("span");
  host.append(probe);
  assert.equal(eleaObserveContext(probe).appearance, "light");
  const original = Object.getOwnPropertyDescriptor(globalThis, "matchMedia");
  try {
    for (const [dark, expected] of [[true, "dark"], [false, "light"]] as const) {
      Object.defineProperty(globalThis, "matchMedia", { configurable: true, writable: true, value: () => ({ matches: dark }) });
      assert.equal(eleaObserveContext(probe).appearance, expected);
    }
  } finally {
    if (original) Object.defineProperty(globalThis, "matchMedia", original);
    else Reflect.deleteProperty(globalThis, "matchMedia");
  }
});

test("a panel takes the top layer from its source when the browser can show popovers", () => {
  const panel = document.createElement("div");
  const source = document.createElement("button");
  const shown: unknown[] = [];
  Object.defineProperty(panel, "showPopover", { configurable: true, value: (options?: unknown) => { shown.push(options); } });
  showInTopLayer(panel, source);
  assert.equal(panel.getAttribute("popover"), "manual");
  assert.deepEqual(shown, [{ source }]);
});

test("a rectangle anchor has left the page only when it is outside the viewport", () => {
  const anchor = (top: number) => ({ getBoundingClientRect: () => ({ top, bottom: top + 10, left: 0, right: 10 }) as DOMRect });
  assert.equal(isAnchorGone(anchor(-50), null), true);
  assert.equal(isAnchorGone(anchor(10), null), false);
});

test("without an observer nothing waits and the stopper is inert", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "IntersectionObserver");
  Reflect.deleteProperty(globalThis, "IntersectionObserver");
  try {
    const root = document.createElement("main");
    root.innerHTML = `<p data-elea-reveal="rise">One</p>`;
    const stop = eleaReveal(root);
    assert.ok(!root.hasAttribute("data-elea-revealing"));
    assert.equal(stop(), undefined);
  } finally {
    if (original) Object.defineProperty(globalThis, "IntersectionObserver", original);
  }
});

test("a film outside any window is left alone", () => {
  const video = document.implementation.createHTMLDocument().createElement("video");
  assert.equal(observeAmbientFilm(video)(), undefined);
});

test("an ambient film that started pauses when the page is hidden", t => {
  FakeIntersectionObserver.reset();
  const preference = new window.EventTarget() as MediaQueryList;
  Object.defineProperty(preference, "matches", { get: () => false });
  Object.defineProperty(window, "matchMedia", { configurable: true, value: () => preference });
  Object.defineProperty(window, "IntersectionObserver", { configurable: true, value: FakeIntersectionObserver });
  let hidden = false;
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
  t.after(() => {
    Reflect.deleteProperty(window, "IntersectionObserver");
    Reflect.deleteProperty(window, "matchMedia");
    Reflect.deleteProperty(document, "hidden");
  });
  const video = document.createElement("video");
  let playing = false;
  const play = t.mock.method(video, "play", () => { playing = true; return Promise.resolve(); });
  const pause = t.mock.method(video, "pause", () => { playing = false; });
  Object.defineProperty(video, "paused", { get: () => !playing });
  const stop = observeAmbientFilm(video);
  const observer = FakeIntersectionObserver.instances.at(-1)!;
  observer.callback([{ target: video, isIntersecting: true, intersectionRatio: 1 } as unknown as IntersectionObserverEntry], observer as unknown as IntersectionObserver);
  assert.equal(play.mock.callCount(), 1);
  document.dispatchEvent(new window.Event("visibilitychange"));
  assert.equal(pause.mock.callCount(), 0);
  hidden = true;
  document.dispatchEvent(new window.Event("visibilitychange"));
  assert.equal(pause.mock.callCount(), 1);
  stop();
});

test("a reader sequence can start on its last stop, and only on a stop", () => {
  const previous = document.createElement("button"), next = document.createElement("button");
  const painted: number[] = [];
  bindReaderSteps(previous, next, { min: 1, max: 4, step: 1, initial: 4 }, value => painted.push(value));
  assert.deepEqual(painted, [4]);
  assert.equal(previous.disabled, false);
  assert.equal(next.disabled, true);
  assert.throws(() => bindReaderSteps(previous, next, { min: 0, max: 4, step: 1, initial: 1.5 }, () => {}), RangeError);
});

test("an experiment provider without an assignment leaves every experiment on its fallback", () => {
  const notice = defineExperiment({ key: "notice", revision: "1", fallback: "standard", variants: { standard: { density: "standard" }, dense: { density: "compact" } } });
  function Probe() { return <p>{useExperiment(notice).value.density}</p>; }
  assert.equal(renderToStaticMarkup(<ExperimentProvider><Probe /></ExperimentProvider>), "<p>standard</p>");
});

test("a spring that never settles has no curve", () => {
  assert.throws(() => springCurve({ stiffness: 100, damping: 0, mass: 1 }), RangeError);
});

test("a larger-surface relation is observed in the browser, not solved from tracks", () => {
  const sheet = compileSpatial({ version: 1, id: "pair", unit: "px", gap: 12,
    regions: [{ id: "a", minInline: 100 }, { id: "b", minInline: 100 }],
    relations: [{ kind: "larger-surface", from: "a", to: "b" }] });
  assert.ok(sheet.solve(400).selected);
});

test("a token reference must name a string path", () => {
  assert.throws(() => parseSpatialModel({ version: 1, id: "x", unit: "px", gap: 8, regions: [{ id: "a", minInline: { token: 5 } }] }), TypeError);
});

test("multi-select labels name what they act on, in English and French", () => {
  for (const { multiSelect } of [en, fr]) {
    for (const label of [multiSelect.remove, multiSelect.create!, multiSelect.selectGroup!]) assert.match(label("Ann"), /Ann/);
  }
});
