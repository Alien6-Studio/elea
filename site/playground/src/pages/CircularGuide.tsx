import { figureProperties } from "../data/graphicsGuides.js";
import { useState } from "react";
import {
  PieChart,
  RadarChart,
  PolarAreaChart,
  type GraphicSelection,
} from "@alien6-studio/elea-graphics/react";
import { expressions, type Expression } from "@alien6-studio/elea-graphics";
import { Select, Slider } from "@alien6-studio/elea-ui";
import { Demo, PropsTable } from "../components/Demo.js";

const examples = {
  PieChart: {
    title: "Electricity supply",
    dimension: "Source",
    unit: "GWh",
    description: "Read each source as a fraction of the electricity supplied over one day.",
    rows: [
      ["Wind", 46],
      ["Solar", 27],
      ["Hydro", 18],
      ["Other", 9],
    ],
  },
  RadarChart: {
    title: "Workshop profiles",
    dimension: "Dimension",
    unit: "/ 100",
    description:
      "Compare two workshops on five dimensions scored from zero to one hundred. The axis order is fixed.",
    rows: [
      ["Precision", 91, 68],
      ["Speed", 66, 89],
      ["Reliability", 80, 72],
      ["Capacity", 55, 92],
      ["Efficiency", 85, 61],
    ],
  },
  PolarAreaChart: {
    title: "Departures by bearing",
    dimension: "Bearing",
    unit: "departures",
    description:
      "Compare eight equal bearing intervals clockwise from north. Twice the departures occupy twice the area.",
    rows: [
      ["N–NE", 18],
      ["NE–E", 35],
      ["E–SE", 24],
      ["SE–S", 13],
      ["S–SW", 8],
      ["SW–W", 19],
      ["W–NW", 29],
      ["NW–N", 12],
    ],
  },
} as const;
type Name = keyof typeof examples;
const options = (values: readonly string[]) => values.map((value) => ({ value, label: value }));
const profiles = [
  { name: "Workshop A", y: "value" },
  { name: "Workshop B", y: "other" },
] as const;

function availableData<T extends { value: number }>(data: T[], state: string) {
  if (state === "empty") return [];
  if (state === "partial") return data.map((r, i) => i === 1 ? { ...r, value: null } : r);
  return data;
}
const demoTitles = { PieChart: "Pie and donut", RadarChart: "Compare profiles", PolarAreaChart: "Circular distribution" };
export function CircularGuide({ name }: Readonly<{ name: Name }>) {
  const example = examples[name],
    radar = name === "RadarChart",
    pie = name === "PieChart";
  const [hole, setHole] = useState(60);
  const [edition, setEdition] = useState<Expression>("Precision");
  const [state, setState] = useState<"ready" | "loading" | "partial" | "error" | "empty">("ready");
  const [selection, setSelection] = useState<GraphicSelection | null>(null);
  const Component = { PieChart, RadarChart, PolarAreaChart }[name];
  const data = example.rows.map((row) => ({
    category: row[0],
    value: row[1],
    other: row.length === 3 ? row[2] : null,
  }));
  const base = {
    title: example.title,
    source: "Synthetic example",
    xLabel: example.dimension,
    unit: example.unit,
    x: "category",
    data,
  } as const;
  const advanced = {
    ...base,
    data: availableData(data, state),
    status: state === "empty" ? ("ready" as const) : state,
    selection,
    onSelectionChange: setSelection,
    expression: edition,
  };
  const source = (advancedView: boolean) => {
    const rows = advancedView ? advanced.data : data;
    const cmd =
      advancedView && radar
        ? 'series={[{name:"Workshop A",y:"value"},{name:"Workshop B",y:"other"}]}'
        : 'y="value"';
    return [
      '"use client";',
      ...(advancedView ? ['import { useState } from "react";'] : []),
      "import { " +
        name +
        (advancedView ? ", type GraphicSelection" : "") +
        ' } from "@alien6-studio/elea-graphics/react";',
      'import "@alien6-studio/elea-graphics/styles.css";',
      "",
      "const data: {category:string; value:number|null; other:number|null}[] = " +
        JSON.stringify(rows, null, 2) +
        ";",
      "",
      "export function Example() {",
      ...(advancedView ? ["  const [selection, setSelection] = useState<GraphicSelection | null>(null);"] : []),
      "  return <" +
        name +
        ' title="' +
        example.title +
        '" source="Synthetic example" unit="' +
        example.unit +
        '"',
      '    data={data} x="category" xLabel="' + example.dimension + '" ' + cmd,
      ...(radar ? ["    yDomain={[0,100]}"] : []),
      ...(advancedView
        ? [
            '    expression="' + edition + '" status="' + advanced.status + '"',
            ...(pie ? ["    innerRadius={" + hole / 100 + "}"] : []),
            "    selection={selection} onSelectionChange={setSelection}",
          ]
        : []),
      "  />;",
      "}",
    ].join("\n");
  };
  return (
    <>
      <h1>{name}</h1>
      <p className="lead">{example.description}</p>
      <Demo title="Single series" code={source(false)}>
        <Component {...base} y="value" {...(radar && { yDomain: [0, 100] as const })} />
      </Demo>
      <Demo
        title={demoTitles[name]}
        code={source(true)}
      >
        <div className="catalog-stack">
          <Select
            label="Expression"
            value={edition}
            options={options(expressions)}
            onChange={(v) => setEdition(v as Expression)}
          />
          {pie && (
            <Slider
              label="Inner radius"
              min={0}
              max={90}
              step={5}
              value={hole}
              onChange={setHole}
              showValue
            />
          )}
          <Select
            label="Data state"
            value={state}
            options={options(["ready", "loading", "partial", "empty", "error"])}
            onChange={(v) => setState(v as typeof state)}
          />
          {radar && <RadarChart {...advanced} series={profiles} yDomain={[0, 100]} />}
          {pie && <PieChart {...advanced} y="value" innerRadius={hole / 100} />}
          {name === "PolarAreaChart" && <PolarAreaChart {...advanced} y="value" />}
          {selection && (
            <output>
              Selected {selection.kind === "point" ? data[selection.index]?.category : selection.series}
            </output>
          )}
        </div>
      </Demo>
      <h2>Properties</h2>
      <PropsTable
        rows={[
          ...figureProperties,
          {
            name: "data, x, y",
            type: "readonly T[], Accessor<T, V>",
            description:
              "Pass a unique category and a nonnegative quantity. The table keeps null measurements.",
          },
          ...(radar
            ? [
                {
                  name: "series, yDomain",
                  type: "readonly ChartSeries<T>[], [0, maximum]",
                  description:
                    "Use comparable units and one shared zero-based domain. Missing dimensions interrupt the outline.",
                },
              ]
            : []),
          ...(pie
            ? [
                {
                  name: "innerRadius",
                  type: "number (0–0.9)",
                  description:
                    "Set the hole as a fraction of radius. DonutChart defaults to 0.6. Angles represent shares of known values.",
                },
              ]
            : []),
          ...(!pie && !radar
            ? [
                {
                  name: "yDomain",
                  type: "[0, maximum]",
                  description:
                    "Set a common maximum across figures. Null and zero values have no painted sector, and keep their angular slot.",
                },
              ]
            : []),
          {
            name: "selection, onSelectionChange, onActivate",
            type: "GraphicSelection | null, callbacks",
            description:
              "Inspect a sector or vertex by pointer or keyboard. Events carry the original row index.",
          },
        ]}
      />
      <a href="/graphics-api/">Graphics API and installation</a>
    </>
  );
}
