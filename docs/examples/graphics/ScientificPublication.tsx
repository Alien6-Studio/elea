"use client";
import { BandChart, IntervalPlot } from "@alien6-studio/elea-graphics/react";
import "@alien6-studio/elea-graphics/styles.css";

const samples = [
  { hour: 0, mean: 12.4, low: 11.0, high: 13.6 },
  { hour: 1, mean: 14.2, low: 13.1, high: 15.8 },
  { hour: 2, mean: null, low: null, high: null },
  { hour: 3, mean: 17.1, low: 14.8, high: 18.9 },
  { hour: 4, mean: 16.5, low: 15.3, high: 18.1 },
  { hour: 5, mean: 15.2, low: 14.2, high: 16.7 },
];
export function ScientificPublication() {
  const common = {
    data: samples,
    x: "hour",
    y: "mean",
    name: "Probe A",
    low: "low",
    high: "high",
    xLabel: "Hours after exposure",
    unit: "°C",
    source: "Synthetic instrument readings",
  } as const;
  return (
    <article>
      <h2>Temperature after exposure</h2>
      <BandChart
        {...common}
        title="Thermal response"
        expression="Editorial"
        annotations={[{ x: 3, y: 17.1, label: "Vent opened" }]}
      />
      <p>
        Each point is a sample mean. Bounds show an illustrative uncertainty interval. The missing second-hour
        reading interrupts the trace.
      </p>
      <IntervalPlot {...common} title="Individual observations" expression="Precision" />
    </article>
  );
}
