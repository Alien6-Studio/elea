import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "./Table.js";
import { TableRowToggle } from "./TableRowDetail.js";

afterEach(cleanup);

function Rows({ initial = false }: { initial?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <Table label="Clients">
      <TableHead><TableRow><TableHeaderCell>Open</TableHeaderCell><TableHeaderCell>Client</TableHeaderCell><TableHeaderCell>Amount</TableHeaderCell></TableRow></TableHead>
      <TableBody>
        <TableRow expanded={open} detail={<input aria-label="Amount of Acme" />}>
          <TableCell><TableRowToggle label="Details of Acme" onToggle={() => setOpen(!open)} /></TableCell>
          <TableCell>Acme</TableCell>
          <TableCell>1 200</TableCell>
        </TableRow>
        <TableRow><TableCell /><TableCell>Globex</TableCell><TableCell>800</TableCell></TableRow>
      </TableBody>
    </Table>
  );
}

test("the toggle states and controls the detail, which spans every column under its row", () => {
  render(<Rows />);
  const toggle = screen.getByRole("button", { name: "Details of Acme" });
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(screen.queryByLabelText("Amount of Acme"), null);

  fireEvent.click(toggle);
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  const cell = screen.getByLabelText("Amount of Acme").closest("td")!;
  assert.equal(cell.colSpan, 3);
  assert.equal(cell.parentElement!.id, toggle.getAttribute("aria-controls"));
  assert.equal(cell.parentElement!.previousElementSibling, toggle.closest("tr"));
  assert.equal(document.activeElement, document.body);
});

test("closing from inside the detail returns the focus to the toggle", () => {
  render(<Rows initial />);
  const toggle = screen.getByRole("button", { name: "Details of Acme" });
  screen.getByLabelText("Amount of Acme").focus();
  fireEvent.click(toggle);
  assert.equal(document.activeElement, toggle);
});

test("a row left expanded elsewhere keeps the focus where it was", () => {
  render(<><button type="button">Elsewhere</button><Rows initial /></>);
  const toggle = screen.getByRole("button", { name: "Details of Acme" });
  screen.getByRole("button", { name: "Elsewhere" }).focus();
  fireEvent.click(toggle);
  assert.equal(document.activeElement, screen.getByRole("button", { name: "Elsewhere" }));
});

test("a toggle outside an expandable row says so, and the expanded table passes an axe audit", async () => {
  assert.throws(() => render(<TableRowToggle label="x" onToggle={() => undefined} />), /TableRowToggle belongs in a TableRow/);
  cleanup();
  const { container } = render(<Rows initial />);
  const { violations } = await axe.run(container);
  assert.deepEqual(violations.map((violation) => violation.id), []);
});
