import { useState } from "react";
import { Button } from "@alien6-studio/elea-ui";
import { Demo, PropsTable } from "../components/Demo.js";
import { PrintRunLedger } from "../examples/data-table/PrintRunLedger.js";
import ledgerSource from "../examples/data-table/PrintRunLedger.tsx?raw";
import { ReadingList } from "../examples/data-table/ReadingList.js";
import readingSource from "../examples/data-table/ReadingList.tsx?raw";
import { ReaderFigures } from "../examples/data-table/ReaderFigures.js";
import figuresSource from "../examples/data-table/ReaderFigures.tsx?raw";

import { ArchiveRegister } from "../examples/data-table/ArchiveRegister.js";
import registerSource from "../examples/data-table/ArchiveRegister.tsx?raw";

function RegisterPreview() {
  const [width, setWidth] = useState("100%");
  return <div className="catalog-fill catalog-stack">
    <fieldset className="catalog-guide__actions" style={{ border: 0, margin: 0, padding: 0 }}>
      <legend>Preview width</legend>
      {Object.entries({ "100%": "Available width", "540px": "540 px", "360px": "360 px" }).map(([size, label]) => (
        <Button key={size} size="sm" variant={width === size ? "solid" : "outline"} aria-pressed={width === size}
          onClick={() => setWidth(size)}>{label}</Button>
      ))}
    </fieldset>
    <div className="catalog-stack" style={{ width: `min(100%, ${width})` }}><ArchiveRegister /></div>
  </div>;
}

