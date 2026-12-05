import { useId, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "./Button.js";
import { Checkbox } from "./Checkbox.js";
import { cx } from "./cx.js";
import { Pagination, type PaginationLabels } from "./Pagination.js";
import { SearchField } from "./SearchField.js";
import { Select } from "./Select.js";
import { Table, TableBody, TableCell, TableHead, TableRow, type TableProps } from "./Table.js";
import type { DataFormat, DataValue } from "./csv.js";
import { downloadFormat, TableStatus, ColumnPanel, FilterPanel, type DataTableColumnLabels, type DataTableFilterLabels } from "./DataTableControls.js";
import { isActive, matchesFilter, matchesSearch, type DataTableFilter } from "./data-table-model.js";

import { columnPredicates, DataTableHeading, type DataTableColumnFilters, type DataTableFact } from "./data-table-headings.js";
import { columnLayout, useFilterWidths, useTrackWidths } from "./data-table-widths.js";

import { responsiveColumns, useContainerWidth, type DataTableResponsive } from "./data-table-responsive.js";
import { DataRow } from "./data-table-row.js";

export type { DataTableResponsive } from "./data-table-responsive.js";
export type { DataTableColumnFilter, DataTableColumnFilters, DataTableFact } from "./data-table-headings.js";
export { operatorsOf, type DataTableFilter, type DataTableOperator } from "./data-table-model.js";
export type { DataTableColumnLabels, DataTableFilterLabels } from "./DataTableControls.js";
export { csvFormat, parseCsv, serializeCsv, type CsvDelimiter, type CsvOptions, type DataFormat, type DataSheet, type DataValue } from "./csv.js";

export interface DataTableColumn<Row> extends DataTableFact<Row> {
  /** Higher positive priorities fold first. The row name and unranked columns stay visible. */
  priority?: number | undefined;
  /** CSS length, percentage or fr share. A number is pixels. Omitted columns share the remaining space. */
  width?: CSSProperties["width"];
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
  /** Show this total in the footer, including on an unpaged table. Replaces the pagination range. */
  footerSummary?: ((total: number) => string) | undefined;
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

export interface DataTableProps<Row> extends Pick<TableProps, "density" | "hoverable" | "stickyHeader" | "showSortIndicators"> {
  /** Names the table and its scrolling region. */
  label: string;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  /** A stable identifier of a row: selection is a list of these. */
  rowId: (row: Row) => string;
  labels: DataTableLabels;
  /** Enable container-driven priority folding and a card layout below the chosen breakpoint. */
  responsive?: DataTableResponsive | undefined;
  /** Minimum width of the scrollable table. Sized columns supply a default minimum. */
  tableMinWidth?: CSSProperties["minWidth"];
  /** Keep selection and row updates available to assistive technology while hiding the count visually. */
  statusVisibility?: "visible" | "sr-only" | undefined;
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

function useList<T>(value: readonly T[] | undefined, initial: readonly T[] | undefined, onChange: ((next: T[]) => void) | undefined) {
  return useControlled(value, initial, next => onChange?.([...next]));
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

function useTableLayout<Row>(shownColumns: readonly DataTableColumn<Row>[], responsive: DataTableResponsive | undefined, selectable: boolean, hasDetail: boolean, tableMinWidth: CSSProperties["minWidth"]) {
  const { container, width } = useContainerWidth(Boolean(responsive));
  const { cards, main, folded } = responsiveColumns(shownColumns, responsive, width, selectable, hasDetail);
  const rowControls = Number(selectable) + Number(Boolean(hasDetail || folded.length));
  const span = main.length + rowControls;
  const layout = cards ? undefined : columnLayout(main, rowControls);
  const holdWidths = !cards && !layout && main.some(column => column.columnFilter || column.facts?.some(fact => fact.columnFilter));
  const structure = holdWidths ? JSON.stringify([selectable, rowControls, ...main.map(column => column.id)]) : "";
  const { table, locked } = useFilterWidths(holdWidths, structure);
  const minWidth = folded.length ? layout?.minWidth : tableMinWidth ?? layout?.minWidth;
  const measured = useTrackWidths(layout?.tracks, minWidth);
  const tracks = layout?.tracks ? measured.widths : undefined;
  const columnWidths = layout ? tracks ?? layout.widths : locked?.columns;
  const keys = [...(selectable ? ["select"] : []), ...(hasDetail || folded.length ? ["detail"] : []), ...main.map(column => "column:" + column.id)];
  const presentation = folded.length ? "folded" : undefined;
  return { container, cards, main, folded, span, layout, table, minWidth, measured, columnWidths, keys,
    presentation: cards ? "cards" : presentation,
    tableStyle: { tableLayout: columnWidths ? "fixed" : undefined, width: layout ? undefined : locked?.width, minWidth } as CSSProperties };
}
function pageRows<Row>(sorted: readonly Row[], serverSide: boolean, rowCount: number | undefined, inputCount: number, size: number | undefined, current: number) {
  const total = serverSide ? (rowCount ?? inputCount) : sorted.length;
  const paged = size !== undefined && size > 0;
  const pageCount = paged ? Math.max(1, Math.ceil(total / size)) : 1;
  const page = Math.min(Math.max(1, current), pageCount);
  const visible = paged && !serverSide ? sorted.slice((page - 1) * size, page * size) : sorted;
  return {total, paged, pageCount, page, visible};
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
  detail, formats = NONE, fileName = "export", empty, density, hoverable, stickyHeader, showSortIndicators, tableMinWidth, statusVisibility, responsive, className,
}: Readonly<DataTableProps<Row>>) {
  const id = useId();
  const [order, setOrder] = useControlled(sort, defaultSort, onSortChange);
  const [selected = NONE, setSelected] = useList(selection, defaultSelection, onSelectionChange);
  const [query = "", setQuery] = useControlled(search, defaultSearch, onSearchChange);
  const [conditions = NONE, setConditions] = useList(filters, defaultFilters, onFiltersChange);
  const [checked, setChecked] = useControlled(columnFilters, defaultColumnFilters, onColumnFiltersChange);
  const selectedKeys = useMemo(() => new Map(Object.entries(checked ?? {})), [checked]);
  const fields = useMemo(() => columns.flatMap(column => [column, ...(column.facts ?? [])]), [columns]);
  const predicates = useMemo(() => columnPredicates(fields, selectedKeys), [fields, selectedKeys]);
  const [off = NONE, setOff] = useList(hidden, defaultHidden, onHiddenChange);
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
  const {total, paged, pageCount, page, visible} = useMemo(
    () => pageRows(sorted, serverSide, rowCount, rows.length, size, current), [sorted, serverSide, rowCount, rows.length, size, current]);
  const shown = visible.map(rowId);
  const chosen = sorted.map(rowId).filter((key) => selected.includes(key));
  const onPage = shown.filter((key) => selected.includes(key));
  const naming = columns.find((column) => column.rowHeader) ?? columns[0];
  const {container, cards, main, folded, span, layout, table, minWidth, measured, columnWidths, keys, presentation, tableStyle} =
    useTableLayout(shownColumns, responsive, selectable, Boolean(detail), tableMinWidth);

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
  const toggleRow = (key: string) => setOpen(previous => previous.includes(key) ? previous.filter(entry => entry !== key) : [...previous, key]);
  const selectRow = (key: string, checked: boolean) => setSelected(checked ? [...selected, key] : selected.filter(entry => entry !== key));
  const selectAll = (checked: boolean) => setSelected(checked ? [...selected, ...shown.filter((key) => !selected.includes(key))] : selected.filter((key) => !shown.includes(key)));
  const exportTo = async (format: DataFormat) => {
    const source = chosen.length > 0 ? sorted.filter((row) => chosen.includes(rowId(row))) : sorted;
    setFailed(undefined);
    try {
      downloadFormat(await format.write({ headings: shownColumns.map((column) => column.header), rows: source.map((row) => shownColumns.map((column) => column.value(row))) }), format, fileName);
    } catch {
      setFailed(format.label);
    }
  };

  const hasTools = Boolean(labels.search ?? labels.filters ?? labels.columns ?? labels.density);
  const quiet = statusVisibility === "sr-only" && !failed;
  const heading = { order, selected: selectedKeys, onSort: sortBy, onFilter: filterBy };
  const detached = (cards ? shownColumns : folded).filter(column => [column, ...(column.facts ?? [])].some(field => field.columnFilter || field.sortable));
  const checkPage = selectable && <Checkbox aria-label={labels.selectAll} label={cards ? labels.selectAll : undefined} checked={shown.length > 0 && onPage.length === shown.length}
    indeterminate={onPage.length > 0 && onPage.length < shown.length} disabled={shown.length === 0} onCheckedChange={selectAll} />;
  const body = visible.map((row, index) => {
    const key = shown[index]!;
    return <DataRow key={key} row={row} columns={main} folded={folded} cards={cards} labels={labels}
      name={String(naming?.value(row) ?? "")} detailId={`${id}-${index}`} detail={detail} open={open.includes(key)}
      onToggle={() => toggleRow(key)}
      selected={selected.includes(key)} onSelect={selectable ? checked => selectRow(key, checked) : undefined} />;
  });
  const sortControls = detached.length > 0 && <div className="elea-data-table__heading-tools" data-sort-indicators={showSortIndicators || undefined}>
    {detached.map(column => <DataTableHeading key={column.id} column={column} {...heading} detached />)}
  </div>;
  return (
    <div ref={container} className={cx("elea-data-table", className)} data-presentation={presentation}>
      {hasTools && (
        <div className="elea-data-table__tools">
          {labels.search && <SearchField className="elea-data-table__search" size="sm" label={labels.search.search} clearLabel={labels.search.clearSearch} value={query} onValueChange={(next) => { setQuery(next); restart(); }} />}
          {labels.filters && <FilterPanel columns={controls} filters={conditions} labels={labels.filters} onChange={(next) => { setConditions(next); restart(); }} />}
          {labels.columns && <ColumnPanel columns={columns.map((column) => ({ id: column.id, header: column.header, numeric: column.numeric === true }))} hidden={off} labels={labels.columns} onChange={setOff} />}
          {labels.density && <Button variant="outline" size="sm" aria-pressed={compact === "sm"} onClick={() => setCompact(compact === "sm" ? "md" : "sm")}>{labels.density.compact}</Button>}
        </div>
      )}
      <TableStatus quiet={quiet} formats={formats} disabled={!sorted.length} status={failed ? labels.exportFailed(failed) : labels.status(total, chosen.length)} exportLabel={labels.exportTo} exportTo={exportTo} />
      {layout?.tracks && <div aria-hidden="true" className="elea-data-table__measure">
        <div ref={measured.grid} style={{ display: "grid", gridTemplateColumns: layout.tracks, minWidth }}>
          {layout.widths.map((_, i) => <i key={keys[i]} />)}
        </div>
      </div>}
      {cards ? <section aria-label={label} className="elea-data-table__cards">
        {sortControls}
        {checkPage}
        {visible.length ? <ul>{body}</ul> : empty}
      </section> : <>
      {sortControls}
      <Table ref={table} label={label} density={compact} hoverable={hoverable} stickyHeader={stickyHeader} showSortIndicators={showSortIndicators} data-fixed-columns={columnWidths ? true : undefined}
        style={tableStyle}>
        {columnWidths && <colgroup>{columnWidths.map((width, i) => <col key={keys[i]} style={{ width }} />)}</colgroup>}
        <TableHead>
          <TableRow>
            {checkPage && <TableCell className="elea-data-table__control">{checkPage}</TableCell>}
            {(detail || folded.length > 0) && <TableCell className="elea-data-table__control" />}
            {main.map(column => <DataTableHeading key={column.id} column={column} {...heading} />)}
          </TableRow>
        </TableHead>
        <TableBody>
          {body}
          {visible.length === 0 && empty !== undefined && <TableRow><TableCell colSpan={span}>{empty}</TableCell></TableRow>}
        </TableBody>
      </Table>
      </>}
      {(labels.footerSummary || (paged && labels.pagination)) && (
        <div className="elea-data-table__footer">
          {labels.footerSummary && <span className="elea-pagination__summary">{labels.footerSummary(total)}</span>}
          {paged && labels.pagination && pageSizes && pageSizes.length > 1 && (
            <Select size="sm" label={labels.pagination.rowsPerPage} value={String(size)} options={pageSizes.map((choice) => ({ value: String(choice), label: String(choice) }))}
              onChange={(next) => { setSize(Number(next)); restart(); }} />
          )}
          {paged && labels.pagination && <Pagination page={page} pageCount={pageCount} onPageChange={setCurrent} labels={labels.pagination} totalItems={labels.footerSummary ? undefined : total} pageSize={size} />}
        </div>
      )}
    </div>
  );
}
