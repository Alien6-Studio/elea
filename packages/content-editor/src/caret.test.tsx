import "./test/dom.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import { caretOnEdgeLine, fieldFullySelected, selectionOffsets, textPoint } from "./caret.js";
import { selectText } from "./test/dom.js";

test("text fields report their edge lines from the value and the caret", () => {
  const area = document.createElement("textarea");
  area.value = "first\nsecond\nthird";
  document.body.append(area);
  area.setSelectionRange(2, 2);
  assert.equal(caretOnEdgeLine(area, -1), true);
  assert.equal(caretOnEdgeLine(area, 1), false);
  area.setSelectionRange(8, 8);
  assert.equal(caretOnEdgeLine(area, -1), false);
  assert.equal(caretOnEdgeLine(area, 1), false);
  area.setSelectionRange(15, 15);
  assert.equal(caretOnEdgeLine(area, 1), true);
  // A selection spanning lines: the moving end decides
  area.setSelectionRange(2, 15);
  assert.equal(caretOnEdgeLine(area, 1), true);
  assert.equal(caretOnEdgeLine(area, -1), true);
  assert.equal(fieldFullySelected(area), false);
  area.setSelectionRange(0, area.value.length);
  assert.equal(fieldFullySelected(area), true);
  area.value = "";
  assert.equal(fieldFullySelected(area), true);
  area.remove();
  // Anything that is not a field counts as an edge and as nothing to widen
  assert.equal(caretOnEdgeLine(null, 1), true);
  assert.equal(fieldFullySelected(null), false);
  assert.equal(fieldFullySelected(document.body), false);
});

test("rich text fields read the selection geometry, empty under jsdom, and whether all the text is selected", () => {
  const editable = document.createElement("div");
  editable.setAttribute("contenteditable", "true");
  editable.textContent = "Hello world";
  document.body.append(editable);
  assert.equal(caretOnEdgeLine(editable, 1), true);
  assert.equal(fieldFullySelected(editable), false);
  selectText(editable, 0, 11);
  assert.equal(fieldFullySelected(editable), true);
  assert.equal(caretOnEdgeLine(editable, -1), true);
  selectText(editable, 0, 5);
  assert.equal(fieldFullySelected(editable), false);
  // Layout present: a caret on the first of two lines has a line below
  const range = globalThis.getSelection()?.getRangeAt(0) as Range;
  range.getBoundingClientRect = () => ({ top: 0, bottom: 20, height: 20, width: 5, left: 0, right: 5, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
  editable.getBoundingClientRect = () => ({ top: 0, bottom: 40, height: 40, width: 200, left: 0, right: 200, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
  Range.prototype.cloneRange = function cloneRange(this: Range) { return this; };
  assert.equal(caretOnEdgeLine(editable, -1), true);
  assert.equal(caretOnEdgeLine(editable, 1), false);
  editable.textContent = "";
  assert.equal(fieldFullySelected(editable), true);
  editable.remove();
});

test("a plain-text offset resolves across text nodes and past the end falls on the root", () => {
  const field = document.createElement("div");
  field.innerHTML = "ab<strong>cd</strong>";
  assert.deepEqual(textPoint(field, 1), [field.firstChild, 1]);
  assert.deepEqual(textPoint(field, 3), [field.querySelector("strong")?.firstChild, 1]);
  assert.deepEqual(textPoint(field, 9), [field, 2]);
  assert.deepEqual(textPoint(field, -1), [field.firstChild, 0]);
});

test("a missing range has no offsets", () => {
  assert.equal(selectionOffsets(document.createElement("div"), null), undefined);
});

test("fields without a text selection are read as wholly unselected", () => {
  const number = document.createElement("input");
  number.type = "number";
  number.value = "42";
  document.body.append(number);
  assert.equal(number.selectionStart, null);
  assert.equal(caretOnEdgeLine(number, -1), true);
  assert.equal(caretOnEdgeLine(number, 1), true);
  assert.equal(fieldFullySelected(number), false);
  number.remove();
});

test("a caret without height still counts as one line of the field", () => {
  const editable = document.createElement("div");
  editable.setAttribute("contenteditable", "true");
  editable.textContent = "Hello";
  document.body.append(editable);
  selectText(editable, 2, 2);
  const rect = (top: number, height: number, width: number) => ({ top, bottom: top + height, height, width, left: 0, right: width, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;
  const original = Range.prototype.getBoundingClientRect;
  Range.prototype.getBoundingClientRect = () => rect(0.5, 0, 1);
  editable.getBoundingClientRect = () => rect(0, 40, 200);
  try {
    assert.equal(caretOnEdgeLine(editable, -1), true);
    assert.equal(caretOnEdgeLine(editable, 1), false);
  } finally {
    Range.prototype.getBoundingClientRect = original;
  }
  editable.remove();
});
