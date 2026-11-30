import { Fragment, useId, useMemo, useState, type ReactNode } from "react";
import { Button } from "./Button.js";
import { Checkbox } from "./Checkbox.js";
import { cx } from "./cx.js";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow, type TableProps } from "./Table.js";
import type { DataFormat, DataValue } from "./csv.js";

export { csvFormat, parseCsv, serializeCsv, type CsvDelimiter, type CsvOptions, type DataFormat, type DataSheet, type DataValue } from "./csv.js";

export interface DataTableColumn<Row> {
  id: string;
  /** Heading of the column, on screen and in an exported file. */
  header: string;
  /** The plain value the column sorts and exports. */
  value: (row: Row) => DataValue;
  /** What the cell shows; the value as text by default. */
  cell?: ((row: Row) => ReactNode) | undefined;
  align?: "start" | "center" | "end" | undefined;
  /** Figures align to the end, where their digits line up. */
  numeric?: boolean | undefined;
  /** The heading becomes a button that sorts the rows by this column. */
  sortable?: boolean | undefined;
  /** This column names the row: its cell is the row heading, and the row controls are named after it. */
  rowHeader?: boolean | undefined;
}

export interface DataTableSort {
  column: string;
  direction: "ascending" | "descending";
}

export interface DataTableLabels {
  /** Says how many rows are shown and how many of them are selected, such as "2 of 14 selected". */
  status: (rows: number, selected: number) => string;
  selectAll: string;
  selectRow: (name: string) => string;
  /** Names the button that opens the detail of a row; the button states whether it is open. */
  toggleDetail: (name: string) => string;
  /** Names an export button from the label of its format, such as "Export CSV". */
  exportTo: (format: string) => string;
  exportFailed: (format: string) => string;
}

export interface DataTableProps<Row> extends Pick<TableProps, "density" | "hoverable" | "stickyHeader"> {
  /** Names the table and its scrolling region. */
  label: string;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  /** A stable identifier of a row: selection is a list of these. */
  rowId: (row: Row) => string;
  labels: DataTableLabels;
  /** The sorted column when the host holds it; otherwise the table holds it from `defaultSort`. */
  sort?: DataTableSort | undefined;
  defaultSort?: DataTableSort | undefined;
  onSortChange?: ((sort: DataTableSort) => void) | undefined;
  /** Adds a checkbox to every row and one in the header for all of them. */
  selectable?: boolean | undefined;
  /** The selected row identifiers when the host holds them. */
  selection?: readonly string[] | undefined;
  defaultSelection?: readonly string[] | undefined;
  onSelectionChange?: ((selection: string[]) => void) | undefined;
  /** Gives every row a button that opens this content under it. */
  detail?: ((row: Row) => ReactNode) | undefined;
  /** One export button per format. A file holds the selected rows, or every row when none is selected, in the order shown. */
  formats?: readonly DataFormat[] | undefined;
  /** Name of an exported file, without its extension; "export" by default. */
  fileName?: string | undefined;
  /** Shown in place of the rows when there are none. */
  empty?: ReactNode;
  className?: string | undefined;
}

const NONE: readonly never[] = [];

function useControlled<Value>(value: Value | undefined, initial: Value | undefined, onChange: ((next: Value) => void) | undefined): [Value | undefined, (next: Value) => void] {
  const [inner, setInner] = useState(initial);
  return [value ?? inner, (next) => {
    setInner(next);
    onChange?.(next);
  }];
}

function compare(a: DataValue, b: DataValue): number {
  if (typeof a === "string" || typeof b === "string") return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
  return Number(a) - Number(b);
}

/** The rows in the order of a column; rows without a value come last in both directions. */
function sortRows<Row>(rows: readonly Row[], column: DataTableColumn<Row> | undefined, direction: DataTableSort["direction"] | undefined): readonly Row[] {
  if (!column) return rows;
  return [...rows].sort((first, second) => {
    const a = column.value(first) ?? null;
    const b = column.value(second) ?? null;
    if (a === null || b === null) return Number(a === null) - Number(b === null);
    return (direction === "descending" ? -1 : 1) * compare(a, b);
  });
}

