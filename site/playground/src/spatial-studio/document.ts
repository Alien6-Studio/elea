import { parseSpatialModel, type SpatialModel } from "@alien6-studio/elea-ui/spatial";
import { plates, variant, type Plate } from "../architecture/briefs.js";

export const edition = "/research/computational-architecture/";
export const families = ["folio", "section", "prints", "desk"] as const;
export type Family = (typeof families)[number];
export type Volume = "concise" | "extended";
export type Layer = "Grid" | "Dimensions" | "Relations" | "Empty space" | "Deviations";
export const layers: Layer[] = ["Grid", "Dimensions", "Relations", "Empty space", "Deviations"];
export interface Note {
  id: string;
  label: string;
  text: string;
  preferredInline: number;
  preferredBlock: number;
}
export interface Workspace {
  version: 1;
  family: Family | Plate | "blank";
  volume: Volume;
  activeRegion: string;
  width: number;
  model: SpatialModel;
  notes: Note[];
  layers: Layer[];
}
export const catalogue = {
  folio: {
    title: "Tidal leaves",
    labels: ["Field note", "Sounding chart", "Margin"],
    ids: ["leaf", "chart", "margin"],
    texts: ["Where the tide writes", "South reach", "At low water the channel leaves two shores on the same sheet."],
    sizes: [
      [158, 122, 230, 200],
      [205, 150, 440, 260],
      [110, 54, 200, 90],
    ],
    spans: [
      [2, 4, 6],
      [4, 3, 1],
    ],
    names: ["fold", "marginalia"],
    gap: 16,
  },
  section: {
    title: "Datum house",
    labels: ["Long section", "Level schedule", "Section note"],
    ids: ["cut", "levels", "detail"],
    texts: ["Quay at ebb", "Levels above datum", "The piles continue beneath the silt. Dimensions are schematic."],
    sizes: [
      [220, 142, 520, 240],
      [144, 98, 185, 170],
      [104, 42, 260, 70],
    ],
    spans: [
      [4, 2, 6],
      [4, 3, 1],
    ],
    names: ["cut-and-key", "underlay"],
    gap: 12,
  },
  prints: {
    title: "Counterforms",
    labels: ["First impression", "Return impression", "Wall label"],
    ids: ["impression", "return", "colophon"],
    texts: ["Ebb / I", "Ebb / II", "Two pulls from the same contour. Ink on uncoated stock."],
    sizes: [
      [160, 150, 300, 250],
      [160, 150, 300, 250],
      [104, 56, 180, 90],
    ],
    spans: [
      [1, 1, 2],
      [3, 2, 1],
    ],
    names: ["diptych", "offset-hang"],
    gap: 14,
  },
  desk: {
    title: "Signal watch",
    labels: ["Gauge", "Tidal trace", "Watch log"],
    ids: ["gauge", "trace", "log"],
    texts: ["Staff reading", "Six-hour trace", "North pier handover"],
    sizes: [
      [130, 100, 170, 155],
      [205, 115, 390, 185],
      [130, 68, 310, 105],
    ],
    spans: [
      [1, 3, 4],
      [3, 2, 1],
    ],
    names: ["instrument", "watch-sheet"],
    gap: 10,
  },
} as const;

export function makeWorkspace(family: Family, volume: Volume = "concise", width = 720): Workspace {
  const f = catalogue[family];
  const regions = f.ids.map((id, i) => ({ id, minInline: f.sizes[i]![0], minBlock: f.sizes[i]![1] }));
  return {
    version: 1,
    family,
    volume,
    width,
    activeRegion: f.ids[0],
    layers: [],
    model: {
      version: 1,
      id: "estuary-" + family,
      unit: "px",
      gap: f.gap,
      regions,
      relations: [],
      alternatives: [
        ...f.spans.map((spans, i) => ({ id: f.names[i]!, tracks: Math.max(...spans), spans })),
        { id: "stack", tracks: 1, spans: regions.map(() => 1) },
      ],
    },
    notes: f.ids.map((id, i) => ({
      id,
      label: f.labels[i]!,
      text: f.texts[i]!,
      preferredInline: f.sizes[i]![2],
      preferredBlock: f.sizes[i]![3],
    })),
  };
}

export function emptyWorkspace(): Workspace {
  return {
    version: 1,
    family: "blank",
    volume: "concise",
    width: 720,
    activeRegion: "region-1",
    layers: ["Dimensions"],
    model: {
      version: 1,
      id: "my-composition",
      unit: "px",
      gap: 16,
      regions: [
        { id: "region-1", minInline: 120, minBlock: 64 },
        { id: "region-2", minInline: 120, minBlock: 64 },
      ],
      relations: [],
      alternatives: [
        { id: "stack", tracks: 1, spans: [1, 1] },
        { id: "pair", tracks: 2, spans: [1, 1] },
      ],
    },
    notes: [
      { id: "region-1", label: "Heading", text: "Untitled composition", preferredInline: 240, preferredBlock: 96 },
      { id: "region-2", label: "Body", text: "", preferredInline: 240, preferredBlock: 96 },
    ],
  };
}

export const studyCases = ["hours", "form", "charts"] as const;

export function isStudyCase(family: string): family is Plate {
  return Object.hasOwn(plates, family);
}

