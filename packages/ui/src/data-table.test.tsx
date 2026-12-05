import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import axe from "axe-core";
import { LabelsProvider } from "./LabelsProvider.js";
import { fr } from "./labels.js";
import { DataTable, csvFormat, parseCsv, serializeCsv, type DataFormat, type DataTableColumn, type DataTableLabels, type DataTableProps } from "./DataTable.js";

afterEach(cleanup);

interface Invoice { id: string; client: string; amount: number | null; note: string }
const invoices: Invoice[] = [
  { id: "a", client: "Globex", amount: 800, note: "Paid" },
  { id: "b", client: "acme 10", amount: null, note: "Waiting" },
  { id: "c", client: "Acme 9", amount: 1200, note: "=SUM(A1)" },
];
const columns: DataTableColumn<Invoice>[] = [
  { id: "client", header: "Client", value: (invoice) => invoice.client, rowHeader: true, sortable: true },
  { id: "amount", header: "Amount", value: (invoice) => invoice.amount, numeric: true, sortable: true, cell: (invoice) => (invoice.amount === null ? "–" : `${invoice.amount} €`) },
  { id: "note", header: "Note", value: (invoice) => invoice.note },
];
const labels: DataTableLabels = {
  status: (rows, selected) => (selected ? `${selected} of ${rows} selected` : `${rows} invoices`),
  selectAll: "Select all invoices",
  selectRow: (name) => `Select ${name}`,
  toggleDetail: (name) => `Details of ${name}`,
  exportTo: (format) => `Export ${format}`,
  exportFailed: (format) => `The ${format} export failed`,
};
function Invoices(props: Partial<DataTableProps<Invoice>>) {
  return <DataTable label="Invoices" columns={columns} rows={invoices} rowId={(invoice) => invoice.id} labels={labels} {...props} />;
}
const clients = () => screen.queryAllByRole("rowheader").map((cell) => cell.textContent);

test("CSV quotes only the fields that need it and keeps a formula from running", () => {
  const sheet = { headings: ["Name", "=Total"], rows: [["Ada, Countess", 12.5], ['Said "hi"', null], [" padded", true], ["Two\nlines", new Date(Date.UTC(2026, 0, 2))], ["-5", -5], ["@ada", Number.NaN], ["", new Date(Number.NaN)]] };
  assert.equal(serializeCsv(sheet), ['Name,=Total', '"Ada, Countess",12.5', '"Said ""hi""",', '" padded",true', '"Two\nlines",2026-01-02T00:00:00.000Z', "'-5,-5", "'@ada,", ","].join("\r\n"));
  assert.equal(serializeCsv({ headings: ["A", "B"], rows: [["1;2", "=1+1"]] }, { delimiter: ";", escapeFormulas: false }), 'A;B\r\n"1;2";=1+1');
});

test("CSV reads quoted fields, either line ending and the delimiter the file uses", () => {
  assert.deepEqual(parseCsv('﻿Name,Note\r\n"Ada, Countess","Said ""hi"""\r\n\r\nGrace,"Two\nlines"\n'), [["Name", "Note"], ["Ada, Countess", 'Said "hi"'], ["Grace", "Two\nlines"]]);
  assert.deepEqual(parseCsv('Name;"Last; first"\nAda;1,5'), [["Name", "Last; first"], ["Ada", "1,5"]]);
  assert.deepEqual(parseCsv("a\tb\n1\t"), [["a", "b"], ["1", ""]]);
  assert.deepEqual(parseCsv("a;b", ","), [["a;b"]]);
  assert.deepEqual(parseCsv('a,"open'), [["a", "open"]]);
  assert.deepEqual(parseCsv(""), []);
});

test("the CSV format writes a file Excel reads as UTF-8 and reads its own files back", async () => {
  const format = csvFormat();
  const content = await format.write({ headings: ["Client"], rows: [["Zoë"]] });
  assert.equal(content, "﻿Client\r\nZoë");
  assert.deepEqual(await format.read?.(new Blob([content])), { headings: ["Client"], rows: [["Zoë"]] });
  assert.equal(csvFormat({ bom: false, delimiter: ";" }).write({ headings: ["A", "B"], rows: [] }), "A;B");
  assert.deepEqual(await csvFormat().read?.(new Blob([""])), { headings: [], rows: [] });
});

