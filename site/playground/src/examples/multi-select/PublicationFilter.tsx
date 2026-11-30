import { useState } from "react";
import {
  Field,
  LabelsProvider,
  MultiSelect,
  Pagination,
  Table,
  fr,
} from "@alien6-studio/elea-ui";

const regions = { bre: "Bretagne", idf: "Île-de-France", occ: "Occitanie" };
const options = Object.entries(regions).map(([value, label]) => ({
  value,
  label,
}));

const publications = [
  { title: "Les sentiers du large", region: "bre" },
  { title: "Paris à pied", region: "idf" },
  { title: "Carnets de marée", region: "bre" },
  { title: "Au fil du canal", region: "occ" },
  { title: "Les phares d’Iroise", region: "bre" },
  { title: "Les jardins de la Seine", region: "idf" },
  { title: "Les îles à vélo", region: "bre" },
  { title: "Les marchés du Midi", region: "occ" },
] as const;
const pageSize = 2;

export function PublicationFilter() {
  const [page, setPage] = useState(1);
  const [chosen, setChosen] = useState<string[]>(["bre"]);
  const matching = chosen.length === 0 ? publications :
    publications.filter((publication) => chosen.includes(publication.region));
  const visible = matching.slice((page - 1) * pageSize, page * pageSize);

  return (
    <LabelsProvider labels={fr}>
      <Field
        label="Régions de diffusion"
        help="Sans sélection, toutes les régions sont affichées."
      >
        {(control) => (
          <MultiSelect
            {...control}
            label="Régions de diffusion"
            placeholder="Rechercher"
            options={options}
            value={chosen}
            onChange={(value) => {
              setChosen(value);
              setPage(1);
            }}
          />
        )}
      </Field>
      <div aria-live="polite">
        <Table aria-label="Parutions" density="sm">
          <thead>
            <tr>
              <th scope="col">Parution</th>
              <th scope="col">Région</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(({ title, region }) => (
              <tr key={title}>
                <th scope="row">{title}</th>
                <td>{regions[region]}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
      <Pagination
        page={page}
        pageCount={Math.ceil(matching.length / pageSize)}
        onPageChange={setPage}
        totalItems={matching.length}
        pageSize={pageSize}
        showLabels
      />
    </LabelsProvider>
  );
}
