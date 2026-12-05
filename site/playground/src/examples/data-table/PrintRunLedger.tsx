import { Badge } from "@alien6-studio/elea-ui";
import {
  DataTable,
  csvFormat,
  type DataTableColumn,
} from "@alien6-studio/elea-ui/data-table";

interface PrintRun {
  id: string;
  title: string;
  status: "Shipped" | "On press" | "Proofing";
  copies: number;
  sold: number | null;
  printer: string;
  paper: string;
}

const morel = "Atelier Morel, Lyon";
const lac = "Presses du Lac, Annecy";

const runs: PrintRun[] = [
  {
    id: "afn-2", title: "Autumn field notes", status: "Shipped",
    copies: 1200, sold: 948, printer: morel, paper: "Munken Pure 120 g",
  },
  {
    id: "cov-1", title: "Cranes over the valley", status: "On press",
    copies: 800, sold: null, printer: morel, paper: "Munken Pure 120 g",
  },
  {
    id: "awh-1", title: "A winter herbarium", status: "Proofing",
    copies: 2500, sold: null, printer: lac, paper: "Arena Natural 140 g",
  },
  {
    id: "lfm-3", title: "Letters from the marsh", status: "Shipped",
    copies: 600, sold: 571, printer: lac, paper: "Arena Natural 100 g",
  },
  {
    id: "tsa-1", title: "The salt almanac", status: "Shipped",
    copies: 1500, sold: 1102, printer: morel, paper: "Munken Print 115 g",
  },
];

const tones = {
  Shipped: "success",
  "On press": "warning",
  Proofing: "neutral",
} as const;

const figure = (value: number) => value.toLocaleString("en-GB");

const columns: DataTableColumn<PrintRun>[] = [
  {
    id: "title",
    header: "Edition",
    value: (run) => run.title,
    rowHeader: true,
    sortable: true,
  },
  {
    id: "status",
    header: "Status",
    value: (run) => run.status,
    sortable: true,
    cell: (run) => (
      <Badge tone={tones[run.status]} variant="subtle">{run.status}</Badge>
    ),
  },
  {
    id: "copies",
    header: "Copies",
    priority: 1,
    value: (run) => run.copies,
    numeric: true,
    sortable: true,
    cell: (run) => figure(run.copies),
  },
  {
    id: "sold",
    header: "Sold",
    priority: 2,
    value: (run) => run.sold,
    numeric: true,
    sortable: true,
    cell: (run) => (run.sold === null ? "–" : figure(run.sold)),
  },
];

export function PrintRunLedger() {
  return (
    <DataTable
      label="Print runs"
      columns={columns}
      rows={runs}
      responsive={{ cardsBelow: 420 }}
      rowId={(run) => run.id}
      defaultSort={{ column: "copies", direction: "descending" }}
      selectable
      hoverable
      detail={(run) => `Printed by ${run.printer} on ${run.paper}.`}
      formats={[csvFormat()]}
      fileName="print-runs"
      labels={{
        status: (rows, selected) => selected
          ? `${selected} of ${rows} print runs selected`
          : `${rows} print runs`,
        selectAll: "Select every print run",
        selectRow: (title) => `Select ${title}`,
        toggleDetail: (title) => `Printing details of ${title}`,
        exportTo: (format) => `Export ${format}`,
        exportFailed: (format) => `The ${format} file could not be written.`,
      }}
    />
  );
}
