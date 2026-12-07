import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DataTable, csvFormat, type DataTableColumn, type DataTableLabels, type DataTableProps } from "./DataTable.js";
import { matchesFilter, matchesSearch, plain } from "./data-table-model.js";
import { columnLayout } from "./data-table-widths.js";
import { responsiveColumns } from "./data-table-responsive.js";

afterEach(cleanup);

interface Invoice { id: string; client: string; amount: number | null; note: string }
const invoices: Invoice[] = [
  { id: "a", client: "Globex", amount: 800, note: "Paid" },
  { id: "b", client: "Acme", amount: null, note: "Waiting" },
  { id: "c", client: "Initech", amount: 1200, note: "Late" },
];
const columns: DataTableColumn<Invoice>[] = [
  { id: "client", header: "Client", value: row => row.client, rowHeader: true },
  { id: "amount", header: "Amount", value: row => row.amount, numeric: true },
  { id: "note", header: "Note", value: row => row.note },
];
const labels: DataTableLabels = {
  status: (rows, selected) => (selected ? `${selected} of ${rows} selected` : `${rows} invoices`),
  selectAll: "Select all", selectRow: name => `Select ${name}`, toggleDetail: name => `Details of ${name}`,
  exportTo: format => `Export ${format}`, exportFailed: format => `${format} failed`,
  filters: {
    filters: active => (active ? `Filters (${active})` : "Filters"), filterPanel: "Filter invoices", addFilter: "Add filter", clearFilters: "Clear filters",
    removeFilter: position => `Remove filter ${position}`, filterColumn: position => `Column of filter ${position}`,
    filterOperator: position => `Operator of filter ${position}`, filterValue: position => `Value of filter ${position}`,
    operators: { contains: "contains", equals: "equals", notEquals: "differs from", startsWith: "starts with", endsWith: "ends with", greaterThan: ">", greaterOrEqual: "≥", lessThan: "<", lessOrEqual: "≤", empty: "is empty", notEmpty: "is not empty" },
  },
  columns: { columns: "Columns" },
  pagination: { navigation: "Pagination", previous: "Previous", next: "Next", page: "Page {page}", rowsPerPage: "Rows per page" },
  density: { compact: "Compact" },
};
function Invoices(props: Partial<DataTableProps<Invoice>>) {
  return <DataTable label="Invoices" columns={columns} rows={invoices} rowId={row => row.id} labels={labels} {...props} />;
}
const rowNames = () => screen.queryAllByRole("rowheader").map(cell => cell.textContent);

test("filters read dates, figures and blanks the way the panel describes them", () => {
  const day = new Date(Date.UTC(2026, 0, 2));
  assert.equal(plain(day), "2026-01-02T00:00:00.000Z");
  assert.equal(matchesSearch([day], "2026-01"), true);
  const filter = (operator: Parameters<typeof matchesFilter>[1]["operator"], value: string) => ({ column: "x", operator, value });
  assert.equal(matchesFilter(day, filter("greaterThan", String(day.getTime() - 1)), true), true);
  assert.equal(matchesFilter(5, filter("greaterOrEqual", "5"), true), true);
  assert.equal(matchesFilter(4, filter("greaterOrEqual", "5"), true), false);
  assert.equal(matchesFilter(5, filter("equals", "5"), true), true);
  assert.equal(matchesFilter(5, filter("notEquals", "5"), true), false);
  assert.equal(matchesFilter(null, filter("notEquals", "5"), true), true);
  assert.equal(matchesFilter(null, filter("lessThan", "5"), true), false);
  assert.equal(matchesFilter("", filter("lessOrEqual", "5"), true), false);
  assert.equal(matchesFilter(5, filter("equals", "five"), true), true);
  assert.equal(matchesFilter("Acme", filter("equals", "acme"), false), true);
  assert.equal(matchesFilter("Acme", filter("notEquals", "acme"), false), false);
  assert.equal(matchesFilter("Acme", filter("startsWith", "ac"), false), true);
  assert.equal(matchesFilter("Acme", filter("endsWith", "me"), false), true);
  assert.equal(matchesFilter(5, filter("lessOrEqual", "5"), true), true);
  assert.equal(matchesFilter(3, filter("lessThan", "5"), true), true);
  assert.equal(matchesFilter(null, filter("empty", ""), false), true);
  assert.equal(matchesFilter("x", filter("empty", ""), false), false);
  assert.equal(matchesFilter(null, filter("notEmpty", ""), false), false);
  assert.equal(matchesFilter("x", filter("notEmpty", ""), false), true);
});

