import test from "node:test";
import assert from "node:assert/strict";
import { chartScene, exportSVG, parseGraphic, expressions, type Chart } from "./index.js";
import { hitIndex } from "./hit-test.js";
import type { ChartTarget } from "./chart-presentation.js";
const spec: Chart = {
  version: 1,
  kind: "pie",
  title: "Allocation",
  source: "Synthetic",
  series: [
    {
      name: "A",
      values: [
        { x: "N", y: 1 },
        { x: "E", y: 3 },
        { x: "S", y: 0 },
        { x: "W", y: null },
      ],
    },
  ],
};
test("pie angles encode the known shares; the donut hole and empty values cannot be hit", () => {
  const targets: ChartTarget[] = [];
  const recipe = { ...spec, innerRadius: 0.6 };
  const scene = chartScene(recipe, undefined, { targets });
  assert.equal(scene.rows.length, 4);
  assert.equal(scene.marks.length, 2);
  assert.equal(targets[0]!.sector!.end, Math.PI / 2);
  assert.match(scene.legend[0]!.label, /25%/);
  const { centre, outer } = targets[0]!.sector!;
  const pick = hitIndex(targets, false);
  assert.equal(pick(...centre), undefined);
  assert.equal(pick(centre[0] + outer * 0.55, centre[1] - outer * 0.55), targets[0]);
  assert.equal(pick(centre[0] - outer * 0.85, centre[1]), targets[1]);
  assert.deepEqual(parseGraphic(JSON.stringify(recipe)), recipe);
  assert.ok(exportSVG(recipe).includes("25%"));
  const one = chartScene({ ...recipe, series: [{ name: "A", values: [{ x: "N", y: 10 }] }] });
  assert.match(one.marks[0]!.kind === "path" ? one.marks[0]!.d : "", /A.*A.*A.*A/);
});
test("polar sectors reserve missing categories and scale area, not radius, with the measurement", () => {
  const targets: ChartTarget[] = [];
  chartScene({ ...spec, kind: "polar-area" }, undefined, { targets });
  const [a, b] = targets.map((t) => t.sector!);
  assert.ok(Math.abs((b!.outer / a!.outer) ** 2 - 3) < 1e-10);
  assert.equal(a!.end - a!.start, b!.end - b!.start);
  assert.equal(b!.end, Math.PI);
  assert.equal(hitIndex(targets, false)(b!.centre[0] - 1, b!.centre[1] + 1), undefined);
});
test("radars share scales, keep missing axes open, preserve source indices and exact data across editions", () => {
  const other = {
    name: "B",
    values: [
      { x: "W", y: 2 },
      { x: "S", y: 4 },
      { x: "E", y: 6 },
      { x: "N", y: 8 },
    ],
  };
  const radar = { ...spec, kind: "radar", series: [...spec.series, other], yDomain: [0, 10] } as const;
  const targets: ChartTarget[] = [];
  const scene = chartScene(radar, undefined, { targets });
  assert.equal(scene.marks.filter((m) => m.kind === "path" && m.d.endsWith("Z") && m.fill).length, 1);
  assert.equal(targets.find((t) => t.row === 4)!.selection.kind, "point");
  assert.deepEqual(targets.find((t) => t.row === 4)!.selection, { kind: "point", series: "B", index: 0 });
  for (const expression of expressions)
    assert.deepEqual(chartScene({ ...radar, expression }).rows, scene.rows);
  const note = chartScene({ ...radar, annotations: [{ series: "B", x: "N", y: 8, label: "Reference" }] });
  assert.ok(note.foreground.some((m) => m.kind === "text" && m.text === "Reference"));
});
test("circular charts reject misleading inputs and render empty and extreme totals deterministically", () => {
  const recipe = (ys: (number | null)[]) => ({
    ...spec,
    series: [{ name: "A", values: ys.map((y, x) => ({ x, y })) }],
  });
  for (const options of [
    { innerRadius: 1 },
    { yScale: "log" },
    { yDomain: [0, 5] },
    { xScale: "linear" },
  ] as const)
    assert.throws(() => chartScene({ ...spec, ...options }));
  assert.throws(() => chartScene(recipe([-1])));
  assert.throws(() => chartScene({ ...spec, kind: "radar", yDomain: [1, 10] }));
  assert.throws(() => chartScene({ ...spec, kind: "polar-area", yDomain: [0, 2] }));
  assert.throws(() => chartScene({ ...spec, series: [...spec.series, { name: "B", values: [] }] }));
  const empty = chartScene(recipe([0, null]));
  assert.equal(empty.marks.length, 0);
  assert.deepEqual(empty.rows, [
    ["A", 0, 0],
    ["A", 1, null],
  ]);
  const huge = recipe([Number.MAX_VALUE, Number.MAX_VALUE]);
  assert.equal(chartScene(huge).legend[0]!.label, "0 · 50%");
  assert.equal(exportSVG(huge), exportSVG(huge));
});
