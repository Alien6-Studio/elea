"use client";
import type { ForwardedRef } from "react";
import { forwardFigureRef } from "./figure-root.js";
import { ProductChart } from "./charts.js";
import { circularScene } from "./circular.js";
import type { ChartProps } from "./product-model.js";

type CircularOptions<T> = Omit<
  Extract<ChartProps<T>, { y: unknown }>,
  "low" | "high" | "xScale" | "yScale" | "xDomain" | "fill"
>;
export type PieChartProps<T> = Omit<CircularOptions<T>, "yDomain"> & { innerRadius?: number };
export type PolarAreaChartProps<T> = CircularOptions<T>;
type RadarAxes<P> = P extends unknown
  ? Omit<P, "xScale" | "yScale" | "xDomain" | "fill" | "low" | "high">
  : never;
export type RadarChartProps<T> = RadarAxes<ChartProps<T>>;

export const PieChart = forwardFigureRef(function PieChart<T>(
  props: PieChartProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  return <ProductChart {...props} figureRef={ref} kind="pie" compiler={circularScene} />;
});
export const DonutChart = forwardFigureRef(function DonutChart<T>(
  props: PieChartProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  return <PieChart {...props} ref={ref} innerRadius={props.innerRadius ?? 0.6} />;
});
export const PolarAreaChart = forwardFigureRef(function PolarAreaChart<T>(
  props: PolarAreaChartProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  return <ProductChart {...props} figureRef={ref} kind="polar-area" compiler={circularScene} />;
});
export const RadarChart = forwardFigureRef(function RadarChart<T>(
  props: RadarChartProps<T>,
  ref: ForwardedRef<HTMLElement>,
) {
  return <ProductChart {...props} figureRef={ref} kind="radar" compiler={circularScene} />;
});
