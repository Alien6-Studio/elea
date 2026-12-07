import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MultiSelect, type MultiSelectProps } from "./MultiSelect.js";
import { Navbar } from "./Navbar.js";
import { Popover } from "./Popover.js";
import { SearchAutocomplete } from "./SearchAutocomplete.js";

afterEach(cleanup);

/** Records what each observer watches, so a test can fire its callback and see it disconnect. */
class FakeResizeObserver {
  static all: FakeResizeObserver[] = [];
  callback: () => void;
  watched: Element[] = [];
  disconnected = false;
  constructor(callback: () => void) {
    this.callback = callback;
    FakeResizeObserver.all.push(this);
  }
  observe(target: Element) { this.watched.push(target); }
  unobserve() {}
  disconnect() { this.disconnected = true; }
}

function withResizeObserver(target: object, run: () => void) {
  FakeResizeObserver.all = [];
  Object.defineProperty(target, "ResizeObserver", { configurable: true, writable: true, value: FakeResizeObserver });
  try {
    run();
  } finally {
    Reflect.deleteProperty(target, "ResizeObserver");
  }
}

const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;

const links = [{ id: "a", href: "#a", label: "Alpha" }, { id: "b", href: "#b", label: "Beta" }];
const nav = { label: "Primary", menuLabel: "Sections" };

test("Navbar watches its bar, panel and list for size changes and lets go on unmount", () => {
  withResizeObserver(window, () => {
    const items = [{ id: "group", label: "Group", children: links }];
    const { unmount } = render(<Navbar {...nav} items={items} />);
    const observer = FakeResizeObserver.all.at(-1)!;
    assert.equal(observer.watched.length, 3);
    const summary = screen.getByLabelText("Group", { selector: "summary" });
    const details = summary.closest("details")!;
    fireEvent.click(summary);
    details.open = true;
    const row = screen.getByRole("navigation").firstElementChild as HTMLElement;
    row.getBoundingClientRect = () => rect(10, 20, 500, 40);
    details.parentElement!.getBoundingClientRect = () => rect(60, 20, 100, 40);
    act(() => observer.callback());
    assert.equal(details.style.getPropertyValue("--_elea-navbar-group-start"), "50px");
    assert.equal(details.style.getPropertyValue("--_elea-navbar-group-bottom"), "40px");
    row.style.direction = "rtl";
    act(() => observer.callback());
    assert.equal(details.style.getPropertyValue("--_elea-navbar-group-start"), "350px");
    unmount();
    assert.equal(observer.disconnected, true);
  });
});

test("Navbar only watches the bar when there is no floating list", () => {
  withResizeObserver(window, () => {
    render(<Navbar {...nav} items={links} />);
    assert.equal(FakeResizeObserver.all.at(-1)!.watched.length, 1);
  });
});

test("Navbar renders into a document without a window and ignores items that have no destination", () => {
  const detached = document.implementation.createHTMLDocument("detached");
  const container = detached.body.appendChild(detached.createElement("div"));
  const { unmount } = render(<Navbar {...nav} items={[{ id: "bare", label: "Bare" } as never, ...links]} />, { container });
  assert.equal(container.querySelectorAll("a").length, 2);
  unmount();
});

test("Navbar leaves an open group alone while the pointer is still on it, and passes keys to its host", () => {
  const keys: string[] = [];
  const items = [{ id: "group", label: "Group", children: links }];
  render(<Navbar {...nav} items={items} onKeyDown={event => keys.push(event.key)} />);
  const details = screen.getByLabelText("Group", { selector: "summary" }).closest("details")!;
  details.open = true;
  const original = details.matches.bind(details);
  details.matches = ((selector: string) => selector === ":active" || original(selector)) as typeof details.matches;
  fireEvent.focusIn(document.body);
  assert.equal(details.open, true);
  details.matches = original;
  fireEvent.focusIn(document.body);
  assert.equal(details.open, false);
  fireEvent.keyDown(screen.getByRole("navigation"), { key: "a" });
  assert.deepEqual(keys, ["a"]);
});