test("column widths separate fixed, flexible and measured tracks", () => {
  assert.equal(columnLayout([{}, {}], 1), undefined);
  assert.deepEqual(columnLayout([{ width: 120 }, {}], 1), { minWidth: "calc(2.5rem + 120px + 8rem)", widths: ["2.5rem", "120px", "auto"], tracks: undefined });
  assert.deepEqual(columnLayout([{ width: "2fr" }, { width: "calc(10% + 2rem)" }, {}], 0),
    { minWidth: "calc(8rem + 8rem + 8rem)", widths: ["auto", "calc(10% + 2rem)", "auto"], tracks: "2fr calc(10% + 2rem) 1fr" });
});

test("columns fold by priority and the row name never folds", () => {
  const ranked = columns.map((column, index) => ({ ...column, priority: index }));
  const result = responsiveColumns(ranked, { cardsBelow: 100, columnMinWidth: 100 }, 250, false, false);
  assert.deepEqual(result.folded.map(column => column.id), ["note"]);
  assert.deepEqual(responsiveColumns(ranked, undefined, 250, false, false).folded, []);
  assert.equal(responsiveColumns(ranked, { cardsBelow: 100 }, 50, false, false).cards, true);
  const anonymous = columns.map(({ rowHeader: _rowHeader, ...column }) => ({ ...column, priority: 1 }));
  assert.deepEqual(responsiveColumns(anonymous, { cardsBelow: 100 }, 300, false, false).folded.map(column => column.id), ["amount", "note"]);
});

