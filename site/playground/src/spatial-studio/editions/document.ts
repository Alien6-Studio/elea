export const editions = ["impressions", "aperture", "resonance"] as const;
export type Edition = (typeof editions)[number];
export const titleOf = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);
export type Value = string | number | string[];
export type Values = Record<string, Value>;
export type Field = {
  key: string;
  label: string;
  kind: "text" | "image" | "color" | "number" | "choice" | "order" | "path" | "polygon";
  initial: Value;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
  labels?: string[];
};
export type Group = { id: string; label: string; category: string; node?: string; fields: Field[] };
export type Kit = { edition: Edition; revision: string; groups: Group[]; html: string };
export type EditionDocument = {
  format: "elea.edition";
  version: 1;
  edition: Edition;
  revision: string;
  values: Values;
};
export const blank = ({ edition, revision }: Kit): EditionDocument => ({
  format: "elea.edition",
  version: 1,
  edition,
  revision,
  values: {},
});
export const slot = (group: Group, field: Field) => group.id + "." + field.key;
export function isEdition(value: unknown): value is Edition {
  return (editions as readonly unknown[]).includes(value);
}
export function accepts(field: Field, value: unknown) {
  switch (field.kind) {
    case "number":
      return (
        typeof value === "number" &&
        Number.isFinite(value) &&
        value >= field.min! &&
        value <= field.max! &&
        Math.abs((value - field.min!) / field.step! - Math.round((value - field.min!) / field.step!)) < 1e-6
      );
    case "choice":
      return typeof value === "string" && field.options!.includes(value);
    case "order":
      return (
        Array.isArray(value) &&
        value.length === field.options!.length &&
        new Set(value).size === value.length &&
        value.every((v) => field.options!.includes(v))
      );
    case "text":
      return typeof value === "string" && value.length <= 16000;
    case "color":
      return typeof value === "string" && /^#[a-f0-9]{6}$/i.test(value);
    case "image":
      return (
        typeof value === "string" &&
        value.length <= 7_000_000 &&
        (value === "" || /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value))
      );
    case "polygon":
      return (
        typeof value === "string" &&
        (value === "" ||
          (value.length < 1500 &&
            value.split(",").length >= 3 &&
            value
              .split(",")
              .every((p) => /^\s*(?:100|\d{1,2})(?:\.\d+)?%\s+(?:100|\d{1,2})(?:\.\d+)?%\s*$/.test(p))))
      );
    case "path":
      return (
        typeof value === "string" &&
        value.length > 1 &&
        value.length < 6000 &&
        /^[Mm][MmLlHhVvCcSsQqTtAaZz0-9.,+\-\s]*[Zz]$/.test(value)
      );
  }
}
export function restore(kit: Kit, input: unknown): EditionDocument {
  const d = input as Partial<EditionDocument> | null;
  if (
    d?.format !== "elea.edition" ||
    d.version !== 1 ||
    d.edition !== kit.edition ||
    !d.values ||
    typeof d.values !== "object" ||
    Array.isArray(d.values)
  )
    throw new Error("Unsupported edition document.");
  if (d.revision !== kit.revision) throw new Error("This document requires a different edition revision.");
  const allowed = new Map(kit.groups.flatMap((g) => g.fields.map((f) => [slot(g, f), f] as const)));
  for (const [id, value] of Object.entries(d.values)) {
    const f = allowed.get(id);
    if (!f || !accepts(f, value)) throw new Error("Invalid edition field: " + id);
  }
  return { ...blank(kit), values: { ...d.values } };
}
export async function loadKit(edition: Edition, signal?: AbortSignal): Promise<Kit> {
  const response = await fetch("/assets/masterpieces/sheets/" + edition + ".json", { signal });
  if (!response.ok) throw new Error("The edition could not be loaded.");
  return response.json();
}
export async function readEdition(input: unknown, current?: Kit) {
  const name = (input as Partial<EditionDocument> | null)?.edition;
  if (!isEdition(name)) throw new Error("Unknown edition.");
  const kit = current?.edition === name ? current : await loadKit(name);
  const doc = restore(kit, input);
  for (const [key, value] of Object.entries(doc.values))
    if (key.endsWith(".image") && value) {
      const image = new Image();
      image.src = String(value);
      await image.decode();
    }
  return { kit, doc };
}
export function editionHTML(kit: Kit, doc: EditionDocument, proofs: Record<string, string>): string {
  let html = kit.html;
  for (const [name, data] of [
    ["values", restore(kit, doc).values],
    ["proofs", proofs],
  ] as const) {
    const tag = '<script type="application/json" id="edition-' + name + '">';
    html = html.replace(
      tag + "{}</script>",
      () => tag + JSON.stringify(data).replaceAll("<", String.raw`\u003c`) + "</script>",
    );
  }
  return html;
}
