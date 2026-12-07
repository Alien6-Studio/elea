import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CardNumberInput, IbanInput, SirenInput } from "./IdentifierInput.js";

afterEach(cleanup);

const labels = { label: "Identifier", segmentLabel: (index: number, count: number) => `Block ${index + 1} of ${count}` };
const blocks = () => screen.getAllByRole<HTMLInputElement>("textbox");
const contents = () => blocks().map(input => input.value);
const paste = (input: HTMLInputElement, text: string) =>
  fireEvent.paste(input, { clipboardData: { getData: () => text } });
const edit = (input: HTMLInputElement, text: string) =>
  fireEvent.input(input, { target: { value: text }, inputType: "insertReplacementText" });

test("a known country prefix opens its whole layout before the blocks are filled, and the keys cross the empty ones", () => {
  render(<IbanInput {...labels} required />);
  assert.deepEqual(contents(), ["", ""]);
  edit(blocks()[0]!, "GB");
  assert.deepEqual(contents(), ["GB", "", "", "", "", ""]);
  assert.equal(blocks()[0]!.required, true);
  assert.equal(blocks()[1]!.required, false);
  edit(blocks()[4]!, "1234");
  assert.deepEqual(contents(), ["GB", "", "", "", "1234", ""]);
  const fifth = blocks()[4]!;
  fifth.setSelectionRange(0, 0);
  fireEvent.keyDown(fifth, { key: "ArrowLeft" });
  assert.equal(document.activeElement, blocks()[3]);
  const sixth = blocks()[5]!;
  sixth.focus();
  fireEvent.keyDown(sixth, { key: "Backspace" });
  assert.equal(document.activeElement, blocks()[4]);
});

test("backspace beyond the blocks that hold text steps back over the empty ones", () => {
  render(<IbanInput {...labels} />);
  edit(blocks()[0]!, "GB");
  const fourth = blocks()[3]!;
  fourth.focus();
  fireEvent.keyDown(fourth, { key: "Backspace" });
  assert.equal(document.activeElement, blocks()[2]);
  const fifth = blocks()[4]!;
  fifth.focus();
  fireEvent.keyDown(fifth, { key: "ArrowLeft" });
  assert.equal(document.activeElement, blocks()[3]);
});

test("a card regrouped below its blocks drops focus advance instead of moving to a missing block", () => {
  render(<CardNumberInput {...labels} defaultValue="378282246310005" />);
  edit(blocks()[0]!, "3");
  assert.deepEqual(contents(), ["3", "822463", "10005"]);
  const last = blocks()[2]!;
  last.focus();
  edit(last, "10006");
  assert.deepEqual(contents(), ["3", "822463", "10006"]);
  assert.equal(document.activeElement, last);
});

test("a shorter card number keeps the longer tail in a block of its own", () => {
  render(<CardNumberInput {...labels} defaultValue="42424242424242429" />);
  assert.equal(blocks().length, 5);
  edit(blocks()[1]!, "42");
  assert.deepEqual(contents(), ["4242", "42", "4242", "4242", "9"]);
});

test("a read-only identifier ignores typing, and empty or short pastes are handled", () => {
  const { rerender } = render(<SirenInput {...labels} readOnly defaultValue="123456789" />);
  edit(blocks()[0]!, "999");
  assert.deepEqual(contents(), ["123", "456", "789"]);
  rerender(<SirenInput {...labels} defaultValue="123456789" />);
  paste(blocks()[0]!, "  ");
  assert.deepEqual(contents(), ["123", "456", "789"]);
  const second = blocks()[1]!;
  second.setSelectionRange(3, 3);
  paste(second, "");
  assert.deepEqual(contents(), ["123", "456", "789"]);
  const first = blocks()[0]!;
  first.setSelectionRange(0, 2);
  paste(first, "5");
  assert.equal(contents().join(""), "53456789");
});

test("arrow keys with a modifier or a selection stay with the browser", () => {
  render(<SirenInput {...labels} defaultValue="123456789" />);
  const second = blocks()[1]!;
  second.focus();
  second.setSelectionRange(0, 0);
  assert.equal(fireEvent.keyDown(second, { key: "ArrowLeft", ctrlKey: true }), true);
  second.setSelectionRange(0, 2);
  assert.equal(fireEvent.keyDown(second, { key: "ArrowLeft" }), true);
  assert.equal(document.activeElement, second);
});
