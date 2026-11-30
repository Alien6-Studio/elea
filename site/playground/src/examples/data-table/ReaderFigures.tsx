import {
  DataTable,
  csvFormat,
  type DataFormat,
  type DataTableColumn,
} from "@alien6-studio/elea-ui/data-table";

interface Month {
  month: string;
  readers: number;
  minutes: number;
}

const months: Month[] = [
  { month: "2026-07", readers: 3812, minutes: 4.5 },
  { month: "2026-08", readers: 4106, minutes: 5.25 },
  { month: "2026-09", readers: 9406, minutes: 6.75 },
];

const columns: DataTableColumn<Month>[] = [
  {
    id: "month",
    header: "Month",
    value: (entry) => entry.month,
    rowHeader: true,
    sortable: true,
  },
  {
    id: "readers",
    header: "Readers",
    value: (entry) => entry.readers,
    numeric: true,
    sortable: true,
  },
  {
    id: "minutes",
    header: "Minutes read",
    value: (entry) => entry.minutes,
    numeric: true,
    sortable: true,
  },
];

// A format is an object: this one writes each row as a JSON record.
const json: DataFormat = {
  label: "JSON",
  extension: "json",
  mimeType: "application/json",
  write: ({ headings, rows }) => {
    const records = rows.map((row) => Object.fromEntries(
      headings.map((heading, index) => [heading, row[index] ?? null]),
    ));
    return JSON.stringify(records, null, 2);
  },
};

export function ReaderFigures() {
  return (
    <DataTable
      label="Readers per month"
      columns={columns}
      rows={months}
      rowId={(entry) => entry.month}
      density="sm"
      formats={[csvFormat({ delimiter: ";" }), json]}
      fileName="readers"
      labels={{
        status: (rows) => `${rows} months`,
        selectAll: "Select every month",
        selectRow: (month) => `Select ${month}`,
        toggleDetail: (month) => `Details of ${month}`,
        exportTo: (format) => `Export ${format}`,
        exportFailed: (format) => `The ${format} file could not be written.`,
      }}
    />
  );
}
