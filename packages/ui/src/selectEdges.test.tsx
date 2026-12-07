import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { useState, type ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Select, watchList, type SelectOption, type SelectProps } from "./Select.js";

afterEach(cleanup);

const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
const trigger = () => screen.getByRole("combobox");
const options: SelectOption[] = [{ value: "alpha", label: "Alpha" }, { value: "beta", label: "Beta" }, { value: "bravo", label: "Bravo" }];

function Single({ items = options, ...rest }: { items?: SelectOption[] } & Partial<SelectProps>) {
  const [value, setValue] = useState<string | null>(null);
  return <Select label="Pick" options={items} value={value} onChange={setValue} {...(rest as object)} />;
}

class FakeObserver {
  static all: FakeObserver[] = [];
  callback: (entries: unknown[]) => void;
  watched: Element[] = [];
  disconnected = false;
  constructor(callback: (entries: unknown[]) => void) {
    this.callback = callback;
    FakeObserver.all.push(this);
  }
  observe(target: Element) { this.watched.push(target); }
  unobserve() {}
  disconnect() { this.disconnected = true; }
}

function withObservers(run: () => void) {
  FakeObserver.all = [];
  const names = ["ResizeObserver", "IntersectionObserver"] as const;
  const previous = names.map(name => Object.getOwnPropertyDescriptor(window, name));
  for (const name of names) Object.defineProperty(window, name, { configurable: true, writable: true, value: FakeObserver });
  try {
    run();
  } finally {
    names.forEach((name, i) => {
      if (previous[i]) Object.defineProperty(window, name, previous[i]!);
      else Reflect.deleteProperty(window, name);
    });
  }
}

test("a list whose options are all disabled has nowhere to move the active row", () => {
  render(<Single items={options.map(option => ({ ...option, disabled: true }))} />);
  fireEvent.click(trigger());
  fireEvent.keyDown(trigger(), { key: "ArrowDown" });
  fireEvent.keyDown(trigger(), { key: "Home" });
  assert.equal(trigger().hasAttribute("aria-activedescendant"), false);
  assert.equal(trigger().getAttribute("aria-expanded"), "true");
});

test("typing picks the option whose text starts with the keys typed together, and ignores what matches nothing", () => {
  const picked: string[] = [];
  const nodes: SelectOption[] = [
    { value: "node", label: <b>Gamma</b> }, { value: "list", label: ["De", "lta"] }, { value: "num", label: 7 },
    { value: "none", label: null }, ...options,
  ];
  render(<Select label="Pick" options={nodes} value={null} onChange={value => picked.push(value)} />);
  const realNow = Date.now;
  let clock = 1000;
  Date.now = () => clock;
  try {
    const press = (key: string, later = 0, modifiers = {}) => { clock += later; fireEvent.keyDown(trigger(), { key, ...modifiers }); };
    press("b", 1000);
    press("r", 100);
    press("z", 100);
    press("g", 1000);
    press("d", 1000, { ctrlKey: true });
    press("d", 1000);
    press("e", 100);
    press("7", 1000);
  } finally {
    Date.now = realNow;
  }
  assert.deepEqual(picked, ["beta", "bravo", "node", "list", "list", "num"]);
});

test("typing moves the active row of an open list, and leaves a closed checklist alone", () => {
  const { unmount } = render(<Single />);
  fireEvent.click(trigger());
  fireEvent.keyDown(trigger(), { key: "b" });
  fireEvent.keyDown(trigger(), { key: "r" });
  assert.match(trigger().getAttribute("aria-activedescendant")!, /-option-2$/);
  unmount();
  const picked: string[][] = [];
  render(<Select multiple label="Pick" options={options} value={[]} onChange={values => picked.push(values)} />);
  fireEvent.keyDown(trigger(), { key: "b" });
  assert.deepEqual(picked, []);
});

