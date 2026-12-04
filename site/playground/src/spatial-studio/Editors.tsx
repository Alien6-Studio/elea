import { useState } from "react";
import { Checkbox, Field, Textarea } from "@alien6-studio/elea-ui";
import { parseSpatialModel, type SpatialRelation } from "@alien6-studio/elea-ui/spatial";
import { type Workspace } from "./document.js";
import { words } from "./Canvas.js";

import { StudioInput, StudioSelect } from "./Fields.js";

type EditProps = { w: Workspace; change: (w: Workspace) => void };
function NumberField({ label, value, onValue }: Readonly<{ label: string; value: number; onValue: (n: number) => void }>) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <StudioInput
      label={label}
      type="number"
      min="0"
      max="65536"
      step="any"
      value={draft ?? value}
      onBlur={() => setDraft(null)}
      onChange={(e) => {
        const el = e.currentTarget;
        setDraft(el.value);
        if (el.validity.valid && Number.isFinite(el.valueAsNumber)) onValue(el.valueAsNumber);
      }}
    />
  );
}
export function RegionEditor({
  w,
  change,
  selected,
  select,
}: EditProps & { selected: string; select: (id: string) => void }) {
  const idx = w.notes.findIndex((n) => n.id === selected),
    n = w.notes[idx]!,
    r = w.model.regions[idx]!;
  const updateNote = (patch: Partial<typeof n>) =>
    change({ ...w, notes: w.notes.map((note) => (note.id === selected ? { ...note, ...patch } : note)) });
  const updateRegion = (patch: Partial<typeof r>) =>
    change({
      ...w,
      model: {
        ...w.model,
        regions: w.model.regions.map((region) => (region.id === selected ? { ...region, ...patch } : region)),
      },
    });
  return (
    <section>
      <h2>Regions</h2>
      <StudioSelect
        label="Active region"
        value={selected}
        onChange={select}
        options={w.notes.map((note) => ({ value: note.id, label: note.label || note.id }))}
      />
      <StudioInput
        label="Name"
        value={n.label}
        maxLength={100}
        onChange={(e) => updateNote({ label: e.target.value })}
        onBlur={() => {
          if (!n.label.trim()) updateNote({ label: n.id });
        }}
      />
      <Field label="Content">
        {(control) => (
          <Textarea
            {...control}
            value={n.text}
            maxLength={4000}
            rows={2}
            onChange={(e) => updateNote({ text: e.target.value })}
          />
        )}
      </Field>
      <div className="ss-field-grid">
        <NumberField label="Min width (px)" value={r.minInline} onValue={(v) => updateRegion({ minInline: v })} />
        <NumberField label="Min height (px)" value={r.minBlock} onValue={(v) => updateRegion({ minBlock: v })} />
        <NumberField
          label="Preferred width"
          value={n.preferredInline}
          onValue={(v) => updateNote({ preferredInline: v })}
        />
        <NumberField
          label="Preferred height"
          value={n.preferredBlock}
          onValue={(v) => updateNote({ preferredBlock: v })}
        />
      </div>
      <p className="ss-hint">
        Preferred sizes are drawing targets. Minimum sizes and locks determine which layouts fit.
      </p>
    </section>
  );
}
const relationNames: Record<SpatialRelation["kind"], string> = {
  "aligned-start": "Lock start edges",
  "same-row": "Lock to same row",
  "larger-surface": "Larger rendered area",
};
export function RelationEditor({ w, change }: Readonly<EditProps>) {
  const [from, setFrom] = useState(w.notes[0]!.id);
  const [to, setTo] = useState(w.notes[1]?.id ?? "");
  const a = w.notes.some((n) => n.id === from) ? from : w.notes[0]!.id;
  const b = w.notes.some((n) => n.id === to && n.id !== a) ? to : w.notes.find((n) => n.id !== a)?.id;
  const regions = w.notes.map((note) => ({ value: note.id, label: note.label || note.id }));
  return (
    <section>
      <h2>Relations</h2>
      <div className="ss-endpoints">
        <StudioSelect label="From" value={a} onChange={setFrom} options={regions} />
        <StudioSelect
          label="To"
          value={b ?? null}
          disabled={!b}
          onChange={setTo}
          placeholder="Choose a region"
          options={regions.filter((note) => note.value !== a)}
        />
      </div>
      {Object.entries(relationNames).map(([key, label]) => {
        const kind = key as SpatialRelation["kind"];
        const match = (r: SpatialRelation) => r.kind === kind && r.from === a && r.to === b;
        const checked = w.model.relations.some(match);
        return (
          <Checkbox
            key={kind}
            label={label}
            checked={checked}
            disabled={!b || (!checked && w.model.relations.length >= 64)}
            onCheckedChange={(on) => {
              if (!b) return;
              const relations = on
                ? [...w.model.relations, { kind, from: a, to: b }]
                : w.model.relations.filter((r) => !match(r));
              change({
                ...w,
                layers: [...new Set([...w.layers, "Relations" as const])],
                model: { ...w.model, relations },
              });
            }}
          />
        );
      })}
    </section>
  );
}

export function LayoutEditor({ w, change }: Readonly<EditProps>) {
  const template = w.model.alternatives[0]!;
  const [draft, setDraft] = useState<{ base: typeof template; tracks: string; spans: string; error: string } | null>(
    null,
  );
  const fields =
    draft?.base === template ? draft : { tracks: String(template.tracks), spans: template.spans.join(" "), error: "" };
  function edit(tracks: string, spans: string) {
    try {
      const plan = { ...template, tracks: Number(tracks), spans: spans.trim().split(/[ ,]+/).map(Number) };
      const model = parseSpatialModel({ ...w.model, alternatives: [plan, ...w.model.alternatives.slice(1)] });
      setDraft({ base: model.alternatives[0]!, tracks, spans, error: "" });
      change({ ...w, model });
    } catch (ex) {
      setDraft({ base: template, tracks, spans, error: (ex as Error).message });
    }
  }
  return (
    <section>
      <h2>Edit template · {words(template.id)}</h2>
      <NumberField
        label="Gutter (px)"
        value={w.model.gap}
        onValue={(gap) => change({ ...w, model: { ...w.model, gap } })}
      />
      <div className="ss-field-grid">
        <StudioInput
          label="Tracks"
          type="number"
          min="1"
          max="12"
          value={fields.tracks}
          onChange={(e) => edit(e.currentTarget.value, fields.spans)}
        />
        <StudioInput
          label="Spans in order"
          value={fields.spans}
          onChange={(e) => edit(fields.tracks, e.currentTarget.value)}
        />
      </div>
      <p className="ss-hint">Enter one span per region. The sheet updates when every row fills its tracks.</p>
      {fields.error && <p role="alert">{fields.error}</p>}
    </section>
  );
}
