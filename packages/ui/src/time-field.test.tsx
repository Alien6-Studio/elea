import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { TimeField, joinDateTime, splitDateTime, type TimeFieldProps } from "./TimeField.js";

afterEach(cleanup);

const labels = { hour: "Hour", minute: "Minute", period: "AM or PM", am: "AM", pm: "PM" };

function Example(props: Partial<TimeFieldProps>) {
  const [value, setValue] = useState<string | null>(props.value ?? null);
  return <form><TimeField label="Opens" locale="fr-FR" labels={labels} {...props} value={value} name="opens" onChange={time => { setValue(time); props.onChange?.(time); }} /></form>;
}

const part = (name: string) => screen.getByLabelText<HTMLInputElement>(name);
const edit = (name: string, value: string) => fireEvent.change(part(name), { target: { value } });
const submitted = () => document.querySelector<HTMLInputElement>('input[name="opens"]')!.value;

test("a 24-hour locale takes hours and minutes and publishes HH:mm", () => {
  render(<Example />);
  assert.equal(screen.queryByLabelText("AM or PM"), null);
  part("Hour").focus();
  edit("Hour", "9");
  fireEvent.blur(part("Hour"));
  assert.equal(part("Hour").value, "09");
  edit("Minute", "05");
  assert.equal(submitted(), "09:05");
  edit("Minute", "");
  assert.equal(submitted(), "");
});

test("a 12-hour locale shows the period and publishes the 24-hour time", () => {
  render(<Example locale="en-US" value="15:30" />);
  assert.equal(part("Hour").value, "03");
  assert.equal(part("AM or PM").value, "pm");
  fireEvent.change(part("AM or PM"), { target: { value: "am" } });
  assert.equal(submitted(), "03:30");
  edit("Hour", "12");
  assert.equal(submitted(), "00:30");
});

test("arrow keys step minutes by `step` and wrap hours", () => {
  render(<Example value="23:00" step={15} />);
  fireEvent.keyDown(part("Minute"), { key: "ArrowUp" });
  assert.equal(submitted(), "23:15");
  fireEvent.keyDown(part("Hour"), { key: "ArrowUp" });
  assert.equal(submitted(), "00:15");
});

test("min, max and step refuse times outside them", () => {
  render(<Example min="08:00" max="18:00" step={15} />);
  edit("Hour", "07");
  edit("Minute", "30");
  assert.equal(submitted(), "");
  edit("Hour", "09");
  assert.equal(submitted(), "09:30");
  edit("Minute", "20");
  assert.equal(submitted(), "");
});

test("date and time join into one value and split back", () => {
  assert.equal(joinDateTime("2026-03-04", "09:30"), "2026-03-04T09:30");
  assert.equal(joinDateTime("2026-03-04", null), null);
  assert.deepEqual(splitDateTime("2026-03-04T09:30"), { date: "2026-03-04", time: "09:30" });
  assert.deepEqual(splitDateTime(null), { date: null, time: null });
});

test("the field passes an accessibility audit", async () => {
  const { container } = render(<Example locale="en-US" value="09:30" />);
  const { violations } = await axe.run(container);
  assert.deepEqual(violations.map(violation => violation.id), []);
});
