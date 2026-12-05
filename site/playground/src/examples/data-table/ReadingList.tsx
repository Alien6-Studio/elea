import {
  DataTable,
  csvFormat,
  type DataTableColumn,
  type DataTableLabels,
} from "@alien6-studio/elea-ui/data-table";

interface Essay {
  id: string;
  title: string;
  topic: string;
  minutes: number;
}

const topics = ["Type", "Colour", "Motion", "Grid"];
const essays: Essay[] = Array.from({ length: 23 }, (_, index) => ({
  id: `essay-${index + 1}`,
  title: `Essay ${String(index + 1).padStart(2, "0")}`,
  topic: topics[index % topics.length] ?? "Type",
  minutes: 4 + ((index * 7) % 11),
}));

const columns: DataTableColumn<Essay>[] = [
  {
    id: "title",
    header: "Title",
    width: "45%",
    value: (essay) => essay.title,
    rowHeader: true,
    sortable: true,
  },
  {
    id: "topic",
    header: "Topic",
    value: (essay) => essay.topic,
    sortable: true,
  },
  {
    id: "minutes",
    header: "Minutes",
    width: "7rem",
    value: (essay) => essay.minutes,
    numeric: true,
    sortable: true,
  },
];

const labels: DataTableLabels = {
  status: (rows) => `${rows} essays`,
  selectAll: "Select the essays of this page",
  selectRow: (title) => `Select ${title}`,
  toggleDetail: (title) => `Details of ${title}`,
  exportTo: (format) => `Export ${format}`,
  exportFailed: (format) => `The ${format} file could not be written.`,
  search: { search: "Search essays", clearSearch: "Clear the search" },
  columns: { columns: "Columns" },
  density: { compact: "Compact" },
  pagination: {
    navigation: "Pages of essays",
    previous: "Previous",
    next: "Next",
    page: "Page {page}",
    rowsPerPage: "Essays per page",
  },
  filters: {
    filters: (active) => (active ? `Filters (${active})` : "Filters"),
    filterPanel: "Filter the essays",
    addFilter: "Add a filter",
    clearFilters: "Clear the filters",
    removeFilter: (n) => `Remove filter ${n}`,
    filterColumn: (n) => `Column of filter ${n}`,
    filterOperator: (n) => `Operator of filter ${n}`,
    filterValue: (n) => `Value of filter ${n}`,
    operators: {
      contains: "contains",
      equals: "equals",
      notEquals: "is not",
      startsWith: "starts with",
      endsWith: "ends with",
      greaterThan: "is over",
      greaterOrEqual: "is at least",
      lessThan: "is under",
      lessOrEqual: "is at most",
      empty: "is empty",
      notEmpty: "is not empty",
    },
  },
};

export function ReadingList() {
  return (
    <DataTable
      label="Essays"
      columns={columns}
      rows={essays}
      rowId={(essay) => essay.id}
      selectable
      pageSize={8}
      pageSizes={[8, 16]}
      formats={[csvFormat()]}
      fileName="essays"
      labels={labels}
    />
  );
}