test("a disabled select ignores keys, even when its trigger is made clickable by its host", () => {
  const changes: string[] = [];
  render(<Select label="Pick" options={options} value={null} onChange={value => changes.push(value)} disabled triggerProps={{ disabled: false }} />);
  fireEvent.keyDown(trigger(), { key: "ArrowDown" });
  fireEvent.keyDown(trigger(), { key: "b" });
  fireEvent.click(trigger());
  assert.equal(trigger().getAttribute("aria-expanded"), "false");
  assert.deepEqual(changes, []);
});

test("an option that became disabled under the active row is not picked", () => {
  const changes: string[] = [];
  const { rerender } = render(<Select label="Pick" options={options} value={null} onChange={value => changes.push(value)} />);
  fireEvent.click(trigger());
  rerender(<Select label="Pick" options={options.map(option => ({ ...option, disabled: option.value === "alpha" }))} value={null} onChange={value => changes.push(value)} />);
  fireEvent.keyDown(trigger(), { key: "Enter" });
  assert.deepEqual(changes, []);
  assert.equal(trigger().getAttribute("aria-expanded"), "true");
  fireEvent.keyDown(trigger(), { key: "ArrowDown" });
  fireEvent.keyDown(trigger(), { key: "Enter" });
  assert.deepEqual(changes, ["beta"]);
});

test("hovering a row activates it, pressing on it keeps the focus, and the trigger closes an open list", () => {
  render(<Single />);
  fireEvent.click(trigger());
  const row = screen.getByRole("option", { name: "Bravo" });
  fireEvent.mouseEnter(row);
  assert.equal(trigger().getAttribute("aria-activedescendant"), row.id);
  assert.equal(fireEvent.mouseDown(row), false);
  fireEvent.click(trigger());
  assert.equal(trigger().getAttribute("aria-expanded"), "false");
});

test("the trigger shows the placeholder when it has no label, can follow the list's width, and flags invalid", () => {
  render(<Single label={undefined} labelledBy="outside" placeholder="Pick one" presentation="filter" listWidth="trigger" invalid />);
  assert.equal(trigger().textContent, "Pick one");
  assert.ok(trigger().classList.contains("elea-ui-select__trigger--invalid"));
  fireEvent.click(trigger());
  assert.equal((screen.getByRole("listbox").parentElement as HTMLElement).style.width, "var(--elea-select-trigger-width)");
});

test("a filter's clear action keeps the focus on press and closes the list when the focus leaves it", () => {
  render(<Select presentation="filter" label="Status" options={options} value="alpha" onChange={() => {}} onClear={() => {}} />);
  fireEvent.click(trigger());
  const clear = screen.getByRole("button", { name: /clear/i });
  assert.equal(fireEvent.mouseDown(clear), false);
  clear.focus();
  fireEvent.blur(clear, { relatedTarget: trigger() });
  assert.equal(trigger().getAttribute("aria-expanded"), "true");
  fireEvent.blur(clear, { relatedTarget: document.body });
  assert.equal(trigger().getAttribute("aria-expanded"), "false");
});

test("a filter summarises several values with the host's summary, and select-all falls back to the English action", () => {
  const { unmount } = render(<Select multiple presentation="filter" label="Status" options={options} value={["alpha", "beta"]} onChange={() => {}}
    summary={values => `${values.length} chosen`} />);
  assert.equal(trigger().textContent, "Status2 chosen");
  unmount();
  render(<Select multiple selectAll label="Pick" options={options} value={[]} onChange={() => {}} labels={{ selectAll: undefined }} />);
  fireEvent.click(trigger());
  assert.ok(screen.getByRole("option", { name: "Select all" }));
});

