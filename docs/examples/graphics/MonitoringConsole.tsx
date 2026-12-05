"use client";
import { useState } from "react";
import { Heatmap, LineChart } from "@alien6-studio/elea-graphics/react";
import { createLocalObserve } from "@alien6-studio/observe";
import "@alien6-studio/elea-graphics/styles.css";

const samples = [32, 38, 72, 46, 35, 29].map((edge, minute) => ({
  minute,
  edge,
  origin: [19, 20, 33, 39, 27, 21][minute]!,
}));
const series = [
  { name: "Edge", y: "edge" },
  { name: "Origin", y: "origin" },
] as const;
const target = {
  surface: "console",
  component: "chart",
  slot: "latency.inspect",
  role: "region",
  state: "ready",
  variant: null,
} as const;
const context = { theme: null, appearance: null, density: null, experiment: null };
export function MonitoringConsole() {
  const [events, setEvents] = useState(0);
  function replay() {
    const observe = createLocalObserve({
      purpose: "synthetic-replay",
      collectors: [],
      catalog: { revision: "1", entries: [{ target, context, kinds: ["interaction.activated"] }] },
    });
    observe.setGrant({
      purpose: "synthetic-replay",
      destination: "memory",
      kinds: ["interaction.activated"],
    });
    for (const _ of samples)
      observe.record({
        schemaVersion: 1,
        kind: "interaction.activated",
        target,
        context,
        detail: { source: "application-command", modality: "unknown" },
      });
    setEvents(observe.snapshot().length);
    observe.dispose();
  }
  return (
    <section aria-label="Monitoring console">
      <h2>Request latency</h2>
      <LineChart
        title="Probe readings"
        data={samples}
        x="minute"
        series={series}
        expression="Instrument"
        xLabel="Minute"
        unit="ms"
        source="Synthetic probes"
      />
      <Heatmap
        title="Latency by service"
        data={samples}
        x="minute"
        series={series}
        unit="ms"
        xLabel="Minute"
      />
      <button type="button" onClick={replay}>
        Replay synthetic Observe events
      </button>
      <output aria-live="polite"> {events} in-memory events</output>
    </section>
  );
}
