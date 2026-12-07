import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { en } from "@alien6-studio/elea-content";
import { RichTextInput } from "./RichTextInput.js";
import { resetSelection, window } from "./test/dom.js";

afterEach(() => {
  cleanup();
  resetSelection();
});

const field = () => screen.getByRole("textbox", { name: en.editor.inputPlaceholder });

function caretIn(element: HTMLElement, start: number, end = start) {
  element.normalize();
  const range = document.createRange();
  range.setStart(element.firstChild!, start);
  range.setEnd(element.firstChild!, end);
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
}

function paste(target: HTMLElement, data: Record<string, string>) {
  const event = new window.Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: { getData: (type: string) => data[type] ?? "" } });
  target.dispatchEvent(event);
  return event;
}

test("an emptied value empties the field, and a value is sanitized into it", () => {
  const { rerender } = render(<RichTextInput value="<p>one</p>" onChange={() => {}} />);
  assert.equal(field().innerHTML, "<p>one</p>");
  rerender(<RichTextInput value="" onChange={() => {}} />);
  assert.equal(field().innerHTML, "");
});

test("typing is stopped when it would pass the limit, and left alone with no limit or with a shortcut", () => {
  const { rerender } = render(<RichTextInput value="abc" onChange={() => {}} maxLength={3} />);
  caretIn(field(), 3);
  assert.equal(fireEvent.keyDown(field(), { key: "d" }), false);
  assert.equal(fireEvent.keyDown(field(), { key: "Enter" }), true);
  assert.equal(fireEvent.keyDown(field(), { key: "d", ctrlKey: true }), true);
  assert.equal(fireEvent.keyDown(field(), { key: "d", metaKey: true }), true);
  // A selection that is replaced makes room
  caretIn(field(), 0, 2);
  assert.equal(fireEvent.keyDown(field(), { key: "d" }), true);
  // With no selection in the field the whole text counts
  resetSelection();
  assert.equal(fireEvent.keyDown(field(), { key: "d" }), false);
  rerender(<RichTextInput value="abc" onChange={() => {}} />);
  assert.equal(fireEvent.keyDown(field(), { key: "d" }), true);
});

test("a paste goes where the caret is, as sanitized markup or as text, and stops at the limit", () => {
  const changes: string[] = [];
  render(<RichTextInput value="ab" onChange={(next) => changes.push(next)} maxLength={6} />);
  caretIn(field(), 1);
  assert.equal(paste(field(), { "text/html": "<b>XY</b>" }).defaultPrevented, true);
  assert.equal(field().textContent, "aXYb");
  caretIn(field(), 0);
  paste(field(), { "text/plain": "123456" });
  assert.equal(field().textContent, "12aXYb");
  // No room is left
  caretIn(field(), 0);
  paste(field(), { "text/plain": "more" });
  assert.equal(field().textContent, "12aXYb");
  // A paste of nothing at all inserts nothing
  caretIn(field(), 0, 1);
  paste(field(), {});
  assert.equal(field().textContent, "2aXYb");
  assert.ok(changes.length >= 3);
});

test("a paste outside the field's selection, or into a disabled field, is swallowed", () => {
  const changes: string[] = [];
  const { rerender } = render(<RichTextInput value="ab" onChange={(next) => changes.push(next)} />);
  resetSelection();
  assert.equal(paste(field(), { "text/plain": "x" }).defaultPrevented, true);
  caretIn(field(), 1);
  rerender(<RichTextInput value="ab" onChange={(next) => changes.push(next)} disabled />);
  paste(field(), { "text/plain": "x" });
  assert.equal(field().textContent, "ab");
  assert.deepEqual(changes, []);
});

test("a format button does nothing without a selection, and remembers the selection a blur leaves behind", () => {
  const changes: string[] = [];
  render(<RichTextInput value="one two" onChange={(next) => changes.push(next)} />);
  field().focus = () => {};
  const bold = screen.getByRole("button", { name: en.toolbar.bold });
  resetSelection();
  fireEvent.click(bold);
  assert.deepEqual(changes, []);
  // The selection moved elsewhere on blur, the saved one is used
  caretIn(field(), 0, 3);
  fireEvent.blur(field());
  resetSelection();
  const elsewhere = document.createElement("p");
  elsewhere.textContent = "outside";
  document.body.append(elsewhere);
  caretIn(elsewhere, 0, 3);
  fireEvent.blur(field());
  fireEvent.click(bold);
  assert.deepEqual(changes, []);
  elsewhere.remove();
});

test("a blur with the selection in the field saves it, and a click then formats it", () => {
  const changes: string[] = [];
  render(<RichTextInput value="one two" onChange={(next) => changes.push(next)} />);
  field().focus = () => {};
  caretIn(field(), 0, 3);
  fireEvent.blur(field());
  resetSelection();
  fireEvent.click(screen.getByRole("button", { name: en.toolbar.bold }));
  assert.equal(field().querySelector("strong")?.textContent, "one");
});
