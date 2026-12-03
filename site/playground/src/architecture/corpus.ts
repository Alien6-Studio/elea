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
  const rules = frozen || method === "Per-brief rules" ? compile(frozen ? family.brief : brief, plans) : [];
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

export function runCorpus() {
  const summary = Object.fromEntries(methods.map(m => [m, totals()])) as Record<Method, ReturnType<typeof totals>>;
  const byFamily = families.map(() => Object.fromEntries(methods.map(m => [m, 0])) as Record<Method, number>);
  for (const [familyIndex, family] of families.entries()) for (const nested of [false, true]) {
    const reference = new Map<string, Reading>();
    for (const setting of settings) {
      const brief = variant(family, setting);
      const arrange = methods.map(method => prepare(method, family, brief));
      const previous = new Map<Method, { placement: Anchor; reading: Reading }>();
      for (const width of widths) {
        const possible = brief.regions.every(r => r.minWidth <= width);
        const placements = methods.map((m, i) => arrange[i]!(width, nested ? 1280 : width, previous.get(m)?.placement));
        const readings = placements.map(p => inspect(brief, p));
        const common = readings.every(r => r.deficit < 1e-8);
        for (const [i, method] of methods.entries()) {
          const s = summary[method], now = readings[i]!, last = previous.get(method)?.reading;
          const valid = now.deficit < 1e-8;
          s.frames++;
          if (possible) s.possible++;
          if (!valid) s.failed++;
          if (!valid && possible) {
            s.avoidable++;
            byFamily[familyIndex]![method]++;
          }
          s.peakDeficit = Math.max(s.peakDeficit, now.deficit);
          if (common) {
            s.common++;
            s.height += now.height;
            if (family.name === "Chart comparison") {
              const { first, second } = placements[i]!.boxes;
              s.chartFrames++;
              if (first!.y === second!.y) s.chartsTogether++;
            }
          }
          if (last && last.deficit < 1e-8 && valid) {
            s.validSteps++;
            if (last.breaks !== now.breaks) s.changes++;
            s.shift += shift(last, now);
          }
          const key = method + width;
          if (setting === "Reference") reference.set(key, now);
          else {
            const original = reference.get(key)!;
            if (original.deficit < 1e-8 && valid) {
              s.viewPairs++;
              if (original.breaks !== now.breaks) s.viewChanges++;
              s.viewShift += shift(original, now);
            }
          }
          previous.set(method, { placement: placements[i]!, reading: now });
        }
      }
    }
  }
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
