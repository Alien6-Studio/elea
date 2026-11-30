import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, render, screen } from "@testing-library/react";
import { CalendarGrid } from "./Calendar.js";
import { DateField } from "./DateField.js";
import { LabelsProvider } from "./LabelsProvider.js";
import { MultiSelect } from "./MultiSelect.js";
import { Pagination } from "./Pagination.js";
import { PhoneInput } from "./PhoneInput.js";
import { en, fr } from "./labels.js";

afterEach(cleanup);
const noop = () => undefined;

function Everything() {
  return (
    <>
      <Pagination page={2} pageCount={3} onPageChange={noop} />
      <MultiSelect label="Zones" options={[]} value={["a"]} onChange={noop} creatable />
      <DateField label="Date" locale="fr" value="2026-03-02" onChange={noop} />
      <CalendarGrid label="Mois" locale="fr" value={null} onSelect={noop} />
      <PhoneInput locale="fr" country="FR" onCountryChange={noop} value="" onValueChange={noop} />
    </>
  );
}

test("a labels provider names the controls of every component below it", () => {
  render(<LabelsProvider labels={fr}><Everything /></LabelsProvider>);
  assert.ok(screen.getByRole("navigation", { name: "Pagination" }));
  assert.ok(screen.getByRole("button", { name: "Précédent" }));
  assert.ok(screen.getByRole("button", { name: "Retirer a" }));
  assert.ok(screen.getByLabelText("Jour"));
  assert.ok(screen.getByRole("button", { name: "Ouvrir le calendrier" }));
  assert.ok(screen.getAllByRole("button", { name: "Mois suivant" }).length >= 1);
  assert.ok(screen.getByRole("combobox", { name: "Pays" }));
});

test("a labels prop overrides the provider, key by key", () => {
  render(<LabelsProvider labels={en}><Pagination page={2} pageCount={3} onPageChange={noop} labels={{ ...en.pagination, previous: "Back" }} /></LabelsProvider>);
  assert.ok(screen.getByRole("button", { name: "Back" }));
  assert.ok(screen.getByRole("button", { name: "Next" }));
});

test("a component with neither a provider nor labels says what is missing", () => {
  const error = console.error;
  console.error = noop;
  try {
    assert.throws(() => render(<Pagination page={1} pageCount={2} onPageChange={noop} />), /labels of pagination are missing/);
  } finally {
    console.error = error;
  }
});
