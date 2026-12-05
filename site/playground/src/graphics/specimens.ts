import {
  isChart,
  type Chart,
  type ChartKind,
  type Construction,
  type ConstructionKind,
  type Graphic,
  type Series,
} from "@alien6-studio/elea-graphics";

export const root = "/research/graphics-and-visualisation/";
export const names = {
  line: "Line chart",
  area: "Area chart",
  bar: "Grouped bars",
  scatter: "Scatter plot",
  histogram: "Histogram",
  heatmap: "Heatmap",
  interval: "Interval plot",
  band: "Uncertainty band",
  pie: "Pie chart",
  radar: "Radar chart",
  "polar-area": "Polar area",
  orbital: "Orbital",
  harmonic: "Harmonic",
  contour: "Contour",
  vector: "Vector field",
} as const;
export type Dataset = "Tidal stations" | "Thermal bench";
const stations = ["Outer harbour", "Inner basin"];
const channels = ["Chamber A", "Chamber B"];

function records(dataset: Dataset): Series[] {
  return (dataset === "Tidal stations" ? stations : channels).map((name, s) => ({
    name,
    values: Array.from({ length: 49 }, (_, i) => {
      const x = i / 2,
        a = ((x - s * 1.6) * Math.PI) / 6;
      const value =
        dataset === "Tidal stations"
          ? 1.5 + 0.93 * Math.sin(a - 1) + 0.28 * Math.cos(2 * a) + s * 0.26
          : 20 + 1.6 * x + 8 * Math.sin(a * 0.5 + s) + s * 4;
      const y = Number(value.toFixed(2)),
        delta = dataset === "Tidal stations" ? 0.18 + 0.1 * Math.cos(a + s) : 3 + Math.sin(a);
      if (s === 1 && i >= 20 && i <= 23) return { x, y: null };
      return { x, y, low: Number((y - delta).toFixed(2)), high: Number((y + delta).toFixed(2)) };
    }),
  }));
}
const chartTitles = {
  line: ["Two stations, one tide", "A heating cycle"],
  area: ["Water above chart datum", "Heat above the zero reference"],
  bar: ["Depth at four-hour intervals", "Chamber readings every four hours"],
  scatter: ["Individual gauge readings", "Individual probe readings"],
  histogram: ["Distribution of water heights", "Distribution of chamber temperatures"],
  heatmap: ["A day across two gauges", "A day across two probes"],
  interval: ["Range around each sounding", "Range around each sample"],
  band: ["The tidal envelope", "The thermal envelope"],
} as const;
function circularPlate(kind: "pie" | "radar" | "polar-area", dataset: Dataset): Chart {
  const tide = dataset === "Tidal stations";
  const sectors = ["00–04", "04–08", "08–12", "12–16", "16–20", "20–24"];
  const values = tide ? [12, 20, 38, 25, 17, 8] : [5, 11, 18, 24, 16, 8];
  const series = [{ name: tide ? "Gauge A" : "Probe A", values: values.map((y, i) => ({ x: sectors[i]!, y })) }];
  if (kind === "radar")
    series.push({
      name: tide ? "Gauge B" : "Probe B",
      values: values.map((_, i) => ({ x: sectors[i]!, y: values[(i + 2) % values.length]! })),
    });
  return {
    version: 1,
    kind,
    title: tide ? "Gauge reports by time of day" : "Thermal events by time of day",
    source: "Synthetic · " + dataset,
    unit: "events",
    xLabel: "Hours (UTC)",
    series,
  };
}
export function chartPlate(kind: ChartKind, dataset: Dataset = "Tidal stations", horizontal = false): Chart {
  const tide = dataset === "Tidal stations";
  if (kind === "pie" || kind === "radar" || kind === "polar-area") {
    return circularPlate(kind, dataset);
  }
  let series = records(dataset);
  const title = chartTitles[kind][tide ? 0 : 1];

  if (kind === "bar" || kind === "interval" || kind === "heatmap")
    series = series.map((s) => ({
      ...s,
      values: s.values.filter((_, i) => i % (kind === "heatmap" ? 2 : 8) === 0),
    }));
  if (kind === "area") series = series.slice(0, 1);
  const expressions = { band: "Editorial", heatmap: "Instrument" } as const;
  const unit = tide ? "Water height (m)" : "Temperature (°C)";
  return {
    version: 1,
    kind,
    title,
    source: "Synthetic · " + dataset,
    expression: kind === "band" || kind === "heatmap" ? expressions[kind] : "Precision",
    series,
    ...(kind === "band" && tide && { bandLayout: "strips" as const, height: 390 }),
    unit,
    xLabel: kind === "histogram" ? unit : "Elapsed time (h)",
    ...(kind === "bar" && { orientation: horizontal ? "horizontal" : "vertical" }),
    ...(kind === "histogram" && { bins: 10 }),
  };
}
const buildSettings: Record<ConstructionKind, [number, number, number, number]> = {
  orbital: [27, 5, 20, -28],
  harmonic: [19, 5, 32, 12],
  contour: [21, 4, 50, -8],
  vector: [14, 3, 15, 12],
};
export function constructionPlate(kind: ConstructionKind): Construction {
  const [count, frequency, phase, rotation] = buildSettings[kind];
  return {
    version: 1,
    kind,
    title: names[kind],
    source: "Parametric construction · analytical field",
    count,
    frequency,
    phase,
    rotation,
    expression: "Precision",
  };
}
export const plates: Record<string, Graphic> = {
  envelope: chartPlate("band"),
  tide: chartPlate("line"),
  soundings: chartPlate("interval"),
  distribution: chartPlate("histogram"),
  gauges: chartPlate("heatmap"),
  profile: chartPlate("area"),
  stations: chartPlate("bar"),
  chambers: chartPlate("bar", "Thermal bench", true),
  probes: chartPlate("scatter", "Thermal bench"),
  orbital: constructionPlate("orbital"),
  harmonic: constructionPlate("harmonic"),
  contour: constructionPlate("contour"),
  vector: constructionPlate("vector"),
};
export const notes: Record<string, string> = {
  envelope:
    "Both stations share the same height scale. The ribbon follows the lower and upper bounds. Four ticks on the inner station’s rail mark the missing readings.",
  tide: "Straight segments connect consecutive samples at each gauge. The inner basin responds later.",
  soundings: "Each vertical interval shares the unit and scale of its central observation.",
  distribution: "Equal-width bins share edges across stations. Bar height counts the samples in each bin.",
  gauges: "Columns mark elapsed hours. An empty cell records an absent observation.",
  profile: "Area extends to the chart datum, the declared zero reference for the model.",
  stations: "Fixed intervals put both stations on the same baseline.",
  chambers: "Horizontal length compares the two probes within each sampling interval.",
  probes: "Each dot locates an individual reading in time and temperature.",
  orbital: "A family of eccentric ellipses rotates around a common centre.",
  harmonic: "Five angular oscillations modulate the radius of each closed curve.",
  contour: "Equally spaced levels slice a sampled scalar field. The boundaries use marching squares.",
  vector: "Arrow direction and length encode the two components of a periodic vector field.",
};
export const plateLabel = (spec: Graphic) => (isChart(spec) ? names[spec.kind] : spec.title);
