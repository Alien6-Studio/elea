import { parseSpatialModel, type SpatialAlternative, type SpatialModel, type SpatialToken } from "./model.js";
import { minimumFrame } from "./flow.js";
export { minimumFrame } from "./flow.js";
import type { Rect } from "./geometry.js";
export { parseSpatialModel, type SpatialAlternative, type SpatialModel, type SpatialRegion, type SpatialRelation, type SpatialDeclaration, type SpatialToken } from "./model.js";

interface CheckResult {
  readonly regions: readonly string[];
  readonly satisfied: boolean;
  readonly explanation: string;
}

export type SpatialCheck = CheckResult & (
  | { readonly constraint: "min-inline" | "min-block" | "gutters"; readonly required: number; readonly available: number }
  | { readonly constraint: "same-row" | "aligned-start" }
);

interface Slot { readonly row: number; readonly start: number; readonly span: number; readonly bound: number }

function prepare(model: SpatialModel, alternative: SpatialAlternative) {
  let row = 0, start = 0;
  const slots = new Map<string, Slot>();
  let bound = 0;
  for (const [i, region] of model.regions.entries()) {
    const span = alternative.spans[i]!;
    const minimum = minimumFrame(region.minInline, span, alternative.tracks, model.gap);
    slots.set(region.id, { row, start, span, bound: minimum });
    bound = Math.max(bound, minimum);
    start += span;
    if (start === alternative.tracks) { row++; start = 0; }
  }
  const relations: SpatialCheck[] = [];
  for (const { kind, from, to } of model.relations) {
    if (kind === "larger-surface") continue; // An observation about the rendered boxes.
    const a = slots.get(from)!, b = slots.get(to)!;
    const sameRow = kind === "same-row";
    const first = sameRow ? a.row : a.start, second = sameRow ? b.row : b.start;
    const axis = sameRow ? "row" : "start track";
    relations.push({ constraint: kind, regions: [from, to], satisfied: first === second,
      explanation: `${from} uses ${axis} ${first + 1}; ${to} uses ${axis} ${second + 1}.` });
  }
  return { alternative, slots, relations, minimum: relations.every(r => r.satisfied) ? bound : null };
}

type Prepared = ReturnType<typeof prepare>;

function assess(model: SpatialModel, plan: Prepared, width: number) {
  const { gap, unit } = model;
  const gutters = (plan.alternative.tracks - 1) * gap;
  const track = Math.max(0, width - gutters) / plan.alternative.tracks;
  const checks: SpatialCheck[] = [
    { constraint: "gutters", regions: [], required: gutters, available: width, satisfied: width >= gutters, explanation: `Track gutters require ${gutters}${unit} in a ${width}${unit} frame.` },
    ...plan.relations.map(check => ({ ...check, regions: [...check.regions] })),
  ];
  const boxes: Record<string, Rect> = Object.create(null);
  let y = 0, rowHeight = 0;
  for (const region of model.regions) {
    const slot = plan.slots.get(region.id)!;
    const size = slot.span * track + (slot.span - 1) * gap;
    boxes[region.id] = { x: slot.start * (track + gap), y, width: size, height: region.minBlock };
    rowHeight = Math.max(rowHeight, region.minBlock);
    if (slot.start + slot.span === plan.alternative.tracks) { y += rowHeight + gap; rowHeight = 0; }
    checks.push({ constraint: "min-inline", regions: [region.id], required: region.minInline, available: size,
      satisfied: width < gutters ? size >= region.minInline : width >= slot.bound,
      explanation: `${region.id} needs ${region.minInline}${unit}; its span provides ${Number(size.toFixed(5))}${unit}.` });
    checks.push({ constraint: "min-block", regions: [region.id], required: region.minBlock, available: region.minBlock, satisfied: true,
      explanation: `${region.id} reserves at least ${region.minBlock}${unit} and can grow with its content.` });
  }
  return { id: plan.alternative.id, minimum: plan.minimum, boxes, checks, conflicts: checks.filter(c => !c.satisfied) };
}

interface Transition { readonly at: number; readonly alternative: string }

function stylesheet(m: SpatialModel, transitions: readonly Transition[]) {
  const frame = `[data-elea-spatial="${m.id}"]`, grid = frame + " > [data-elea-spatial-grid]";
  const region = (id: string) => `[data-elea-region="${id}"]`;
  const box = (minBlock: number) => `min-inline-size: 0; min-block-size: ${minBlock}${m.unit}; box-sizing: border-box;`;
  const name = "elea-spatial-" + m.id;
  const rules = [
    `${frame} { container: ${name} / inline-size; }`,
    `${grid} { display: grid; grid-auto-flow: row; grid-template-columns: minmax(0, 1fr); align-items: start; gap: ${m.gap}${m.unit}; }`,
  ];
  // Regions sharing a declaration use one scoped selector. Later queries emit only changes.
  function regionalRules(declaration: (index: number) => string | undefined) {
    const groups = new Map<string, string[]>();
    m.regions.forEach((r, i) => {
      const value = declaration(i);
      if (value === undefined) return;
      const selectors = groups.get(value) ?? [];
      selectors.push(region(r.id));
      groups.set(value, selectors);
    });
    return Array.from(groups, ([value, selectors]) => {
      const cells = selectors.length === 1 ? selectors[0] : `:is(${selectors.join(", ")})`;
      return `${grid} > ${cells} { ${value} }`;
    });
  }
  rules.push(...regionalRules(i => box(m.regions[i]!.minBlock) + " grid-column: auto / span 1;"));
  let tracks = 1;
  let spans: readonly number[] = m.regions.map(() => 1);
  for (const { at, alternative } of transitions) {
    const a = m.alternatives.find(a => a.id === alternative)!;
    const changes = regionalRules(i => a.spans[i] === spans[i] ? undefined : `grid-column: auto / span ${a.spans[i]};`);
    if (a.tracks !== tracks)
      changes.unshift(`${grid} { grid-template-columns: repeat(${a.tracks}, minmax(0, 1fr)); }`);
    if (changes.length)
      rules.push(`@container ${name} (min-width: ${at}${m.unit}) {\n  ${changes.join("\n  ")}\n}`);
    tracks = a.tracks;
    spans = a.spans;
  }
  return `@layer elea {\n${rules.join("\n")}\n}\n`;
}

/** Compile once on the server or at build time. solve() accepts the container content width in model units. */
export function compileSpatial(input: unknown, tokens?: readonly SpatialToken[]) {
  const model = parseSpatialModel(input, tokens);
  const plans = model.alternatives.map(a => prepare(model, a));
  const bounds = [...new Set(plans.flatMap(p => p.minimum === null ? [] : [p.minimum]))].sort((a, b) => a - b);
  const transitions: Transition[] = [];
  for (const at of bounds) {
    const winner = plans.find(p => p.minimum !== null && p.minimum <= at)!;
    if (winner.alternative.id !== transitions.at(-1)?.alternative) transitions.push(Object.freeze({ at, alternative: winner.alternative.id }));
  }
  return Object.freeze({
    model, transitions: Object.freeze(transitions), css: stylesheet(model, transitions),
    solve(width: number) {
      if (!Number.isFinite(width) || width < 0 || width > 1e7) throw new RangeError("Use a container width from 0 to 10000000 in model units");
      const candidates = plans.map(p => assess(model, p, width));
      const admissible = candidates.filter(c => !c.conflicts.length);
      return { width, candidates, admissible, selected: admissible[0] ?? null };
    },
  });
}

export type CompiledSpatial = ReturnType<typeof compileSpatial>;
