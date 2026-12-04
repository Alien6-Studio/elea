import { Fragment, useId, useMemo, useState, type ReactNode } from "react";
import { Button } from "./Button.js";
import { Checkbox } from "./Checkbox.js";
import { cx } from "./cx.js";
import { Pagination, type PaginationLabels } from "./Pagination.js";
import { SearchField } from "./SearchField.js";
import { Select } from "./Select.js";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow, type TableProps } from "./Table.js";
import type { DataFormat, DataValue } from "./csv.js";
import { ColumnPanel, FilterPanel, type DataTableColumnLabels, type DataTableFilterLabels } from "./DataTableControls.js";
import { isActive, matchesFilter, matchesSearch, type DataTableFilter } from "./data-table-model.js";

import { columnPredicates, DataTableHeading, type DataTableColumnFilters, type DataTableFact } from "./data-table-headings.js";

export type { DataTableColumnFilter, DataTableColumnFilters, DataTableFact } from "./data-table-headings.js";
export { operatorsOf, type DataTableFilter, type DataTableOperator } from "./data-table-model.js";
export type { DataTableColumnLabels, DataTableFilterLabels } from "./DataTableControls.js";
export { csvFormat, parseCsv, serializeCsv, type CsvDelimiter, type CsvOptions, type DataFormat, type DataSheet, type DataValue } from "./csv.js";