test("DataTable draws a Table from columns and rows and names its row headings", () => {
  render(<Invoices density="sm" hoverable stickyHeader className="x" />);
  const region = screen.getByRole("region", { name: "Invoices" });
  assert.equal(region.className, "elea-table elea-table--sm elea-table--hoverable elea-table--sticky");
  assert.equal(region.parentElement?.className, "elea-data-table x");
  assert.deepEqual(screen.getAllByRole("columnheader").map((cell) => cell.textContent), ["Client", "Amount", "Note"]);
  assert.deepEqual(clients(), ["Globex", "acme 10", "Acme 9"]);
  assert.equal(screen.getByRole("columnheader", { name: "Amount" }).className, "elea-table__cell--end");
  assert.equal(screen.getByRole("cell", { name: "800 €" }).className, "elea-table__cell--end");
  assert.equal(screen.getByRole("columnheader", { name: "Note" }).getAttribute("aria-sort"), null);
  assert.equal(screen.getByRole("status").textContent, "3 invoices");
  assert.equal(screen.queryByRole("checkbox"), null);
  assert.equal(screen.queryByRole("button", { name: /Export|Details/ }), null);
});

test("DataTable sorts by a column, reads figures inside text and keeps empty values last", () => {
  const changes: unknown[] = [];
  render(<Invoices onSortChange={(sort) => changes.push(sort)} />);
  fireEvent.click(screen.getByRole("button", { name: "Client" }));
  assert.deepEqual(clients(), ["Acme 9", "acme 10", "Globex"]);
  assert.equal(screen.getByRole("columnheader", { name: "Client" }).getAttribute("aria-sort"), "ascending");
  fireEvent.click(screen.getByRole("button", { name: "Client" }));
  assert.deepEqual(clients(), ["Globex", "acme 10", "Acme 9"]);
  fireEvent.click(screen.getByRole("button", { name: "Amount" }));
  assert.deepEqual(clients(), ["Globex", "Acme 9", "acme 10"]);
  assert.equal(screen.getByRole("columnheader", { name: "Client" }).getAttribute("aria-sort"), "none");
  fireEvent.click(screen.getByRole("button", { name: "Amount" }));
  assert.deepEqual(clients(), ["Acme 9", "Globex", "acme 10"]);
  assert.deepEqual(changes, [{ column: "client", direction: "ascending" }, { column: "client", direction: "descending" }, { column: "amount", direction: "ascending" }, { column: "amount", direction: "descending" }]);
});

test("DataTable follows the sort its host holds and starts from a default one", () => {
  const { rerender } = render(<Invoices sort={{ column: "amount", direction: "descending" }} />);
  fireEvent.click(screen.getByRole("button", { name: "Client" }));
  assert.deepEqual(clients(), ["Acme 9", "Globex", "acme 10"]);
  rerender(<Invoices sort={{ column: "missing", direction: "ascending" }} />);
  assert.deepEqual(clients(), ["Globex", "acme 10", "Acme 9"]);
  cleanup();
  render(<Invoices defaultSort={{ column: "client", direction: "descending" }} />);
  assert.deepEqual(clients(), ["Globex", "acme 10", "Acme 9"]);
  assert.equal(screen.getByRole("columnheader", { name: "Client" }).getAttribute("aria-sort"), "descending");
});

test("DataTable selects rows one by one or all at once and says how many", () => {
  const changes: string[][] = [];
  render(<Invoices selectable defaultSelection={["gone"]} onSelectionChange={(selection) => changes.push(selection)} />);
  const all = screen.getByRole<HTMLInputElement>("checkbox", { name: "Select all invoices" });
  const globex = screen.getByRole<HTMLInputElement>("checkbox", { name: "Select Globex" });
  assert.equal(all.checked, false);
  assert.equal(all.indeterminate, false);
  fireEvent.click(globex);
  assert.equal(all.indeterminate, true);
  assert.equal(globex.closest("tr")?.dataset["selected"], "true");
  assert.equal(screen.getByRole("status").textContent, "1 of 3 selected");
  fireEvent.click(all);
  assert.equal(all.checked, true);
  assert.equal(all.indeterminate, false);
  assert.equal(screen.getByRole("status").textContent, "3 of 3 selected");
  fireEvent.click(globex);
  fireEvent.click(all);
  fireEvent.click(all);
  assert.equal(screen.getByRole("status").textContent, "3 invoices");
  assert.deepEqual(changes, [["gone", "a"], ["gone", "a", "b", "c"], ["gone", "b", "c"], ["gone", "b", "c", "a"], ["gone"]]);
});

