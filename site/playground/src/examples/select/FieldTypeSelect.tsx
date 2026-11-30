"use client";

import { useState } from "react";
import { Select } from "@alien6-studio/elea-ui";

const types = [
  { value: "text", label: "Short text", group: "Text" },
  { value: "long", label: "Long text", group: "Text" },
  { value: "number", label: "Number", group: "Figures" },
  { value: "currency", label: "Currency", group: "Figures" },
  { value: "date", label: "Date", group: "Time" },
  { value: "duration", label: "Duration", group: "Time" },
];

export function FieldTypeSelect() {
  const [type, setType] = useState<string | null>("date");

  return (
    <Select
      label="Field type"
      value={type}
      onChange={setType}
      placeholder="Pick a type"
      options={types}
    />
  );
}