export function DataTablePage() {
  return <>
    <h1>DataTable</h1>
    <p className="lead">Describe the columns, pass the rows, and the table sorts, selects, opens a detail under a row and exports what it shows. It is drawn with Table, which stays the choice for a layout of your own.</p>
    <p>Import it from <code>@alien6-studio/elea-ui/data-table</code>. An application that only composes Table does not load it.</p>
    <Demo title="Sort, select, open and export" description="Sort by any heading, open a row to read how it was printed, then export. The file holds the selected rows, or every row when none is selected, in the order shown." code={ledgerSource}>
      <div className="catalog-fill"><PrintRunLedger /></div>
    </Demo>
    <Demo title="Formats" description="CSV takes a delimiter: a semicolon suits spreadsheets set to a decimal comma. A format is a plain object, so another one sits beside it." code={figuresSource}>
      <div className="catalog-fill"><ReaderFigures /></div>
    </Demo>
    <Demo title="Search, filter and page" description="Search reads every shown column without regard to case or accents. The filter panel combines conditions, the column list hides what you do not need, and the export follows: shown columns, every filtered row. Each tool appears when its labels are supplied." code={readingSource}>
      <div className="catalog-fill"><ReadingList /></div>
    </Demo>
    <Demo id="column-filters" title="Responsive table and column filters" description="Try 540 px to move Dates into each row’s detail, or 360 px to see cards. The funnel filters subjects and each date has its own sort and year filter." code={registerSource}>
      <RegisterPreview />
    </Demo>
    <h2>Server-side data</h2>
    <p>With <code>serverSide</code> the table stops sorting, filtering and slicing: <code>rows</code> is the page you fetched and <code>rowCount</code> the total behind it. Hold <code>search</code>, <code>filters</code>, <code>columnFilters</code>, <code>sort</code> and <code>page</code> yourself, or listen to their change callbacks, and fetch again. Any change of search, filters or sort sends the reader back to page 1.</p>
    <h2>Exported values</h2>
    <p>A file holds what <code>value</code> returns, not what <code>cell</code> draws: a number stays a number, a date is written in ISO 8601. In CSV, text that starts like a formula (<code>=</code>, <code>+</code>, <code>-</code>, <code>@</code>) gets a leading apostrophe so a spreadsheet shows it instead of running it; turn that off with <code>escapeFormulas: false</code> when the file goes to a program, not a spreadsheet.</p>
    <h2>Props</h2>
    <PropsTable rows={[
      { name: "label, columns, rows, rowId", type: "string, DataTableColumn[], Row[], (row) => string", description: "Name the table, describe its columns and give every row a stable identifier." },
      { name: "labels", type: "DataTableLabels", description: "Every text the table says for itself: the status line, the names of the checkboxes and detail buttons, the export buttons and their failure." },
      { name: "responsive", type: "{ cardsBelow: number, columnMinWidth?: number }", description: "Use container width in CSS pixels. Switch to cards below cardsBelow. columnMinWidth budgets space for each data column and defaults to 160. Sorting, checklists and row actions stay available." },
      { name: "DataTableColumn.priority", type: "number", description: "Fold higher positive numbers into the row detail first. The row name and unranked columns stay in the table. Cards show all columns enabled by the reader." },
      { name: "statusVisibility", type: '"visible" | "sr-only"', defaultValue: '"visible"', description: "Keep the row and selection count available to screen readers. With sr-only, export actions still appear and an empty toolbar takes no space." },
      { name: "labels.footerSummary", type: "(total: number) => string", description: "Show a footer count with or without paging. It receives the filtered total, or rowCount in server mode, and replaces the pagination range." },
      { name: "showSortIndicators", type: "boolean", defaultValue: "false", description: "Show a muted arrow on every sortable heading and fact. The active sort uses a solid arrow." },
      { name: "DataTableColumn.width, tableMinWidth", type: "CSS length or percentage", description: "One visible column width enables fixed layout. Widths accept pixels as numbers, CSS lengths, percentages and fr shares. tableMinWidth sets when horizontal scrolling begins. Automatic columns hold their widths while a heading checklist is open." },
      { name: "sort, defaultSort, onSortChange", type: "{ column, direction }", description: "Hold the sorted column yourself, or let the table hold it from defaultSort. Rows without a value come last in both directions." },
      { name: "selectable, selection, defaultSelection, onSelectionChange", type: "boolean, string[]", defaultValue: "false", description: "Adds a checkbox per row and one for all of them. The selection is a list of row identifiers." },
      { name: "labels.search, filters, columns, density, pagination", type: "groups of texts", description: "Each group switches a tool on: quick search, filter panel, column list, compact switch and page controls. A tool without its labels is not drawn." },
      { name: "search, filters, hidden", type: "string, DataTableFilter[], string[]", description: "Hold the search text, the filter conditions and the hidden columns yourself, or start from defaultSearch, defaultFilters and defaultHidden. Each has its change callback." },
      { name: "pageSize, pageSizes, page", type: "number, number[], number", description: "Cut the rows into pages of pageSize, from page 1. pageSizes lets the reader choose; defaultPageSize, defaultPage and the change callbacks follow the same pattern." },
      { name: "serverSide, rowCount", type: "boolean, number", defaultValue: "false", description: "The host sorts, filters and slices; the table shows rows as given and counts rowCount." },
      { name: "onDensityChange", type: "(density) => void", description: "The compact switch toggles density between md and sm; hold it with density." },
      { name: "detail", type: "(row) => ReactNode", description: "Gives every row a button that opens this content under it. The button states whether it is open and names the row it controls." },
      { name: "formats, fileName", type: "DataFormat[], string", defaultValue: '[], "export"', description: "One export button per format. csvFormat() ships with the table." },
      { name: "empty", type: "ReactNode", description: "Shown in place of the rows when there are none." },
      { name: "density, hoverable, stickyHeader", type: '"sm" | "md", boolean, boolean', description: "Passed to the Table it draws." },
      { name: "DataTableColumn id, header, value", type: "string, string, (row) => string | number | boolean | Date | null", description: "The heading on screen and in a file, and the plain value the column sorts and exports." },
      { name: "DataTableColumn cell", type: "(row) => ReactNode", description: "What the cell shows; the value as text by default." },
      { name: "DataTableColumn columnFilter", type: "{ options, value? }", description: "Supply value/label options. The optional accessor reads one key or an array of keys from a row. At least one key must match in each active checklist." },
      { name: "DataTableColumn facts", type: "DataTableFact[]", description: "Each fact has its own id, header, value accessor, optional sortable flag and columnFilter. Use unique ids across columns and facts. sort.column identifies the active key." },
      { name: "columnFilters, defaultColumnFilters, onColumnFiltersChange", type: "DataTableColumnFilters", description: "Checked keys by column or fact id. Supply columnFilters to control the checklists. With serverSide, send this map and the active sort to the server when they change." },
      { name: "DataTableColumn filterable", type: "boolean", defaultValue: "true", description: "Whether the filter panel offers this column." },
      { name: "DataTableColumn sortable, numeric, align, rowHeader", type: "boolean, boolean, start | center | end, boolean", description: "The heading sorts; figures align to the end; rowHeader marks the column that names the row." },
      { name: "csvFormat delimiter, bom, escapeFormulas", type: String.raw`"," | ";" | "\t", boolean, boolean`, defaultValue: '",", true, true', description: "The byte order mark lets Excel read accents. parseCsv and serializeCsv are exported for use on their own." },
    ]} />
    <p>To colour the whole heading band, use <code>.elea-table &gt; table &gt; thead &gt; tr &gt; *</code>. This includes selection and detail controls.</p>
  </>;
}
