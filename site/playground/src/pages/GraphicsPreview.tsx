import { createInlineGraphic, exportSceneSVG } from "@alien6-studio/elea-graphics";
import { graphicGuides } from "../data/graphicsGuides.js";
import { records } from "./graphics-samples.js";
const kinds = {
  LineChart: "line",
  AreaChart: "area",
  BarChart: "bar",
  ScatterPlot: "scatter",
  Histogram: "histogram",
  Heatmap: "heatmap",
  IntervalPlot: "interval",
  BandChart: "band",
  Sparkline: "line",
  PieChart: "pie",
  RadarChart: "radar",
  PolarAreaChart: "polar-area",
} as const;
export default function GraphicsPreview({ slug }: Readonly<{ slug: string }>) {
  const name = graphicGuides.find((g) => g.slug === slug)?.name ?? "LineChart";
  const spec = {
    version: 1 as const,
    kind: kinds[name],
    title: name,
    source: "Synthetic",
    series: [
      { name: "A", values: records.map((r) => ({ x: r.hour, y: r.inlet, low: r.low, high: r.high })) },
    ],
  };
  const scene = createInlineGraphic({ ...spec, width: 280, height: 200 });
  return (
    <div
      aria-hidden="true"
      className="catalog-graphic-preview"
      dangerouslySetInnerHTML={{ __html: exportSceneSVG(scene, "preview-" + slug, true) }}
    />
  );
}
