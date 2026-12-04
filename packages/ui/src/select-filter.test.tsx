import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { LabelsProvider } from "./LabelsProvider.js";
import { fr } from "./labels.js";
import { Select } from "./Select.js";
import axe from "axe-core";

afterEach(cleanup);

const options = [{ value: "draft", label: "Draft" }, { value: "live", label: "Live" }, { value: "gone", label: "Archived" }];

function Filter({ start = [] as string[] }) {
  const [value, onChange] = useState(start);
  return <LabelsProvider labels={fr}><Select multiple presentation="filter" label="Status" options={options} value={value} onChange={onChange} /></LabelsProvider>;
}
const trigger = () => screen.getByRole("combobox");

test("a filter reads its label, then the value, then the count", () => {
  render(<Filter />);
  assert.equal(trigger().textContent, "Status");
  fireEvent.click(trigger());
  fireEvent.click(screen.getByRole("option", { name: "Draft" }));
  assert.equal(trigger().textContent, "StatusDraft");
  fireEvent.click(screen.getByRole("option", { name: "Live" }));
  assert.equal(trigger().textContent, "Status2");
  assert.equal(trigger().getAttribute("aria-labelledby")?.split(" ").length, 2);
});

test("the clear action empties the filter and gives the focus back", () => {
  render(<Filter start={["live"]} />);
  trigger().focus();
  fireEvent.click(trigger());
  fireEvent.click(screen.getByRole("button", { name: "Effacer" }));
  assert.equal(screen.queryByRole("listbox"), null);
  assert.equal(trigger().textContent, "Status");
  assert.equal(document.activeElement, trigger());
});

test("there is nothing to clear until something is chosen", () => {
  render(<Filter />);
  fireEvent.click(trigger());
  assert.equal(screen.queryByRole("button", { name: "Effacer" }), null);
});

test("Tab leaves the list open so the keyboard reaches the clear action", () => {
  render(<Filter start={["draft"]} />);
  fireEvent.click(trigger());
  fireEvent.keyDown(trigger(), { key: "Tab" });
  assert.ok(screen.getByRole("listbox"));
  assert.ok(screen.getByRole("button", { name: "Effacer" }));
});

test("Escape on the clear action returns focus to the filter and is consumed inside a modal", () => {
  let dismissed = false;
  render(<div role="dialog" onKeyDown={e => { if (e.key === "Escape" && !e.defaultPrevented) dismissed = true; }}>
    <Filter start={["draft"]} />
  </div>);
  fireEvent.click(trigger());
  const clear = screen.getByRole("button", { name: "Effacer" });
  clear.focus();
  fireEvent.keyDown(clear, { key: "Escape" });
  assert.equal(screen.queryByRole("listbox"), null);
  assert.equal(document.activeElement, trigger());
  assert.equal(dismissed, false);
});

test("a single filter offers the clear action when the host handles it, and passes an audit", async () => {
  let cleared = false;
  const { container } = render(<LabelsProvider labels={fr}><Select presentation="filter" label="Status" options={options} value="live" onChange={() => undefined} onClear={() => { cleared = true; }} /></LabelsProvider>);
  fireEvent.click(trigger());
  assert.equal((await axe.run(container)).violations.length, 0);
  fireEvent.click(screen.getByRole("button", { name: "Effacer" }));
  assert.ok(cleared);
});

test("the first row toggles only enabled choices across groups and never enters form data", async () => {
  const values = [
    { value: "news", label: "News", group: "Desk" },
    { value: "lock", label: "Locked", group: "Desk", disabled: true },
    { value: "", label: "Unassigned", group: "Other" },
    { value: "draft", label: "Draft", group: "Other" },
  ];
  function BulkFilter() {
    const [value, onChange] = useState(["lock", "retired", "news"]);
    return <form aria-label="Queue"><LabelsProvider labels={fr}>
      <Select multiple selectAll presentation="filter" label="Status" name="status" options={values}
        value={value} onChange={onChange} labels={{ unselectAll: "Retirer les choix actifs" }} />
    </LabelsProvider></form>;
  }
  const { container } = render(<BulkFilter />);
  const submitted = () => new window.FormData(screen.getByRole<HTMLFormElement>("form")).getAll("status");
  const press = (key: string) => fireEvent.keyDown(trigger(), { key });
  const active = () => document.getElementById(trigger().getAttribute("aria-activedescendant")!);
  trigger().focus();
  press("ArrowDown");
  assert.equal(active(), screen.getAllByRole("option")[0]);
  assert.equal(active()?.textContent, "Tout sélectionner");
  press(" ");
  assert.deepEqual(submitted(), ["lock", "retired", "news", "", "draft"]);
  assert.equal(active()?.textContent, "Retirer les choix actifs");
  press("End");
  assert.equal(active()?.textContent, "Draft");
  press("Home");
  press("Enter");
  assert.deepEqual(submitted(), ["lock", "retired"]);
  fireEvent.click(screen.getByRole("option", { name: "Unassigned" }));
  assert.deepEqual(submitted(), ["lock", "retired", ""]);
  fireEvent.click(screen.getByRole("option", { name: "Tout sélectionner" }));
  assert.deepEqual(submitted(), ["lock", "retired", "", "news", "draft"]);
  assert.equal(document.activeElement, trigger());
  assert.equal((await axe.run(container)).violations.length, 0);
});

test("bulk selection is opt-in and unavailable when every choice is disabled", () => {
  const config = { multiple: true as const, label: "Desks", value: [], options: [{ value: "one", label: "One", disabled: true }],
    onChange: () => assert.fail("Disabled choices cannot change") };
  const { rerender } = render(<Select {...config} />);
  fireEvent.click(trigger());
  assert.equal(screen.queryByRole("option", { name: "Select all" }), null);
  rerender(<Select {...config} selectAll />);
  const bulk = screen.getByRole("option", { name: "Select all" });
  assert.equal(bulk.getAttribute("aria-disabled"), "true");
  fireEvent.click(bulk);
  fireEvent.keyDown(trigger(), { key: "Home" });
  fireEvent.keyDown(trigger(), { key: "Enter" });
  rerender(<Select {...config} selectAll options={[]} />);
  assert.equal(screen.getAllByRole("option").length, 1);
  assert.equal(bulk.getAttribute("aria-disabled"), "true");
});
