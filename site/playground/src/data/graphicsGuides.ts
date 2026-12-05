export const graphicGuides = [
  {
    slug: "pie-chart",
    name: "PieChart",
    summary: "Show each category’s share of a total as a sector or an annular slice.",
  },
  { slug: "radar-chart", name: "RadarChart", summary: "Compare profiles across equally scaled dimensions." },
  {
    slug: "polar-area-chart",
    name: "PolarAreaChart",
    summary: "Read a cyclic distribution with equal angles and area proportional to each measurement.",
  },
  {
    slug: "line-chart",
    name: "LineChart",
    summary: "Connect ordered readings and inspect individual observations.",
  },
  { slug: "area-chart", name: "AreaChart", summary: "Show magnitudes against a shared zero baseline." },
  { slug: "bar-chart", name: "BarChart", summary: "Compare categories with vertical or horizontal bars." },
  {
    slug: "scatter-plot",
    name: "ScatterPlot",
    summary: "Read paired measurements without connecting observations.",
  },
  { slug: "histogram", name: "Histogram", summary: "Count observations in reproducible numeric bins." },
  {
    slug: "heatmap",
    name: "Heatmap",
    summary: "Compare values across rows and columns with a sequential or diverging scale.",
  },
  {
    slug: "interval-plot",
    name: "IntervalPlot",
    summary: "Inspect observations with explicit lower and upper bounds.",
  },
  {
    slug: "band-chart",
    name: "BandChart",
    summary: "Trace uncertainty envelopes and retain gaps in the evidence.",
  },
  {
    slug: "sparkline",
    name: "Sparkline",
    summary: "Place an accessible compact trend beside a numerical indicator.",
  },
] as const;
export type ChartName = (typeof graphicGuides)[number]["name"];

export const figureProperties = [
  {name:"id, className, style, ref", type:"Figure attributes", description:"Address, style or measure the root figure directly in every data state."},
  {name:"aria-*, data-*", type:"ARIA and data attributes", description:"Name the figure, reference host instructions or attach application metadata."},
  {name:"compact", type:"boolean", description:"Hide supplementary series controls while keeping keyboard inspection and the exact-value table."},
];