export interface DataTableColumn<Row> extends DataTableFact<Row> {
  /** Independent sort and checklist controls within this column heading. */
  facts?: readonly DataTableFact<Row>[] | undefined;
  /** What the cell shows; the value as text by default. */
  cell?: ((row: Row) => ReactNode) | undefined;
  align?: "start" | "center" | "end" | undefined;
  /** Figures align to the end, where their digits line up. */
  numeric?: boolean | undefined;
  /** Whether the filter panel offers this column; true by default. */
  filterable?: boolean | undefined;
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
  /** Each group switches a feature on: the table offers it only when its labels are supplied. */
  search?: { search: string; clearSearch: string } | undefined;
  filters?: DataTableFilterLabels | undefined;
  columns?: DataTableColumnLabels | undefined;
  /** The pagination appears when `pageSize` is set. `rowsPerPage` names the page size choice. */
  pagination?: (PaginationLabels & { rowsPerPage: string }) | undefined;
  /** Names the switch to the compact density. */
  density?: { compact: string } | undefined;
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
  /** The quick search text when the host holds it; it reads the shown columns, ignoring case and accents. */
  search?: string | undefined;
  defaultSearch?: string | undefined;
  onSearchChange?: ((search: string) => void) | undefined;
  /** The conditions of the filter panel when the host holds them. */
  filters?: readonly DataTableFilter[] | undefined;
  defaultFilters?: readonly DataTableFilter[] | undefined;
  onFiltersChange?: ((filters: DataTableFilter[]) => void) | undefined;
  /** Checked option keys by column or fact id. An empty set leaves that field unrestricted. */
  columnFilters?: DataTableColumnFilters | undefined;
  defaultColumnFilters?: DataTableColumnFilters | undefined;
  onColumnFiltersChange?: ((filters: DataTableColumnFilters) => void) | undefined;
  /** The identifiers of the hidden columns when the host holds them. */
  hidden?: readonly string[] | undefined;
  defaultHidden?: readonly string[] | undefined;
  onHiddenChange?: ((hidden: string[]) => void) | undefined;
  /** Rows per page; every row is on one page when omitted. */
  pageSize?: number | undefined;
  defaultPageSize?: number | undefined;
  /** The sizes the reader may choose from; the size is fixed when omitted. */
  pageSizes?: readonly number[] | undefined;
  onPageSizeChange?: ((size: number) => void) | undefined;
  /** The current page from 1, when the host holds it. */
  page?: number | undefined;
  defaultPage?: number | undefined;
  onPageChange?: ((page: number) => void) | undefined;
  /** The host sorts, filters and slices: `rows` is the page to show and `rowCount` the total behind it. The host hears of every change through the callbacks. */
  serverSide?: boolean | undefined;
  rowCount?: number | undefined;
  onDensityChange?: ((density: "sm" | "md") => void) | undefined;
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
function sortRows<Row>(rows: readonly Row[], column: DataTableFact<Row> | undefined, direction: DataTableSort["direction"] | undefined): readonly Row[] {
  if (!column) return rows;
  return [...rows].sort((first, second) => {
    const a = column.value(first) ?? null;
    const b = column.value(second) ?? null;
    if (a === null || b === null) return Number(a === null) - Number(b === null);
    return (direction === "descending" ? -1 : 1) * compare(a, b);
  });
}

/** Whether a row meets the quick search over the shown columns and every active condition. */
function keeps<Row>(row: Row, shown: readonly DataTableColumn<Row>[], columns: readonly DataTableColumn<Row>[], query: string, active: readonly DataTableFilter[]): boolean {
  if (!matchesSearch(shown.map((column) => column.value(row)), query)) return false;
  return active.every((condition) => {
    const column = columns.find((entry) => entry.id === condition.column);
    return !column || matchesFilter(column.value(row), condition, column.numeric === true);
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
  search, defaultSearch, onSearchChange, filters, defaultFilters, onFiltersChange, hidden, defaultHidden, onHiddenChange,
  columnFilters, defaultColumnFilters, onColumnFiltersChange,
  pageSize: sizeProp, defaultPageSize, pageSizes, onPageSizeChange, page: pageProp, defaultPage, onPageChange, serverSide = false, rowCount, onDensityChange,
  detail, formats = NONE, fileName = "export", empty, density, hoverable, stickyHeader, className,
}: Readonly<DataTableProps<Row>>) {
  const id = useId();
  const [order, setOrder] = useControlled(sort, defaultSort, onSortChange);
  const [selected = NONE, setSelected] = useControlled<readonly string[]>(selection, defaultSelection, onSelectionChange && ((next) => onSelectionChange([...next])));
  const [query = "", setQuery] = useControlled(search, defaultSearch, onSearchChange);
  const [conditions = NONE, setConditions] = useControlled<readonly DataTableFilter[]>(filters, defaultFilters, onFiltersChange && ((next) => onFiltersChange([...next])));
  const [checked, setChecked] = useControlled(columnFilters, defaultColumnFilters, onColumnFiltersChange);
  const selectedKeys = useMemo(() => new Map(Object.entries(checked ?? {})), [checked]);
  const fields = useMemo(() => columns.flatMap(column => [column, ...(column.facts ?? [])]), [columns]);
  const predicates = useMemo(() => columnPredicates(fields, selectedKeys), [fields, selectedKeys]);
  const [off = NONE, setOff] = useControlled<readonly string[]>(hidden, defaultHidden, onHiddenChange && ((next) => onHiddenChange([...next])));
  const [size, setSize] = useControlled(sizeProp, defaultPageSize, onPageSizeChange);
  const [current = 1, setCurrent] = useControlled(pageProp, defaultPage, onPageChange);
  const [compact, setCompact] = useControlled(density, undefined, onDensityChange);
  const [open, setOpen] = useState<readonly string[]>(NONE);
  const [failed, setFailed] = useState<string>();
  const shownColumns = useMemo(() => columns.filter((column) => !off.includes(column.id)), [columns, off]);
  const active = useMemo(() => conditions.filter(isActive), [conditions]);
  const controls = useMemo(() => columns.filter((column) => column.filterable !== false).map((column) => ({ id: column.id, header: column.header, numeric: column.numeric === true })), [columns]);
  const sorted = useMemo(() => {
    if (serverSide) return rows;
    const kept = rows.filter((row) => predicates.every(matches => matches(row)) && keeps(row, shownColumns, columns, query, active));
    return sortRows(kept, fields.find((column) => column.id === order?.column), order?.direction);
  }, [serverSide, rows, shownColumns, query, active, columns, order, fields, predicates]);
  const total = serverSide ? (rowCount ?? rows.length) : sorted.length;
  const paged = size !== undefined && size > 0;
  const pageCount = paged ? Math.max(1, Math.ceil(total / size)) : 1;
  const page = Math.min(Math.max(1, current), pageCount);
  const visible = useMemo(() => (paged && !serverSide ? sorted.slice((page - 1) * size, page * size) : sorted), [paged, serverSide, sorted, page, size]);
  const shown = visible.map(rowId);
  const chosen = sorted.map(rowId).filter((key) => selected.includes(key));
  const onPage = shown.filter((key) => selected.includes(key));
  const naming = columns.find((column) => column.rowHeader) ?? columns[0];
  const span = shownColumns.length + Number(selectable) + Number(Boolean(detail));

  // A change of what the rows are brings the reader back to the first page.
  const restart = () => { if (page !== 1 || current !== 1) setCurrent(1); };
  const sortBy = (key: string) => {
    const descending = order?.column === key && order.direction === "ascending";
    setOrder({ column: key, direction: descending ? "descending" : "ascending" });
    restart();
  };
  const filterBy = (key: string, values: readonly string[]) => {
    const next = new Map(selectedKeys);
    if (values.length) next.set(key, values);
    else next.delete(key);
    setChecked(Object.fromEntries(next));
    restart();
  };
  const selectAll = (checked: boolean) => setSelected(checked ? [...selected, ...shown.filter((key) => !selected.includes(key))] : selected.filter((key) => !shown.includes(key)));
  const exportTo = async (format: DataFormat) => {
    const source = chosen.length > 0 ? sorted.filter((row) => chosen.includes(rowId(row))) : sorted;
    setFailed(undefined);
    try {
      download(await format.write({ headings: shownColumns.map((column) => column.header), rows: source.map((row) => shownColumns.map((column) => column.value(row))) }), format, fileName);
    } catch {
      setFailed(format.label);
    }
  };

  const hasTools = Boolean(labels.search ?? labels.filters ?? labels.columns ?? labels.density);
  return (
    <div className={cx("elea-data-table", className)}>
      {hasTools && (
        <div className="elea-data-table__tools">
          {labels.search && <SearchField className="elea-data-table__search" size="sm" label={labels.search.search} clearLabel={labels.search.clearSearch} value={query} onValueChange={(next) => { setQuery(next); restart(); }} />}
          {labels.filters && <FilterPanel columns={controls} filters={conditions} labels={labels.filters} onChange={(next) => { setConditions(next); restart(); }} />}
          {labels.columns && <ColumnPanel columns={columns.map((column) => ({ id: column.id, header: column.header, numeric: column.numeric === true }))} hidden={off} labels={labels.columns} onChange={setOff} />}
          {labels.density && <Button variant="outline" size="sm" aria-pressed={compact === "sm"} onClick={() => setCompact(compact === "sm" ? "md" : "sm")}>{labels.density.compact}</Button>}
        </div>
      )}
      <div className="elea-data-table__toolbar">
        <output className="elea-data-table__status">{failed ? labels.exportFailed(failed) : labels.status(total, chosen.length)}</output>
        {formats.length > 0 && (
          <div className="elea-data-table__actions">
            {formats.map((format) => (
              <Button key={format.label} variant="outline" size="sm" disabled={sorted.length === 0} onClick={() => { exportTo(format); }}>{labels.exportTo(format.label)}</Button>
            ))}
          </div>
        )}
      </div>
      <Table label={label} density={compact} hoverable={hoverable} stickyHeader={stickyHeader}>
        <TableHead>
          <TableRow>
            {selectable && (
              <TableCell className="elea-data-table__control">
                <Checkbox aria-label={labels.selectAll} checked={shown.length > 0 && onPage.length === shown.length} indeterminate={onPage.length > 0 && onPage.length < shown.length} disabled={shown.length === 0} onCheckedChange={selectAll} />
              </TableCell>
            )}
            {detail && <TableCell className="elea-data-table__control" />}
            {shownColumns.map((column) => (
              <DataTableHeading key={column.id} column={column} order={order} selected={selectedKeys} onSort={sortBy} onFilter={filterBy} />
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {visible.map((row, index) => {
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
                  {shownColumns.map((column) => {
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
          {visible.length === 0 && empty !== undefined && <TableRow><TableCell colSpan={span}>{empty}</TableCell></TableRow>}
        </TableBody>
      </Table>
      {paged && labels.pagination && (
        <div className="elea-data-table__footer">
          {pageSizes && pageSizes.length > 1 && (
            <Select size="sm" label={labels.pagination.rowsPerPage} value={String(size)} options={pageSizes.map((choice) => ({ value: String(choice), label: String(choice) }))}
              onChange={(next) => { setSize(Number(next)); restart(); }} />
          )}
          <Pagination page={page} pageCount={pageCount} onPageChange={setCurrent} labels={labels.pagination} totalItems={total} pageSize={size} />
        </div>
      )}
    </div>
  );
}
