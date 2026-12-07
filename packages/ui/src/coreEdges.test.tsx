import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Accordion } from "./Accordion.js";
import { Avatar } from "./Avatar.js";
import { Breadcrumb } from "./Breadcrumb.js";
import { Button } from "./Button.js";
import { Calendar } from "./Calendar.js";
import { Carousel } from "./Carousel.js";
import { Toggle } from "./Checkbox.js";
import { CodeBlock } from "./CodeBlock.js";
import { ColorPicker } from "./ColorPicker.js";

afterEach(cleanup);

test("an accordion keeps its arrow ring to its own enabled triggers", () => {
  render(<Accordion items={[
    { value: "a", label: "First", panel: "A" },
    { value: "b", label: "Second", panel: "B", disabled: true },
    { value: "c", label: "Third", panel: "C" },
  ]} />);
  const first = screen.getByRole("button", { name: "First" });
  first.focus();
  fireEvent.keyDown(first, { key: "ArrowDown" });
  assert.equal(document.activeElement, screen.getByRole("button", { name: "Third" }));
});

test("an avatar shows the first letters of the first and last words", () => {
  render(<Avatar name="Ada Byron Lovelace" data-testid="who" />);
  assert.equal(screen.getByTestId("who").textContent, "AL");
});

test("an automatic breadcrumb folds long trails twice and short trails not at all", () => {
  const items = ["Archive", "Arts", "Print", "Issues", "March", "Proof"].map(label => ({ id: label, label, href: "/" + label }));
  const names = { label: "Trail", overflowLabel: "Earlier" };
  const { container, rerender } = render(<Breadcrumb {...names} items={items} collapse="auto" />);
  assert.deepEqual(Array.from(container.querySelectorAll("button")).map(button => button.closest("li")?.dataset.hideAt), ["wide", "narrow"]);
  assert.deepEqual(Array.from(container.querySelectorAll("li[hidden]")).map(item => item.textContent), ["Arts/", "Print/"]);
  assert.equal(container.querySelectorAll("li[data-hide-at]").length, 4);
  rerender(<Breadcrumb {...names} items={items.slice(0, 2)} collapse="auto" />);
  assert.equal(screen.queryByRole("button"), null);
  rerender(<Breadcrumb {...names} items={items} collapse="auto" currentLines={2} />);
  assert.equal(screen.getAllByRole("button").length, 2);
});

test("a solid button without a tone takes the primary surface", () => {
  render(<Button variant="solid">Save</Button>);
  assert.ok(screen.getByRole("button", { name: "Save" }).classList.contains("elea-button--primary"));
});

test("a calendar keeps its month when the value is cleared and pages back by one month", () => {
  const props = { label: "Date", labels: { previousMonth: "Previous", nextMonth: "Next" }, locale: "en-GB", onChange: () => {} };
  const { rerender } = render(<Calendar {...props} value="2024-03-10" />);
  rerender(<Calendar {...props} value={null} />);
  const table = screen.getByRole("grid", { name: "Date" });
  assert.ok(within(table).getByRole("button", { name: /10 March 2024/ }));
  const target = within(table).getByRole("button", { name: /10 March 2024/ });
  fireEvent.keyDown(target, { key: "PageUp" });
  assert.equal(document.activeElement, within(table).getByRole("button", { name: /10 February 2024/ }));
});

test("a carousel follows a ResizeObserver, falls back to its label for the controls and a toggle can be disabled", () => {
  const observers: { callback: () => void; observed: Element[]; disconnected: boolean }[] = [];
  class Observer {
    record: (typeof observers)[number];
    constructor(callback: () => void) { this.record = { callback, observed: [], disconnected: false }; observers.push(this.record); }
    observe(node: Element) { this.record.observed.push(node); }
    disconnect() { this.record.disconnected = true; }
  }
  const previous = Object.getOwnPropertyDescriptor(globalThis, "ResizeObserver");
  Object.defineProperty(globalThis, "ResizeObserver", { configurable: true, writable: true, value: Observer });
  try {
    const { container, unmount } = render(<Carousel label="Editions" previousLabel="Back" nextLabel="Forward" items={["A", "B", "C"]}
      itemKey={item => item} renderItem={item => item} minItemWidth={100} />);
    const viewport = container.querySelector<HTMLElement>(".elea-carousel__viewport")!;
    assert.deepEqual(observers[0]?.observed, [viewport]);
    Object.defineProperty(viewport, "clientWidth", { configurable: true, get: () => 250 });
    act(() => observers[0]!.callback());
    assert.equal(screen.getByRole("status").textContent, "1–2 / 3");
    assert.ok(screen.getByRole("group", { name: "Editions" }));
    unmount();
    assert.equal(observers[0]?.disconnected, true);
  } finally {
    if (previous) Object.defineProperty(globalThis, "ResizeObserver", previous);
    else Reflect.deleteProperty(globalThis, "ResizeObserver");
  }
  render(<Toggle checked={false} disabled onCheckedChange={() => {}} label="Off" />);
  assert.ok(screen.getByRole<HTMLInputElement>("switch").closest("label")?.classList.contains("elea-toggle--disabled"));
});

test("a copy that fails after a newer attempt is dropped, and one that cannot select reports failure", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  const rejects: (() => void)[] = [];
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => new Promise<void>((_, reject) => rejects.push(() => reject(new Error("no")))) } });
  const labels = { copy: "Copy", copied: "Copied", selected: "Selected", failed: "Copy manually" };
  try {
    const { rerender } = render(<CodeBlock code="one" copyLabels={labels} />);
    const copy = screen.getByRole("button", { name: "Copy" });
    fireEvent.click(copy);
    fireEvent.click(copy);
    await act(async () => { rejects[0]!(); await Promise.resolve(); });
    assert.equal(screen.getByRole("status").textContent, "");
    await act(async () => { rejects[1]!(); await Promise.resolve(); await Promise.resolve(); });
    assert.equal(screen.getByRole("status").textContent, "Selected");
    document.getSelection()?.removeAllRanges();
    // The source text differs from the code prop once the document selection is unavailable.
    const original = document.getSelection;
    document.getSelection = () => null;
    try {
      fireEvent.click(copy);
      await act(async () => { rejects[2]!(); await Promise.resolve(); await Promise.resolve(); });
    } finally {
      document.getSelection = original;
    }
    assert.equal(screen.getByRole("status").textContent, "Copy manually");
    rerender(<CodeBlock code="two" copyLabels={labels} />);
  } finally {
    if (descriptor) Object.defineProperty(navigator, "clipboard", descriptor);
    else Reflect.deleteProperty(navigator, "clipboard");
  }
});

test("a colour picker ignores a blur without a draft and a commit once disabled", () => {
  const changes: string[] = [];
  const props = { value: "#08745E", onChange: (next: string) => changes.push(next), label: "Brand", hexLabel: "Hex", invalidMessage: "Invalid" };
  const { rerender } = render(<ColorPicker {...props} />);
  const hex = screen.getByRole<HTMLInputElement>("textbox", { name: "Hex" });
  fireEvent.blur(hex);
  fireEvent.change(hex, { target: { value: "#112233" } });
  rerender(<ColorPicker {...props} disabled />);
  fireEvent.blur(hex);
  assert.deepEqual(changes, []);
});
