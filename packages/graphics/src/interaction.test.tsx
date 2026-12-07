import { window } from "../../ui/src/test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { AreaChart, BandChart, Histogram, LineChart, ScatterPlot, Sparkline, type GraphicSelection } from "./charts.js";
import { DonutChart, PieChart, PolarAreaChart } from "./circular-charts.js";
import { sameSelection } from "./chart-interaction.js";
import { GraphicFigure } from "./react.js";
import { businessChart } from "./product-model.js";
import { chartScene } from "./render.js";
import { inlineChartPalettes } from "./inks.js";
import type { ChartTarget } from "./chart-presentation.js";

const scope = globalThis as unknown as Record<string, unknown>;
const svg = window.SVGElement.prototype as unknown as Record<string, unknown>;
afterEach(() => {
  cleanup();
  delete scope.matchMedia;
  delete scope.ResizeObserver;
  delete scope.DOMPoint;
  delete svg.getScreenCTM;
});

const data = [
  { day: 1, a: 3, b: 4 },
  { day: 2, a: 5, b: 2 },
  { day: 3, a: 4, b: 6 },
];
const series = [
  { name: "A", y: "a" },
  { name: "B", y: "b" },
] as const;

test("selections match by kind, index and bin bounds", () => {
  assert.equal(sameSelection({ kind: "point", series: "A", index: 1 }, { kind: "point", series: "A", index: 1 }), true);
  assert.equal(sameSelection({ kind: "point", series: "A", index: 1 }, { kind: "point", series: "A", index: 2 }), false);
  assert.equal(sameSelection({ kind: "bin", series: "A", from: 0, to: 1 }, { kind: "bin", series: "A", from: 0, to: 1 }), true);
  assert.equal(sameSelection({ kind: "bin", series: "A", from: 0, to: 1 }, { kind: "bin", series: "A", from: 0, to: 2 }), false);
  assert.equal(sameSelection({ kind: "series", series: "A" }, { kind: "series", series: "A" }), true);
  assert.equal(sameSelection(null, { kind: "series", series: "A" }), false);
});

test("an uncontrolled chart walks, toggles and hides its own series from the keyboard and the legend", () => {
  const events: (GraphicSelection | null)[] = [];
  const view = render(
    <LineChart data={data} x="day" series={series} title="Pair" source="Bench" formatValue={(v) => `${v}u`} formatX={(x) => `d${x}`} onActivate={(e) => events.push(e)} />,
  );
  assert.match(view.container.querySelector("figcaption")!.textContent!, /Pair · Bench/);
  const drawing = view.getByRole("button", { name: "Pair" });
  fireEvent.click(drawing, { detail: 0 });
  assert.deepEqual(events.pop(), { kind: "point", series: "A", index: 0 });
  fireEvent.keyDown(drawing, { key: "ArrowRight" });
  assert.match(view.getByRole("tooltip").textContent!, /^A · d2 · 5u$/);
  assert.equal(view.getByRole("tooltip").getAttribute("aria-live"), "polite");
  fireEvent.keyDown(drawing, { key: "ArrowLeft" });
  fireEvent.keyDown(drawing, { key: "x" });
  fireEvent.keyDown(drawing, { key: " " });
  fireEvent.keyDown(drawing, { key: " " });
  fireEvent.blur(drawing);
  assert.equal(view.container.querySelector('[role="tooltip"]'), null);
  fireEvent.focus(drawing);
  fireEvent.keyDown(drawing, { key: "End" });
  fireEvent.click(view.getByRole("checkbox", { name: "Show series A" }));
  assert.match(view.getByRole("tooltip").textContent!, /^B · d3 · 6u$/);
  fireEvent.click(view.getByRole("checkbox", { name: "Show series A" }));
  assert.equal((view.getByRole("checkbox", { name: "Show series A" }) as HTMLInputElement).checked, true);
  const select = view.getByRole("button", { name: "Select series B" });
  fireEvent.click(select);
  assert.equal(select.getAttribute("aria-pressed"), "true");
  fireEvent.click(select);
  assert.equal(select.getAttribute("aria-pressed"), "false");
});

test("bins and dates describe themselves in the tooltip", () => {
  const bins = render(<Histogram title="Counts" data={data} y="a" bins={2} />);
  fireEvent.focus(bins.getByRole("button", { name: "Counts" }));
  assert.match(bins.getByRole("tooltip").textContent!, / – .* · Count \d/);
  cleanup();
  const dated = render(<LineChart title="Days" data={data} x={(r) => new Date(r.day * 86400000)} y="a" formatX={(x) => `t${x}`} />);
  fireEvent.focus(dated.getByRole("button", { name: "Days" }));
  assert.match(dated.getByRole("tooltip").textContent!, /^Days · t86400000 · 3$/);
});