class Observer {
  static all: Observer[] = [];
  constructor(readonly notify: (entries: { contentRect: { width: number } }[]) => void) { Observer.all.push(this); }
  observe() {}
  disconnect() {}
}
function observing(t: { after: (callback: () => void) => void }) {
  Observer.all = [];
  const observer = Object.getOwnPropertyDescriptor(window, "ResizeObserver");
  const rect = window.Element.prototype.getBoundingClientRect;
  Object.defineProperty(window, "ResizeObserver", { configurable: true, value: Observer });
  window.Element.prototype.getBoundingClientRect = function (this: Element) {
    const width = this.tagName === "I" ? 90 : 0;
    return { width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
  };
  t.after(() => {
    if (observer) Object.defineProperty(window, "ResizeObserver", observer);
    else Reflect.deleteProperty(window, "ResizeObserver");
    window.Element.prototype.getBoundingClientRect = rect;
  });
  return (width: number) => act(() => { for (const each of Observer.all) each.notify([{ contentRect: { width } }]); });
}

test("a sized table keeps its minimum width while columns fold, and measures fractional tracks", t => {
  const resize = observing(t);
  const sized = columns.map((column, index) => ({ ...column, width: [120, "35%", "8rem"][index], priority: index === 1 ? 2 : 0 }));
  const { rerender } = render(<Invoices columns={sized} responsive={{ cardsBelow: 300, columnMinWidth: 155 }} />);
  resize(400);
  assert.deepEqual(screen.getAllByRole("columnheader").map(cell => cell.textContent), ["Client", "Note"]);
  assert.match(screen.getByRole("table").style.minWidth, /^calc\(/);
  const flexible = columns.map((column, index) => ({ ...column, width: ["1fr", "30%", 100][index] }));
  rerender(<Invoices columns={flexible} />);
  const table = screen.getByRole("table");
  assert.deepEqual([...table.querySelectorAll("col")].map(col => col.style.width), ["90px", "90px", "90px"]);
  assert.equal(document.querySelector(".elea-data-table__measure")?.firstElementChild?.children.length, 3);
});

test("cards without controls, an empty list of cards and unnamed rows read plainly", t => {
  const resize = observing(t);
  const { rerender } = render(<Invoices responsive={{ cardsBelow: 300 }} empty="Nothing" />);
  resize(200);
  assert.equal(document.querySelector(".elea-data-table__card-controls"), null);
  assert.equal(screen.getAllByRole("listitem").length, 3);
  rerender(<Invoices responsive={{ cardsBelow: 300 }} rows={[]} empty={<p>Nothing</p>} />);
  assert.equal(screen.getByText("Nothing").parentElement?.tagName, "SECTION");
  rerender(<Invoices responsive={{ cardsBelow: 300 }} selectable rows={invoices} columns={[{ ...columns[1]!, rowHeader: true }]} />);
  assert.ok(screen.getByRole("checkbox", { name: "Select" }));
});

test("a column of facts without a checklist leaves the widths free", () => {
  const faceted = [{ ...columns[0]!, facts: [{ id: "initial", header: "Initial", value: (row: Invoice) => row.client.slice(0, 1) }] }, columns[1]!];
  render(<Invoices columns={faceted} />);
  assert.equal(screen.getByRole("table").style.tableLayout, "");
  assert.equal(screen.getAllByRole("columnheader").length, 2);
});

test("a server table without a total counts the rows it holds", () => {
  render(<Invoices serverSide pageSize={2} />);
  assert.equal(screen.getByRole("status").textContent, "3 invoices");
  assert.equal(screen.getAllByRole("rowheader").length, 3);
});

test("the density switch toggles back and the page size can change", () => {
  const sizes: number[] = [];
  render(<Invoices defaultPageSize={2} pageSizes={[2, 4]} onPageSizeChange={size => sizes.push(size)} />);
  const compact = screen.getByRole("button", { name: "Compact" });
  fireEvent.click(compact);
  fireEvent.click(compact);
  assert.equal(compact.getAttribute("aria-pressed"), "false");
  fireEvent.click(screen.getByRole("combobox", { name: "Rows per page" }));
  fireEvent.click(screen.getByRole("option", { name: "4" }));
  assert.deepEqual(sizes, [4]);
  assert.equal(screen.getAllByRole("rowheader").length, 3);
});

test("filters edit in place beside others, unknown columns read as text and columns can be hidden again", () => {
  const filters = [{ column: "ghost", operator: "contains" as const, value: "" }, { column: "client", operator: "equals" as const, value: "x" }];
  render(<Invoices defaultFilters={filters} />);
  fireEvent.click(screen.getByRole("button", { name: "Filters (1)" }));
  fireEvent.click(screen.getByRole("combobox", { name: "Column of filter 2" }));
  fireEvent.click(screen.getByRole("option", { name: "Note" }));
  assert.equal(screen.getByRole("combobox", { name: "Operator of filter 2" }).textContent, "equals");
  fireEvent.click(screen.getByRole("combobox", { name: "Column of filter 1" }));
  fireEvent.click(screen.getByRole("option", { name: "Amount" }));
  fireEvent.click(screen.getByRole("combobox", { name: "Operator of filter 1" }));
  fireEvent.click(screen.getByRole("option", { name: "≥" }));
  assert.equal(screen.getByRole("combobox", { name: "Operator of filter 1" }).textContent, "≥");
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  assert.equal(screen.queryByRole("combobox", { name: "Column of filter 1" }), null);
  assert.equal(rowNames().length, 3);
  cleanup();
  render(<Invoices labels={{ ...labels, status: (rows) => `${rows} rows` }} />);
  fireEvent.click(screen.getByRole("button", { name: "Columns" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Note" }));
  assert.equal(screen.getAllByRole("columnheader").length, 2);
  fireEvent.click(screen.getByRole("checkbox", { name: "Note" }));
  assert.equal(screen.getAllByRole("columnheader").length, 3);
});

test("an export bar is hidden from sight only when it has no formats", () => {
  const { rerender } = render(<Invoices statusVisibility="sr-only" />);
  assert.ok(document.querySelector(".elea-data-table__toolbar.elea-data-table__sr-only"));
  rerender(<Invoices statusVisibility="sr-only" formats={[csvFormat()]} />);
  assert.equal(document.querySelector(".elea-data-table__toolbar.elea-data-table__sr-only"), null);
  assert.ok(document.querySelector("output.elea-data-table__sr-only"));
});

test("an open column checklist holds the table width until it closes", async () => {
  const filtered = columns.map(column => ({ ...column, columnFilter: { options: [{ value: "x", label: "X" }] } }));
  render(<Invoices columns={filtered} />);
  const funnel = () => screen.getAllByRole("combobox", { name: /^Filter Client/ })[0]!;
  fireEvent.click(funnel());
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
  assert.equal(screen.getByRole("table").style.tableLayout, "fixed");
  fireEvent.keyDown(funnel(), { key: "Escape" });
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
  assert.equal(screen.getByRole("table").style.tableLayout, "");
});
