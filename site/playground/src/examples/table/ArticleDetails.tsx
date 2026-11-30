"use client";

import { useState } from "react";
import {
  Button,
  Field,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TableRowToggle,
} from "@alien6-studio/elea-ui";

const articles = [
  { id: "autumn", title: "Autumn field notes", words: 1240 },
  { id: "cranes", title: "Cranes over the valley", words: 860 },
  { id: "herbarium", title: "A winter herbarium", words: 2105 },
];

export function ArticleDetails() {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <Table label="Article details">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Details</TableHeaderCell>
          <TableHeaderCell>Article</TableHeaderCell>
          <TableHeaderCell align="end">Words</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {articles.map((article) => (
          <TableRow
            key={article.id}
            expanded={open === article.id}
            detail={
              <form onSubmit={(event) => event.preventDefault()}>
                <Field label={`Title of ${article.title}`}>
                  {(control) => (
                    <Input {...control} defaultValue={article.title} />
                  )}
                </Field>
                <Button type="button" onClick={() => setOpen(null)}>
                  Done
                </Button>
              </form>
            }
          >
            <TableCell>
              <TableRowToggle
                label={`Details of ${article.title}`}
                onToggle={() =>
                  setOpen(open === article.id ? null : article.id)
                }
              />
            </TableCell>
            <TableHeaderCell scope="row">{article.title}</TableHeaderCell>
            <TableCell numeric>{article.words}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
