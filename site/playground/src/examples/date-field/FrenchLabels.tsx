"use client";

import { useState } from "react";
import { DateField, Field, LabelsProvider, fr } from "@alien6-studio/elea-ui";

export function FrenchLabels() {
  const [date, setDate] = useState<string | null>("2028-02-28");

  return (
    <LabelsProvider labels={fr}>
      <Field label="Date de parution">
        {(control) => (
          <DateField
            {...control}
            label="Date de parution"
            locale="fr-FR"
            value={date}
            onChange={setDate}
          />
        )}
      </Field>
    </LabelsProvider>
  );
}
