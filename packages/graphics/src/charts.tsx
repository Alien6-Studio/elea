"use client";
import { useMemo, useState, type ForwardedRef } from "react";
import { en, useLabels } from "@alien6-studio/elea-ui/context";
import { compileChart } from "./chart.js";
import type { ChartKind } from "./model.js";
import { inlineChartPalettes } from "./inks.js";
import { figureAttributes, forwardFigureRef } from "./figure-root.js";
import { Values, useFigureFrame } from "./figure-parts.js";
import { ChartDrawing, sameSelection } from "./chart-interaction.js";
import type { GraphicSelection, ChartTarget } from "./chart-presentation.js";
import {
  businessChart,
  type ChartProps,
  type BarChartProps,
  type HeatmapProps,
  type HistogramProps,
  type ProductProps,
} from "./product-model.js";

export type {
  Accessor,
  ChartProps,
  ChartSeries,
  BarChartProps,
  HeatmapProps,
  HistogramProps,
} from "./product-model.js";
export type { GraphicSelection } from "./chart-presentation.js";

type ViewProps<T> = ProductProps<T> & {
  kind: ChartKind;
  sparkline?: boolean;
  compiler?: typeof compileChart;
  figureRef: ForwardedRef<HTMLElement>;
};
export function ProductChart<T>(props: ViewProps<T>) {
  const labels = useLabels("graphics", undefined, en.graphics);
  const frame = useFigureFrame(props.width === undefined, props.figureRef);
  const rootClass = props.sparkline ? "elea-product-chart elea-sparkline" : "elea-product-chart";
  const waiting = props.status === "loading" || props.status === "error";
  return (
    <figure ref={frame.ref} {...figureAttributes(props, rootClass, props.width)}>
      {waiting ? (
        <>
          <figcaption>{props.title}</figcaption>
          {props.status === "error" ? (
            <p role="alert">{props.message ?? labels.error}</p>
          ) : (
            <output>{props.message ?? labels.loading}</output>
          )}
        </>
      ) : (
        <ReadyChart {...props} labels={labels} frame={frame} />
      )}
    </figure>
  );
}
function ReadyChart<T>({
  kind,
  sparkline = false,
  compact = false,
  compiler = compileChart,
  labels,
  frame,
  ...props
}: ViewProps<T> & { labels: typeof en.graphics; frame: ReturnType<typeof useFigureFrame> }) {
  const { id, width, dark } = frame;
  const [localSelection, setLocalSelection] = useState<GraphicSelection | null>(props.defaultSelection ?? null);
  const [localHidden, setLocalHidden] = useState<readonly string[]>(props.defaultHiddenSeries ?? []);
  const selection = props.selection === undefined ? localSelection : props.selection;
  const hidden = props.hiddenSeries ?? localHidden;
  const spec = useMemo(
    () => businessChart(kind, props, labels.observations),
    [
      kind,
      props.data,
      props.title,
      props.source,
      props.x,
      props.xScale,
      props.y,
      props.low,
      props.high,
      props.series,
      props.name,
      props.xLabel,
      props.unit,
      props.yScale,
      props.xDomain,
      props.yDomain,
      props.expression,
      props.inks,
      props.width,
      props.height,
      props.annotations,
      props.orientation,
      props.innerRadius,
      props.bins,
      props.colourScale,
      props.colourCentre,
      labels.observations,
    ],
  );
  const selectedSeries = selection?.kind === "series" ? selection.series : undefined;
  const fill = ["area", "bar", "band", "histogram"].includes(kind) ? props.fill : undefined;
  const hasFill = Boolean(fill);
  const interactive = props.interactive ?? true;
  const status = props.status ?? "ready";
  const { scene, targets } = useMemo(() => {
    const targets: ChartTarget[] = [];
    const series = spec.series.filter((s) => !hidden.includes(s.name));
    const indices = new Map(spec.series.map((s, i) => [s.name, i]));
    const scene = compiler(
      { ...spec, series, ...(width && { width }), ...(sparkline && { height: props.height ?? 200 }) },
      inlineChartPalettes[dark ? "dark" : "light"],
      {
        ...(interactive && { targets }),
        seriesIndex: (name) => indices.get(name)!,
        fill: hasFill,
        selectedSeries,
        annotateCells: true,
        formatX: props.formatX,
        formatValue: props.formatValue,
        labels,
      },
    );
    return { scene, targets };
  }, [
    spec,
    compiler,
    width,
    sparkline,
    dark,
    hidden,
    interactive,
    hasFill,
    selectedSeries,
    props.formatX,
    props.formatValue,
    labels.series,
    labels.coordinate,
    labels.value,
    labels.lower,
    labels.upper,
    labels.from,
    labels.to,
    labels.count,
    labels.empty,
    labels.missing,
    labels.observations,
    props.height,
  ]);
  function select(next: GraphicSelection | null) {
    if (props.selection === undefined) setLocalSelection(next);
    props.onSelectionChange?.(next);
  }
  function toggle(name: string) {
    const next = hidden.includes(name) ? hidden.filter((s) => s !== name) : [...hidden, name];
    if (props.hiddenSeries === undefined) setLocalHidden(next);
    props.onHiddenSeriesChange?.(next);
  }
  return (
    <>
      <figcaption>
        <strong>{spec.title}</strong>
        {props.source && <span> · {props.source}</span>}
      </figcaption>
      {!targets.length && interactive && <output className="elea-chart-sr">{labels.empty}</output>}
      {status === "partial" && <output>{props.message ?? labels.partial}</output>}
      <ChartDrawing
        scene={scene}
        id={id}
        compact={sparkline}
        targets={targets}
        selection={selection}
        select={select}
        activate={props.onActivate}
        fill={fill}
        labels={labels}
        formatX={props.formatX}
        formatValue={props.formatValue}
        unit={spec.unit}
        utc={spec.xScale === "utc"}
        continuous={["area", "line", "band"].includes(kind) && spec.xScale !== "category"}
      />
      {interactive && !compact && !sparkline && spec.series.length > 0 && (
        <fieldset className="elea-chart-series">
          <legend>{labels.series}</legend>
          {spec.series.map((s) => {
            const target = { kind: "series", series: s.name } as const;
            return (
              <span key={s.name}>
                <label>
                  <input
                    type="checkbox"
                    checked={!hidden.includes(s.name)}
                    onChange={() => toggle(s.name)}
                    aria-label={labels.show + " " + s.name}
                  />{" "}
                  {s.name}
                </label>{" "}
                <button
                  type="button"
                  aria-pressed={sameSelection(selection, target)}
                  aria-label={labels.select + " " + s.name}
                  onClick={() => {
                    select(sameSelection(selection, target) ? null : target);
                    props.onActivate?.(target);
                  }}
                >
                  {labels.select}
                </button>
              </span>
            );
          })}
        </fieldset>
      )}
      <Values scene={scene} labels={labels} />
    </>
  );
}
export const LineChart = forwardFigureRef(function LineChart<T>(
  props: ChartProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  return <ProductChart {...props} figureRef={ref} kind="line" />;
});
export const AreaChart = forwardFigureRef(function AreaChart<T>(
  props: ChartProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  return <ProductChart {...props} figureRef={ref} kind="area" />;
});
export const BarChart = forwardFigureRef(function BarChart<T>(
  props: BarChartProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  return <ProductChart {...props} figureRef={ref} kind="bar" />;
});
export const ScatterPlot = forwardFigureRef(function ScatterPlot<T>(
  props: ChartProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  return <ProductChart {...props} figureRef={ref} kind="scatter" />;
});
export const Histogram = forwardFigureRef(function Histogram<T>(
  props: HistogramProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  return <ProductChart {...props} figureRef={ref} kind="histogram" />;
});
export const Heatmap = forwardFigureRef(function Heatmap<T>(
  props: HeatmapProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  return <ProductChart {...props} figureRef={ref} kind="heatmap" />;
});
export const IntervalPlot = forwardFigureRef(function IntervalPlot<T>(
  props: ChartProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  return <ProductChart {...props} figureRef={ref} kind="interval" />;
});
export const BandChart = forwardFigureRef(function BandChart<T>(
  props: ChartProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  return <ProductChart {...props} figureRef={ref} kind="band" />;
});
export const Sparkline = forwardFigureRef(function Sparkline<T>(
  props: ChartProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  return <ProductChart {...props} figureRef={ref} kind="line" sparkline />;
});