test("Navbar with neither items nor actions has no panel, and a route change has nothing to close", () => {
  const { rerender } = render(<Navbar {...nav} items={[]} current="a" />);
  assert.equal(screen.queryByRole("button", { name: "Sections" }), null);
  rerender(<Navbar {...nav} items={[]} current="b" />);
  rerender(<Navbar {...nav} items={[]} actions={<button>Account</button>} current="b" />);
  assert.ok(screen.getByRole("button", { name: "Account" }));
});

test("a Popover follows its panel's size, finds its wrapper when the trigger ignores aria-controls, and disconnects", () => {
  withResizeObserver(globalThis, () => {
    const { unmount } = render(<Popover label="Details" trigger={() => <button type="button">Open</button>} defaultOpen>Body</Popover>);
    const observer = FakeResizeObserver.all.at(-1)!;
    const panel = screen.getByRole("dialog", { name: "Details" });
    assert.deepEqual(observer.watched, [panel]);
    act(() => observer.callback());
    assert.equal(panel.dataset.side, "bottom");
    unmount();
    assert.equal(observer.disconnected, true);
  });
});

test("SearchAutocomplete follows its input and panel, closes when its input scrolls away, and hands events to its host", () => {
  withResizeObserver(window, () => {
    const events: string[] = [];
    const opened: boolean[] = [];
    function Host() {
      const [value, setValue] = useState("ed");
      return <SearchAutocomplete label="Find" status="2 results" clearLabel="Clear" value={value} onValueChange={setValue}
        results={links} onOpenChange={state => opened.push(state)}
        onFocus={() => events.push("focus")} onClick={() => events.push("click")} onKeyDown={event => events.push(event.key)} />;
    }
    const { unmount } = render(<Host />);
    const input = screen.getByRole("combobox");
    assert.equal(input.id.length > 0, true);
    fireEvent.focus(input);
    fireEvent.click(input);
    fireEvent.keyDown(input, { key: "x" });
    assert.deepEqual(events, ["focus", "click", "x"]);
    const observer = FakeResizeObserver.all.at(-1)!;
    assert.equal(observer.watched.length, 2);
    input.getBoundingClientRect = () => rect(0, 10, 300, 30);
    act(() => observer.callback());
    assert.equal(screen.getByRole("listbox").parentElement!.style.getPropertyValue("--_elea-search-width"), "300px");
    input.getBoundingClientRect = () => rect(0, -500, 300, 30);
    fireEvent.scroll(window);
    assert.equal(input.getAttribute("aria-expanded"), "false");
    assert.deepEqual(opened, [true, false]);
    fireEvent.focus(input);
    unmount();
    assert.equal(observer.disconnected, true);
  });
});

test("SearchAutocomplete keeps the id it was given", () => {
  render(<SearchAutocomplete id="query" label="Find" status="" clearLabel="Clear" value="" onValueChange={() => {}} results={links} />);
  assert.equal(screen.getByRole("combobox").id, "query");
});

const territories = [{ value: "dk", label: "Denmark" }, { value: "no", label: "Norway" }];
function Multi(props: Partial<MultiSelectProps>) {
  const [value, onChange] = useState<string[]>([...(props.value ?? [])]);
  return <MultiSelect options={territories} label="Territories" labels={{ empty: "None", remove: label => `Remove ${label}`, selectGroup: group => group }}
    {...props} value={value} onChange={onChange} />;
}

test("MultiSelect moves nowhere when no choice is available, and marks an invalid field", () => {
  render(<Multi aria-invalid="true" max={0} />);
  const input = screen.getByRole<HTMLInputElement>("combobox", { name: "Territories" });
  fireEvent.focus(input);
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.keyDown(input, { key: "ArrowUp" });
  assert.equal(input.hasAttribute("aria-activedescendant"), false);
  assert.ok(input.closest("fieldset")!.querySelector(".elea-ui-select__trigger--invalid"));
});

test("MultiSelect does not mark a field whose aria-invalid is false", () => {
  render(<Multi aria-invalid="false" />);
  assert.equal(document.querySelector(".elea-ui-select__trigger--invalid"), null);
});

test("SearchAutocomplete with no result has nothing to select with the arrow keys", () => {
  render(<SearchAutocomplete label="Find" status="" clearLabel="Clear" value="zz" onValueChange={() => {}} results={[]} />);
  const input = screen.getByRole("combobox");
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.keyDown(input, { key: "ArrowUp" });
  assert.equal(input.hasAttribute("aria-activedescendant"), false);
});
