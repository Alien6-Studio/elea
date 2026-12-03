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
