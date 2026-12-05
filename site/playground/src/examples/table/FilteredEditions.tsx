"use client";

import { useState } from "react";
import {
  Table, TableBody, TableCell, TableColumnFilter, TableHead,
  TableHeaderCell, TableRow,
} from "@alien6-studio/elea-ui";

const editions = [
  { title: "Salt marshes", status: "In print" },
  { title: "Chalk seam", status: "On press" },
  { title: "Mineral survey", status: "In print" },
];
const options = ["In print", "On press"]
  .map(value => ({ value, label: value }));

export function FilteredEditions() {
  const [selected, setSelected] = useState<string[]>([]);
  const [ascending, setAscending] = useState(true);
  const rows = editions.filter(row =>
    selected.length === 0 || selected.includes(row.status)
  ).sort((a, b) => a.status.localeCompare(b.status) * (ascending ? 1 : -1));
  return (
    <Table label="Edition status" showSortIndicators>
      <TableHead><TableRow>
        <TableHeaderCell>Edition</TableHeaderCell>
        <TableHeaderCell
          sort={ascending ? "ascending" : "descending"}
          onSort={() => setAscending(current => !current)}
          actions={<TableColumnFilter label="Status" options={options}
            value={selected} onChange={setSelected} />}
        >Status</TableHeaderCell>
      </TableRow></TableHead>
      <TableBody>{rows.map(row => (
        <TableRow key={row.title}>
          <TableHeaderCell scope="row">{row.title}</TableHeaderCell>
          <TableCell>{row.status}</TableCell>
        </TableRow>
      ))}</TableBody>
    </Table>
  );
}
