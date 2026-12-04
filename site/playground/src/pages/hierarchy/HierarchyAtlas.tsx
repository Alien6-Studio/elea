import { colourDifference, contrast } from "../../hierarchy/analysis.js";
import { centreContrast, contrastSweep, equalGapY, gapCases, resolutionComparison, square, squareField } from "../../hierarchy/constructions.js";
import { Drawing, DrawingRegion, Plate } from "../geometry/plates.js";
import { fixed, percent } from "./Specimen.js";

const signed = (value: number) => value > 0 ? "+" + value.toFixed(3) : value.toFixed(3).replace("-", "−");
const shared = { study: "Visual Hierarchy", status: "geometry", total: 4 } as const;

export function GapDrawing() {
  return (
    <Drawing width={720} height={297} title="Same area, two attachment gaps"
      description="Two 180 by 120 fields. The first places the change note 5 units below the title and 40 before the action. The second has gaps of 41 and 4 units. Both occupy 27.3 per cent.">
      {gapCases.map(({ field, title, message, action, before, after, space }, index) => (
        <g key={before} transform={`translate(${36 + index * 342} 42)`}>
          <text y="-15">{index ? "B · NOTE BY THE ACTION" : "A · NOTE BY THE TITLE"}</text>
          <g transform="scale(1.7)">
            <rect {...field} className="vh-outline" />
            <path d="M18 0v120" className="gp-guide" />
            {[title, message, action].map((rect, i) => <rect key={rect.y} {...rect} className={i === 1 ? "vh-role-mark" : "vh-outline"} />)}
            <g className="vh-gap-text">
              <text x="23" y={title.y + 10}>14:00 · LISTENING ROOM</text>
              <text x="23" y={message.y + 12}>ROOM CHANGED</text>
              <text x="23" y={action.y + 12}>VIEW ROOM</text>
            </g>
            {[{ top: title.y + title.height, bottom: message.y, value: before },
              { top: message.y + message.height, bottom: action.y, value: after }].map(({ top, bottom, value }) =>
              <g key={top}>
                <path d={`M149 ${top}h9m-4 0v${bottom - top}m-5 0h9`} className="gp-dim" />
                <text x="161" y={(top + bottom) / 2 + 2.5} className="gp-muted">{value}</text>
              </g>,
            )}
          </g>
          <text y="230" className="gp-muted">{percent(space.occupiedFraction)} occupied · 180 × 120 units</text>
        </g>
      ))}
    </Drawing>
  );
}

export function GapStudyFigure() {
  return <figure className="geo-page vh-inline-figure">
    <DrawingRegion label="Measured gaps"><GapDrawing /></DrawingRegion>
    <figcaption>One note moves. Both fields occupy 27.3% of the frame. The shorter gap moves from the title to the action.</figcaption>
  </figure>;
}

function GapPlate() {
  return <Plate {...shared} number={1} title="The same area, a different neighbour" basis="180 × 120 units" wide drawing={<GapDrawing />}>
    <p>Keep the frame, the three boxes and their widths. Move the note down 36 units. The note’s closest box changes even though the total occupied area stays at 5,904 square units.</p>
    <table className="geo-table">
      <caption>Gaps and area in the same frame</caption>
      <thead><tr><th scope="col">Setting</th><th scope="col">Title → note</th><th scope="col">Note → action</th><th scope="col">Occupied</th></tr></thead>
      <tbody>{gapCases.map(({ before, after, space }, index) => <tr key={before}>
        <th scope="row">{index ? "B" : "A"}</th><td>{before}</td><td>{after}</td><td>{percent(space.occupiedFraction)}</td>
      </tr>)}</tbody>
    </table>
    <p className="geo-note">The gaps are equal at y = {equalGapY}. A border or the wording can still change which elements a reader groups.</p>
  </Plate>;
}

function ColourPlate() {
  const first = "#ff0000";
  const second = "#009400";
  const ratio = contrast(first, second);
  const delta = colourDifference(first, second);
  return <Plate {...shared} number={2} title="One pair, two contrasts" basis="Opaque sRGB" drawing={
    <Drawing width={670} height={252} title="Red and green with nearly equal relative luminance"
      description={`The contrast ratio is ${fixed(ratio, 3)} and the Oklab distance is ${fixed(delta, 3)}.`}>
      <path d="M66 50h537" className="gp-rule" />
      <rect x="66" y="71" width="247" height="90" fill={first} />
      <rect x="356" y="71" width="247" height="90" fill={second} />
      <text x="66" y="184">{first}</text><text x="356" y="184">{second}</text>
      <text x="66" y="221" className="gp-muted">Luminance ratio {fixed(ratio, 3)}:1</text>
      <text x="356" y="221" className="gp-muted">ΔEOK {fixed(delta, 3)}</text>
    </Drawing>
  }>
    <p>The relative luminances are close. The distance in Oklab makes the difference between the two colours explicit.</p>
    <p className="geo-note">This pair illustrates how the two measures respond. Use the actual composited colours for a text contrast check.</p>
  </Plate>;
}

