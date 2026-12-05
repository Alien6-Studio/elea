"use client";
import { LineChart, Sparkline } from "@alien6-studio/elea-graphics/react";
import { DataTable } from "@alien6-studio/elea-ui/data-table";
import "@alien6-studio/elea-graphics/styles.css";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const ledger = [46, 53, 49, 61, 58, 68].map((sales, i) => ({
  month: months[i]!,
  date: new Date(Date.UTC(2025, i, 1)),
  sales,
  costs: [40, 42, 44, 46, 47, 49][i]!,
}));
const usd = (n: number) => "$" + n + "k";
export function FinanceDashboard() {
  const close = ledger[ledger.length - 1]!;
  return (
    <section aria-label="Financial dashboard">
      <h2>Operating result</h2>
      <p>
        June revenue <strong>{usd(close.sales)}</strong> · Operating surplus{" "}
        <strong>{usd(close.sales - close.costs)}</strong>
      </p>
      <Sparkline title="Monthly surplus" data={ledger} y={(r) => r.sales - r.costs} unit="USD thousands" />
      <LineChart
        title="Revenue and costs"
        source="Synthetic monthly accounts"
        data={ledger}
        x="date"
        series={[
          { name: "Revenue", y: "sales" },
          { name: "Costs", y: "costs" },
        ]}
        formatValue={usd}
        unit="USD thousands"
      />
      <DataTable
        label="Monthly ledger"
        rowId={(r) => r.month}
        rows={ledger}
        columns={[
          { id: "month", header: "Month", value: (r) => r.month, rowHeader: true },
          { id: "sales", header: "Revenue ($k)", value: (r) => r.sales, numeric: true },
          { id: "costs", header: "Costs ($k)", value: (r) => r.costs, numeric: true },
        ]}
        labels={{
          status: (n) => n + " months",
          selectAll: "Select all months",
          selectRow: (n) => "Select " + n,
          toggleDetail: (n) => "Details for " + n,
          exportTo: (f) => "Export " + f,
          exportFailed: (f) => "Could not export " + f,
        }}
      />
    </section>
  );
}
