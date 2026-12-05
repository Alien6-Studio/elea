/** The shape `series()` from the tokens package returns; colours are any CSS colour string. */
export interface SeriesCopyStyle {
  ground: string;
  blocks: readonly string[];
  registration: { x: number; y: number };
}

/** Custom properties for one cell of `[data-elea-series]`. `alternate` is what the cell shows in `data-elea-state="alternate"`. */
export function copyStyle(copy: SeriesCopyStyle, alternate?: SeriesCopyStyle): Record<string, string> {
  const number = (n: number) => String(Math.round(n * 1e5) / 1e5);
  for (const c of alternate ? [copy, alternate] : [copy])
    if (!c.blocks.length || !Number.isFinite(c.registration.x) || !Number.isFinite(c.registration.y))
      throw new RangeError("A copy needs a block colour and a finite registration");
  const style: Record<string, string> = {
    "--elea-copy-ground": copy.ground,
    "--elea-copy-block": copy.blocks[0]!,
    "--elea-copy-x": number(copy.registration.x),
    "--elea-copy-y": number(copy.registration.y),
  };
  if (alternate) {
    style["--elea-copy-alt-ground"] = alternate.ground;
    style["--elea-copy-alt-block"] = alternate.blocks[0]!;
    style["--elea-copy-alt-x"] = number(alternate.registration.x);
    style["--elea-copy-alt-y"] = number(alternate.registration.y);
  }
  return style;
}

/** Flips a cell between its two states without touching layout. Returns the new state and keeps `aria-pressed` in step. */
export function toggleCopy(cell: HTMLElement): boolean {
  const alternate = cell.dataset.eleaState !== "alternate";
  if (alternate) cell.dataset.eleaState = "alternate";
  else delete cell.dataset.eleaState;
  cell.setAttribute("aria-pressed", String(alternate));
  return alternate;
}
