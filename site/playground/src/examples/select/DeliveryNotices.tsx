"use client";

import { useState } from "react";
import { Select } from "@alien6-studio/elea-ui";

const notices = [
  { value: "proof", label: "Notify me once the first proof is ready to read." },
  { value: "print", label: "Notify me when the print run is complete." },
  { value: "ship", label: "Email me when the copies leave the warehouse." },
];

export function DeliveryNotices() {
  const [value, setValue] = useState<string[]>([]);

  return (
    <Select
      multiple
      selectAll
      listWidth="trigger"
      label="Delivery notices"
      placeholder="Choose notices"
      summary={values => `${values.length} selected`}
      options={notices}
      value={value}
      onChange={setValue}
    />
  );
}
