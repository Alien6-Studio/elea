"use client";

import { useState } from "react";
import {
  Button, Dialog, Select, Table, TableBody, TableCell, TableHead,
  TableHeaderCell, TableRow,
} from "@alien6-studio/elea-ui";

export function ProofQueue() {
  const [status, setStatus] = useState("review");
  const [open, setOpen] = useState(false);
  const table = (
    <Table label="Proof queue" density="sm">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Proof</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        <TableRow>
          <TableHeaderCell scope="row">Botanical plates</TableHeaderCell>
          <TableCell>
            <Select
              label="Proof status"
              size="sm"
              value={status}
              onChange={setStatus}
              options={[
                { value: "review", label: "In review" },
                { value: "ready", label: "Ready to print" },
              ]}
            />
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
  return (
    <>
      {table}
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open proof sheet
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)}
        title="Proof sheet" closeLabel="Close">
        {table}
      </Dialog>
    </>
  );
}
