import type { DataTableColumn, DataTableSort } from "./DataTable.js";
import type { DataValue } from "./csv.js";
import { plain } from "./data-table-model.js";
import type { SelectOption } from "./Select.js";
import { TableHeaderCell, TableSortButton } from "./Table.js";
import { TableColumnFilter } from "./TableColumnFilter.js";

export type DataTableColumnFilters = Readonly<Record<string, readonly string[]>>;

export interface DataTableColumnFilter<Row> {
  options: readonly SelectOption[];
  /** Override the plain column value, for example to match any tag of a row. */
  value?: (row: Row) => string | readonly string[] | null | undefined;
}

export interface DataTableFact<Row> {
  /** A key unique across the columns and facts of a table. */
  id: string;
  header: string;
  value: (row: Row) => DataValue;
  sortable?: boolean | undefined;
  columnFilter?: DataTableColumnFilter<Row> | undefined;
}

/** Compile the selected values just once per change of the options or selection. */
export function columnPredicates<Row>(fields: readonly DataTableFact<Row>[], selected: ReadonlyMap<string, readonly string[]>) {
  return fields.flatMap(field => {
    const keys = selected.get(field.id);
    if (!field.columnFilter || !keys?.length) return [];
    const wanted = new Set(keys);
    const read = field.columnFilter.value ?? ((row: Row) => plain(field.value(row)));
    return [(row: Row) => {
      const cell = read(row);
      return typeof cell === "string" ? wanted.has(cell) : Boolean(cell?.some(key => wanted.has(key)));
    }];
  });
}

interface HeadingProps<Row> {
  column: DataTableColumn<Row>;
  order: DataTableSort | undefined;
  selected: ReadonlyMap<string, readonly string[]>;
  onSort: (id: string) => void;
  onFilter: (id: string, values: readonly string[]) => void;
}

export function DataTableHeading<Row>({ column, order, selected, onSort, onFilter }: Readonly<HeadingProps<Row>>) {
  const align = column.align ?? (column.numeric ? "end" : "start");
  const direction = (id: string) => order?.column === id ? order.direction : "none";
  const funnel = (field: DataTableFact<Row>) => field.columnFilter && (
    <TableColumnFilter label={field.header} options={field.columnFilter.options} value={selected.get(field.id) ?? []}
      onChange={values => onFilter(field.id, values)} />
  );
  if (!column.facts?.length) return (
    <TableHeaderCell align={align} actions={funnel(column)} {...(column.sortable ? { sort: direction(column.id), onSort: () => onSort(column.id) } : {})}>
      {column.header}
    </TableHeaderCell>
  );
  const factLabel = (field: DataTableFact<Row>) => field.sortable
    ? <TableSortButton sort={direction(field.id)} pressed={order?.column === field.id} onSort={() => onSort(field.id)}>{field.header}</TableSortButton>
    : field.header;
  const hasOrder = [column, ...column.facts].some(field => field.id === order?.column);
  return (
    <TableHeaderCell align={align} aria-label={column.header} sort={hasOrder ? order?.direction : undefined}>
      <div className="elea-table__heading">{factLabel(column)}{funnel(column)}</div>
      <div className="elea-data-table__facts">
        {column.facts.map(fact => <div key={fact.id} className="elea-table__heading">{factLabel(fact)}{funnel(fact)}</div>)}
      </div>
    </TableHeaderCell>
  );
}
