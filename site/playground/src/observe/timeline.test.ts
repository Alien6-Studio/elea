import assert from "node:assert/strict";
import { test } from "node:test";
import type { LocalObservation } from "@alien6-studio/observe";
import { continueTimeline } from "./timeline.js";

const at = (index: number, elapsedMs: number) => ({ index, elapsedMs, event: {} }) as unknown as LocalObservation;

test("records of a later page continue after those kept from earlier pages", () => {
  const joined = continueTimeline([at(1, 0), at(2, 4_000)], [at(1, 0), at(2, 500)]);
  assert.deepEqual(joined.map(record => record.elapsedMs), [0, 4_000, 4_000, 4_500]);
});

test("the time never goes back across pages, however many pages are joined", () => {
  let kept: readonly LocalObservation[] = [];
  for (const page of [[0, 2_000], [0, 300], [0, 7_000]]) {
    kept = continueTimeline(kept, page.map((ms, index) => at(index + 1, ms)));
  }
  const times = kept.map(record => record.elapsedMs);
  assert.deepEqual(times, [...times].sort((a, b) => a - b));
  assert.equal(times.at(-1), 9_300);
});

test("a page without earlier records keeps its own time", () => {
  assert.deepEqual(continueTimeline([], [at(1, 10), at(2, 30)]).map(record => record.elapsedMs), [10, 30]);
});
