import { DataInksDemo } from "./DataInksDemo.js";
import { records } from "./graphics-samples.js";
import { useState } from "react";
import * as graphics from "@alien6-studio/elea-graphics/react";
import { expressions, type Expression } from "@alien6-studio/elea-graphics";
import { FieldPaint } from "@alien6-studio/elea-graphics/fields";
import { getComposition } from "@alien6-studio/elea-tokens/fields/collection";
import { withPattern } from "@alien6-studio/elea-tokens/fields";
import { Select } from "@alien6-studio/elea-ui";
import "@alien6-studio/elea-graphics/styles.css";
import { Demo, PropsTable } from "../components/Demo.js";
import { graphicGuides, figureProperties, type ChartName } from "../data/graphicsGuides.js";
import { FinanceDashboard } from "../../../../docs/examples/graphics/FinanceDashboard.js";
import { ScientificPublication } from "../../../../docs/examples/graphics/ScientificPublication.js";
import { MonitoringConsole } from "../../../../docs/examples/graphics/MonitoringConsole.js";
import financeSource from "../../../../docs/examples/graphics/FinanceDashboard.tsx?raw";
import scienceSource from "../../../../docs/examples/graphics/ScientificPublication.tsx?raw";
import monitoringSource from "../../../../docs/examples/graphics/MonitoringConsole.tsx?raw";

import { CircularGuide } from "./CircularGuide.js";

