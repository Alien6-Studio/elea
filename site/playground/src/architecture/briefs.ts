import type { Brief, Plan } from "./planner.js";

interface Family {
  name: string;
  brief: Brief;
  expandedRole: string;
  expandedWidth: number;
  plans: Plan[];
}

const stack = (count: number): Plan => ({ name: "Stack", tracks: 1, spans: new Array<number>(count).fill(1) });

// Constructed envelopes in CSS pixels. No font files, product components or measurements enter these cases.
export const families: Family[] = [
  {
    name: "Opening hours", expandedRole: "day", expandedWidth: 224,
    brief: {
      regions: [{ id: "day", minWidth: 96, height: 32 }, { id: "hours", minWidth: 120, height: 32 }],
      gap: 12, rhythm: 4, measureRole: "day", preferredMeasure: 180, preferredFreeFraction: .12, proximityPairs: [["day", "hours"]],
    },
    plans: [stack(2), { name: "Equal columns", tracks: 2, spans: [1, 1] }],
  },
  {
    name: "Address form", expandedRole: "city", expandedWidth: 272,
    brief: {
      regions: [{ id: "street", minWidth: 208, height: 64 }, { id: "city", minWidth: 128, height: 64 },
        { id: "postcode", minWidth: 88, height: 64 }, { id: "submit", minWidth: 80, height: 40 }],
      gap: 16, rhythm: 8, measureRole: "street", preferredMeasure: 352, preferredFreeFraction: .15,
      proximityPairs: [["city", "postcode"]],
    },
    plans: [stack(4), { name: "Locality together", tracks: 3, spans: [3, 2, 1, 3] },
      { name: "Two pairs", tracks: 2, spans: [1, 1, 1, 1] },
      { name: "One row", tracks: 6, spans: [2, 2, 1, 1] }],
  },
  {
    name: "Chart comparison", expandedRole: "legend", expandedWidth: 280,
    brief: {
      regions: [{ id: "title", minWidth: 168, height: 48 }, { id: "first", minWidth: 200, height: 144 },
        { id: "second", minWidth: 200, height: 144 }, { id: "legend", minWidth: 104, height: 48 },
        { id: "source", minWidth: 88, height: 28 }],
      gap: 20, rhythm: 4, measureRole: "first", preferredMeasure: 320, preferredFreeFraction: .18,
      proximityPairs: [["first", "second"], ["second", "legend"]],
    },
    plans: [stack(5), { name: "Paired notes", tracks: 2, spans: [2, 2, 2, 1, 1] },
      { name: "Paired charts", tracks: 2, spans: [2, 1, 1, 1, 1] },
      { name: "Caption beside charts", tracks: 3, spans: [3, 1, 1, 1, 3] }],
  },
];

export const settings = ["Reference", "Long label", "Large type"] as const;
export type Setting = typeof settings[number];

export function variant(family: Family, setting: Setting): Brief {
  const scale = setting === "Large type" ? 1.6 : 1;
  return { ...family.brief, preferredMeasure: family.brief.preferredMeasure * scale,
    regions: family.brief.regions.map(r => ({
      ...r, height: r.height * scale,
      minWidth: setting === "Long label" && r.id === family.expandedRole ? family.expandedWidth : r.minWidth * scale,
    })) };
}

export const plates = {
  hours: { family: families[0]!, width: 360, setting: "Long label" },
  form: { family: families[1]!, width: 392, setting: "Long label" },
  charts: { family: families[2]!, width: 592, setting: "Reference" },
} as const;

export type Plate = keyof typeof plates;
