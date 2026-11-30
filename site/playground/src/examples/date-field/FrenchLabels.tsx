import { useState } from "react";
import {
  DateField,
  Field,
  LabelsProvider,
  MultiSelect,
  Pagination,
  fr,
} from "@alien6-studio/elea-ui";

const zones = [
  { value: "bre", label: "Bretagne" },
  { value: "occ", label: "Occitanie" },
  { value: "idf", label: "Île-de-France" },
];

export function FrenchLabels() {
  const [date, setDate] = useState<string | null>("2028-02-28");
  const [page, setPage] = useState(2);
  const [chosen, setChosen] = useState<string[]>(["bre"]);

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
      <Field label="Régions">
        {(control) => (
          <MultiSelect
            {...control}
            label="Régions"
            options={zones}
            value={chosen}
            onChange={setChosen}
          />
        )}
      </Field>
      <Pagination
        page={page}
        pageCount={6}
        onPageChange={setPage}
        totalItems={58}
        pageSize={10}
      />
    </LabelsProvider>
  );
}
