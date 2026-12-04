"use client";

import { useState } from "react";
import {
  Field,
  LabelsProvider,
  MultiSelect,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  fr,
} from "@alien6-studio/elea-ui";

interface Publication {
  id: string;
  title: string;
  region: string;
}

const options = ["Bretagne", "Île-de-France", "Occitanie"]
  .map(region => ({ value: region, label: region }));
const pageSize = 2;

export function PublicationFilter({ publications }: Readonly<{
  publications: readonly Publication[];
}>) {
  const [page, setPage] = useState(1);
  const [chosen, setChosen] = useState(["Bretagne"]);
  const matching = publications.filter(({ region }) =>
    !chosen.length || chosen.includes(region));
  const visible = matching.slice((page - 1) * pageSize, page * pageSize);

  return (
    <LabelsProvider labels={fr}>
      <div lang="fr">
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
            <TableHead>
              <TableRow>
                <TableHeaderCell>Parution</TableHeaderCell>
                <TableHeaderCell>Région</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map(({ id, title, region }) => (
                <TableRow key={id}>
                  <TableHeaderCell scope="row">{title}</TableHeaderCell>
                  <TableCell>{region}</TableCell>
                </TableRow>
              ))}
            </TableBody>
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
      </div>
    </LabelsProvider>
  );
}