function SquarePlate() {
  return <Plate {...shared} number={3} title="When the surround crosses an edge" basis="7 × 7 sample centres" wide drawing={
    <Drawing width={720} height={342} title="A three-by-three square in a seven-by-seven field"
      description="A one-cell radius contains only the foreground. With radius three the other 48 centres contain eight foreground and forty background cells. The centre contrast rises from 0 to five sixths of the swatch distance.">
      {[1, 3].map((radius, index) => (
        <g key={radius} transform={`translate(${77 + index * 345} 47)`}>
          <text y="-18">Radius {radius} · {index ? 48 : 8} neighbours</text>
          <g transform="scale(33)">
            <rect {...squareField} className="vh-outline" />
            <rect x={3 - radius} y={3 - radius} width={2 * radius + 1} height={2 * radius + 1} className="vh-sampled-window" />
            <rect {...square} className="vh-role-mark" />
            {Array.from({ length: 6 }, (_, i) => i + 1).map(i => <path key={i} d={`M${i} 0v7M0 ${i}h7`} className="gp-guide" />)}
            <rect x={3 - radius} y={3 - radius} width={2 * radius + 1} height={2 * radius + 1} className="vh-surround" />
            <path d="M3.3 3.5h.4m-.2 -.2v.4" className="gp-edge" />
          </g>
          <text y="260" className="gp-muted">Centre contrast · {fixed(centreContrast[index]!, 3)} ΔEOK</text>
        </g>
      ))}
    </Drawing>
  }>
    <p>The dashed square marks the sample window. At radius one every neighbour has the centre's colour. At radius three, 40 of the 48 neighbours belong to the background.</p>
    <p>If <em>f</em> is the fraction of foreground neighbours and <em>d</em> the distance between the swatches, the centre reading is <code>(1 − f)d</code>. Here it rises from zero to <code>5d/6</code>.</p>
  </Plate>;
}

function SweepPlate() {
  const [ledger, folio] = contrastSweep();
  const series = [{ name: "Ledger", values: ledger! }, { name: "Folio", values: folio! }];
  const [coarse, fine] = resolutionComparison()[1]!;
  const left = 82;
  const right = 635;
  const x = (radius: number) => left + (radius - 1) * (right - left) / 7;
  const y = (difference: number) => 158 - difference * 350;
  return <Plate {...shared} number={4} title="Where the order changes" basis="32 × 24 cells · radii 1–8" wide drawing={
    <Drawing width={720} height={344} title="Signed title minus field label contrast across eight radii"
      description="The folio changes sign between radii two and three. The ledger changes sign later, between radii five and six.">
      <text x={left} y="24">Title − field label · ΔEOK</text>
      {[-.3, -.15, 0, .15, .3].map(value => <g key={value}>
        <path d={`M${left} ${y(value)}H${right}`} className={value ? "gp-guide" : "gp-edge"} />
        <text x={left - 10} y={y(value) + 4} textAnchor="end" className="gp-muted">{value.toFixed(2)}</text>
      </g>)}
      {series[0]!.values.map(({ radius }) => <text key={radius} x={x(radius)} y="288" textAnchor="middle" className="gp-muted">{radius}</text>)}
      {series.map(({ name, values }) => <g key={name} className={name === "Folio" ? "vh-series-folio" : undefined}>
        <path d={values.map(({ radius, difference }, j) => `${j ? "L" : "M"}${x(radius)} ${y(difference)}`).join("")} className="gp-curve" />
        {values.map(({ radius, difference }) => <circle key={radius} cx={x(radius)} cy={y(difference)} r="3" className="gp-mark" />)}
        <text x={right + 12} y={y(values.at(-1)!.difference) + 4}>{name}</text>
      </g>)}
      <text x={left} y="323" className="gp-muted">Surround radius, in cells</text>
    </Drawing>
  }>
    <p>Hold each specimen fixed and sweep the same window. In the folio the estimated order changes between radii two and three. In the ledger it changes between five and six. A single chosen radius would miss one or both reversals.</p>
    <table className="geo-table">
      <caption>Signed gap at the laboratory's two radii</caption>
      <thead><tr><th scope="col">Setting</th><th scope="col">Radius 1</th><th scope="col">Radius 3</th></tr></thead>
      <tbody>{series.map(({ name, values }) => <tr key={name}>
        <th scope="row">{name}</th><td>{signed(values[0]!.difference)}</td><td>{signed(values[2]!.difference)}</td>
      </tr>)}</tbody>
    </table>
    <p className="geo-note">At the same 30-unit reach, a finer sample grid moves the folio’s difference from {signed(coarse![0]!)} to {signed(fine![0]!)}. Its sign is sensitive to the sampling grid at that reach.</p>
  </Plate>;
}

export function HierarchyAtlas() {
  return <div className="geo-atlas vh-atlas"><GapPlate /><ColourPlate /><SquarePlate /><SweepPlate /></div>;
}
