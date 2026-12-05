import assert from "node:assert/strict";
import test from "node:test";
import {
  chartKinds,
  constructionKinds,
  createGraphic,
  exportSVG,
  parseGraphic,
} from "@alien6-studio/elea-graphics";
import { chartPlate, constructionPlate, names, notes, plateLabel, plates } from "./specimens.js";

test("both synthetic datasets render every chart and survive a recipe round trip", () => {
  for (const kind of chartKinds) {
    for (const dataset of ["Thermal bench", "Tidal stations"] as const) {
      const chart = chartPlate(kind, dataset, true);
      assert.equal(chart.source, "Synthetic · " + dataset);
      assert.equal(plateLabel(chart), names[kind]);
      assert.deepEqual(parseGraphic(JSON.stringify(chart)), chart);
      const scene = createGraphic(chart);
      assert.ok(scene.marks.length > 0);
      assert.ok(scene.rows.length >= 6);
      if (kind === "bar") assert.equal(chart.orientation, "horizontal");
      if (kind === "line") assert.equal(scene.rows.filter((row) => row[2] === null).length, 4);
      if (kind === "radar") assert.equal(chart.series.length, 2);
    }
  }
});

test("construction settings and atlas captions correspond to reproducible plates", () => {
  for (const kind of constructionKinds) {
    const plate = constructionPlate(kind);
    assert.deepEqual(plate, plates[kind]);
    assert.equal(plateLabel(plate), names[kind]);
    assert.equal(exportSVG(plate), exportSVG(constructionPlate(kind)));
  }
  assert.deepEqual(Object.keys(notes).sort(), Object.keys(plates).sort());
});