function download(content: BlobPart, format: DataFormat, fileName: string) {
  const url = URL.createObjectURL(new Blob([content], { type: format.mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName}.${format.extension}`;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * A `Table` drawn from columns and rows, which sorts, selects, opens a detail under a row and exports
 * what it shows. Compose `Table` yourself when you need a layout this one does not draw.
 */
export function DataTable<Row>({
  label, columns, rows, rowId, labels, sort, defaultSort, onSortChange, selectable = false, selection, defaultSelection, onSelectionChange,
  detail, formats = NONE, fileName = "export", empty, density, hoverable, stickyHeader, className,
}: Readonly<DataTableProps<Row>>) {
  const id = useId();
  const [order, setOrder] = useControlled(sort, defaultSort, onSortChange);
  const [selected = NONE, setSelected] = useControlled<readonly string[]>(selection, defaultSelection, onSelectionChange && ((next) => onSelectionChange([...next])));
  const [open, setOpen] = useState<readonly string[]>(NONE);
  const [failed, setFailed] = useState<string>();
  const sorted = useMemo(() => sortRows(rows, columns.find((column) => column.id === order?.column), order?.direction), [rows, columns, order]);
  const shown = sorted.map(rowId);
  const chosen = shown.filter((key) => selected.includes(key));
  const naming = columns.find((column) => column.rowHeader) ?? columns[0];
  const span = columns.length + Number(selectable) + Number(Boolean(detail));

  const sortBy = (column: DataTableColumn<Row>) => {
    const current = order?.column === column.id ? order.direction : undefined;
    return { sort: current ?? "none" as const, onSort: () => setOrder({ column: column.id, direction: current === "ascending" ? "descending" : "ascending" }) };
  };
  const selectAll = (checked: boolean) => setSelected(checked ? [...selected, ...shown.filter((key) => !selected.includes(key))] : selected.filter((key) => !shown.includes(key)));
  const exportTo = async (format: DataFormat) => {
    const source = chosen.length > 0 ? sorted.filter((row) => chosen.includes(rowId(row))) : sorted;
    setFailed(undefined);
    try {
      download(await format.write({ headings: columns.map((column) => column.header), rows: source.map((row) => columns.map((column) => column.value(row))) }), format, fileName);
    } catch {
      setFailed(format.label);
    }
  };

  return (
    <div className={cx("elea-data-table", className)}>
      <div className="elea-data-table__toolbar">
        <output className="elea-data-table__status">{failed ? labels.exportFailed(failed) : labels.status(sorted.length, chosen.length)}</output>
        {formats.length > 0 && (
          <div className="elea-data-table__actions">
            {formats.map((format) => (
              <Button key={format.label} variant="outline" size="sm" disabled={sorted.length === 0} onClick={() => { exportTo(format); }}>{labels.exportTo(format.label)}</Button>
            ))}
          </div>
        )}
      </div>
      <Table label={label} density={density} hoverable={hoverable} stickyHeader={stickyHeader}>
        <TableHead>
          <TableRow>
            {selectable && (
              <TableCell className="elea-data-table__control">
                <Checkbox aria-label={labels.selectAll} checked={shown.length > 0 && chosen.length === shown.length} indeterminate={chosen.length > 0 && chosen.length < shown.length} disabled={shown.length === 0} onCheckedChange={selectAll} />
              </TableCell>
            )}
            {detail && <TableCell className="elea-data-table__control" />}
            {columns.map((column) => (
              <TableHeaderCell key={column.id} align={column.align ?? (column.numeric ? "end" : "start")} {...(column.sortable ? sortBy(column) : {})}>{column.header}</TableHeaderCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {sorted.map((row, index) => {
            const key = shown[index]!;
            const name = String(naming?.value(row) ?? "");
            const isSelected = selected.includes(key);
            const isOpen = open.includes(key);
            const detailId = `${id}-${index}`;
            return (
              <Fragment key={key}>
                <TableRow selected={isSelected}>
                  {selectable && (
                    <TableCell className="elea-data-table__control">
                      <Checkbox aria-label={labels.selectRow(name)} checked={isSelected} onCheckedChange={(checked) => setSelected(checked ? [...selected, key] : selected.filter((entry) => entry !== key))} />
                    </TableCell>
                  )}
                  {detail && (
                    <TableCell className="elea-data-table__control">
                      <button type="button" className="elea-data-table__toggle" aria-label={labels.toggleDetail(name)} aria-expanded={isOpen} aria-controls={isOpen ? detailId : undefined}
                        onClick={() => setOpen(isOpen ? open.filter((entry) => entry !== key) : [...open, key])}>
                        <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
                      </button>
                    </TableCell>
                  )}
                  {columns.map((column) => {
                    const content = column.cell ? column.cell(row) : String(column.value(row) ?? "");
                    const align = column.align ?? (column.numeric ? "end" : "start");
                    return column.rowHeader
                      ? <TableHeaderCell key={column.id} scope="row" align={align}>{content}</TableHeaderCell>
                      : <TableCell key={column.id} align={align}>{content}</TableCell>;
                  })}
                </TableRow>
                {detail && isOpen && <tr id={detailId} className="elea-data-table__detail"><td colSpan={span}>{detail(row)}</td></tr>}
              </Fragment>
            );
          })}
          {sorted.length === 0 && empty !== undefined && <TableRow><TableCell colSpan={span}>{empty}</TableCell></TableRow>}
        </TableBody>
      </Table>
    </div>
  );
}