const material = withPattern(getComposition("heat-shelf")!.gradient, "halftone");
const options = (values: readonly string[]) => values.map((value) => ({ label: value, value }));
function chartOptions(name: ChartName) {
  if (name === "BarChart") return { orientation: "horizontal" } as const;
  if (name === "Histogram") return { bins: 5 } as const;
  if (name === "Heatmap") return { colourScale: "diverging" } as const;
  return {};
}
const optionDescriptions: Record<string, string> = {
  bins: "Requested bin count.", orientation: "Vertical or horizontal bars.", colourScale: "Sequential or diverging colour scale.",
};
function ChartGuide({ name }: Readonly<{ name: Exclude<ChartName, "PieChart" | "RadarChart" | "PolarAreaChart"> }>) {
  const [expression, setExpression] = useState<Expression>("Precision");
  const [status, setStatus] = useState<"ready" | "loading" | "error" | "partial" | "empty">("ready");
  const [selection, setSelection] = useState<graphics.GraphicSelection | null>(null);
  const Component = graphics[name];
  const supportsFill = ["BarChart", "Histogram", "BandChart", "AreaChart"].includes(name);
  const [field, setField] = useState(false);
  const ranged = name === "BandChart" || name === "IntervalPlot";
  const extras = chartOptions(name);
  const definition = graphicGuides.find((entry) => entry.name === name)!;
  const base = {
    title: "Water temperature",
    source: "Synthetic bench readings",
    data: records,
    x: "hour",
    xLabel: "Hour",
    unit: "°C",
  } as const;
  const bounds = ranged ? ({ low: "low", high: "high" } as const) : {};
  const series = [
    { name: "Inlet", y: "inlet", ...bounds },
    {
      name: "Outlet",
      y: "outlet",
      ...(ranged && {
        low: (r: (typeof records)[number]) => r.outlet - 1,
        high: (r: (typeof records)[number]) => r.outlet + 2,
      }),
    },
  ] as const;
  const sourceBounds = ranged ? ' low="low" high="high"' : "";
  const inletBounds = ranged ? ', low:"low", high:"high"' : "";
  const outletBounds = ranged ? ", low:r=>r.outlet-1, high:r=>r.outlet+2" : "";
  const source = (advanced: boolean) => {
    const data = advanced && status === "empty" ? [] : records;
    const lines = [
      '"use client";',
      ...(advanced
        ? [
            'import { useState } from "react";',
            'import type { GraphicSelection } from "@alien6-studio/elea-graphics/react";',
          ]
        : []),
      `import { ${name} } from "@alien6-studio/elea-graphics/react";`,
      ...(advanced && field
        ? [
            'import { FieldPaint } from "@alien6-studio/elea-graphics/fields";',
            'import { getComposition } from "@alien6-studio/elea-tokens/fields/collection";',
            'import { withPattern } from "@alien6-studio/elea-tokens/fields";',
            'const material = withPattern(getComposition("heat-shelf")!.gradient, "halftone");',
          ]
        : []),
      'import "@alien6-studio/elea-graphics/styles.css";',
      "",
      "const data: { hour:number; inlet:number; outlet:number; low:number; high:number }[] = [",
      ...data.map((r) => "  " + JSON.stringify(r) + ","),
      "];",
      "",
      "export function Temperature() {",
      ...(advanced ? ["  const [selection, select] = useState<GraphicSelection | null>(null);"] : []),
      `  return <${name} title="Water temperature" source="Synthetic bench readings"`,
      '    data={data} x="hour" xLabel="Hour" unit="°C"',
      advanced ? "    series={[" : '    y="inlet"' + sourceBounds,
    ];
    if (advanced)
      lines.push(
        '      {name:"Inlet", y:"inlet"' + inletBounds + "},",
        '      {name:"Outlet", y:"outlet"' + outletBounds + "},",
        "    ]}",
        `    expression="${expression}" status="${status === "empty" ? "ready" : status}"`,
        ...Object.entries(extras).map(([key, v]) => "    " + key + "={" + JSON.stringify(v) + "}"),
        ...(field ? ["    fill={<FieldPaint field={material} resolution={32} />}"] : []),
        "    selection={selection} onSelectionChange={select}",
      );
    return [...lines, "  />;", "}"].join("\n");
  };
  return (
    <>
      <h1>{name}</h1>
      <p className="lead">{definition.summary}</p>
      <Demo title="Single series" code={source(false)}>
        <Component {...base} y="inlet" {...bounds} />
      </Demo>
      <Demo title="Series and presentation" code={source(true)}>
        <div className="catalog-stack">
          <Select
            label="Expression"
            value={expression}
            options={options(expressions)}
            onChange={(v) => setExpression(v as Expression)}
          />
          <Select
            label="Data state"
            value={status}
            options={options(["ready", "loading", "partial", "empty", "error"])}
            onChange={(v) => setStatus(v as typeof status)}
          />
          {supportsFill && (
            <label>
              <input
                type="checkbox"
                checked={field}
                onChange={(event) => setField(event.currentTarget.checked)}
              />{" "}
              Use a printed field
            </label>
          )}
          <Component
            {...base}
            data={status === "empty" ? [] : records}
            series={series}
            {...extras}
            {...(field && { fill: <FieldPaint field={material} resolution={32} /> })}
            expression={expression}
            status={status === "empty" ? "ready" : status}
            selection={selection}
            onSelectionChange={setSelection}
          />
          {selection && (
            <output>
              Selected {selection.series}
              {selection.kind === "point" && " · row " + (selection.index + 1)}
            </output>
          )}
        </div>
      </Demo>
      {name === "Heatmap" && <DataInksDemo />}
      <h2>Properties</h2>
      <PropsTable
        rows={[
          ...figureProperties,
          {
            name: "data, x, y",
            type: "readonly T[], Accessor<T, V>",
            description: "Pass property names or typed (row, index) functions. A Date selects a UTC scale.",
          },
          {
            name: "series",
            type: "readonly ChartSeries<T>[]",
            description:
              "Give each measure a unique name and a y accessor. Interval series also take low and high.",
          },
          {
            name: "title, source, unit",
            type: "string",
            description: "Name the graphic and its units. Source identifies the data provenance.",
          },
          {
            name: "expression",
            type: "Precision | Editorial | Instrument",
            description: "Change axis rules and mark treatment. Data and scales are shared.",
          },
          {
            name: "formatX, formatValue",
            type: "(value) => string",
            description: "Control tick and tooltip formatting. Values exposes exact observations.",
          },
          {
            name: "selection, onSelectionChange, onActivate",
            type: "GraphicSelection | null, callbacks",
            description: "Control the chosen point, bin or series. Enter activates and Space selects.",
          },
          {
            name: "hiddenSeries, onHiddenSeriesChange",
            type: "readonly string[], callback",
            description: "Keep legend visibility in application state.",
          },
          {
            name: "annotations, status, message",
            type: "Annotation[], status, string",
            description: "Label a coordinate, announce pending or partial data, or display an error.",
          },
          ...Object.keys(extras).map((k) => ({
            name: k,
            type: k === "bins" ? "number" : "string",
            description: optionDescriptions[k]!,
          })),
        ]}
      />
      <p>
        <a href="/graphics-api/">Graphics API and installation</a> ·{" "}
        <a href="#/ui/graphics-products">Product examples</a>
      </p>
    </>
  );
}
export default function GraphicsProductGuide({ slug }: Readonly<{ slug: string }>) {
  if (slug === "graphics-products")
    return (
      <>
        <h1>Graphics in products</h1>
        <Demo title="Financial dashboard" code={financeSource}>
          <FinanceDashboard />
        </Demo>
        <Demo title="Scientific publication" code={scienceSource}>
          <ScientificPublication />
        </Demo>
        <Demo title="Monitoring console" code={monitoringSource}>
          <MonitoringConsole />
        </Demo>
      </>
    );
  const name = graphicGuides.find((g) => g.slug === slug)!.name;
  if (name === "PieChart" || name === "RadarChart" || name === "PolarAreaChart")
    return <CircularGuide key={slug} name={name} />;
  return <ChartGuide key={slug} name={name} />;
}
