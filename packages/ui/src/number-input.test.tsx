import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Field } from "./Field.js";
import { NumberInput, type NumberInputProps } from "./NumberInput.js";

afterEach(cleanup);

function Example(props: Partial<NumberInputProps>) {
  const [value, setValue] = useState<number | null>(12.5);
  return <form aria-label="Print">
    <Field label="Allowance" help="Print budget">{control =>
      <NumberInput {...control} unit="%" name="rate" locale="fr-FR" value={value} onChange={setValue} {...props} />}
    </Field>
    <output>{JSON.stringify(value)}</output>
  </form>;
}
const field = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Allowance" });
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const submitted = () => new window.FormData(screen.getByRole<HTMLFormElement>("form")).get("rate");

test("a percentage accepts both decimal marks, preserves the draft and submits unscaled numbers", () => {
  render(<Example />);
  assert.equal(field().value, "12,5");
  assert.equal(field().inputMode, "decimal");
  assert.equal(field().getAttribute("aria-describedby")?.split(" ").map(id => document.getElementById(id)?.textContent).join(" "), "Print budget %");
  type("15.");
  assert.equal(field().value, "15.");
  assert.equal(submitted(), "15");
  type("15.125");
  fireEvent.blur(field());
  assert.equal(field().value, "15,125");
  assert.equal(submitted(), "15.125");
  type("-0,375");
  assert.equal(submitted(), "-0.375");
  type("");
  assert.equal(screen.getByRole("status").textContent, "null");
  assert.equal(submitted(), "");
  assert.equal(field().checkValidity(), true);
});

test("incomplete or out-of-range numbers stay editable and prevent native submission", () => {
  const { rerender } = render(<Example min={10} max={100} required />);
  for (const text of ["", "-", ".", "1", "101", "1.2,3", "Infinity", "0x10", "1e2"]) {
    type(text);
    assert.equal(field().value, text);
    assert.equal(submitted(), "");
    assert.equal(field().checkValidity(), false);
  }
  for (const text of ["10", "100"]) {
    type(text);
    assert.equal(field().checkValidity(), true);
    assert.equal(submitted(), text);
  }
  type("9");
  rerender(<Example min={0} max={100} value={0} />);
  assert.equal(field().value, "0");
  assert.equal(submitted(), "0");
  rerender(<Example disabled />);
  assert.equal(submitted(), null);
});

test("localized digits and minus signs round-trip, and an external value replaces the draft", () => {
  const ref = createRef<HTMLInputElement>();
  const onChange = (next: number | null) => assert.equal(next, -12.75);
  const props = { unit: "kg", locale: "ar-EG", "aria-label": "Mass", value: -12.5, onChange };
  const { rerender } = render(<NumberInput {...props} ref={ref} />);
  const number = new Intl.NumberFormat("ar-EG", { useGrouping: false });
  assert.equal(ref.current?.value, number.format(-12.5));
  fireEvent.change(ref.current!, { target: { value: number.format(-12.75) } });
  rerender(<NumberInput {...props} ref={ref} locale="en" value={1.23456789012345} readOnly />);
  assert.equal(ref.current?.value, "1.23456789012345");
  assert.equal(ref.current?.readOnly, true);
  assert.match(renderToStaticMarkup(<NumberInput {...props} />), /kg/);
});
