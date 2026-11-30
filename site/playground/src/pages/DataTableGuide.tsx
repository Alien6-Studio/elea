import { Demo, PropsTable } from "../components/Demo.js";
import { PrintRunLedger } from "../examples/data-table/PrintRunLedger.js";
import ledgerSource from "../examples/data-table/PrintRunLedger.tsx?raw";
import { ReaderFigures } from "../examples/data-table/ReaderFigures.js";
import figuresSource from "../examples/data-table/ReaderFigures.tsx?raw";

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
    <h2>Exported values</h2>
    <p>A file holds what <code>value</code> returns, not what <code>cell</code> draws: a number stays a number, a date is written in ISO 8601. In CSV, text that starts like a formula (<code>=</code>, <code>+</code>, <code>-</code>, <code>@</code>) gets a leading apostrophe so a spreadsheet shows it instead of running it; turn that off with <code>escapeFormulas: false</code> when the file goes to a program, not a spreadsheet.</p>
    <h2>Props</h2>
    <PropsTable rows={[
      { name: "label, columns, rows, rowId", type: "string, DataTableColumn[], Row[], (row) => string", description: "Name the table, describe its columns and give every row a stable identifier." },
      { name: "labels", type: "DataTableLabels", description: "Every text the table says for itself: the status line, the names of the checkboxes and detail buttons, the export buttons and their failure." },
      { name: "sort, defaultSort, onSortChange", type: "{ column, direction }", description: "Hold the sorted column yourself, or let the table hold it from defaultSort. Rows without a value come last in both directions." },
      { name: "selectable, selection, defaultSelection, onSelectionChange", type: "boolean, string[]", defaultValue: "false", description: "Adds a checkbox per row and one for all of them. The selection is a list of row identifiers." },
      { name: "detail", type: "(row) => ReactNode", description: "Gives every row a button that opens this content under it. The button states whether it is open and names the row it controls." },
      { name: "formats, fileName", type: "DataFormat[], string", defaultValue: '[], "export"', description: "One export button per format. csvFormat() ships with the table." },
      { name: "empty", type: "ReactNode", description: "Shown in place of the rows when there are none." },
      { name: "density, hoverable, stickyHeader", type: '"sm" | "md", boolean, boolean', description: "Passed to the Table it draws." },
      { name: "DataTableColumn id, header, value", type: "string, string, (row) => string | number | boolean | Date | null", description: "The heading on screen and in a file, and the plain value the column sorts and exports." },
      { name: "DataTableColumn cell", type: "(row) => ReactNode", description: "What the cell shows; the value as text by default." },
      { name: "DataTableColumn sortable, numeric, align, rowHeader", type: "boolean, boolean, start | center | end, boolean", description: "The heading sorts; figures align to the end; rowHeader marks the column that names the row." },
      { name: "csvFormat delimiter, bom, escapeFormulas", type: String.raw`"," | ";" | "\t", boolean, boolean`, defaultValue: '",", true, true', description: "The byte order mark lets Excel read accents. parseCsv and serializeCsv are exported for use on their own." },
    ]} />
  </>;
}
