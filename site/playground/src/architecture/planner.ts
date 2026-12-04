// A finite layout language. A region occurs once, at its semantic index. A complete row
// ends when its spans consume the declared tracks. Block size can grow without a limit.
import { columnGrid, frameForSpan, spanWidth } from "../composition/grid.mjs";
import { alignment, measureSpace, separation, type Rect } from "../hierarchy/analysis.js";

export interface Region {
  id: string;
  minWidth: number;
  height: number;
}
export interface Brief {
  regions: Region[];
  gap: number;
  rhythm: number;
  preferredMeasure: number;
  preferredFreeFraction: number;
  measureRole: string;
  proximityPairs: [string, string][];
}
export interface Plan {
  name: string;
  tracks: number;
  spans: number[];
}
export interface Anchor {
  width: number;
  boxes: Record<string, Rect>;
}
const positive = (n: number) => Number.isFinite(n) && n > 0;

function validatePlan(brief: Brief, plan: Plan, width: number) {
  const { regions, gap, measureRole, proximityPairs } = brief;
  const ids = new Set(regions.map(region => region.id));
  if (!positive(width) || !Number.isFinite(gap) || gap < 0 || !positive(brief.rhythm) ||
      !positive(brief.preferredMeasure) || !(brief.preferredFreeFraction >= 0 && brief.preferredFreeFraction <= 1) ||
      ids.size !== regions.length || ids.has("") || !ids.has(measureRole) ||
      proximityPairs.some(([a, b]) => !ids.has(a) || !ids.has(b) || a === b) || regions.some(r => !positive(r.minWidth) || !positive(r.height))) {
    throw new RangeError("Invalid spatial brief or container width");
  }
  if (!Number.isSafeInteger(plan.tracks) || plan.tracks < 1 || plan.spans.length !== regions.length) {
    throw new RangeError("Provide one span per region and a positive track count");
  }
}

export function assess(brief: Brief, plan: Plan, width: number, previous?: Anchor) {
  const { regions, gap, measureRole, proximityPairs } = brief;
  validatePlan(brief, plan, width);
  const gutterFloor = (plan.tracks - 1) * gap;
  const grid = width > gutterFloor ? columnGrid(width, plan.tracks, 0, gap) : null;
  const boxes: Record<string, Rect> = Object.create(null);
  const conflicts: { region: string; required: number; available: number }[] = [];
  if (width < gutterFloor) conflicts.push({ region: "Track gutters", required: gutterFloor, available: width });
  let threshold = gutterFloor;
  let col = 0, y = 0, height = 0, rhythmError = 0;
  let rowHeight = 0;
  for (const [i, region] of regions.entries()) {
    const span = plan.spans[i]!;
    if (!Number.isSafeInteger(span) || span < 1 || col + span > plan.tracks) throw new RangeError("Spans must tile each row in source order");
    const innerGaps = (span - 1) * gap;
    if (region.minWidth > innerGaps) {
      threshold = Math.max(threshold, frameForSpan(region.minWidth, span, plan.tracks, 0, gap));
    }
    const available = grid ? spanWidth(grid.track, gap, span) : innerGaps;
    if (available + 1e-8 < region.minWidth) {
      conflicts.push({ region: region.id, required: region.minWidth, available });
    }
    boxes[region.id] = { x: grid?.starts[col] ?? col * gap, y, width: available, height: region.height };
    rowHeight = Math.max(rowHeight, region.height);
    col += span;
    if (col === plan.tracks) {
      rhythmError += Math.abs(y - Math.round(y / brief.rhythm) * brief.rhythm);
      height = y + rowHeight;
      y = height + gap;
      rowHeight = 0;
      col = 0;
    }
  }
  if (col !== 0) throw new RangeError("The final row must be complete");
  const subject = boxes[measureRole]!;
  const space = measureSpace({ x: 0, y: 0, width, height }, Object.values(boxes));
  // Displacement in fractions of the frame removes uniform scaling between views.
  const shifts = regions.flatMap(({ id }) => {
    const before = previous?.boxes[id];
    if (!before || !previous) return [];
    return [Math.abs(alignment(boxes[id]!, { x: width * before.x / previous.width, y: 0 }).x) / width];
  });
  const drift = shifts.length ? Math.max(...shifts) : 0;
  const losses = {
    height, measure: Math.abs(subject.width - brief.preferredMeasure),
    proximity: Math.max(0, ...proximityPairs.map(([a, b]) => separation(boxes[a]!, boxes[b]!))), rhythm: rhythmError,
    freeSpace: Math.abs(1 - space.occupiedFraction - brief.preferredFreeFraction), drift,
  };
  return { plan, width, boxes, threshold, conflicts, losses, emptyByThird: space.emptyByThird };
}

export type Candidate = ReturnType<typeof assess>;
const objectives = ["height", "measure", "proximity", "rhythm", "freeSpace", "drift"] as const;

export function dominates(a: Candidate, b: Candidate) {
  // Quantize only the comparison so track arithmetic cannot manufacture a preference at a shared edge.
  const compare = (k: typeof objectives[number]) => Math.round(a.losses[k] * 1e8) - Math.round(b.losses[k] * 1e8);
  return objectives.every(k => compare(k) <= 0) && objectives.some(k => compare(k) < 0);
}

export function solve(brief: Brief, plans: Plan[], width: number, previous?: Anchor) {
  if (!plans.length || new Set(plans.map(p => p.name)).size !== plans.length) throw new RangeError("Supply distinct named alternatives");
  const candidates = plans.map(plan => assess(brief, plan, width, previous));
  const feasible = candidates.filter(c => !c.conflicts.length);
  const frontier = feasible.filter(c => !feasible.some(other => dominates(other, c)));
  return { candidates, frontier };
}

/** A disclosed editorial tie-break among non-dominated alternatives. */
export function select(frontier: Candidate[], policy: "height" | "measure" | "freeSpace" = "height") {
  const next = policy === "height" ? "measure" : "height";
  return frontier.slice().sort((a, b) => a.losses[policy] - b.losses[policy] ||
    a.losses[next] - b.losses[next] || a.losses.drift - b.losses.drift)[0];
}
