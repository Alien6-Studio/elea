import { window } from "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { en } from "@alien6-studio/elea-content";
import { AddBlockButton } from "./AddBlockButton.js";
import { ContentProvider } from "./provider.js";

afterEach(cleanup);

const trigger = () => screen.getByRole("button", { name: en.actions.addBlock });

test("keys other than the arrows leave the add menu as it is, and Tab closes it", () => {
  render(<AddBlockButton onAdd={() => {}} types={["paragraph", "video"]} />);
  fireEvent.keyDown(trigger(), { key: "a" });
  assert.equal(screen.queryByRole("menu"), null);
  fireEvent.keyDown(trigger(), { key: "Home" });
  const first = screen.getByRole("menuitem", { name: en.blockTypes.paragraph });
  const last = screen.getByRole("menuitem", { name: en.blockTypes.video });
  assert.equal(document.activeElement, first);
  fireEvent.keyDown(first, { key: "ArrowUp" });
  assert.equal(document.activeElement, last);
  fireEvent.keyDown(last, { key: "ArrowRight" });
  assert.equal(document.activeElement, first);
  fireEvent.keyDown(first, { key: "Home" });
  assert.equal(document.activeElement, first);
  fireEvent.keyDown(first, { key: "a" });
  assert.ok(screen.getByRole("menu"));
  fireEvent.keyDown(first, { key: "Tab" });
  assert.equal(screen.queryByRole("menu"), null);
  assert.equal(document.activeElement, trigger());
});

test("a menu with nothing to offer takes no focus, and leaving the control closes it only when it is open", () => {
  const { container } = render(<AddBlockButton onAdd={() => {}} types={[]} />);
  const root = container.firstElementChild as HTMLElement;
  fireEvent.blur(root);
  fireEvent.keyDown(trigger(), { key: "ArrowDown" });
  fireEvent.keyDown(trigger(), { key: "ArrowDown" });
  assert.ok(screen.getByRole("menu"));
  fireEvent.blur(root, { relatedTarget: trigger() });
  assert.ok(screen.getByRole("menu"));
  fireEvent.blur(root, { relatedTarget: document.body });
  assert.equal(screen.queryByRole("menu"), null);
});

test("the menu opens leftwards and upwards where there is no room, and follows its panel as it resizes", () => {
  const observers: { callback: () => void; observed: Element[]; disconnected: boolean }[] = [];
  const scope = globalThis as { ResizeObserver?: unknown };
  const before = scope.ResizeObserver;
  scope.ResizeObserver = class {
    entry: { callback: () => void; observed: Element[]; disconnected: boolean };
    constructor(callback: () => void) { this.entry = { callback, observed: [], disconnected: false }; observers.push(this.entry); }
    observe(element: Element) { this.entry.observed.push(element); }
    disconnect() { this.entry.disconnected = true; }
  };
  const height = Object.getOwnPropertyDescriptor(window.HTMLElement.prototype, "offsetHeight");
  Object.defineProperty(window.HTMLElement.prototype, "offsetHeight", { value: 200, configurable: true });
  try {
    const { container } = render(<AddBlockButton onAdd={() => {}} />);
    const root = container.firstElementChild as HTMLElement;
    trigger().getBoundingClientRect = () => ({ top: window.innerHeight - 40, bottom: window.innerHeight - 10, left: 900, right: 940, width: 40, height: 30, x: 900, y: 0, toJSON: () => ({}) });
    fireEvent.click(trigger());
    assert.equal(observers.length, 1);
    assert.equal(observers[0]?.observed.length, 1);
    assert.equal(root.hasAttribute("data-left"), true);
    assert.equal(root.hasAttribute("data-above"), true);
    // The panel resizes: the position is measured again
    trigger().getBoundingClientRect = () => ({ top: 0, bottom: 30, left: 0, right: 40, width: 40, height: 30, x: 0, y: 0, toJSON: () => ({}) });
    act(() => observers[0]?.callback());
    assert.equal(root.hasAttribute("data-above"), false);
    fireEvent.click(trigger());
    assert.equal(observers[0]?.disconnected, true);
  } finally {
    scope.ResizeObserver = before;
    if (height) Object.defineProperty(window.HTMLElement.prototype, "offsetHeight", height);
  }
});

test("a host bundle without the writing-mode labels still gets the default ones", () => {
  const { source: _source, ...rest } = en;
  render(<ContentProvider messages={rest as typeof en}><AddBlockButton mode="default" onModeChange={() => {}} /></ContentProvider>);
  assert.ok(screen.getByRole("button", { name: `${en.source.mode} · ${en.source.writing}` }));
});
