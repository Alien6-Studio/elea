import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TimeField, type TimeFieldProps } from "./TimeField.js";

afterEach(cleanup);

const labels = { hour: "Hour", minute: "Minute", period: "AM or PM", am: "AM", pm: "PM" };

function Example(props: Partial<TimeFieldProps>) {
  const [value, setValue] = useState<string | null>(props.value ?? null);
  return <TimeField label="Opens" locale="fr-FR" labels={labels} {...props} value={value} name="opens" onChange={setValue} />;
}

const part = (name: string) => screen.getByLabelText<HTMLInputElement>(name);
const edit = (name: string, value: string) => fireEvent.change(part(name), { target: { value } });
const submitted = () => document.querySelector<HTMLInputElement>('input[name="opens"]')!.value;
const press = (name: string, key: string, init: object = {}) => fireEvent.keyDown(part(name), { key, ...init });

test("hours outside the clock are not a time, in 24-hour and 12-hour locales", () => {
  render(<Example />);
  edit("Hour", "25");
  edit("Minute", "00");
  assert.equal(submitted(), "");
  assert.equal(part("Hour").getAttribute("aria-invalid"), "true");
  cleanup();
  render(<Example locale="en-US" />);
  edit("Hour", "13");
  edit("Minute", "00");
  assert.equal(submitted(), "");
  edit("Hour", "00");
  assert.equal(submitted(), "");
  edit("Hour", "12");
  assert.equal(submitted(), "00:00");
});

test("a non-digit left in a segment on blur is not published", () => {
  render(<Example />);
  part("Hour").value = "a";
  fireEvent.blur(part("Hour"));
  assert.equal(submitted(), "");
});

test("arrow keys step an empty segment from its own bound", () => {
  render(<Example />);
  press("Minute", "ArrowUp");
  assert.equal(part("Minute").value, "01");
  press("Hour", "ArrowUp");
  assert.equal(part("Hour").value, "00");
  cleanup();
  render(<Example />);
  press("Hour", "ArrowDown");
  assert.equal(part("Hour").value, "23");
});

test("hour stepping wraps at both ends of the 24-hour and 12-hour clocks", () => {
  render(<Example value="23:10" />);
  press("Hour", "ArrowUp");
  assert.equal(submitted(), "00:10");
  press("Hour", "ArrowDown");
  assert.equal(submitted(), "23:10");
  cleanup();
  render(<Example locale="en-US" value="12:10" />);
  assert.equal(part("Hour").value, "12");
  press("Hour", "ArrowUp");
  assert.equal(part("Hour").value, "01");
  press("Hour", "ArrowDown");
  assert.equal(part("Hour").value, "12");
  cleanup();
  render(<Example locale="en-US" />);
  press("Hour", "ArrowUp");
  assert.equal(part("Hour").value, "01");
  cleanup();
  render(<Example locale="en-US" />);
  press("Hour", "ArrowDown");
  assert.equal(part("Hour").value, "12");
});

test("stepping does not leave a valid time for one outside min and max", () => {
  render(<Example value="10:00" max="10:30" />);
  press("Hour", "ArrowUp");
  assert.equal(submitted(), "10:00");
  press("Minute", "ArrowUp");
  assert.equal(submitted(), "10:01");
});

test("other keys, and arrows with a modifier, are left to the input", () => {
  render(<Example value="10:00" />);
  assert.equal(press("Hour", "a"), true);
  assert.equal(press("Hour", "ArrowUp", { shiftKey: true }), true);
  assert.equal(press("Hour", "ArrowUp", { ctrlKey: true }), true);
  assert.equal(submitted(), "10:00");
});

test("horizontal arrows move between segments only at the edge, and follow the text direction", () => {
  render(<Example value="10:20" />);
  const hour = part("Hour");
  const minute = part("Minute");
  hour.focus();
  hour.setSelectionRange(0, 0);
  assert.equal(press("Hour", "ArrowRight"), true);
  hour.setSelectionRange(2, 2);
  assert.equal(press("Hour", "ArrowRight"), false);
  assert.equal(document.activeElement, minute);
  minute.setSelectionRange(1, 1);
  assert.equal(press("Minute", "ArrowLeft"), true);
  minute.setSelectionRange(0, 0);
  assert.equal(press("Minute", "ArrowLeft"), false);
  assert.equal(document.activeElement, hour);
  assert.equal(press("Hour", "ArrowLeft"), true);
  minute.focus();
  minute.setSelectionRange(2, 2);
  assert.equal(press("Minute", "ArrowRight"), true);
  hour.focus();
  hour.style.direction = "rtl";
  hour.setSelectionRange(0, 0);
  assert.equal(press("Hour", "ArrowRight"), true);
  hour.setSelectionRange(2, 2);
  assert.equal(press("Hour", "ArrowLeft"), false);
});

test("a host time replaces the draft that was being typed", () => {
  const { rerender } = render(<TimeField label="Opens" locale="fr-FR" labels={labels} value={null} onChange={() => {}} />);
  edit("Hour", "1");
  assert.equal(part("Hour").value, "1");
  rerender(<TimeField label="Opens" locale="fr-FR" labels={labels} value="10:30" onChange={() => {}} />);
  assert.equal(part("Hour").value, "10");
  assert.equal(part("Minute").value, "30");
});

test("only the primary button selects a segment on mouse down", () => {
  render(<Example />);
  assert.equal(fireEvent.mouseDown(part("Hour"), { button: 0 }), false);
  assert.equal(document.activeElement, part("Hour"));
  assert.equal(fireEvent.mouseDown(part("Minute"), { button: 2 }), true);
  assert.notEqual(document.activeElement, part("Minute"));
});

test("a locale without a literal or a day period falls back to a colon and an explicit period", () => {
  const prototype = Intl.DateTimeFormat.prototype;
  const original = prototype.formatToParts;
  prototype.formatToParts = function (this: Intl.DateTimeFormat, date?: Date | number) {
    return original.call(this, date).filter(({ type }) => type !== "literal" && type !== "dayPeriod");
  };
  try {
    render(<Example locale="en-US" />);
  } finally {
    prototype.formatToParts = original;
  }
  assert.equal(part("AM or PM").tagName, "SELECT");
  assert.equal(document.querySelector(".elea-time-field__separator")?.textContent, ":");
});

test("typing letters or a third digit leaves the segment unchanged", () => {
  render(<Example value="10:20" />);
  edit("Hour", "ab");
  edit("Hour", "123");
  assert.equal(part("Hour").value, "10");
  assert.equal(submitted(), "10:20");
});