test("the pointer hovers, leaves, ignores other buttons and toggles the nearest observation", () => {
  const spec = businessChart("line", { data, x: "day", y: "a", title: "Hover" }, "Observations");
  const targets: ChartTarget[] = [];
  const scene = chartScene(spec, inlineChartPalettes.light, { targets });
  svg.getScreenCTM = () => null;
  const plain = render(<LineChart data={data} x="day" y="a" title="Plain" />);
  fireEvent.pointerMove(plain.getByRole("button", { name: "Plain" }), { clientX: 1, clientY: 1 });
  assert.equal(plain.container.querySelector('[role="tooltip"]'), null);
  cleanup();
  scope.DOMPoint = class {
    constructor(readonly x: number, readonly y: number) {}
    matrixTransform() {
      return this;
    }
  };
  svg.getScreenCTM = () => ({ inverse: () => ({}) });
  const events: (GraphicSelection | null)[] = [];
  const view = render(<LineChart data={data} x="day" y="a" title="Hover" onActivate={(e) => events.push(e)} />);
  const drawing = view.getByRole("button", { name: "Hover" });
  const at = { clientX: targets[1]!.x, clientY: targets[1]!.y };
  fireEvent.pointerMove(drawing, { clientX: scene.clip.x - 5, clientY: at.clientY });
  assert.equal(view.container.querySelector('[role="tooltip"]'), null);
  fireEvent.pointerMove(drawing, at);
  assert.equal(view.getByRole("tooltip").getAttribute("aria-live"), "off");
  fireEvent.pointerLeave(drawing);
  assert.equal(view.container.querySelector('[role="tooltip"]'), null);
  fireEvent.pointerUp(drawing, { ...at, button: 2 });
  assert.deepEqual(events, []);
  fireEvent.pointerUp(drawing, { ...at, button: 0 });
  assert.deepEqual(events, [{ kind: "point", series: "Hover", index: 1 }]);
  fireEvent.pointerUp(drawing, { clientX: at.clientX, clientY: scene.clip.y + scene.clip.height + 5, button: 0 });
  assert.equal(events.length, 1);
});

test("every product chart renders, a sparkline keeps its own height and class", () => {
  for (const Chart of [AreaChart, ScatterPlot, LineChart]) assert.match(renderToStaticMarkup(<Chart data={data} x="day" y="a" title="Any" />), /<svg/);
  assert.match(renderToStaticMarkup(<BandChart data={data} x="day" y="a" low={(r) => Math.min(r.a, r.b)} high={(r) => Math.max(r.a, r.b)} title="Band" />), /<svg/);
  const spark = renderToStaticMarkup(<Sparkline data={data} x="day" y="a" title="Spark" />);
  assert.match(spark, /elea-product-chart elea-sparkline/);
  assert.match(spark, /<svg[^>]+height="100"/);
  const slices = [{ k: "a", v: 2 }, { k: "b", v: 3 }];
  for (const Chart of [PieChart, DonutChart, PolarAreaChart]) assert.match(renderToStaticMarkup(<Chart data={slices} x="k" y="v" title="Share" />), /<svg/);
});

test("long value tables page on the client and open in full on the server", () => {
  const rows = Array.from({ length: 120 }, (_, i) => ({ i, v: i === 80 ? null : i % 7 }));
  assert.match(renderToStaticMarkup(<LineChart data={rows} x="i" y="v" title="Many" />), /Read remaining values \(70\)/);
  const view = render(<LineChart data={rows} x="i" y="v" title="Many" />);
  const next = view.getByRole("button", { name: "Next" });
  const previous = view.getByRole("button", { name: "Previous" });
  fireEvent.click(next);
  fireEvent.click(next);
  assert.match(view.container.querySelector("nav output")!.textContent!, /101–120 of 120/);
  fireEvent.click(previous);
  assert.match(view.container.querySelector("nav output")!.textContent!, /51–100/);
});

test("figures follow their container width and the host appearance", () => {
  let reported = 500;
  const observers: { disconnected: boolean }[] = [];
  scope.ResizeObserver = class {
    disconnected = false;
    constructor(readonly callback: (entries: { contentRect: { width: number } }[]) => void) {
      observers.push(this);
    }
    observe() {
      this.callback([{ contentRect: { width: reported } }]);
    }
    disconnect() {
      this.disconnected = true;
    }
  };
  const listeners = new Set<() => void>();
  const media = { matches: true, addEventListener: (_: string, f: () => void) => listeners.add(f), removeEventListener: (_: string, f: () => void) => listeners.delete(f) };
  scope.matchMedia = () => media;
  const chart = render(<LineChart data={data} x="day" y="a" title="Wide" />);
  assert.match(chart.container.innerHTML, /viewBox="0 0 500 /);
  assert.match(chart.container.innerHTML, new RegExp(inlineChartPalettes.dark.paper.replaceAll(/[()]/g, "\\$&")));
  media.matches = false;
  act(() => listeners.forEach((f) => f()));
  chart.unmount();
  assert.equal(listeners.size, 0);
  assert.equal(observers.at(-1)!.disconnected, true);
  reported = 0;
  const fixed = render(<LineChart data={data} x="day" y="a" title="Fixed" width={420} />);
  assert.equal(fixed.getByRole("figure").style.width, "420px");
  cleanup();
  const spec = businessChart("line", { data, x: "day", y: "a", title: "Figure" }, "Observations");
  const hosts = [{ "data-theme": "dark" }, { "data-elea-mode": "light" }, { "data-color-scheme": "dark" }, {}];
  for (const host of hosts) {
    reported = 600;
    const view = render(<div {...host}><GraphicFigure spec={spec} /></div>);
    assert.match(view.container.innerHTML, /viewBox="0 0 600 /);
    cleanup();
  }
  delete scope.matchMedia;
  assert.match(render(<GraphicFigure spec={spec} responsive={false} />).container.innerHTML, /<svg/);
});