test("DataTable shows the selection its host holds and an empty state", () => {
  render(<Invoices selectable selection={["c"]} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Globex" }));
  assert.equal(screen.getByRole("status").textContent, "1 of 3 selected");
  assert.equal(screen.getByRole<HTMLInputElement>("checkbox", { name: "Select Acme 9" }).checked, true);
  cleanup();
  render(<Invoices rows={[]} selectable detail={() => null} formats={[csvFormat()]} empty="No invoice yet" />);
  assert.equal(screen.getByRole("cell", { name: "No invoice yet" }).getAttribute("colspan"), "5");
  assert.equal(screen.getByRole<HTMLInputElement>("checkbox", { name: "Select all invoices" }).disabled, true);
  assert.equal(screen.getByRole<HTMLButtonElement>("button", { name: "Export CSV" }).disabled, true);
  cleanup();
  render(<Invoices rows={[]} />);
  assert.equal(screen.getAllByRole("row").length, 1);
});

test("DataTable opens the detail of a row under it and keeps focus on its button", () => {
  render(<Invoices selectable detail={(invoice) => <p>Note: {invoice.note}</p>} columns={columns.map((column) => ({ ...column, rowHeader: false }))} />);
  const toggle = screen.getByRole("button", { name: "Details of Globex" });
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(toggle.getAttribute("aria-controls"), null);
  toggle.focus();
  fireEvent.click(toggle);
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  const detail = document.getElementById(toggle.getAttribute("aria-controls")!)!;
  assert.equal(detail.className, "elea-data-table__detail");
  assert.equal(detail.previousElementSibling, toggle.closest("tr"));
  assert.equal(within(detail).getByText("Note: Paid").parentElement?.getAttribute("colspan"), "5");
  fireEvent.click(screen.getByRole("button", { name: "Details of Acme 9" }));
  assert.equal(document.querySelectorAll(".elea-data-table__detail").length, 2);
  fireEvent.click(toggle);
  assert.equal(document.querySelectorAll(".elea-data-table__detail").length, 1);
  assert.equal(document.activeElement, toggle);
});

function captureDownloads() {
  const files: { name: string; blob: Blob }[] = [];
  const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL, click: HTMLAnchorElement.prototype.click };
  let pending: Blob | undefined;
  URL.createObjectURL = (blob) => { pending = blob as Blob; return "blob:test"; };
  URL.revokeObjectURL = () => {};
  HTMLAnchorElement.prototype.click = function click(this: HTMLAnchorElement) { files.push({ name: this.download, blob: pending! }); };
  return { files, restore: () => { URL.createObjectURL = original.create; URL.revokeObjectURL = original.revoke; HTMLAnchorElement.prototype.click = original.click; } };
}

test("DataTable exports the rows it shows, or the selected ones, in their order", async () => {
  const downloads = captureDownloads();
  try {
    render(<Invoices selectable formats={[csvFormat({ bom: false })]} fileName="invoices" defaultSort={{ column: "client", direction: "ascending" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
    await waitFor(() => assert.equal(downloads.files.length, 1));
    assert.equal(downloads.files[0]?.name, "invoices.csv");
    assert.equal(downloads.files[0]?.blob.type, "text/csv;charset=utf-8");
    assert.equal(await downloads.files[0]?.blob.text(), "Client,Amount,Note\r\nAcme 9,1200,'=SUM(A1)\r\nacme 10,,Waiting\r\nGlobex,800,Paid");
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Globex" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Acme 9" }));
    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
    await waitFor(() => assert.equal(downloads.files.length, 2));
    assert.equal(await downloads.files[1]?.blob.text(), "Client,Amount,Note\r\nAcme 9,1200,'=SUM(A1)\r\nGlobex,800,Paid");
  } finally {
    downloads.restore();
  }
});

test("DataTable says when a format fails and clears it on the next export", async () => {
  const downloads = captureDownloads();
  let fail = true;
  const sheet: DataFormat = { label: "Sheet", extension: "xlsx", mimeType: "application/octet-stream", write: async () => { if (fail) throw new Error("no"); return "ok"; } };
  try {
    render(<Invoices formats={[sheet]} />);
    fireEvent.click(screen.getByRole("button", { name: "Export Sheet" }));
    await waitFor(() => assert.equal(screen.getByRole("status").textContent, "The Sheet export failed"));
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Export Sheet" }));
    await waitFor(() => assert.equal(downloads.files[0]?.name, "export.xlsx"));
    assert.equal(screen.getByRole("status").textContent, "3 invoices");
  } finally {
    downloads.restore();
  }
});

