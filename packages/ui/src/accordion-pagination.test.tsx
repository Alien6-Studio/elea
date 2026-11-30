import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { Accordion } from "./Accordion.js";
import { Pagination } from "./Pagination.js";

afterEach(cleanup);

test("a step button keeps its visible word and takes a fuller accessible name", () => {
  const labels = { navigation: "Pagination", previous: "Previous", next: "Next", previousName: "Go to the previous page", page: "Page {page}" };
  render(<Pagination page={2} pageCount={4} onPageChange={() => {}} labels={labels} showLabels />);
  assert.equal(screen.getByRole("button", { name: "Go to the previous page" }).textContent?.includes("Previous"), true);
  assert.ok(screen.getByRole("button", { name: "Next" }));
});

test("accordion actions sit beside the heading, outside its button", async () => {
  const items = [
    { value: "a", label: "Intro", panel: "A", actions: <button type="button">Rename Intro</button> },
    { value: "b", label: "Body", panel: "B" },
    { value: "c", label: "Notes", panel: "C", actions: <button type="button">Rename Notes</button> },
  ];
  const { container } = render(<Accordion items={items} />);
  const rename = screen.getByRole("button", { name: "Rename Intro" });
  assert.equal(rename.closest(".elea-accordion__trigger"), null);
  assert.equal(rename.closest(".elea-accordion__heading"), null);
  assert.equal(screen.getByRole("heading", { name: "Intro" }).textContent, "Intro");
  screen.getByRole("button", { name: "Intro" }).focus();
  fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
  assert.equal(document.activeElement, screen.getByRole("button", { name: "Body" }));
  fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
  assert.equal(document.activeElement, screen.getByRole("button", { name: "Notes" }));
  const { violations } = await axe.run(container);
  assert.deepEqual(violations.map((violation) => violation.id), []);
});
