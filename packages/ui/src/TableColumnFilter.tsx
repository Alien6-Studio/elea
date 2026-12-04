"use client";

import { Select, type SelectOption } from "./Select.js";
import { useLabels } from "./LabelsProvider.js";
import { englishColumnFilterLabels } from "./labels.js";

export interface TableColumnFilterProps {
  /** The column or fact whose values the reader can narrow. */
  label: string;
  options: readonly SelectOption[];
  value: readonly string[];
  onChange: (value: string[]) => void;
}

/** A checklist trigger for the actions slot of a table heading. An empty selection clears the filter. */
export function TableColumnFilter({ label, options, value, onChange }: Readonly<TableColumnFilterProps>) {
  const labels = useLabels("tableColumnFilter", undefined, englishColumnFilterLabels);
  const count = new Set(value).size;
  const name = labels.trigger(label, count);
  return (
    <Select multiple selectAll size="sm" presentation="filter" label={name} options={options} value={value} onChange={onChange}
      className="elea-table-column-filter" triggerProps={{ title: name, "data-active": count > 0 || undefined }}
      triggerContent={<>
        <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M3 4h18l-7 8v7l-4 2v-9z" /></svg>
        {count > 0 && <span aria-hidden="true">{count}</span>}
      </>} />
  );
}
