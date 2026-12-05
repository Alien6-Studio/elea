import type { ReactNode } from "react";
import { Checkbox } from "./Checkbox.js";
import type { DataTableColumn, DataTableLabels } from "./DataTable.js";
import { cellValue, RowValues } from "./data-table-responsive.js";
import { TableCell, TableHeaderCell, TableRow } from "./Table.js";

interface DataRowProps<Row> {
  row: Row;
  columns: readonly DataTableColumn<Row>[];
  folded: readonly DataTableColumn<Row>[];
  cards: boolean;
  labels: DataTableLabels;
  name: string;
  detailId: string;
  detail?: ((row: Row) => ReactNode) | undefined;
  open: boolean;
  onToggle: () => void;
  selected: boolean;
  onSelect?: ((checked: boolean) => void) | undefined;
}

export function DataRow<Row>({ row, columns, folded, cards, labels, name, detailId, detail, open, onToggle, selected, onSelect }: Readonly<DataRowProps<Row>>) {
  const checkbox = onSelect && <Checkbox aria-label={labels.selectRow(name)} checked={selected} onCheckedChange={onSelect} />;
  const expandable = Boolean(detail || folded.length);
  const toggle = expandable && <button type="button" className="elea-data-table__toggle" aria-label={labels.toggleDetail(name)}
    aria-expanded={open} aria-controls={open ? detailId : undefined} onClick={onToggle}>
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
  </button>;
  if (cards) return <li className="elea-data-table__card" data-selected={selected || undefined}>
    {(checkbox || toggle) && <div className="elea-data-table__card-controls">{checkbox}{toggle}</div>}
    <RowValues row={row} columns={columns} />
    {detail && open && <div id={detailId}>{detail(row)}</div>}
  </li>;
  return <>
    <TableRow selected={selected}>
      {checkbox && <TableCell className="elea-data-table__control">{checkbox}</TableCell>}
      {toggle && <TableCell className="elea-data-table__control">{toggle}</TableCell>}
      {columns.map(column => {
        const content = cellValue(column, row);
        const align = column.align ?? (column.numeric ? "end" : "start");
        return column.rowHeader
          ? <TableHeaderCell key={column.id} scope="row" align={align} data-numeric={column.numeric || undefined}>{content}</TableHeaderCell>
          : <TableCell key={column.id} align={align} numeric={column.numeric}>{content}</TableCell>;
      })}
    </TableRow>
    {expandable && open && <tr id={detailId} className="elea-data-table__detail">
      <td colSpan={columns.length + Number(!!onSelect) + 1}>
        {folded.length > 0 && <RowValues columns={folded} row={row} />}
        {detail?.(row)}
      </td>
    </tr>}
  </>;
}