const caseText = {
  hours: { day: "Saturday", hours: "10:00–18:00" },
  form: { street: "14 Quay Street", city: "York", postcode: "YO1", submit: "Send address" },
  charts: { title: "Tidal range", first: "High water", second: "Low water", legend: "Metres", source: "Harbour gauge" },
};
const longText = {
  hours: "Saturdays during the school holidays",
  form: "Newcastle upon Tyne",
  charts: "Height in metres above chart datum",
};

function studyText(plate: Plate, volume: Volume): Record<string, string> {
  const entries = { ...caseText[plate] };
  return volume === "extended" ? { ...entries, [plates[plate].family.expandedRole]: longText[plate] } : entries;
}

export function makeStudyWorkspace(
  plate: Plate,
  volume: Volume = plate === "form" ? "extended" : "concise",
): Workspace {
  const { family } = plates[plate];
  const brief = variant(family, volume === "extended" ? "Long label" : "Reference");
  const content = studyText(plate, volume);
  const preferred = family.plans[plate === "charts" ? 2 : 1]!;
  const plans = [preferred, ...family.plans.slice(1).filter((p) => p !== preferred), family.plans[0]!];
  const names: Record<string, string> = { first: "Chart A", second: "Chart B" };
  const notes = brief.regions.map(({ id, minWidth, height }) => ({
    id,
    label: names[id] ?? id[0]!.toUpperCase() + id.slice(1),
    text: content[id] ?? "",
    preferredInline: id === brief.measureRole ? brief.preferredMeasure : minWidth,
    preferredBlock: height,
  }));
  return {
    version: 1,
    family: plate,
    volume,
    width: plate === "hours" ? 320 : plates[plate].width,
    activeRegion: notes[0]!.id,
    layers: ["Dimensions"],
    notes,
    model: {
      version: 1,
      id: "study-" + plate,
      unit: "px",
      gap: brief.gap,
      regions: brief.regions.map(({ id, minWidth, height }) => ({ id, minInline: minWidth, minBlock: height })),
      relations: [],
      alternatives: plans.map((p) => ({
        id: p.name.toLowerCase().replaceAll(" ", "-"),
        tracks: p.tracks,
        spans: [...p.spans],
      })),
    },
  };
}

export function workspaceName(family: Workspace["family"]) {
  if (family === "blank") return "Blank sheet";
  if (family === "hours" || family === "form" || family === "charts") return plates[family].family.name;
  return catalogue[family].title;
}

const workspaceFamilies = new Set<string>(["blank", ...families, ...studyCases]);

export function readWorkspace(input: unknown): Workspace {
  if (!input || typeof input !== "object") throw new Error("Choose a laboratory workspace JSON file.");
  const w = input as Partial<Workspace>;
  if (
    w.version !== 1 ||
    !workspaceFamilies.has(w.family ?? "") ||
    !["concise", "extended"].includes(w.volume!) ||
    !Number.isInteger(w.width) ||
    w.width! < 160 ||
    w.width! > 1440 ||
    !Array.isArray(w.layers) ||
    w.layers.some((l) => !layers.includes(l))
  )
    throw new Error("Unsupported workspace settings.");
  const model = parseSpatialModel(w.model);
  if (model.unit !== "px" || !Array.isArray(w.notes) || w.notes.length !== model.regions.length)
    throw new Error("Include a pixel model and one note per region.");
  const notes = w.notes.map((n, i) => {
    if (
      n?.id !== model.regions[i]!.id ||
      typeof n.label !== "string" ||
      !n.label.trim() ||
      n.label.length > 100 ||
      typeof n.text !== "string" ||
      n.text.length > 4000 ||
      ![n.preferredInline, n.preferredBlock].every((v) => Number.isFinite(v) && v >= 0 && v <= 65536)
    ) {
      throw new Error("Check the region names, text and preferred dimensions.");
    }
    return {
      id: n.id,
      label: n.label,
      text: n.text,
      preferredInline: n.preferredInline,
      preferredBlock: n.preferredBlock,
    };
  });
  if (!model.regions.some((r) => r.id === w.activeRegion)) throw new Error("Select a region in this workspace.");
  return {
    activeRegion: w.activeRegion!,
    version: 1,
    family: w.family!,
    volume: w.volume!,
    width: w.width!,
    layers: [...new Set(w.layers)],
    model,
    notes,
  };
}

export function withVolume(w: Workspace, volume: Volume): Workspace {
  if (!isStudyCase(w.family) || w.volume === volume) return { ...w, volume };
  const definition = plates[w.family].family;
  const id = definition.expandedRole;
  const concise = definition.brief.regions.find((r) => r.id === id)!.minWidth;
  const previousWidth = w.volume === "extended" ? definition.expandedWidth : concise;
  const nextWidth = volume === "extended" ? definition.expandedWidth : concise;
  const previousText = studyText(w.family, w.volume)[id];
  const nextText = studyText(w.family, volume)[id]!;
  return {
    ...w,
    volume,
    model: {
      ...w.model,
      regions: w.model.regions.map((r) =>
        r.id === id && r.minInline === previousWidth ? { ...r, minInline: nextWidth } : r,
      ),
    },
    notes: w.notes.map((n) => (n.id === id && n.text === previousText ? { ...n, text: nextText } : n)),
  };
}

export function laboratoryLink(family: Family, volume: Volume = "concise", width = 720) {
  return edition + "laboratory/?" + new URLSearchParams({ family, volume, width: String(width) });
}
