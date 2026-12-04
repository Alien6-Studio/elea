import { DrawingImage } from "../geometry/plates.js";
import { useId } from "react";
import { frame, type Reading, type Specimen as Composition } from "../../hierarchy/specimens.js";

export type Overlay = "composition" | "guides" | "space" | "near" | "wide";
export const percent = (value: number) => `${(value * 100).toFixed(1)}%`;
export const fixed = (value: number | null, digits = 2) => value === null ? "—" : value.toFixed(digits);

function RoomPlan({ width, height, ink }: Readonly<{ width: number; height: number; ink: string }>) {
  const x = 14;
  const middle = height / 2;
  const right = width - x;
  return (
    <g className="vh-mono" fill={ink} fontSize="10">
      <text x={x} y="25">01 · HALL</text>
      <path d={`M${x} 34H${right}V${middle - 9}H${x}Z`} fill="none" stroke={ink} strokeWidth=".8" />
      <path d={`M${x} ${middle + 4}H${right}V${height - 13}H${x}Z`} fill="none" stroke={ink} strokeWidth="1.5" />
      <path d={`M${width / 2} ${middle - 24}v36m-4 -5 4 5 4 -5`} fill="none" stroke={ink} strokeWidth="1.2" />
      <text x={x + 8} y={height - 24}>02 · STUDIO</text>
    </g>
  );
}

export function Specimen({ specimen, reading, overlay, label }: Readonly<{
  specimen: Composition; reading: Reading; overlay: Overlay; label: string;
}>) {
  const clip = useId();
  const { design, palette, title, kicker, image, notes, action, bodyLine, radius, guides } = specimen;
  const radiusIndex = overlay === "near" ? 0 : 1;
  const surroundLabel = overlay === "near" ? "Near" : "Wide";
  const heat = overlay === "near" || overlay === "wide" ? reading.surrounds[radiusIndex] : undefined;
  const folio = design.layout === "folio";
  const description = heat ? `${surroundLabel} surround. The tint encodes increasing local colour difference.`
    : "A 14:00 listening session has moved from the hall to the upstairs studio. The drawing marks the message, room plan and action.";
  return (
    <DrawingImage className="vh-sheet" viewBox={`0 0 ${frame.width} ${frame.height}`} title={`${label}. ${description}`}>
      <defs><clipPath id={clip}><rect width={image.width} height={image.height} rx={radius} /></clipPath></defs>
      <rect width={frame.width} height={frame.height} fill={palette.surface} />
      {heat ? (
        <g aria-hidden="true">
          <rect width={frame.width} height={frame.height} className="gp-body" />
          {heat.cells.map(({ x, y, value }) => <rect key={`${x},${y}`} x={x - reading.cell.width / 2} y={y - reading.cell.height / 2}
            width={reading.cell.width} height={reading.cell.height} className="vh-contrast-cell" opacity={Math.min(1, value / .45)} />)}
          {[title, kicker].map((rect, i) => <rect key={`${rect.x},${rect.y}`} {...rect} fill="none" stroke="currentColor" strokeDasharray={i ? "3 3" : undefined} />)}
        </g>
      ) : (
        <g aria-hidden="true">
          <path d={`M${design.inset} 25H${frame.width - design.inset}`} stroke={palette.muted} strokeWidth=".6" />
          <text x={kicker.x} y={kicker.y + 10} fill={palette.muted} className="vh-mono" fontSize="12">14:00 · LISTENING ROOM</text>
          <g className="vh-type" data-motion={design.motion} style={{ transform: `translate(${title.x}px, ${title.y}px)` }}>
            <text y={design.titleSize * .82} fill={palette.ink} fontSize={design.titleSize}>{folio ? "Room changed" : "Room"}</text>
            {!folio && <text y={design.titleSize * 1.82} fill={palette.ink} fontSize={design.titleSize}>changed</text>}
          </g>
          <g className="vh-image" data-motion={design.motion} style={{ transform: `translate(${image.x}px, ${image.y}px)` }} clipPath={`url(#${clip})`}>
            <rect width={image.width} height={image.height} fill={palette.image} />
            <RoomPlan width={image.width} height={image.height} ink={palette.line} />
          </g>
          <text x={notes.x} y={notes.y + 11} fill={palette.ink} className="vh-caption" fontSize="13">
            <tspan x={notes.x}>Upstairs studio, west stair.</tspan>
            <tspan x={notes.x} dy={bodyLine}>Use the lift beside reception.</tspan>
          </text>
          <rect {...action} rx={radius ? action.height / 2 : 0} fill={palette.action} />
          <text x={action.x + action.width / 2} y={action.y + action.height / 2 + 4} textAnchor="middle"
            fill={palette.onAction} className="vh-mono" fontSize="11">VIEW ROOM</text>
          {overlay === "guides" && (
            <g stroke={palette.line} strokeWidth="1.25" fill="none">
              {guides.x.map(x => <path key={x} d={`M${x} 0v${frame.height}`} />)}
              {guides.y.map(y => <path key={y} d={`M0 ${y}h${frame.width}`} strokeDasharray="3 4" />)}
              {specimen.regions.map(({ rect }) => <rect key={`${rect.x},${rect.y}`} {...rect} stroke={palette.ink} strokeDasharray="2 3" />)}
            </g>
          )}
          {overlay === "space" && reading.space.empty.map((rect) => <rect key={`${rect.x},${rect.y}`} {...rect} fill={palette.line} opacity=".35" />)}
        </g>
      )}
    </DrawingImage>
  );
}
