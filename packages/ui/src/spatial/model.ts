import { inferAlternatives } from "./flow.js";

/** All lengths share one unit. Regions occur once, in semantic source order. */
export interface SpatialModel<Length = number> {
  readonly version: 1;
  readonly id: string;
  readonly unit: "rem" | "px";
  readonly gap: Length;
  readonly regions: readonly SpatialRegion<Length>[];
  readonly relations: readonly SpatialRelation[];
  /** The first admissible alternative wins. */
  readonly alternatives: readonly SpatialAlternative[];
}
export interface SpatialRegion<Length = number> {
  readonly id: string;
  readonly minInline: Length;
  readonly minBlock: Length;
}
export interface SpatialRelation {
  readonly kind: "same-row" | "aligned-start" | "larger-surface";
  readonly from: string;
  readonly to: string;
}
export interface SpatialAlternative {
  readonly id: string;
  readonly tracks: number;
  readonly spans: readonly number[];
}

/** An authored JSON model can bind dimensions by ELEA flat token path. */
type LengthBinding = number | { readonly token: string };
export interface SpatialDeclaration extends Omit<SpatialModel<LengthBinding>, "regions" | "relations" | "alternatives"> {
  readonly regions: readonly (Omit<SpatialRegion<LengthBinding>, "minBlock"> & { readonly minBlock?: LengthBinding })[];
  readonly relations?: readonly SpatialRelation[];
  /** Omit to infer responsive arrangements from region minima and source order. */
  readonly alternatives?: readonly SpatialAlternative[];
}
export interface SpatialToken {
  readonly path: string;
  readonly type: string;
  readonly value: unknown;
}

function record(value: unknown, fields: string, path: string, optional: readonly string[] = []): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError(`Expected an object at ${path}`);
  const keys = fields.split(" ");
  for (const key of Object.keys(value)) {
    if (!keys.includes(key) && !optional.includes(key)) throw new TypeError(`Unknown field ${path}.${key}`);
  }
  for (const key of keys) {
    if (!Object.hasOwn(value, key)) throw new TypeError(`Missing ${path}.${key}`);
  }
  return value as Record<string, unknown>;
}

function list(value: unknown, max: number, path: string, min = 1): unknown[] {
  if (!Array.isArray(value) || value.length < min || value.length > max) throw new RangeError(`Expected ${min} to ${max} entries at ${path}`);
  return Array.from(value);
}

function id(value: unknown, path: string): string {
  if (typeof value !== "string" || !/^[a-z][a-z0-9-]{0,63}$/.test(value)) throw new TypeError(`Invalid spatial identifier at ${path}`);
  return value;
}

function length(value: unknown, path: string) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 65536) throw new RangeError(`Expected a length from 0 to 65536 at ${path}`);
  return value;
}

function distinct(entries: readonly { id: string }[], path: string) {
  if (new Set(entries.map(entry => entry.id)).size !== entries.length) throw new TypeError(`Duplicate identifiers in ${path}`);
}

/** Validate untrusted JSON and detach the immutable model from the caller's input. */
export function parseSpatialModel(input: unknown, tokens: readonly SpatialToken[] = []): SpatialModel {
  const m = record(input, "version id unit gap regions", "model", ["relations", "alternatives"]);
  if (m.version !== 1) throw new TypeError("Unsupported spatial model version");
  if (m.unit !== "px" && m.unit !== "rem") throw new TypeError("Use px or rem for the entire composition");
  const dimensions = new Map<string, SpatialToken>();
  for (const token of tokens) {
    if (dimensions.has(token.path)) throw new TypeError(`Duplicate token ${token.path}`);
    dimensions.set(token.path, token);
  }
  function dimension(value: unknown, path: string) {
    if (typeof value !== "object" || value === null) return length(value, path);
    const reference = record(value, "token", path).token;
    const token = typeof reference === "string" ? dimensions.get(reference) : undefined;
    if (token?.type !== "dimension" || typeof token.value !== "string") throw new TypeError(`Expected a known dimension token at ${path}`);
    const match = /^(\d+(?:\.\d+)?|\.\d+)(px|rem)$/.exec(token.value);
    if (!match || match[2] !== m.unit) throw new TypeError(`Use a resolved ${m.unit} token at ${path}`);
    return length(Number(match[1]), path);
  }
  const regions = list(m.regions, 32, "regions").map((entry, i) => {
    const path = `regions[${i}]`;
    const r = record(entry, "id minInline", path, ["minBlock"]);
    return Object.freeze({ id: id(r.id, path), minInline: dimension(r.minInline, path + ".minInline"), minBlock: Object.hasOwn(r, "minBlock") ? dimension(r.minBlock, path + ".minBlock") : 0 });
  });
  distinct(regions, "regions");
  const ids = new Set(regions.map(r => r.id));
  const relations = list(Object.hasOwn(m, "relations") ? m.relations : [], 64, "relations", 0).map((entry, i) => {
    const path = `relations[${i}]`;
    const r = record(entry, "kind from to", path);
    if (r.kind !== "same-row" && r.kind !== "aligned-start" && r.kind !== "larger-surface") throw new TypeError(`Unknown relation at ${path}`);
    const from = id(r.from, path), to = id(r.to, path);
    if (!ids.has(from) || !ids.has(to) || from === to) throw new TypeError(`Expected two distinct registered regions at ${path}`);
    return Object.freeze({ kind: r.kind, from, to });
  });
  const gap = dimension(m.gap, "gap");
  const choices = Object.hasOwn(m, "alternatives") ? m.alternatives : inferAlternatives(regions, relations, gap);
  const alternatives = list(choices, 16, "alternatives").map((entry, i) => {
    const path = `alternatives[${i}]`;
    const a = record(entry, "id tracks spans", path);
    const tracks = a.tracks;
    if (typeof tracks !== "number" || !Number.isInteger(tracks) || tracks < 1 || tracks > 12) throw new RangeError(`Expected 1 to 12 tracks at ${path}`);
    let column = 0;
    const spans = list(a.spans, regions.length, path + ".spans", regions.length).map(span => {
      if (typeof span !== "number" || !Number.isInteger(span) || span < 1 || column + span > tracks) throw new RangeError(`Spans must tile each row at ${path}`);
      column = (column + span) % tracks;
      return span;
    });
    if (column) throw new RangeError(`Incomplete final row at ${path}`);
    return Object.freeze({ id: id(a.id, path), tracks, spans: Object.freeze(spans) });
  });
  distinct(alternatives, "alternatives");
  return Object.freeze({ version: 1, id: id(m.id, "model.id"), unit: m.unit, gap,
    regions: Object.freeze(regions), relations: Object.freeze(relations), alternatives: Object.freeze(alternatives) });
}
