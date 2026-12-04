import type { SpatialAlternative, SpatialRegion, SpatialRelation } from "./model.js";

/** Invert the width of an equal-track span, including the gutters inside it. */
export function minimumFrame(minInline: number, span: number, tracks: number, gap: number) {
  if (![minInline, gap].every(v => Number.isFinite(v) && v >= 0 && v <= 65536) ||
      !Number.isInteger(tracks) || tracks < 1 || tracks > 12 || !Number.isInteger(span) || span < 1 || span > tracks) {
    throw new RangeError("Use finite model lengths and a positive span within 1 to 12 tracks");
  }
  return (tracks - 1) * gap + tracks * Math.max(0, minInline - (span - 1) * gap) / span;
}

interface PartitionStep { rows: number; cost: number; end: number }

function preferStep(rows: number, cost: number, current: PartitionStep) {
  return Number.isFinite(rows) && (rows < current.rows || (rows === current.rows && cost <= current.cost));
}

/** For each suffix, prefer fewer rows, then the smallest sum of squared row lengths.
 * Equal costs keep the longer first row. No legal break can split a same-row group. */
function partition(count: number, capacity: number, forbidden: Set<number>, required: Set<number>) {
  const best = new Array<PartitionStep>(count + 1);
  best[count] = { rows: 0, cost: 0, end: count };
  for (let i = count - 1; i >= 0; i--) {
    let choice = { rows: Infinity, cost: Infinity, end: i };
    for (let end = i + 1; end <= Math.min(count, i + capacity); end++) {
      if (!forbidden.has(end)) {
        const tail = best[end]!;
        const rows = 1 + tail.rows, cost = (end - i) ** 2 + tail.cost;
        if (preferStep(rows, cost, choice))
          choice = { rows, cost, end };
      }
      if (required.has(end)) break;
    }
    best[i] = choice;
  }
  if (!Number.isFinite(best[0]!.rows)) return [];
  const ends: number[] = [];
  for (let i = 0; i < count; i = best[i]!.end) ends.push(best[i]!.end);
  return ends;
}

function allotTracks(regions: readonly SpatialRegion[], spans: number[], start: number, end: number, tracks: number, gap: number) {
  for (let free = tracks - (end - start); free > 0; free--) {
    let widest = start;
    for (let i = start + 1; i < end; i++) {
      if ((regions[i]!.minInline + gap) / spans[i]! > (regions[widest]!.minInline + gap) / spans[widest]!)
        widest = i;
    }
    spans[widest] = spans[widest]! + 1;
  }
}

/** Give each spare track to the region currently imposing the greatest frame minimum.
 * Each extra track can lower only its own region's bound. */
function fitRows(regions: readonly SpatialRegion[], ends: number[], gap: number): Pick<SpatialAlternative, "spans" | "tracks"> {
  let bestWidth = Infinity;
  let choice: Pick<SpatialAlternative, "spans" | "tracks"> | undefined;
  const widestRow = Math.max(...ends.map((end, i) => end - (ends[i - 1] ?? 0)));
  for (let tracks = widestRow; tracks <= 12; tracks++) {
    const spans = regions.map(() => 1);
    let start = 0, width = 0;
    for (const end of ends) {
      allotTracks(regions, spans, start, end, tracks, gap);
      for (let i = start; i < end; i++)
        width = Math.max(width, minimumFrame(regions[i]!.minInline, spans[i]!, tracks, gap));
      start = end;
    }
    if (width < bestWidth) {
      bestWidth = width;
      choice = { tracks, spans };
    }
  }
  return choice!;
}

function breakConstraints(regions: readonly SpatialRegion[], relations: readonly SpatialRelation[]) {
  const forbidden = new Set<number>(), required = new Set<number>();
  const indices = new Map(regions.map((r, i) => [r.id, i]));
  for (const { kind, from, to } of relations) {
    const a = indices.get(from)!, b = indices.get(to)!;
    if (kind === "same-row")
      for (let i = Math.min(a, b) + 1; i <= Math.max(a, b); i++) forbidden.add(i);
    if (kind === "aligned-start") {
      required.add(a);
      required.add(b);
    }
  }
  return { indices, forbidden, required };
}

function columnStarts(plan: Pick<SpatialAlternative, "spans" | "tracks">) {
  let column = 0;
  return plan.spans.map(span => {
    const start = column;
    column = (column + span) % plan.tracks;
    return start;
  });
}

export function inferAlternatives(regions: readonly SpatialRegion[], relations: readonly SpatialRelation[], gap: number) {
  const { indices, forbidden, required } = breakConstraints(regions, relations);
  const aligned = relations.filter(r => r.kind === "aligned-start");
  const fits = new Map<string, ReturnType<typeof fitRows>>();
  function fit(ends: number[]) {
    const key = ends.join(",");
    if (!fits.has(key)) fits.set(key, fitRows(regions, ends, gap));
    return fits.get(key)!;
  }
  const plans: SpatialAlternative[] = [];
  const seen = new Set<string>();
  for (let capacity = Math.min(regions.length, 12); capacity >= 1; capacity--) {
    let ends = partition(regions.length, capacity, forbidden, new Set());
    if (!ends.length) continue;
    if (aligned.length) {
      const natural = fit(ends);
      const starts = columnStarts(natural);
      if (aligned.some(r => starts[indices.get(r.from)!] !== starts[indices.get(r.to)!]))
        ends = partition(regions.length, capacity, forbidden, required);
    }
    if (!ends.length || seen.has(ends.join(","))) continue;
    seen.add(ends.join(","));
    plans.push({ ...fit(ends), id: "flow-" + capacity });
  }
  // Keep a concrete witness for the inspector when the structural constraints conflict.
  if (!plans.length) plans.push({ id: "stack", tracks: 1, spans: regions.map(() => 1) });
  const rowCount = (a: SpatialAlternative) => a.spans.reduce((sum, span) => sum + span, 0) / a.tracks;
  return plans.sort((a, b) => rowCount(a) - rowCount(b));
}
