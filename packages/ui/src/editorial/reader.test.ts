import "../test/dom.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import { bindReaderRange, bindReaderSteps, bindReaderToggle, studioOperations } from "./reader.js";
import { lightPlate, reliefCoverage, screenCoverage, weavePlate } from "../../instruments/plates.mjs";

test("the three reader gestures paint a rest state, move the subject and detach", () => {
  const values: number[] = [];
  const input = document.createElement("input");
  input.type = "range";
  const stop = bindReaderRange(input, studioOperations.aperture, value => values.push(value));
  input.value = "-12";
  input.dispatchEvent(new window.Event("input"));
  stop();
  input.dispatchEvent(new window.Event("input"));
  assert.deepEqual(values, [0, -12]);

  const previous = document.createElement("button"), next = document.createElement("button");
  const readings: number[] = [];
  const detach = bindReaderSteps(previous, next, { min: 1, max: 4, initial: 1, step: 1 }, value => readings.push(value));
  previous.click();
  next.click(); next.click(); next.click(); next.click();
  assert.ok(next.disabled);
  previous.click();
  detach();
  next.click();
  assert.deepEqual(readings, [1, 2, 3, 4, 3]);
  assert.throws(() => bindReaderSteps(previous, next, { min: 1, max: 0, step: 1, initial: 1 }, () => {}), RangeError);

  const lift = document.createElement("button");
  const ink: boolean[] = [];
  const remove = bindReaderToggle(lift, studioOperations.impressions.initial, value => ink.push(value));
  lift.click();
  assert.equal(lift.getAttribute("aria-pressed"), "true");
  lift.click(); remove(); lift.click();
  assert.deepEqual(ink, [false, true, false]);
});

test("print parameters change the marks and the weave closes after a full turn", () => {
  assert.notEqual(lightPlate(-24), lightPlate(24));
  assert.notEqual(lightPlate(12, 1.4), lightPlate(12, 4));
  const open = weavePlate({ winding: "3:5", threads: 13, phase: 180 });
  assert.equal(open.match(/<polygon /g)?.length, 13);
  assert.notEqual(open, weavePlate({ winding: "3:5", threads: 13, phase: 0 }));
  assert.equal(weavePlate({ phase: 0 }), weavePlate({ phase: 360 }));
  assert.equal(weavePlate({ winding: "1:4", phase: 0 }), weavePlate({ winding: "1:4", phase: 180 }));
  assert.throws(() => weavePlate({ threads: 1 }), RangeError);
  assert.throws(() => weavePlate({ winding: "5:7" as never }), /Unknown winding/);
  assert.throws(() => weavePlate({ threads: 12.5 }), /integer/);
  assert.throws(() => lightPlate(Infinity), RangeError);
  assert.notEqual(reliefCoverage(.5, 15, 20, 0), reliefCoverage(.5, 15, 20, 1));
});

test("a screen stays within full ink, a negative reads the light inverted, and film loops and masks follow their frame", async () => {
  for (const light of [0, 0.3, 1]) {
    const positive = screenCoverage(light, 7, 11, 6, false);
    assert.ok(positive >= 0 && positive <= 1);
    assert.equal(screenCoverage(1 - light, 7, 11, 6, true), positive);
  }
  // The site imports these instruments by path; they have no published types.
  const { filmLoop } = await import(new URL("../../instruments/orbits.mjs", import.meta.url).href) as { filmLoop: (time: number, side: number, vertical: boolean, samples?: number) => [number, number][] };
  assert.equal(filmLoop(0.25, 1, false).length, 420);
  assert.notDeepEqual(filmLoop(0.25, 1, true, 12), filmLoop(0.25, 1, false, 12));
  const { frameSurface, projection } = await import(new URL("../../instruments/optics.mjs", import.meta.url).href) as {
    frameSurface: (study: number, ring: number, rings: number) => (t: number, u: number) => number[];
    projection: (incidence: number, maskOnly?: boolean) => string;
  };
  assert.notDeepEqual(frameSurface(2, 3, 7)(1, 1), frameSurface(0, 3, 7)(1, 1));
  const mask = projection(12, true);
  assert.match(mask, /^<svg [^>]*><defs>.*fill="white"/s);
  assert.doesNotMatch(mask, /emulsion/);
});
