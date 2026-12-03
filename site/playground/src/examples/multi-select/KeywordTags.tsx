"use client";

import { useState } from "react";
import { Field, LabelsProvider, MultiSelect, en } from "@alien6-studio/elea-ui";

export function KeywordTags() {
  const [keywords, setKeywords] = useState<string[]>([]);
  return (
    <LabelsProvider labels={en}>
      <Field label="Keywords" help="Press Enter to add a keyword.">
        {control => (
          <MultiSelect
            {...control}
            label="Keywords"
            name="keyword"
            options={[]}
            presentation="tags"
            commitOnBlur
            value={keywords}
            onChange={setKeywords}
            placeholder="Add a keyword"
          />
        )}
      </Field>
    </LabelsProvider>
  );
}
