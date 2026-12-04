import { DrawingImage } from "../pages/geometry/plates.js";
import { plates, variant, type Plate, type Setting } from "./briefs.js";
import { wrap } from "./corpus.js";
import { assess, select, solve, type Anchor, type Region } from "./planner.js";

const labels: Record<string, string> = { first: "Chart A", second: "Chart B" };
const label = (id: string) => labels[id] ?? id.charAt(0).toUpperCase() + id.slice(1);
const px = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 1 }) + " px";

export function LayoutFigure({ title, layout, regions: input, names }: Readonly<{ title: string; layout: Anchor; regions: Region[]; names?: ReadonlyMap<string, string> }>) {
  const name = (id: string) => names?.get(id) || label(id);
  const regions = input.map(r => ({ ...r, box: layout.boxes[r.id]! }));
  const height = Math.max(...regions.map(({ box }) => box.y + box.height));
  const rows = new Map<number, string[]>();
  for (const { id, box } of regions) {
    const row = rows.get(box.y) ?? [];
    row.push(name(id));
    rows.set(box.y, row);
  }
  const deficits = regions.filter(({ minWidth, box }) => minWidth - box.width > 1e-8);
  return (
    <figure className="arch-diagram">
      <figcaption>{title} <span>{px(height)} tall</span></figcaption>
      <DrawingImage viewBox={`0 0 ${layout.width} ${Math.max(1, height)}`}
        title={title + ". " + [...rows.values()].map((row, i) => "Row " + (i + 1) + ", " + row.join(" and ")).join(". ")}>
        {regions.map(({ id, box, minWidth }) => <g key={id} data-role={id} data-conflict={box.width + 1e-8 < minWidth || undefined}>
          <rect x={box.x + .5} y={box.y + .5} width={Math.max(0, box.width - 1)} height={Math.max(0, box.height - 1)} />
          <text x={box.x + box.width / 2} y={box.y + box.height / 2} dominantBaseline="central" textAnchor="middle"
            fontSize={Math.min(22, layout.width / 23, box.height * .65)}>{name(id)}</text>
        </g>)}
      </DrawingImage>
      {deficits.map(({ id, minWidth, box }) => <p key={id}>{name(id)} needs {px(minWidth)}. Its slot is {px(box.width)}.</p>)}
    </figure>
  );
}

export function LayoutComparison({ plate, width = plates[plate].width, setting = plates[plate].setting }: Readonly<{
  plate: Plate; width?: number; setting?: Setting;
}>) {
  const { family } = plates[plate];
  const brief = variant(family, setting);
  const stack = family.plans[0]!;
  let first = wrap(brief, width), second: Anchor;
  let left = "Wrap in reading order", right: string;
  if (plate === "hours") {
    const choice = select(solve(brief, family.plans, width).frontier);
    second = choice ?? assess(brief, stack, width);
    right = choice?.plan.name === "Equal columns" ? "Equal columns" : "Equal columns require stacking";
  } else if (plate === "form") {
    first = assess(brief, family.plans[1]!, width);
    second = assess(brief, stack, width);
    left = "City beside postcode";
    right = "Stack the fields";
  } else {
    second = assess(brief, family.plans[2]!, width);
    right = "Pair the charts";
  }
  return <div className="arch-comparison">
    <LayoutFigure title={left} layout={first} regions={brief.regions} />
    <LayoutFigure title={right} layout={second} regions={brief.regions} />
  </div>;
}