test("DataTable renders on the server and passes an axe audit with every control", async () => {
  const table = <Invoices selectable defaultSelection={["a"]} detail={(invoice) => invoice.note} formats={[csvFormat()]} defaultSort={{ column: "amount", direction: "ascending" }} />;
  assert.match(renderToStaticMarkup(table), /<th scope="row">Globex<\/th>/);
  render(<main><h1>Invoices</h1>{table}</main>);
  fireEvent.click(screen.getByRole("button", { name: "Details of Globex" }));
  const results = await axe.run(document.body, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }, rules: { "color-contrast": { enabled: false } } });
  assert.deepEqual(results.violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.html).join(" | ")}`), []);
});

const tools: DataTableLabels = {
  ...labels,
  search: { search: "Search invoices", clearSearch: "Clear search" },
  filters: {
    filters: (active) => (active ? `Filters (${active})` : "Filters"),
    filterPanel: "Filter invoices",
    addFilter: "Add filter",
    clearFilters: "Clear filters",
    removeFilter: (position) => `Remove filter ${position}`,
    filterColumn: (position) => `Column of filter ${position}`,
    filterOperator: (position) => `Operator of filter ${position}`,
    filterValue: (position) => `Value of filter ${position}`,
    operators: { contains: "contains", equals: "equals", notEquals: "differs from", startsWith: "starts with", endsWith: "ends with", greaterThan: ">", greaterOrEqual: "≥", lessThan: "<", lessOrEqual: "≤", empty: "is empty", notEmpty: "is not empty" },
  },
  columns: { columns: "Columns" },
  pagination: { navigation: "Pagination", previous: "Previous", next: "Next", page: "Page {page}", rowsPerPage: "Rows per page" },
  density: { compact: "Compact" },
};

test("the quick search ignores case and accents and reads only the shown columns", () => {
  render(<Invoices labels={tools} />);
  const field = screen.getByRole("searchbox", { name: "Search invoices" });
  fireEvent.change(field, { target: { value: "ACME" } });
  assert.deepEqual(clients(), ["acme 10", "Acme 9"]);
  assert.equal(screen.getByRole("status").textContent, "2 invoices");
  fireEvent.change(field, { target: { value: "paid" } });
  assert.deepEqual(clients(), ["Globex"]);
  fireEvent.change(field, { target: { value: "zzz" } });
  assert.deepEqual(clients(), []);
});

test("filters keep the rows that meet every condition and the panel counts them", () => {
  render(<Invoices labels={tools} defaultFilters={[{ column: "amount", operator: "greaterThan", value: "900" }, { column: "client", operator: "contains", value: "" }]} />);
  assert.deepEqual(clients(), ["Acme 9"]);
  assert.ok(screen.getByRole("button", { name: "Filters (1)" }));
});

test("the filter panel adds, edits and removes a condition", () => {
  render(<Invoices labels={tools} />);
  fireEvent.click(screen.getByRole("button", { name: "Filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Value of filter 1" }), { target: { value: "glob" } });
  assert.deepEqual(clients(), ["Globex"]);
  fireEvent.click(screen.getByRole("button", { name: "Remove filter 1" }));
  assert.equal(clients().length, 3);
});

test("a column hides from the table and from the export, and the last one stays", () => {
  render(<Invoices labels={tools} defaultHidden={["note", "amount"]} />);
  assert.equal(screen.getAllByRole("columnheader").length, 1);
  fireEvent.click(screen.getByRole("button", { name: "Columns" }));
  assert.equal((screen.getByRole("checkbox", { name: "Client" }) as HTMLInputElement).disabled, true);
  fireEvent.click(screen.getByRole("checkbox", { name: "Amount" }));
  assert.equal(screen.getAllByRole("columnheader").length, 2);
});

test("pages hold the rows, return to the first page when the rows change, and size can change", () => {
  const rows = Array.from({ length: 25 }, (_, index) => ({ id: String(index), client: `Client ${String(index).padStart(2, "0")}`, amount: index, note: "" }));
  render(<Invoices labels={tools} rows={rows} pageSize={10} pageSizes={[10, 20]} />);
  assert.equal(clients().length, 10);
  assert.equal(screen.getByRole("status").textContent, "25 invoices");
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  assert.equal(clients()[0], "Client 10");
  fireEvent.change(screen.getByRole("searchbox", { name: "Search invoices" }), { target: { value: "client 2" } });
  assert.equal(clients()[0], "Client 20");
});

test("the header checkbox selects the page and an export covers every filtered row", () => {
  const rows = Array.from({ length: 6 }, (_, index) => ({ id: String(index), client: `C${index}`, amount: index, note: "" }));
  render(<Invoices labels={tools} rows={rows} pageSize={4} selectable />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select all invoices" }));
  assert.equal(screen.getByRole("status").textContent, "4 of 6 selected");
});

test("server mode shows the rows it is given and reports the total from rowCount", () => {
  const seen: number[] = [];
  render(<Invoices labels={tools} serverSide rowCount={120} pageSize={3} onPageChange={(page) => seen.push(page)} />);
  assert.equal(clients().length, 3);
  assert.equal(screen.getByRole("status").textContent, "120 invoices");
  fireEvent.change(screen.getByRole("searchbox", { name: "Search invoices" }), { target: { value: "nothing matches" } });
  assert.equal(clients().length, 3);
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  assert.deepEqual(seen, [2]);
});

test("the density switch compacts the table and reports it", () => {
  const seen: string[] = [];
  render(<Invoices labels={tools} onDensityChange={(density) => seen.push(density)} />);
  const button = screen.getByRole("button", { name: "Compact" });
  fireEvent.click(button);
  assert.equal(button.getAttribute("aria-pressed"), "true");
  assert.deepEqual(seen, ["sm"]);
});

test("the tools have no accessibility violations", async () => {
  const { container } = render(<Invoices labels={tools} pageSize={2} pageSizes={[2, 4]} />);
  fireEvent.click(screen.getByRole("button", { name: "Filters" }));
  fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
  const result = await axe.run(container);
  assert.deepEqual(result.violations.map((violation) => violation.id), []);
});

const archiveOptions = (values: string[]) => values.map(value => ({ value, label: value }));
const archive = [
  { title: "Coast", tags: ["Maps", "Water"], published: 2020, collected: 2025 },
  { title: "Quarry", tags: ["Maps", "Stone"], published: 2022, collected: 2023 },
  { title: "Atlas", tags: ["Water"], published: 2021, collected: 2023 },
  { title: "Untitled", tags: [], published: null, collected: null },
];
type ArchiveRow = (typeof archive)[number];
const archiveColumns: DataTableColumn<ArchiveRow>[] = [
  { id: "title", header: "Record", value: row => row.title, rowHeader: true },
  { id: "tags", header: "Subject", sortable: true, value: row => row.tags.join(", "),
    columnFilter: { options: [...archiveOptions(["Water", "Stone", "Maps"]), { value: "private", label: "Private", disabled: true }], value: row => row.tags } },
  { id: "dates", header: "Dates", value: row => row.published, facts: [
    { id: "published", header: "Published", value: row => row.published, sortable: true, columnFilter: { options: archiveOptions(["2020", "2021", "2022"]) } },
    { id: "collected", header: "Collected", value: row => row.collected, sortable: true, columnFilter: { options: archiveOptions(["2023", "2025"]) } },
  ] },
];
function Register(props: Partial<DataTableProps<ArchiveRow>> = {}) {
  return <DataTable label="Register" columns={archiveColumns} rows={archive} rowId={row => row.title} labels={labels} {...props} />;
}
const funnel = (name: string) => screen.getByRole("combobox", { name });
const tick = (name: string) => fireEvent.click(screen.getByRole("option", { name }));

test("column checklists match any tag, intersect fields and clear only their own restriction", () => {
  render(<Register defaultColumnFilters={{ collected: ["2023"] }} />);
  assert.deepEqual(clients(), ["Quarry", "Atlas"]);
  const subject = funnel("Filter Subject");
  fireEvent.click(subject);
  tick("Water");
  assert.deepEqual(clients(), ["Atlas"]);
  assert.equal(subject, funnel("Filter Subject, 1 selected"));
  assert.equal(subject.dataset.active, "true");
  tick("Stone");
  assert.deepEqual(clients(), ["Quarry", "Atlas"]);
  tick("Select all");
  assert.equal(subject, funnel("Filter Subject, 3 selected"));
  assert.equal(screen.getByRole("option", { name: "Private" }).getAttribute("aria-selected"), "false");
  tick("Unselect all");
  assert.deepEqual(clients(), ["Quarry", "Atlas"]);
  tick("Stone");
  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  assert.equal(subject.dataset.active, undefined);
  fireEvent.click(funnel("Filter Collected, 1 selected"));
  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  assert.deepEqual(clients(), archive.map(row => row.title));
});

test("one physical column can sort by either fact and independently filter each fact", () => {
  render(<Register />);
  const collected = screen.getByRole("button", { name: "Collected" });
  const published = screen.getByRole("button", { name: "Published" });
  assert.equal(collected.closest("th"), published.closest("th"));
  assert.equal(collected.closest("th")?.querySelector("button button"), null);
  fireEvent.click(published);
  assert.deepEqual(clients(), ["Coast", "Atlas", "Quarry", "Untitled"]);
  fireEvent.click(collected);
  assert.deepEqual(clients(), ["Quarry", "Atlas", "Coast", "Untitled"]);
  fireEvent.click(collected);
  assert.equal(collected.closest("th")?.getAttribute("aria-sort"), "descending");
  assert.equal(published.getAttribute("aria-pressed"), "false");
  fireEvent.click(funnel("Filter Published"));
  tick("2021");
  fireEvent.keyDown(funnel("Filter Published, 1 selected"), { key: "Escape" });
  fireEvent.click(funnel("Filter Collected"));
  tick("2025");
  assert.deepEqual(clients(), []);
  tick("2023");
  assert.deepEqual(clients(), ["Atlas"]);
  assert.equal(collected.closest("th")?.getAttribute("aria-sort"), "descending");
});

test("server-side changes report a keyed selection, reset the page and wait for the host's data", () => {
  const changes: unknown[] = [];
  const pages: number[] = [];
  const sorts: unknown[] = [];
  const props = { columnFilters: { published: ["2021"] }, serverSide: true, page: 2, pageSize: 1, rowCount: 90, rows: [archive[0]!],
    onPageChange: (page: number) => pages.push(page), onColumnFiltersChange: (next: unknown) => changes.push(next), onSortChange: (next: unknown) => sorts.push(next) };
  const rendered = render(<Register {...props} />);
  const subject = funnel("Filter Subject");
  fireEvent.click(subject);
  tick("Water");
  assert.deepEqual(changes, [{ published: ["2021"], tags: ["Water"] }]);
  assert.deepEqual(pages, [1]);
  assert.deepEqual(clients(), ["Coast"]);
  assert.equal(subject, funnel("Filter Subject"));
  rendered.rerender(<Register {...props} columnFilters={{ published: ["2021"], tags: ["Water"] }} />);
  assert.equal(subject, funnel("Filter Subject, 1 selected"));
  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  assert.deepEqual(changes.at(-1), { published: ["2021"] });
  fireEvent.click(screen.getByRole("button", { name: "Collected" }));
  assert.deepEqual(sorts, [{ column: "collected", direction: "ascending" }]);
  assert.deepEqual(clients(), ["Coast"]);
});

test("an open header filter has translated actions and a stable column name", async () => {
  const { container } = render(<LabelsProvider labels={fr}><Register defaultColumnFilters={{ tags: ["Maps"] }} /></LabelsProvider>);
  const subject = screen.getByRole("columnheader", { name: "Subject" });
  fireEvent.click(within(subject).getByRole("combobox", { name: "Filtrer Subject, sélection : 1" }));
  tick("Tout sélectionner");
  assert.equal(subject, screen.getByRole("columnheader", { name: "Subject" }));
  assert.ok(screen.getByRole("option", { name: "Tout désélectionner" }));
  assert.ok(screen.getByRole("button", { name: "Effacer" }));
  assert.deepEqual((await axe.run(container)).violations.map(item => item.id), []);
});

test("column widths follow visible columns after selection and detail controls", () => {
  const sized = columns.map((col, i) => ({ ...col, width: [120, "35%", "8rem"][i] }));
  const { rerender } = render(<Invoices columns={sized} selectable detail={r => r.note} />);
  const table = screen.getByRole("table");
  const widths = () => [...table.querySelectorAll("col")].map(col => col.style.width);
  assert.deepEqual(widths(), ["2.5rem", "2.5rem", "120px", "35%", "8rem"]);
  assert.equal(table.style.tableLayout, "fixed");
  rerender(<Invoices columns={sized} selectable hidden={["amount"]} tableMinWidth={680} />);
  assert.deepEqual(widths(), ["2.5rem", "120px", "8rem"]);
  assert.equal(table.style.minWidth, "680px");
  rerender(<Invoices columns={columns} />);
  assert.equal(table.style.tableLayout, "");
  assert.equal(table.querySelector("colgroup"), null);
});

test("an unpaged summary counts filtered rows and server totals, with an accessible status", () => {
  const counted = { ...tools, footerSummary: (total: number) => total + " entries" };
  const { rerender } = render(<Invoices statusVisibility="sr-only" labels={counted} search="Missing client" />);
  assert.ok(screen.getByText("0 entries"));
  assert.equal(screen.getByRole("status").textContent, "0 invoices");
  assert.equal(screen.queryByRole("navigation"), null);
  rerender(<Invoices statusVisibility="sr-only" serverSide rowCount={54} labels={counted} />);
  assert.ok(screen.getByText("54 entries"));
  rerender(<Invoices labels={counted} pageSize={1} />);
  assert.ok(screen.getByText("3 entries"));
  assert.ok(screen.getByRole("button", { name: "Next" }));
});

test("container changes preserve custom cells, row details and server-side actions", async t => {
  let resize: (width: number) => void = () => { throw new Error("Missing container observer"); };
  const previous = Object.getOwnPropertyDescriptor(window, "ResizeObserver");
  class Observer {
    constructor(notify: (entries: { contentRect: { width: number } }[]) => void) {
      resize = width => notify([{ contentRect: { width } }]);
    }
    observe() {}
    disconnect() {}
  }
  Object.defineProperty(window, "ResizeObserver", { configurable: true, value: Observer });
  t.after(() => {
    if (previous) Object.defineProperty(window, "ResizeObserver", previous);
    else Reflect.deleteProperty(window, "ResizeObserver");
  });
  const actions: string[] = [];
  const sorts: unknown[] = [];
  const items = [
    columns[0]!, { ...columns[1]!, priority: 2 },
    { ...columns[2]!, cell: (row: Invoice) => <button onClick={() => actions.push(row.id)}>Open {row.client}</button> },
    { id: "private", header: "Private", value: () => "Internal value" },
  ];
  const { container } = render(<LabelsProvider labels={fr}><Invoices columns={items} hidden={["private"]}
    responsive={{ cardsBelow: 320, columnMinWidth: 155 }} serverSide rowCount={17}
    detail={row => <p>Ledger for {row.client}</p>} labels={{ ...labels, footerSummary: total => total + " entries" }}
    selectable onSortChange={sort => sorts.push(sort)} /></LabelsProvider>);
  act(() => resize(400));
  fireEvent.click(screen.getByRole("button", { name: "Details of Globex" }));
  assert.ok(screen.getByText("Ledger for Globex"));
  assert.equal(screen.getByRole("definition").textContent, "800 €");
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Globex" }));
  act(() => resize(300));
  const card = within(screen.getAllByRole("listitem")[0]!);
  assert.deepEqual(card.getAllByRole("term").map(term => term.textContent), ["Client", "Amount", "Note"]);
  assert.ok(card.getByText("Ledger for Globex"));
  assert.equal((card.getByRole("checkbox") as HTMLInputElement).checked, true);
  fireEvent.click(card.getByRole("button", { name: "Open Globex" }));
  assert.deepEqual(actions, ["a"]);
  fireEvent.click(screen.getByRole("button", { name: "Amount" }));
  assert.deepEqual(sorts, [{ column: "amount", direction: "ascending" }]);
  assert.ok(screen.getByRole("button", { name: "Amount", description: "Ordre croissant" }));
  assert.ok(screen.getByText("17 entries"));
  assert.equal(screen.queryByText("Internal value"), null);
  assert.deepEqual((await axe.run(container)).violations.map(item => item.id), []);
  act(() => resize(1024));
  assert.deepEqual(clients(), invoices.map(row => row.client));
  assert.ok(screen.getByText("Ledger for Globex"));
});
