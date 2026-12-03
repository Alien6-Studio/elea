"use client";

import { useState } from "react";
import { Button, Field, MultiSelect } from "@alien6-studio/elea-ui";

const subjects = [
  { value: "landscape", label: "Landscape" },
  { value: "architecture", label: "Architecture" },
  { value: "portraiture", label: "Portraiture" },
];

export function SubjectTags() {
  const [tags, setTags] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  return (
    <form className="subject-form" onSubmit={(event) => {
      event.preventDefault();
      setSaved(new FormData(event.currentTarget).getAll("subject").map(String));
    }}>
      <Field label="Subjects" help="Choose or enter a subject." required>
        {(control) => (
          <MultiSelect
            {...control}
            label="Subjects"
            name="subject"
            options={subjects}
            value={tags}
            onChange={setTags}
            creatable
            commitOnBlur
            placeholder="Find or add a subject…"
            labels={{
              empty: "No matching subjects",
              remove: (label) => `Remove ${label}`,
              create: (text) => `Add “${text}”`,
            }}
          />
        )}
      </Field>
      <Button type="submit">Save subjects</Button>
      <output aria-label="Saved subjects">{saved.join(", ")}</output>
    </form>
  );
}
