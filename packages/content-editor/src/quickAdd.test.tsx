import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QuickAddButtons } from "./QuickAddButtons.js";

afterEach(cleanup);

test("pressing a button of the add bar does not take the focus from the field", () => {
  render(<QuickAddButtons row types={["paragraph"]} onAdd={() => {}} />);
  const button = screen.getAllByRole("button")[0]!;
  assert.equal(fireEvent.mouseDown(button), false);
});

test("pressing an entry of the add menu is left to the browser", () => {
  render(<QuickAddButtons types={["paragraph"]} onAdd={() => {}} />);
  assert.equal(fireEvent.mouseDown(screen.getByRole("menuitem")), true);
});
