import type { LocalObservation } from "@alien6-studio/observe";

/**
 * Joins the records of this page to those kept from earlier pages of the tab.
 * Each page of the SDK counts from its own activation, so the records of this page are moved
 * after the last one kept: the time reads as one axis of collection time, without the gaps between pages.
 */
export function continueTimeline(before: readonly LocalObservation[], current: readonly LocalObservation[]): readonly LocalObservation[] {
  const offset = before.reduce((latest, { elapsedMs }) => Math.max(latest, elapsedMs), 0);
  return [...before, ...current.map(record => ({ ...record, elapsedMs: record.elapsedMs + offset }))];
}