/** jsdom lays nothing out: rows are 30 high from the top of the list, which shows three of them. */
function withRowLayout(run: () => void) {
  const proto = HTMLElement.prototype;
  const names = ["offsetTop", "offsetHeight", "clientHeight", "scrollTop"];
  const saved = names.map(name => Object.getOwnPropertyDescriptor(proto, name));
  const tops = new WeakMap<Element, number>();
  const rows = (element: Element) => element.getAttribute("role") === "option";
  const list = (element: Element) => element.getAttribute("role") === "listbox";
  Object.defineProperty(proto, "offsetTop", { configurable: true, get() { return rows(this) ? Number(/(\d+)$/.exec(this.id)![1]) * 30 : 0; } });
  Object.defineProperty(proto, "offsetHeight", { configurable: true, get() { return rows(this) ? 30 : 0; } });
  Object.defineProperty(proto, "clientHeight", { configurable: true, get() { return list(this) ? 90 : 0; } });
  Object.defineProperty(proto, "scrollTop", { configurable: true, get() { return tops.get(this) ?? 0; }, set(value: number) { tops.set(this, value); } });
  try {
    run();
  } finally {
    names.forEach((name, i) => {
      if (saved[i]) Object.defineProperty(proto, name, saved[i]!);
      else Reflect.deleteProperty(proto, name);
    });
  }
}

test("the active row is scrolled into view from below and from above", () => {
  withRowLayout(() => {
    const many = Array.from({ length: 8 }, (_, i) => ({ value: `v${i}`, label: `Row ${i}` }));
    render(<Single items={many} />);
    fireEvent.click(trigger());
    const list = screen.getByRole("listbox");
    for (let i = 0; i < 5; i++) fireEvent.keyDown(trigger(), { key: "ArrowDown" });
    assert.equal(list.scrollTop, 90);
    fireEvent.keyDown(trigger(), { key: "Home" });
    assert.equal(list.scrollTop, 0);
  });
});

test("the list opens upward when the trigger is near the bottom, and watches the trigger and the list", () => {
  withObservers(() => {
    const proto = HTMLElement.prototype;
    const original = proto.getBoundingClientRect;
    proto.getBoundingClientRect = function () { return this.getAttribute("role") === "combobox" ? rect(20, 700, 120, 30) : original.call(this); };
    Object.defineProperty(proto, "scrollHeight", { configurable: true, get() { return this.getAttribute("role") === "listbox" ? 500 : 0; } });
    try {
      render(<Single />);
      fireEvent.click(trigger());
      const list = screen.getByRole("listbox").parentElement ?? screen.getByRole("listbox");
      const floating = screen.getByRole("listbox");
      assert.ok(floating.hasAttribute("data-above") || list.hasAttribute("data-above"));
      const [intersection, resize] = [FakeObserver.all[0]!, FakeObserver.all[1]!];
      assert.deepEqual(intersection.watched, [trigger()]);
      assert.equal(resize.watched.length, 2);
      act(() => resize.callback([]));
      act(() => intersection.callback([{ isIntersecting: true }]));
      assert.equal(trigger().getAttribute("aria-expanded"), "true");
      act(() => intersection.callback([{ isIntersecting: false }]));
      assert.equal(trigger().getAttribute("aria-expanded"), "false");
      assert.equal(intersection.disconnected, true);
      assert.equal(resize.disconnected, true);
    } finally {
      proto.getBoundingClientRect = original;
      Reflect.deleteProperty(proto, "scrollHeight");
    }
  });
});

test("watchList does nothing without a trigger or a list, and fits a list inside the clipping ancestor of its trigger", () => {
  assert.equal(watchList(null, null, () => {}), undefined);
  const scroller = document.body.appendChild(document.createElement("div"));
  scroller.style.overflowY = "auto";
  Object.defineProperty(scroller, "clientHeight", { configurable: true, value: 200 });
  scroller.getBoundingClientRect = () => rect(0, 0, 400, 200);
  const button = scroller.appendChild(document.createElement("button"));
  button.getBoundingClientRect = () => rect(10, 150, 100, 20);
  const list = document.body.appendChild(document.createElement("div"));
  list.style.setProperty("--elea-_select-align", "end");
  Object.defineProperty(list, "scrollHeight", { configurable: true, value: 500 });
  const stop = watchList(button, list, () => assert.fail("The trigger is in view"));
  assert.ok(stop);
  assert.equal(list.hasAttribute("data-above"), true);
  assert.equal(list.style.getPropertyValue("--elea-list-room"), "150px");
  stop();
  scroller.remove();
  list.remove();
});
