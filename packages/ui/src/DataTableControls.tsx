import { cx } from "./cx.js";
import type { DataFormat } from "./csv.js";
import { useRef } from "react";
import { Button } from "./Button.js";
import { Checkbox } from "./Checkbox.js";
import { Popover, type PopoverProps } from "./Popover.js";
import { Select } from "./Select.js";
import { Input } from "./TextControls.js";
import { isActive, operatorsOf, takesValue, type DataTableFilter, type DataTableOperator } from "./data-table-model.js";

/** What the panels need to know about a column. */
export interface DataTableControlColumn {
  id: string;
  header: string;
  numeric: boolean;
}

export interface DataTableFilterLabels {
  /** Names the button that opens the panel, such as "Filters (2)"; given the number of conditions at work. */
  filters: (active: number) => string;
  /** Names the panel itself. */
  filterPanel: string;
  addFilter: string;
  clearFilters: string;
  /** The names of a condition's controls and of its remove button, given its position from 1. */
  removeFilter: (position: number) => string;
  filterColumn: (position: number) => string;
  filterOperator: (position: number) => string;
  filterValue: (position: number) => string;
  operators: Record<DataTableOperator, string>;
}

export interface DataTableColumnLabels {
  /** Names the button that opens the list of columns, and the list. */
  columns: string;
}

type Opening = Parameters<Extract<PopoverProps, { trigger: unknown }>["trigger"]>[0];

/** The button that opens a panel, drawn the same way for every panel. */
const opener = (text: string) => function Opener(props: Opening) {
  return <Button {...props} variant="outline" size="sm">{text}</Button>;
};

const cross = <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>;

interface FilterPanelProps {
  columns: readonly DataTableControlColumn[];
  filters: readonly DataTableFilter[];
  onChange: (filters: DataTableFilter[]) => void;
  labels: DataTableFilterLabels;
}

/** A button that opens the conditions a row must meet to stay in the table. */
export function FilterPanel({ columns, filters, onChange, labels }: Readonly<FilterPanelProps>) {
  const add = useRef<HTMLDivElement>(null);
  const numeric = (id: string) => columns.find((column) => column.id === id)?.numeric ?? false;
  const change = (index: number, patch: Partial<DataTableFilter>) => onChange(filters.map((filter, at) => (at === index ? { ...filter, ...patch } : filter)));
  const pickColumn = (index: number, id: string) => {
    const current = filters[index]!;
    const operators = operatorsOf(numeric(id));
    change(index, { column: id, operator: operators.includes(current.operator) ? current.operator : operators[0]! });
  };
  const append = () => {
    const first = columns[0];
    if (first) onChange([...filters, { column: first.id, operator: operatorsOf(first.numeric)[0]!, value: "" }]);
  };
  const remove = (index: number) => {
    onChange(filters.filter((_, at) => at !== index));
    add.current?.querySelector("button")?.focus();
  };

  return (
    <Popover
      label={labels.filterPanel}
      trigger={opener(labels.filters(filters.filter(isActive).length))}
    >
      <div className="elea-data-table__filters">
        {filters.map((filter, index) => {
          const position = index + 1;
          return (
            // A condition has no identity of its own: the list is edited in place and never reordered.
            // eslint-disable-next-line react/no-array-index-key
            <div className="elea-data-table__filter" key={index}>
              <Select size="sm" label={labels.filterColumn(position)} value={filter.column} onChange={(id) => pickColumn(index, id)} options={columns.map((column) => ({ value: column.id, label: column.header }))} />
              <Select size="sm" label={labels.filterOperator(position)} value={filter.operator} onChange={(operator) => change(index, { operator: operator as DataTableOperator })} options={operatorsOf(numeric(filter.column)).map((operator) => ({ value: operator, label: labels.operators[operator] }))} />
              {takesValue(filter.operator) && (
                <Input size="sm" aria-label={labels.filterValue(position)} inputMode={numeric(filter.column) ? "decimal" : "text"} value={filter.value} onChange={(event) => change(index, { value: event.target.value })} />
              )}
              <Button variant="ghost" size="sm" aria-label={labels.removeFilter(position)} onClick={() => remove(index)}>{cross}</Button>
            </div>
          );
        })}
        <div ref={add} className="elea-data-table__filter-actions">
          <Button variant="outline" size="sm" onClick={append}>{labels.addFilter}</Button>
          {filters.length > 0 && <Button variant="ghost" size="sm" onClick={() => onChange([])}>{labels.clearFilters}</Button>}
        </div>
      </div>
    </Popover>
  );
}

interface ColumnPanelProps {
  columns: readonly DataTableControlColumn[];
  hidden: readonly string[];
  onChange: (hidden: string[]) => void;
  labels: DataTableColumnLabels;
}

/** A button that opens the list of columns to show; the last one shown cannot be hidden. */
export function ColumnPanel({ columns, hidden, onChange, labels }: Readonly<ColumnPanelProps>) {
  const shown = columns.filter((column) => !hidden.includes(column.id));
  return (
    <Popover label={labels.columns} trigger={opener(labels.columns)}>
      <div className="elea-data-table__columns">
        {columns.map((column) => {
          const isShown = !hidden.includes(column.id);
          return (
            <Checkbox key={column.id} label={column.header} checked={isShown} disabled={isShown && shown.length === 1}
              onCheckedChange={(checked) => onChange(checked ? hidden.filter((id) => id !== column.id) : [...hidden, column.id])} />
          );
        })}
      </div>
    </Popover>
  );
}

export function TableStatus({ quiet, formats, disabled, status, exportLabel, exportTo }: Readonly<{
  quiet: boolean; formats: readonly DataFormat[]; disabled: boolean; status: string;
  exportLabel: (format: string) => string; exportTo: (format: DataFormat) => Promise<void>;
}>) {
  return (
    <div className={cx("elea-data-table__toolbar", quiet && !formats.length && "elea-data-table__sr-only")}>
      <output className={cx("elea-data-table__status", quiet && formats.length > 0 && "elea-data-table__sr-only")}>{status}</output>
      {formats.length > 0 && (
        <div className="elea-data-table__actions">
          {formats.map((format) => (
            <Button key={format.label} variant="outline" size="sm" disabled={disabled} onClick={() => { exportTo(format); }}>{exportLabel(format.label)}</Button>
          ))}
        </div>
      )}
    </div>
  );
}

export function downloadFormat(content: BlobPart, format: DataFormat, fileName: string) {
  const url = URL.createObjectURL(new Blob([content], { type: format.mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName}.${format.extension}`;
  link.click();
  URL.revokeObjectURL(url);
}
