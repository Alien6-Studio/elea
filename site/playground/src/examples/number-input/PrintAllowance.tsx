"use client";

import { useState } from "react";
import { Field, NumberInput } from "@alien6-studio/elea-ui";

export function PrintAllowance() {
  const [rate, setRate] = useState<number | null>(12.5);

  return (
    <Field label="Print allowance" help="Enter a rate from 0 to 100.">
      {control => (
        <NumberInput
          {...control}
          unit="%"
          locale="fr-FR"
          name="allowance"
          min={0}
          max={100}
          value={rate}
          onChange={setRate}
        />
      )}
    </Field>
  );
}
