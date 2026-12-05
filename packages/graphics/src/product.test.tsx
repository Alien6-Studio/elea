import "../../ui/src/test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { createRef } from "react";
import { RadarChart } from "./circular-charts.js";
import { GraphicFigure } from "./react.js";
import { renderToStaticMarkup } from "react-dom/server";
import { LabelsProvider, fr } from "@alien6-studio/elea-ui/context";
import { LineChart, Histogram, IntervalPlot, type GraphicSelection } from "./charts.js";
import { businessChart } from "./product-model.js";
import { chartScene } from "./render.js";
import type { ChartTarget } from "./chart-presentation.js";

afterEach(cleanup);
const data = [
  { day: 2, v: 3 },
  { day: 1, v: 7 },
  { day: 3, v: null },
];
test("keyboard and pointer models refer to the original row after sorting and hiding", () => {
  const targets: ChartTarget[] = [];
  const chart = businessChart(
    "line",
    { title: "Pressure", data, x: (r) => new Date(r.day * 86400000), y: "v" },
    "Synthetic",
  );
  assert.equal(chart.xScale, "utc");
  const scene = chartScene(chart, undefined, { targets });
  assert.deepEqual(
    targets.map((p) => p.selection.kind === "point" && p.selection.index),
    [1, 0],
  );
  assert.deepEqual(
    scene.rows.map((r) => r[2]),
    [7, 3, null],
  );
  for (const expression of ["Editorial", "Instrument"] as const) {
    const next: ChartTarget[] = [];
    assert.deepEqual(chartScene({ ...chart, expression }, undefined, { targets: next }).rows, scene.rows);
    assert.deepEqual(next, targets);
  }
});
test("localised controlled selection, visibility and exact-value access", () => {
  const events: (GraphicSelection | null)[] = [],
    hidden: string[][] = [];
  const { container, getByRole } = render(
    <LabelsProvider labels={fr}>
      <LineChart
        data={data}
        x="day"
        y="v"
        unit="V"
        title="Sonde"
        selection={null}
        onSelectionChange={(e) => events.push(e)}
        onActivate={(e) => events.push(e)}
        hiddenSeries={[]}
        onHiddenSeriesChange={(h) => hidden.push(h)}
      />
    </LabelsProvider>,
  );
  const drawing = getByRole("button", { name: "Sonde" });
  fireEvent.focus(drawing);
  fireEvent.keyDown(drawing, { key: "Home" });
  fireEvent.keyDown(drawing, { key: " " });
  fireEvent.keyDown(drawing, { key: "End" });
  fireEvent.keyDown(drawing, { key: "Enter" });
  assert.deepEqual(events, [
    { kind: "point", series: "Sonde", index: 1 },
    { kind: "point", series: "Sonde", index: 0 },
  ]);
  assert.match(getByRole("tooltip").textContent!, /3 V/);
  fireEvent.click(drawing, { detail: 0 });
  assert.deepEqual(events.at(-1), {kind: "point", series: "Sonde", index: 0});
  fireEvent.click(getByRole("checkbox", { name: "Afficher la série Sonde" }));
  assert.deepEqual(hidden, [["Sonde"]]);
  assert.equal(container.querySelectorAll("tbody tr").length, 3);
  assert.match(container.textContent!, /Manquante/);
  fireEvent.click(getByRole("button", { name: "Sélectionner la série Sonde" }));
  assert.deepEqual(events.at(-1), { kind: "series", series: "Sonde" });
  fireEvent.keyDown(drawing, { key: "Escape" });
  assert.equal(container.querySelector('[role="tooltip"]'), null);
});
test("bins expose counts and bounds; errors, partial and empty states are available on the server", () => {
  const html = renderToStaticMarkup(<Histogram title="Counts" data={data} y="v" bins={2} />);
  assert.match(html, /Count<\/th>/);
  for (const status of ["loading", "error", "partial"] as const)
    assert.match(
      renderToStaticMarkup(
        <LineChart title="Pressure" status={status} message="Bench unavailable" data={[]} y={() => 3} />,
      ),
      /Bench unavailable/,
    );
  assert.match(
    renderToStaticMarkup(<LineChart title="Pressure" data={[]} y={() => null} />),
    /No observations/,
  );
  const publication = renderToStaticMarkup(<LineChart title="Pressure" data={data} x="day" y="v" interactive={false} />);
  assert.match(publication, /role="img"/);
  assert.doesNotMatch(publication, /<button[^>]+aria-label="Pressure"/);
  const { container } = render(
    <IntervalPlot
      title="Limits"
      data={[{ index: 1, low: 3, high: 5 }]}
      x="index"
      y={() => null}
      low="low"
      high="high"
    />,
  );
  const group = within(container).getByRole("button", { name: "Limits" });
  fireEvent.focus(group);
  assert.match(within(container).getByRole("tooltip").textContent!, /Lower 3 · Upper 5/);
});
test("decorative field paints are bounded and apply only to quantitative geometry with a separate height encoding", async () => {
  const { FieldPaint } = await import("./fields.js");
  const { BarChart, Heatmap } = await import("./charts.js");
  const fill = <FieldPaint field={{ ground: "#334455", layers: [] }} resolution={8} />;
  const bars = renderToStaticMarkup(<BarChart title="Voltage" data={data} x="day" y="v" fill={fill} />);
  assert.match(bars, /<pattern id=/);
  assert.match(bars, /data-elea-field-fill/);
  assert.match(bars, /#334455/);
  const heat = renderToStaticMarkup(<Heatmap title="Voltage" data={data} x="day" y="v" fill={fill} />);
  assert.doesNotMatch(heat, /data-elea-field-fill/);
  assert.throws(
    () => renderToStaticMarkup(<FieldPaint field={{ ground: "#ffffff", layers: [] }} resolution={1000} />),
    /8–128/,
  );
});
test("pointer lookup shares the rendered geometry and keeps continuous crosshairs at the closest observation time", async () => {
  const { hitIndex } = await import("./hit-test.js");
  const targets: ChartTarget[] = [
    [1, 1],
    [5, 30],
    [5, 11],
    [15, 1],
  ].map(([x, y], index) => ({
    row: index,
    x: x!,
    y: y!,
    selection: { kind: "point", series: "A", index },
  }));
  assert.equal(hitIndex([], false)(0, 0), undefined);
  assert.equal(hitIndex(targets, true)(4, 2)?.row, 2);
  assert.equal(hitIndex(targets, false)(4, 2)?.row, 0);
  assert.equal(hitIndex(targets, true)(5, 21)?.row, 1);
});
test("annotations follow histogram counts and heatmap lanes; a selected series keeps its original ink", async () => {
  const { Heatmap } = await import("./charts.js");
  const annotation = { x: 2, y: 3, series: "Sonde", label: "Inspect" };
  assert.match(
    renderToStaticMarkup(<Heatmap title="Sonde" data={data} x="day" y="v" annotations={[annotation]} />),
    /Inspect/,
  );
  assert.match(
    renderToStaticMarkup(
      <Histogram title="Sonde" data={data} y="v" annotations={[{ x: 3, y: 1, label: "Counted" }]} />,
    ),
    /Counted/,
  );
  const props = {
    title: "Pair",
    data,
    x: "day",
    series: [
      { name: "A", y: "v" },
      { name: "B", y: "v" },
    ],
  } as const;
  const html = renderToStaticMarkup(<LineChart {...props} selection={{ kind: "series", series: "B" }} />);
  assert.match(html, /opacity="0.45"/);
});

test("the product figure keeps its ref and host attributes across states and compact presentation", () => {
  const ref = createRef<HTMLElement>();
  const props = {data, x:"day", y:"v", title:"Trend", id:"trend", className:"dashboard",
    style:{width:180}, "aria-label":"Daily trend", "data-panel":"north", ref, compact:true} as const;
  const view = render(<LineChart {...props} status="loading" />);
  const figure = view.getByRole("figure", {name:"Daily trend"});
  assert.equal(ref.current, figure);
  for (const status of ["ready","error","partial"] as const) {
    view.rerender(<LineChart {...props} status={status} />);
    assert.equal(ref.current, figure);
    assert.equal(figure.id, "trend");
    assert.equal(figure.dataset.panel, "north");
    assert.equal(figure.style.width, "180px");
    assert.ok(figure.classList.contains("dashboard") && figure.classList.contains("elea-product-chart"));
    assert.equal(figure.hasAttribute("compact"), false);
    assert.equal(figure.querySelector("fieldset"), null);
    if (status !== "error") assert.equal(figure.querySelectorAll("tbody tr").length, data.length);
  }
  view.unmount();
  assert.equal(ref.current, null);
  const radial = render(<RadarChart {...props} />);
  assert.equal(ref.current, radial.getByRole("figure", {name:"Daily trend"}));
  radial.unmount();
  const figureSpec = businessChart("line", props, "Synthetic");
  const raw = render(<GraphicFigure spec={figureSpec} ref={ref} aria-label="Publication" />);
  assert.equal(ref.current, raw.getByRole("figure", {name:"Publication"}));
});
