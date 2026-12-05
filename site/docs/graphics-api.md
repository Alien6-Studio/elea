# Graphics API

Draw a chart directly from application records. The twelve chart guides cover Cartesian and circular displays. Each React component supports keyboard and pointer interaction and an exact-value table. The Graphics API is available in the development archives for 0.1.10.

## Install the development archives

In a checkout of ELEA run the following commands with Node 22 or later.

```sh
npm ci
npm run build:packages
mkdir -p artifacts
npm run pack
```

In your React application, install the three matching archives from that directory. Substitute the absolute path to the checkout.

```sh
npm install /path/to/elea/artifacts/alien6-studio-elea-{tokens,ui,graphics}-*.tgz
```

The example assumes a shell with brace expansion and one archive per package. The React adapter requires the development UI archive 0.1.10 or a compatible later 0.1.x version for its context and translations. Use React and React DOM 18.3.1 or 19. Import the token sheet and the chart styles once at the application boundary.

```tsx
import "@alien6-studio/elea-tokens/elea.css";
import "@alien6-studio/elea-graphics/styles.css";
import { LineChart } from "@alien6-studio/elea-graphics/react";

const measurements = [
  { hour: 9, inside: 18.75, outside: 11 },
  { hour: 10, inside: 19.5, outside: 13 },
  { hour: 11, inside: 20.25, outside: null },
];

export function Temperatures() {
  return <LineChart title="Morning temperatures" source="Synthetic readings"
    data={measurements} x="hour" xLabel="Hour" unit="°C"
    series={[{ name: "Inside", y: "inside" }, { name: "Outside", y: "outside" }]} />;
}
```

## Composing a figure

Apply `id`, `className`, `style`, `aria-describedby` and `data-*` directly to a chart. A React `ref` points to the same native figure as data moves between loading, ready, partial and error states. The plot keeps its own internal identifiers for its title, description and clipping. In a dashboard, `compact` hides the series controls. The keyboard inspector, chart key and exact-value disclosure stay available on full charts.

```tsx
import { useRef } from "react";
import { LineChart } from "@alien6-studio/elea-graphics/react";

export function DailyTrend({ measurements }: { measurements: { hour: number; inside: number }[] }) {
  const figure = useRef<HTMLElement>(null);
  return <>
    <p id="temperature-method">Hourly indoor sensor readings.</p>
    <LineChart ref={figure} id="daily-trend" className="dashboard-trend"
      style={{ maxWidth: 480 }} aria-describedby="temperature-method" compact
      data={measurements} title="Morning temperatures" x="hour" y="inside" unit="°C" />
  </>;
}
```

## ELEA Data Inks

The theme supplies the default chart colours. To encode observations independently of action colours, import `createDataInks` from `@alien6-studio/elea-graphics/data-inks` and pass its result as `inks`. Supply `"light"` or `"dark"` for the intended surface. The optional third argument accepts its solid paper, text and rule colours. The same serialised inks work with the standalone SVG exporter.

| Collection | Encoding | Qualification on the delivered sRGB stops |
| --- | --- | --- |
| Survey | Six unordered series, with light and dark editions | Minimum pairwise Oklab distance above 0.07 in each edition. Each colour exceeds 5:1 against its supplied paper. |
| Estuary | Seven intensity levels, pale to deep teal | Relative luminance decreases from 0.906 to 0.076. |
| Balance | Seven levels around a neutral reference | Luminance increases towards the centre on both arms. Set `colourScale="diverging"` and `colourCentre` to the reference value in data units. The default reference is zero. |
| Isotherm | Nine scientific intensity levels, indigo to pale green | Relative luminance increases from 0.030 to 0.782. Adjacent Euclidean Oklab distances range from 0.0749 to 0.0775 after 8-bit quantisation. |

