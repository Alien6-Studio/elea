// Adapt the published column utilities to the width of their own grid.
// The public names and declarations come from the same sheet as the viewport ruling.
export function spatialLayout(css, bare = false) {
  const placements = [...css.matchAll(/(\.elea-(?:col|start)-(?:(md|lg)-)?\d+) \{ ([^}]+) \}/g)];
  const names = name => bare ? [name, name.replace(".elea-", ".")] : [name];
  const grid = bare ? ":is(.grid, .elea-grid)" : ".elea-grid";
  const prose = bare ? ":is(.grid__prose, .elea-grid__prose)" : ".elea-grid__prose";
  const plate = bare ? ".grid__plate, .elea-grid__plate" : ".elea-grid__plate";
  const placement = placements.flatMap(([, name]) => names(name)).join(", ");
  function utilities(tier) {
    return placements.filter(([, , level]) => level === tier).map(([, name, , rule]) =>
      names(name).map(selector => "& > " + selector).join(", ") + " { " + rule + " }").join("\n");
  }
  // Auto-repeat measures the grid itself. Each term supplies a track's width net of
  // gutters until round() switches that tier off at its inclusive local breakpoint.
  return `
@supports (width: round(down, 100%, 1rem)) {
  @scope ([data-elea-layout="spatial"]) to ([data-elea-layout="classic"] > *) {
    :is(:scope${grid}, ${grid}):not([data-elea-layout="classic"], [data-elea-spatial-grid]) {
      grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--elea-spatial-min, 16rem)), 1fr));
      & > * { grid-column: auto; }
      &:has(> :is(${placement})) {
        container: elea-ruling / inline-size;
        --_elea-gutter: min(var(--elea-layout-gutter), 8%);
        column-gap: var(--_elea-gutter);
        --_elea-four: min((100% - 3 * var(--_elea-gutter)) / 4, 48rem - round(down, 100%, 48rem));
        --_elea-eight: min((100% - 7 * var(--_elea-gutter)) / 8, 72rem - round(down, 100%, 72rem));
        --_elea-twelve: calc((100% - 11 * var(--_elea-gutter)) / 12);
        grid-template-columns: repeat(auto-fill, minmax(max(1px, var(--_elea-four), var(--_elea-eight), var(--_elea-twelve)), 1fr));
        & > * { grid-column: 1 / -1; }
        ${utilities(undefined)}
        @container elea-ruling (min-width: 48rem) { ${utilities("md")} }
        @container elea-ruling (min-width: 72rem) { ${utilities("lg")} }
      }
    }
    @container elea-ruling (inline-size < 72rem) {
      ${prose} > :where(:not(${plate})) { max-inline-size: none; }
    }
    @container elea-ruling (inline-size >= 72rem) {
      ${prose} > :where(:not(${plate})) { max-inline-size: calc((100% + var(--elea-layout-gutter)) * 8 / 10 - var(--elea-layout-gutter)); }
    }
  }
}`;
}
