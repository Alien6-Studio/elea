import { families, settings, variant } from "./briefs.js";
import { assess, select, solve, type Anchor, type Brief, type Plan } from "./planner.js";
import type { Rect } from "../hierarchy/analysis.js";

export const methods = ["Stack", "Viewport rules", "Container rules", "Intrinsic wrap", "Per-brief rules", "Finite search"] as const;
export type Method = typeof methods[number];
export const widths = Array.from({ length: 65 }, (_, i) => 256 + i * 16);

// CSS line collection with flex: 1 0 <intrinsic width>, min-width: 0 and max-width: 100%.
export function wrap(brief: Pick<Brief, "regions" | "gap">, width: number): Anchor {
  const boxes: Record<string, Rect> = {};
  let row: Brief["regions"] = [], used = 0, top = 0;
  function placeRow() {
    const extra = Math.max(0, width - used) / row.length;
    let x = 0;
    for (const r of row) {
      const size = Math.min(width, r.minWidth + extra);
      boxes[r.id] = { x, y: top, width: size, height: r.height };
      x += size + brief.gap;
    }
    top += Math.max(...row.map(r => r.height)) + brief.gap;
    row = [];
    used = 0;
  }
  for (const r of brief.regions) {
    if (row.length && used + brief.gap + r.minWidth > width) placeRow();
    used += (row.length ? brief.gap : 0) + r.minWidth;
    row.push(r);
  }
  placeRow();
  return { width, boxes };
}

// Height is constant per template under the fixed-block-envelope assumption.
function compile(brief: Brief, plans: Plan[]) {
  return plans.map(plan => {
    const { threshold, losses } = assess(brief, plan, 1280);
    return { plan, threshold, height: losses.height };
  }).sort((a, b) => a.height - b.height);
}

function prepare(method: Method, family: typeof families[number], brief: Brief) {
  const { plans } = family;
  const stack = plans[0]!;
  const frozen = method === "Viewport rules" || method === "Container rules";
  const ruleBrief = frozen ? family.brief : brief;
  const rules = frozen || method === "Per-brief rules" ? compile(ruleBrief, plans) : [];
  return (width: number, viewport: number, previous?: Anchor) => {
    if (method === "Intrinsic wrap") return wrap(brief, width);
    if (method === "Finite search") {
      const { candidates, frontier } = solve(brief, plans, width, previous);
      return select(frontier) ?? candidates[0]!;
    }
    const available = method === "Viewport rules" ? viewport : width;
    const plan = rules.find(r => r.threshold <= available)?.plan ?? stack;
    return assess(brief, plan, width, previous);
  };
}

function inspect(brief: Brief, placement: Anchor) {
  const { width, boxes } = placement;
  const roles = brief.regions.map(r => boxes[r.id]!);
  const deficit = Math.max(0, ...brief.regions.map((r, i) => r.minWidth - roles[i]!.width));
  return { deficit, height: Math.max(...roles.map(r => r.y + r.height)),
    breaks: roles.map((r, i) => i > 0 && roles[i - 1]!.y !== r.y ? i : "").join("/"),
    anchors: roles.map(r => r.x / width) };
}

function totals() {
  return { frames: 0, possible: 0, failed: 0, avoidable: 0, peakDeficit: 0, common: 0, height: 0,
    chartFrames: 0, chartsTogether: 0, validSteps: 0, changes: 0, shift: 0, viewPairs: 0, viewChanges: 0, viewShift: 0 };
}
type Reading = ReturnType<typeof inspect>;
const shift = (a: Reading, b: Reading) => Math.max(...a.anchors.map((v, i) => Math.abs(v - b.anchors[i]!)));

type Summary = Record<Method, ReturnType<typeof totals>>;
type Failures = Record<Method, number>;
type Family = typeof families[number];
const valid = (reading: Reading) => reading.deficit < 1e-8;

function recordPlacement(s: ReturnType<typeof totals>, now: Reading, possible: boolean) {
  s.frames++;
  if (possible) s.possible++;
  if (!valid(now)) s.failed++;
  s.peakDeficit = Math.max(s.peakDeficit, now.deficit);
  if (possible && !valid(now)) {
    s.avoidable++;
    return true;
  }
  return false;
}

function recordCommonFrame(s: ReturnType<typeof totals>, reading: Reading, family: Family, placement: Anchor) {
  s.common++;
  s.height += reading.height;
  if (family.name === "Chart comparison") {
    const { first, second } = placement.boxes;
    s.chartFrames++;
    if (first!.y === second!.y) s.chartsTogether++;
  }
}

function recordTransitions(s: ReturnType<typeof totals>, now: Reading, last?: Reading, reference?: Reading) {
  if (!valid(now)) return;
  if (last && valid(last)) {
    s.validSteps++;
    if (last.breaks !== now.breaks) s.changes++;
    s.shift += shift(last, now);
  }
  if (reference && valid(reference)) {
    s.viewPairs++;
    if (reference.breaks !== now.breaks) s.viewChanges++;
    s.viewShift += shift(reference, now);
  }
}

function measureSetting(family: Family, setting: typeof settings[number], nested: boolean,
  summary: Summary, failures: Failures, reference: Map<string, Reading>) {
  const brief = variant(family, setting);
  const policies = methods.map(method => ({ method, arrange: prepare(method, family, brief) }));
  const previous = new Map<Method, { placement: Anchor; reading: Reading }>();
  for (const width of widths) {
    const possible = brief.regions.every(r => r.minWidth <= width);
    const viewport = nested ? 1280 : width;
    const frame = policies.map(({ method, arrange }) => {
      const placement = arrange(width, viewport, previous.get(method)?.placement);
      return { method, placement, reading: inspect(brief, placement) };
    });
    const common = frame.every(({ reading }) => valid(reading));
    for (const { method, placement, reading } of frame) {
      const stats = summary[method];
      if (recordPlacement(stats, reading, possible)) failures[method]++;
      if (common) recordCommonFrame(stats, reading, family, placement);
      const key = method + width;
      recordTransitions(stats, reading, previous.get(method)?.reading, reference.get(key));
      if (setting === "Reference") reference.set(key, reading);
      previous.set(method, { placement, reading });
    }
  }
}

export function runCorpus() {
  const summary = Object.fromEntries(methods.map(m => [m, totals()])) as Summary;
  const byFamily = families.map(family => {
    const failures = Object.fromEntries(methods.map(m => [m, 0])) as Failures;
    for (const nested of [false, true]) {
      const reference = new Map<string, Reading>();
      for (const setting of settings) measureSetting(family, setting, nested, summary, failures, reference);
    }
    return failures;
  });
  return { summary, byFamily };
}

// Time each policy separately, with the shared geometric audit included.
export function singleSweep(method: Method) {
  for (const family of families) for (const setting of settings) {
    const brief = variant(family, setting), arrange = prepare(method, family, brief);
    for (const nested of [false, true]) {
      let last: Anchor | undefined;
      for (const w of widths) {
        last = arrange(w, nested ? 1280 : w, last);
        inspect(brief, last);
      }
    }
  }
}