These measurements use R06 linear sRGB luminance and Oklab conversion. They describe the sampled colours. Perception under colour-vision deficiencies and on physical displays has not been tested. [CSS Color 4](https://www.w3.org/TR/css-color-4/#ok-lab)

Try the sequential and divergent ramps on identical readings, inspect the exact values, and copy the active configuration. [Heatmap component guide](/playground/#/ui/heatmap)

## Choose a mark

| Guide | Data and options |
| --- | --- |
| [LineChart](/playground/#/ui/line-chart) | Ordered readings. Null observations interrupt the trace. |
| [AreaChart](/playground/#/ui/area-chart) | Magnitude against zero. Multiple series overlay. |
| [BarChart](/playground/#/ui/bar-chart) | Distinct categories per series. Set `orientation="horizontal"` for long labels. |
| [ScatterPlot](/playground/#/ui/scatter-plot) | Individual paired observations, including repeated coordinates. |
| [Histogram](/playground/#/ui/histogram) | Pass the measure as `y`. Set `bins` for the target bin count. Events identify bin limits. |
| [Heatmap](/playground/#/ui/heatmap) | Columns are categories and rows are series. Choose sequential intensity or a diverging scale centred on zero. |
| [IntervalPlot](/playground/#/ui/interval-plot) | Supply `y`, `low` and `high` in the same units. |
| [BandChart](/playground/#/ui/band-chart) | Both bounds are required together. An absent pair opens a gap. |
| [Sparkline](/playground/#/ui/sparkline) | A compact line with an accessible title and values disclosure. |
| [PieChart and DonutChart](/playground/#/ui/pie-chart) | Use angles to compare parts of one total. `innerRadius` sets the hole as a fraction of the outer radius. DonutChart defaults to 0.6. |
| [RadarChart](/playground/#/ui/radar-chart) | Compare profiles across ordered categories using one linear scale and comparable units. Missing dimensions leave open edges. |
| [PolarAreaChart](/playground/#/ui/polar-area-chart) | Equal-angle sectors for cyclic categories. Radius follows the square root of the value so the painted area is proportional to the quantity. |

For a pie or polar-area chart, pass one nonnegative measure with unique category keys. Pie percentages use the sum of known values. A zero total draws no slices. Polar-area charts preserve the angular slots of zero and missing values. Both retain all rows in the value table. For a radar, keep the same axis order across profiles. An explicit `yDomain={[0,100]}` is appropriate for ratings measured on that scale. Radial scales start at zero and must include every supplied value. Circular annotations identify an observed category and quantity.

See the rendered [electricity supply donut](/assets/graphics/donut.png), [workshop radar](/assets/graphics/radar.png) and [departure bearings](/assets/graphics/polar-area.png).

## Types and host state

`ChartProps<T>` accepts `data: readonly T[]`, a title, an optional source, and either `y` or `series: readonly ChartSeries<T>[]`. Accessors accept a property key or a function of the record and its zero-based index. An omitted x uses that index. Dates select a UTC axis, strings select categories, and numbers select a linear scale. Use `xScale`, `yScale`, `xDomain` and `yDomain` to declare explicit ranges. Logarithmic inputs must be positive. Bar and area value domains must include zero.

Give each series a stable unique name. Pass typed callbacks from a client component to format ticks and tooltips or respond to events. The values disclosure retains the original quantities. Formatting time receives epoch milliseconds. Use `unit` for a common measurement and `annotations={[{ x, y, label }]}` to identify a specific observation or event. For histograms, x is the measured quantity and y is a count. Identify the row of a heatmap annotation with its series name.

```tsx
"use client";
import { useState } from "react";
import { LineChart, type GraphicSelection } from "@alien6-studio/elea-graphics/react";

export function Inspect({ data }: { data: { t: Date; kPa: number | null }[] }) {
  const [selection, select] = useState<GraphicSelection | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  return <LineChart title="Pressure" data={data} x="t" y="kPa" unit="kPa"
    selection={selection} onSelectionChange={select}
    hiddenSeries={hidden} onHiddenSeriesChange={setHidden}
    formatValue={v => v.toFixed(2) + " kPa"} />;
}
```

A point selection carries `{ kind: "point", series, index }` with the original input index. A bin carries `{ kind: "bin", series, from, to }`. A series selection carries `{ kind: "series", series }`. Reset or remap a controlled point when replacing or reordering the source records. `defaultSelection` and `defaultHiddenSeries` initialise local state. Hiding series recomputes automatic domains. Supply fixed domains when comparing magnitudes across visibility changes.

## Access, appearance and loading

Tab to a plot and use the arrows, Home or End to inspect plotted values. Space selects, Enter activates and Escape dismisses the tooltip. Use the legend checkboxes to control visibility. The table exposes missing values and exact interval endpoints. Its server-rendered disclosure includes all rows before hydration. Pass `interactive={false}` for a static chart with its table.

Set `status` to `loading`, `error` or `partial` and optionally supply a `message`. An empty data array produces an empty plot. Use `null` for a missing measurement. Wrap components in ELEA’s `LabelsProvider` with `en` or `fr` to translate controls and value-table labels.

Precision draws measured grid rules. Editorial reduces these to ticks and emphasises the trace. Instrument adds a frame and a second set of reference marks. All three compile the same observations. Colours resolve from the effective ELEA theme, including nested appearance scopes. A heatmap uses a monotone tint ramp or a two-ended diverging ramp. Set `inks` to freeze a solid sRGB palette. Font and spacing follow the host. Series controls use ELEA’s motion token when the host loads the UI motion stylesheet and opts in with `data-elea-motion="on"`. Reduced motion keeps the feedback immediate. The data marks remain stationary.

## Gradient and patterned fills

Bars, histograms, areas and bands can take a native SVG gradient, an SVG pattern, or an R06 field. The unit, baseline and outline retain the measurement. Heatmap colours encode quantities and keep their scale.

```tsx
import { BarChart } from "@alien6-studio/elea-graphics/react";
import { FieldPaint } from "@alien6-studio/elea-graphics/fields";
import { getComposition } from "@alien6-studio/elea-tokens/fields/collection";
import { withPattern } from "@alien6-studio/elea-tokens/fields";

const clay = withPattern(getComposition("heat-shelf")!.gradient, "halftone");
export function WeeklyOutput() {
  return <BarChart title="Weekly output" unit="units"
    data={[{ week: "W1", units: 18 }, { week: "W2", units: 25 }]}
    x="week" y="units" fill={<FieldPaint field={clay} />} />;
}
```

FieldPaint samples a square of 8–128 cells per side (48 by default). Choose a lower resolution for small graphics. The ordinary chart entry loads independently of R06 field sampling.

## Compositions and exports

[Open three complete product examples](/playground/#/ui/graphics-products) to copy a financial dashboard, a thermal uncertainty study or a monitoring console. The console records its synthetic events in memory when the replay button is activated. Charts have no Observe collector.

Use [GraphicFigure](/playground/#/ui/graphic-figure) for a serializable v1 recipe, including generative constructions with independent R06 gradient and pattern choices. Explore Orbital, Harmonic, Contour and Vector Field in the [research atlas](/research/graphics-and-visualisation/atlas/) and adjust their parameters in [Graphics Studio](/research/graphics-and-visualisation/laboratory/). Import `createGraphic` and `exportSVG` from the package root to generate static output in Node without React. JavaScript formatter and event functions belong to the React layer.

## Product gallery

All three captures use synthetic data and the same public APIs as their interactive examples.

![Financial dashboard with a surplus sparkline, two monthly series and the underlying ledger.](/assets/graphics-products/finance.png)

![Thermal experiment showing the missing reading in an uncertainty band and the five individual intervals.](/assets/graphics-products/science.png)

![Monitoring console with two latency series, a heatmap and a local synthetic event count.](/assets/graphics-products/monitoring.png)

## Consumer qualification

The packed archives are installed into independent React 18.3.1 and 19.3.1 projects. Both resolve the published TypeScript declarations, render on the server and hydrate with keyboard access to the exact values. A separate process installs the engine with React absent. A Next.js App Router page exercises the server-to-client boundary. The browser suite opens the packaged public components in Chromium, Firefox and WebKit.

A production ESM bundle exporting only LineChart measures **31.5 KiB gzip** with React external. The checker inspects the emitted modules for the advanced strip layout, circular renderer, contour construction and R06 collection, and enforces a 32 KiB budget. R06 paints are a separate import.

On an arm64 Mac with Node 22.22.2, a synthetic line with 100, 1,000 and 10,000 observations took **2.77, 4.08 and 24.32 ms** median respectively to render as React server HTML. A thousand indexed pointer queries took **0.05, 0.16 and 0.31 ms** respectively. The test warms up twice and samples ten runs. These are CPU timings for a regular series. Dense coincident points can increase search cost. SVG size and the full server-side value table also grow with the number of records. Use a narrower domain or aggregate upstream for very large dashboards. Run `node packages/graphics/bench.mjs` to repeat the measurement.
