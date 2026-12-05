import assert from "node:assert/strict";
import { test } from "node:test";
import { fromLinear, luminance, pixel } from "@alien6-studio/elea-tokens/fields";
import { createDataInks, dataInks } from "./data-inks.js";
import { createGraphic, parseGraphic } from "./render.js";
import type { Chart } from "./model.js";

const light = (hex: string) => luminance(pixel(hex).rgb);
function difference(a: string, b: string) {
  const x = fromLinear("oklab", pixel(a).rgb);
  const y = fromLinear("oklab", pixel(b).rgb);
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}
test("quantised Data Inks preserve the ordering and spacing measured with the R06 sRGB pipeline", () => {
  const increases = (stops: readonly string[]) => stops.slice(1).every((c, i) => light(c) > light(stops[i]!));
  assert.ok(increases([...dataInks.estuary].reverse()));
  assert.ok(increases(dataInks.balance.slice(0, 4)));
  assert.ok(increases(dataInks.balance.slice(3).reverse()));
  assert.ok(increases(dataInks.isotherm));
  for (const [i, c] of dataInks.isotherm.entries()) {
    if (i === 0) continue;
    const step = difference(c, dataInks.isotherm[i - 1]!);
    assert.ok(step >= 0.074 && step <= 0.078);
  }
  for (const mode of ["light", "dark"] as const) {
    const { paper, series } = createDataInks(mode);
    for (const [i, c] of series.entries()) {
      const pair = [light(c), light(paper)].sort((a, b) => a - b);
      assert.ok((pair[1]! + 0.05) / (pair[0]! + 0.05) >= 5);
      assert.ok(series.slice(i + 1).every((b) => difference(c, b) > 0.07));
    }
  }
});
test("heatmap colours and their legend share the declared reference and survive a JSON round trip", () => {
  const inks = createDataInks("dark", "isotherm", { paper: "#171717", ink: "#ffffff", rule: "#888888" });
  const spec: Chart = {
    kind: "heatmap",
    version: 1,
    title: "Flux",
    source: "Synthetic",
    inks,
    colourScale: "diverging",
    colourCentre: 20,
    yDomain: [10, 30],
    series: [
      {
        name: "A",
        values: [
          { x: "a", y: 10 },
          { x: "b", y: 20 },
          { x: "c", y: 26 },
          { x: "d", y: null },
        ],
      },
    ],
  };
  const scene = createGraphic(parseGraphic(JSON.stringify(spec)));
  assert.deepEqual(
    scene.legend.slice(0, 7).map((entry) => entry.ink),
    dataInks.balance,
  );
  assert.equal(scene.legend[3]?.label, "20");
  assert.ok(scene.marks.some((mark) => mark.kind === "rect" && mark.fill === dataInks.balance[3]));
  const seq = { ...spec, colourScale: "sequential" } as const;
  const { colourCentre: _centre, ...valid } = seq;
  assert.deepEqual(
    createGraphic(valid)
      .legend.slice(0, 9)
      .map((entry) => entry.ink),
    dataInks.isotherm,
  );
  assert.throws(() => createGraphic(seq), /colour centre/i);
  assert.throws(() => createGraphic({ ...spec, colourCentre: Infinity }), /colour centre/i);
  for (const invalid of [{ diverging: ["#ffffff", "#000000"] }, { sequential: ["var(--bad)", "#ffffff"] }])
    assert.throws(() => createGraphic({ ...spec, inks: { ...inks, ...invalid } }), /ramp/i);
});
