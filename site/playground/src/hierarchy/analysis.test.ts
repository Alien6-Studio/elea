import assert from "node:assert/strict";
import { test } from "node:test";
import { alignment, colourDifference, contrast, measureSpace, roleContrast, sampleContrast, separation } from "./analysis.js";
import { compose, designs, inspect } from "./specimens.js";
import { centreContrast, contrastSweep, equalGapY, gapCases, resolutionComparison } from "./constructions.js";

const nearly = (actual: number, expected: number, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≈ ${expected}`);

test("sRGB luminance and Oklab distance give distinct readings", () => {
  assert.equal(contrast("#ffffff", "#000000"), 21);
  assert.equal(contrast("#009400", "#009400"), 1);
  assert.ok(contrast("#ff0000", "#009400") < 1.02);
  assert.ok(colourDifference("#ff0000", "#009400") > 0.30);
  nearly(colourDifference("#000000", "#ffffff"), 1, 1e-7);
  assert.equal(colourDifference("#123456", "#123456"), 0);
  assert.throws(() => colourDifference("#fff", "#000000"), /opaque/);
});

test("negative space clips to the frame and subtracts overlaps once", () => {
  const frame = { x: 0, y: 0, width: 10, height: 6 };
  const result = measureSpace(frame, [
    { x: -2, y: 0, width: 8, height: 4 },
    { x: 4, y: 2, width: 6, height: 4 },
  ]);
  assert.equal(result.freeArea, 16);
  nearly(result.occupiedFraction, 44 / 60);
  assert.deepEqual(result.emptyByThird, [.4, 0, .4]);
  assert.deepEqual(measureSpace(frame, [frame]).empty, []);
  assert.equal(measureSpace(frame, []).freeArea, 60);
  assert.throws(() => measureSpace({ ...frame, width: 0 }, []), /rectangle/);
});

test("alignment retains direction and proximity is zero for touching boxes", () => {
  const box = { x: 10, y: 20, width: 4, height: 4 };
  assert.deepEqual(alignment(box, { x: 12, y: 15 }), { x: -2, y: 5 });
  assert.equal(separation(box, { ...box, x: 14 }), 0);
  assert.equal(separation(box, { ...box, x: 17, y: 28 }), 5);
});

test("surrounds are clipped and exclude the centre at both radii", () => {
  const frame = { x: 0, y: 0, width: 3, height: 3 };
  const spot = { ...frame, width: 1, height: 1 };
  const field = sampleContrast(frame, "#ffffff", [{ rect: spot, ink: "#000000" }], 3, 3);
  const near = field.map(1);
  const wide = field.map(3);
  const span = colourDifference("#ffffff", "#000000");
  nearly(near[0]!.value, span);
  nearly(near[1]!.value, span / 5);
  nearly(near[8]!.value, 0);
  nearly(wide[8]!.value, span / 8);
  assert.equal(roleContrast(near, { ...spot, width: .3 }), null);
  nearly(roleContrast(wide, spot)!, span);
  assert.throws(() => field.map(0), RangeError);
});

test("constant scenes are flat and changing the frame scale preserves the sampled values", () => {
  const frame = { x: 0, y: 0, width: 20, height: 20 };
  const region = { rect: { ...frame, width: 13 }, ink: "#173a54" };
  const compute = (outer: typeof frame, layers: typeof region[]) => sampleContrast(outer, "#ffffff", layers, 4, 4).map(2);
  const base = compute(frame, [region]);
  const scale = (rect: typeof frame) => ({ x: rect.x * 2, y: rect.y * 2, width: rect.width * 2, height: rect.height * 2 });
  const double = compute(scale(frame), [{ ...region, rect: scale(region.rect) }]);
  assert.deepEqual(base.map(cell => cell.value), double.map(cell => cell.value));
  assert.ok(compute(frame, []).every(cell => cell.value < 1e-10));
});

test("the published specimens keep dimensions, contrast and type readings separate", () => {
  const ledger = inspect(compose(designs.ledger));
  const folio = inspect(compose(designs.folio));
  assert.equal(ledger.target.fitsReference, true);
  assert.equal(folio.target.fitsReference, false);
  assert.equal(ledger.typeRatio, 50 / 12);
  assert.ok(ledger.titleContrast > 4.5 && folio.titleContrast > 4.5);
  assert.equal(ledger.surrounds[0]?.cells.length, 32 * 24);
  assert.deepEqual(folio.surrounds.map(reading => reading.difference?.toFixed(3)), ["-0.210", "0.181"]);
});

test("moving one field conserves area while its closer neighbour changes", () => {
  const [first, second] = gapCases;
  assert.deepEqual([first.before, first.after], [5, 40]);
  assert.deepEqual([second.before, second.after], [41, 4]);
  nearly(first.space.occupiedFraction, 5904 / 21600);
  assert.equal(first.space.freeArea, second.space.freeArea);
  assert.notDeepEqual(first.space.emptyByThird, second.space.emptyByThird);
  assert.equal(equalGapY, 53.5);
});

test("the folio's near-zero gap changes sign under a finer sampling grid at the same reach", () => {
  const [ledger, folio] = resolutionComparison();
  assert.ok(ledger!.flat().every(delta => delta < 0));
  assert.deepEqual(folio!.map(readings => readings.map(value => value.toFixed(3))), [["-0.004", "0.288"], ["0.003", "0.265"]]);
});

test("the centre of a flat square responds only when the surround crosses its edge", () => {
  nearly(centreContrast[0]!, 0);
  nearly(centreContrast[1]!, (5 / 6) * colourDifference("#000000", "#ffffff"));
  const [ledger, folio] = contrastSweep();
  const firstPositive = (series: ReturnType<typeof contrastSweep>[number]) => series.find(reading => reading.difference > 0)?.radius;
  assert.equal(firstPositive(ledger!), 6);
  assert.equal(firstPositive(folio!), 3);
});
