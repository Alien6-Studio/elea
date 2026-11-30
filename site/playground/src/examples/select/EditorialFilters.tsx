"use client";

import { useState } from "react";
import { LabelsProvider, Select, en } from "@alien6-studio/elea-ui";

const css = `
.desk-filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--elea-space-2);
  padding: var(--elea-space-4);
  background: var(--elea-color-surface-default);
  color: var(--elea-color-text-default);
}
`;

const statuses = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "In review" },
  { value: "live", label: "Published" },
];
const desks = [
  { value: "news", label: "News" },
  { value: "culture", label: "Culture" },
  { value: "science", label: "Science" },
];

function Filters({ appearance }: Readonly<{ appearance: "light" | "dark" }>) {
  const [status, setStatus] = useState(["review", "live"]);
  const [desk, setDesk] = useState<string | null>("culture");

  return (
    <div className="desk-filters" data-elea-appearance={appearance}>
      <Select
        multiple
        presentation="filter"
        label="Status"
        options={statuses}
        value={status}
        onChange={setStatus}
      />
      <Select
        presentation="filter"
        label="Desk"
        options={desks}
        value={desk}
        onChange={setDesk}
        onClear={() => setDesk(null)}
      />
    </div>
  );
}

export function EditorialFilters() {
  return (
    <LabelsProvider labels={en}>
      <style>{css}</style>
      <Filters appearance="light" />
      <Filters appearance="dark" />
    </LabelsProvider>
  );
}
