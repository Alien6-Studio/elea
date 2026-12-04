import type { CompiledSpatial } from "./index.js";
import { alignment, measureSpace, separation, targetDimensions, type Rect } from "./geometry.js";

function pixels(box: Rect, factor: number): Rect {
  return { x: box.x * factor, y: box.y * factor, width: box.width * factor, height: box.height * factor };
}

function validateRegions(grid: HTMLElement, regions: readonly HTMLElement[], expected: CompiledSpatial["model"]["regions"]) {
  if (grid.childElementCount !== expected.length || regions.length !== expected.length) {
    throw new TypeError("Register every direct region exactly once");
  }
  for (const [i, region] of regions.entries()) {
    if (grid.children[i] !== region || region.dataset.eleaRegion !== expected[i]!.id) {
      throw new TypeError(`Expected the registered region ${expected[i]!.id} at source position ${i + 1}`);
    }
  }
}

/**
 * Take one geometry snapshot of explicitly registered direct children in semantic order.
 * Coordinates are CSS pixels from the grid's logical start and physical top.
 * The frame supplies inline containment. Its undecorated grid fills the content box.
 */
export function inspectSpatial(compiled: CompiledSpatial, grid: HTMLElement, regions: readonly HTMLElement[]) {
  const { model } = compiled;
  const frame = grid.parentElement;
  const view = grid.ownerDocument.defaultView;
  if (!view || !grid.isConnected || frame?.dataset.eleaSpatial !== model.id || grid.dataset.eleaSpatialGrid === undefined) {
    throw new TypeError("Register a connected spatial grid in its declared frame");
  }
  validateRegions(grid, regions, model.regions);
  const style = view.getComputedStyle(grid);
  if (style.writingMode !== "horizontal-tb" || [style.paddingTop, style.paddingBottom, style.paddingLeft, style.paddingRight,
    style.borderTopWidth, style.borderBottomWidth, style.borderLeftWidth, style.borderRightWidth].some(v => Number.parseFloat(v) > 0)) {
    throw new RangeError("Use a horizontal grid with padding and borders on the surrounding frame");
  }
  const bounds = grid.getBoundingClientRect();
  const width = Number.parseFloat(style.width);
  if (!(Number.isFinite(width) && width > 0 && bounds.width > 0)) throw new RangeError("The grid must have a visible inline extent");
  const scale = bounds.width / width;
  const unit = model.unit === "rem" ? Number.parseFloat(view.getComputedStyle(grid.ownerDocument.documentElement).fontSize) : 1;
  if (!Number.isFinite(unit) || unit <= 0) throw new RangeError("The model unit must resolve to a positive length");
  const frameStyle = view.getComputedStyle(frame);
  let frameWidth = Number.parseFloat(frameStyle.width);
  if (frameStyle.boxSizing === "border-box") {
    for (const edge of [frameStyle.paddingLeft, frameStyle.paddingRight, frameStyle.borderLeftWidth, frameStyle.borderRightWidth]) {
      frameWidth -= Number.parseFloat(edge);
    }
  }
  const solution = compiled.solve(frameWidth / unit);
  const selected = solution.selected;
  const measuredFrame = { x: 0, y: 0, width, height: bounds.height / scale };
  const observations = regions.map((el, i) => {
    const r = model.regions[i]!;
    const b = el.getBoundingClientRect();
    const box: Rect = {
      x: (style.direction === "rtl" ? bounds.right - b.right : b.left - bounds.left) / scale,
      y: (b.top - bounds.top) / scale, width: b.width / scale, height: b.height / scale,
    };
    const envelope = selected ? pixels(selected.boxes[r.id]!, unit) : null;
    return {
      id: r.id, box, envelope, offset: envelope && alignment(box, envelope),
      inlineDelta: envelope && box.width - envelope.width, blockGrowth: box.height - r.minBlock * unit,
      meetsInline: box.width + 0.05 >= r.minInline * unit, meetsBlock: box.height + 0.05 >= r.minBlock * unit,
      dimensions: targetDimensions(box), inlineOverflow: Math.max(0, el.scrollWidth - el.clientWidth),
    };
  });
  const byId = new Map(observations.map(r => [r.id, r]));
  const relations = model.relations.map(relation => {
    const a = byId.get(relation.from)!.box, b = byId.get(relation.to)!.box;
    const delta = alignment(a, b);
    const offset = relation.kind === "same-row" ? delta.y : delta.x;
    const difference = relation.kind === "larger-surface" ? a.width * a.height - b.width * b.height
      : offset;
    return { ...relation, difference, satisfied: relation.kind === "larger-surface" ? difference > 0 : Math.abs(difference) <= 0.05 };
  });
  const spacing = observations.slice(1).map((current, i) => {
    const previous = observations[i]!;
    return { from: previous.id, to: current.id, measured: separation(previous.box, current.box),
      expected: previous.envelope && current.envelope && separation(previous.envelope, current.envelope) };
  });
  const envelopes = observations.flatMap(r => r.envelope ? [r.envelope] : []);
  const expectedFrame = { x: 0, y: 0, width: frameWidth, height: Math.max(0, ...envelopes.map(b => b.y + b.height)) };
  return { unitInPixels: unit, frameWidth, gridWidth: width, solution, regions: observations, relations, spacing,
    surface: {
      measured: measuredFrame.height > 0 ? measureSpace(measuredFrame, observations.map(r => r.box)) : null,
      expected: expectedFrame.width > 0 && expectedFrame.height > 0 ? measureSpace(expectedFrame, envelopes) : null,
    },
  };
}
