"use client";

import { useState } from "react";
import { Checkbox } from "@alien6-studio/elea-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableColumnFilters,
} from "@alien6-studio/elea-ui/data-table";

const records = [
  { title: "Tidal survey", tags: ["Maps", "Water"],
    published: "2024-02-08", collected: "2025-03-20" },
  { title: "Quarry index", tags: ["Maps", "Stone"],
    published: "2025-01-03", collected: "2026-01-07" },
  { title: "River notebook", tags: ["Water"],
    published: "2023-08-19", collected: "2026-06-11" },
];

type RecordRow = (typeof records)[number];
const options = (keys: string[]) =>
  keys.map(value => ({ value, label: value }));

function dateFact(id: "published" | "collected", header: string) {
  const year = (row: RecordRow) => row[id].slice(0, 4);
  return {
    id, header, sortable: true, value: (row: RecordRow) => row[id],
    columnFilter: {
      options: options([...new Set(records.map(year))].sort(
        (earlier, later) => earlier.localeCompare(later)
      )),
      value: year,
    },
  };
}

const columns: DataTableColumn<RecordRow>[] = [
  { id: "title", header: "Record", value: row => row.title,
    rowHeader: true, width: "2fr" },
  {
    id: "tags", header: "Subjects", value: row => row.tags.join(", "),
    width: "1fr", priority: 1,
    columnFilter: {
      options: options(["Maps", "Stone", "Water"]), value: row => row.tags,
    },
  },
  {
    id: "dates", header: "Dates", width: "14rem", priority: 2,
    value: row => [row.published, row.collected].join(" / "),
    facts: [
      dateFact("published", "Published"), dateFact("collected", "Collected"),
    ],
  },
];
const responsive = { cardsBelow: 420, columnMinWidth: 212 };
const automatic = columns.map(({ width, ...column }) => column);

export function ArchiveRegister() {
  const [filters, setFilters] = useState<DataTableColumnFilters>({});
  const [sized, setSized] = useState(true);
  const [adaptive, setAdaptive] = useState(true);
  return (<>
    <Checkbox label="Adapt to container" checked={adaptive}
      onCheckedChange={setAdaptive} />
    <Checkbox label="Use declared column widths" checked={sized}
      onCheckedChange={setSized} />
    <DataTable label="Archive register" rows={records}
      columns={sized ? columns : automatic}
      responsive={adaptive ? responsive : undefined}
      selectable showSortIndicators statusVisibility="sr-only"
      tableMinWidth={sized ? "42rem" : undefined}
      rowId={row => row.title}
      columnFilters={filters} onColumnFiltersChange={setFilters}
      empty="No matching records."
      labels={{
        status: (count, selected) => selected
          ? `${selected} of ${count} selected` : `${count} records`,
        footerSummary: count => `${count} archive records`,
        selectAll: "Select all records", selectRow: title => `Select ${title}`,
        toggleDetail: title => `Details of ${title}`,
        exportTo: format => `Export ${format}`,
        exportFailed: format => `Could not export ${format}`,
      }}
    />
  </>);
}
