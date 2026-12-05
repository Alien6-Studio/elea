import { Badge, Button, Field, Hero, Input, RadioGroup } from "@alien6-studio/elea-ui";
import { useState } from "react";
import { sitePath } from "../links.js";

const initial = { title: "Harbour light", audience: "Members" };
const audiences = [
  { value: "Members", label: "Members" },
  { value: "Public", label: "Public" },
];

export function PublicationPreview() {
  const [cover, setCover] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [notice, setNotice] = useState("");

  return (
    <section aria-label="Publication preview">
      <article className="studio-publication">
        <Hero layout="cover" headingLevel="h2" heading={cover.title} eyebrow="Field notes"
          image={{ src: sitePath + "assets/harbour-light.webp", alt: "A red lighthouse on a concrete breakwater", width: 1536, height: 1024 }} />
        <p className="studio-publication__excerpt">From the water, the red lighthouse breaks the long line of the quay.</p>
        <form aria-labelledby="publication-settings" className="studio-publication__form"
          onChange={() => setNotice("")}
          onSubmit={event => {
            event.preventDefault();
            const next = { ...draft, title: draft.title.trim() };
            setCover(next);
            setDraft(next);
            setNotice("Preview updated.");
          }}
          onReset={event => {
            event.preventDefault();
            setCover(initial);
            setDraft(initial);
            setNotice("Preview reset.");
          }}>
          <div className="studio-publication__heading">
            <h3 id="publication-settings">Publication settings</h3>
            <Badge tone="primary">{cover.audience}</Badge>
          </div>
          <Field label="Publication title" required>{control =>
            <Input {...control} value={draft.title} maxLength={90} pattern={String.raw`.*\S.*`}
              onChange={event => setDraft({ ...draft, title: event.currentTarget.value })} />}
          </Field>
          <RadioGroup name="preview-audience" label="Audience" options={audiences} value={draft.audience}
            onChange={audience => setDraft({ ...draft, audience })} />
          <div className="studio-publication__actions">
            <Button type="submit">Apply to preview</Button>
            <Button type="reset" variant="secondary">Reset preview</Button>
            <span role="status">{notice}</span>
          </div>
        </form>
      </article>
    </section>
  );
}
