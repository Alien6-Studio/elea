# ELEA Graphics

The core exports deterministic scales, scene geometry and inline SVG. The optional React entry adds layout, theme adaptation and an accessible value table. Data graphics and constructions work independently of the ELEA site.

The React charts require `@alien6-studio/elea-ui@^0.1.10` for scoped appearance and translated labels. The core runs without React or UI. Each chart accepts `id`, `className`, `style`, ARIA attributes and a React ref on its figure. Use `compact` for a dashboard with an exact-value disclosure.

The optional `@alien6-studio/elea-graphics/data-inks` entry exports `dataInks` and `createDataInks(appearance, sequence)`. Pass the result through `inks` to a component or to a serialised chart. A diverging heatmap accepts `colourCentre` in the same units as its observations.

```ts
import { createGraphic, exportSVG, parseGraphic, type Chart } from "@alien6-studio/elea-graphics";

const reading: Chart = {
  version: 1, title: "Test channel", source: "Synthetic example",
  kind: "line", xLabel: "Elapsed time (h)", unit: "Pressure (kPa)",
  series: [{ name: "Chamber", values: [
    { x: 0, y: 1.2 }, { x: 1, y: 1.6 }, { x: 2, y: null }, { x: 3, y: 1.4 }
  ] }]
};
const scene = createGraphic(reading);
const svg = exportSVG(parseGraphic(JSON.stringify(reading)), "pressure");
```

```tsx
import { GraphicFigure } from "@alien6-studio/elea-graphics/react";
<GraphicFigure spec={reading} />
```

Choose line, area, bar, scatter, histogram, heatmap, interval or band. A bar accepts horizontal or vertical orientation. A histogram bins observed y values with common edges across series. Heatmap columns use x categories and rows use series names; omitted cells have no paint. Supply low and high together for interval marks. A null central reading may still have measured bounds. A numeric xDomain or yDomain sets the visible window. The table retains off-screen observations for ordinary charts; for histograms it reports counts within the domain. The y axis of bars, areas and counts includes zero. Log scales require positive values. UTC coordinates are Unix milliseconds.

Construction recipes use kind orbital, harmonic, contour or vector, with count, frequency, phase and rotation. Phase and rotation are degrees. The optional gradient accepts an R06 composition id and pattern accepts an independent R06 pattern id. SVG coordinates increase rightward and downward; positive geometric rotation is clockwise. Scenes separate clipped marks, axes, annotations and text values. The four constructions draw on a transparent ground. Their default embedded strokes follow the three accent colours of the active theme. A selected colour field supplies its own inks. Use a distinct SVG id prefix for each inline embed.

An embedded data chart takes its first three series colours from the same primary, secondary and tertiary accents as the parametric drawings. In light mode these match the theme swatches. Dark mode uses the theme’s corresponding readable inks. Points and bars have a fine outline in the theme’s rule colour, so a pale fill still has a visible boundary. Heatmap cells and their keys use the same ramp. Set `inks` to store the paper, text ink, rule and an ordered `series` array of 2–32 six-digit sRGB hex values. Graphics Studio captures those inks for SVG, JSON and React exports. Explicit appearance without saved inks uses the standalone edition colours.

The renderer targets finite domains and at most 32 series and 200,000 observations. Dense point clouds still create one SVG node per observation. Bin or select a smaller dataset according to the reader's task. The SVG uses the viewer's fonts. Path coordinates are rounded to three decimal places in drawing units. The [technical appendix](../../site/docs/research/graphics-and-visualisation/qualification.md) records the sampling parameters and rendering measurements.

## Composing a scene

Start from an existing view or supply the typed `Scene` directly. Geometry is in drawing units. The clip applies to the marks layer. Background and foreground marks can carry rules, labels and annotations into the margins. Paints are solid, self-contained colours.

```ts
import { createGraphic, exportSceneSVG, segment, textMark } from "@alien6-studio/elea-graphics";
const scene = createGraphic(reading);
const { x, y, width } = scene.clip;
scene.background.push(segment([x, y], [x + width, y], scene.rule));
scene.foreground.push(textMark(x, scene.height - 4, "Bench 04", scene.ink));
const plate = exportSceneSVG(scene, "bench-04");
```

The axis projections expose a forward map, inverse map and ticks. The categorical map locates band centres. `path(points, true)` closes a surface, `polar` takes radians and `transform` applies scale, then rotation, then translation. Use SVG export in a server or build step, or the React adapter to reflow axes and browse values.

Add callouts in data coordinates with `annotations: [{x: 1, y: 1.6, label: "Valve opens"}]`. Locations are projected using the same scales as observations. The zoom window clips callouts. Histograms and heatmaps use their bin and colour legends. The Studio can attach several labels to observations from the visible series.

Choose `bandLayout: "strips"` on a continuous uncertainty band to give each series a directly labelled panel. Every panel shares the domains and scale types. A small tick on its bottom rail records an explicitly missing central value. The drawing reserves 86 units per series for the rail and its labels. Set an annotation’s optional `series` to attach it to a particular panel. The default `"overlay"` draws the series together.

## React charts

Import LineChart, AreaChart, BarChart, ScatterPlot, Histogram, Heatmap, IntervalPlot, BandChart, Sparkline, PieChart, DonutChart, RadarChart and PolarAreaChart from `@alien6-studio/elea-graphics/react`. Use matching development archives of elea-ui and elea-tokens. The [Graphics API guide](../../site/docs/graphics-api.md) covers installation, typed accessors, localization, controlled state and product examples.
