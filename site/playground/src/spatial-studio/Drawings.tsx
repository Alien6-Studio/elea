import { DrawingImage } from "../pages/geometry/plates.js";
import { useId } from "react";
import { superellipseCorner } from "../geometry/corner.js";

const fmt = (v: number) => v.toFixed(2);
const levels = Array.from({ length: 23 }, (_, i) => i);

function shore(x: number, level: number, south: boolean) {
  const centre = 147 + 52 * Math.sin(x / 133 + 0.3) - 25 * Math.cos(x / 72) + 10 * Math.sin(x / 28);
  const relief = 1 + 0.26 * Math.sin(x / 85 + level * 0.09) + 0.13 * Math.cos(x / 31 - level * 0.15);
  return centre + (south ? 1 : -1) * (22 + 15 * (1 + Math.cos(x / 95)) + level * 8 * relief);
}
function coast(level: number, south: boolean) {
  return Array.from({ length: 103 }, (_, i) => {
    const x = i * 8 - 8;
    return (i ? "L" : "M") + x + " " + fmt(shore(x, level, south));
  }).join(" ");
}

export function Estuary({ detailed = false }: Readonly<{ detailed?: boolean }>) {
  const id = useId();
  return (
    <DrawingImage
      className="ss-art ss-estuary"
      viewBox="0 0 800 320"
      title="Synthetic estuary chart with two banks, sounding contours and a marked transect"
    >
      <defs>
        <pattern id={id} width="80" height="80" patternUnits="userSpaceOnUse">
          <path d="M80 0H0V80" fill="none" stroke="#755943" strokeOpacity=".22" />
        </pattern>
      </defs>
      <rect width="800" height="320" fill="#e9ddbd" />
      {[false, true].map((s) => (
        <g key={String(s)}>
          <path d={coast(0, s) + (s ? "V340H-8Z" : "V-20H-8Z")} fill={s ? "#fa8155" : "#df592f"} />
          {levels.map((i) => (
            <path
              key={i}
              d={coast(i, s)}
              stroke={i % 5 === 0 ? "#58382c" : "#8e412a"}
              strokeWidth={i % 5 === 0 ? 1.65 : 0.85}
              fill="none"
            />
          ))}
        </g>
      ))}
      <rect width="800" height="320" fill={`url(#${id})`} />
      <g fill="#382e25" fontFamily="monospace" fontSize="12">
        <path d="M235 50L405 258" stroke="#382e25" strokeWidth="2" strokeDasharray="5 3" fill="none" />
        <circle cx="235" cy="50" r="4" />
        <circle cx="405" cy="258" r="4" />
        <text x="217" y="46">
          A
        </text>
        <text x="409" y="273">
          A′
        </text>
        <text x="495" y="145" transform="rotate(-13 495 145)" letterSpacing="3">
          SOUTH REACH
        </text>
        <path d="M28 282v7h80v-7m-40 7v-5" fill="none" stroke="currentColor" />
        <text x="27" y="306">
          0
        </text>
        <text x="84" y="306">
          80 m
        </text>
        <path d="M748 56V24l-5 12 5-4 5 4Z" fill="#382e25" />
        <text x="744" y="19">
          N
        </text>
        {detailed &&
          [0, 1, 2, 3, 4].map((i) => (
            <g key={i} transform={`translate(${70 + i * 145} ${shore(70 + i * 145, 0, false) + 17})`}>
              <circle r="2" />
              <text x="6" y="4">
                {(1.6 + i * 0.4).toFixed(1)}
              </text>
            </g>
          ))}
      </g>
    </DrawingImage>
  );
}

export function SectionDrawing({ detailed }: Readonly<{ detailed: boolean }>) {
  const id = useId();
  return (
    <DrawingImage
      className="ss-art ss-section"
      viewBox="0 0 560 262"
      title="Section A to A prime through a roof, stepped quay, piles and tidal water"
    >
      <defs>
        <pattern id={id} width="7" height="7" patternUnits="userSpaceOnUse">
          <path d="M-2 2L2-2M0 7l7-7m-2 9 4-4" stroke="#b3c9ce" strokeWidth=".8" />
        </pattern>
      </defs>
      <rect width="560" height="262" fill="#243e4d" />
      <g fill="none" stroke="#8ba2aa" strokeWidth=".65">
        {[28, 82, 136, 190, 244, 298, 352, 406, 460, 514].map((x) => (
          <path key={x} d={`M${x} 23v214`} />
        ))}
        {[59, 115, 171, 227].map((y) => (
          <path key={y} d={`M19 ${y}h522`} />
        ))}
      </g>
      <g stroke="#f1ecda" strokeWidth="2" fill={`url(#${id})`}>
        <path d="M22 142h210v11h26v11h26v11h26v17H22Z" />
        <path d="M72 138V78h6v60zm83 0V61h6v77zm77 0V45h6v93z" />
        <path d="M53 80l204-43 1 7L55 87z" />
        {[42, 108, 177, 239, 283].map((x, i) => (
          <path key={x} d={`M${x} 193h7v${39 - i * 2}l-3.5 8-3.5-8Z`} />
        ))}
      </g>
      <path d="M310 173q15-4 32 0t33 0t33 0t33 0t33 0t33 0t33 0v42q-100-13-230 1Z" fill="#598697" />
      <path d="M15 171h530" stroke="#ffcd75" strokeWidth="1.6" strokeDasharray="8 3" />
      <g fill="#ffdb9a" fontFamily="monospace" fontSize="12">
        <text x="389" y="163">
          +0.00 DATUM
        </text>
        <text x="19" y="19">
          A — A′
        </text>
      </g>
      <g stroke="#ede9d8" fill="none">
        <path d="M73 105V32m163 8V13M70 31l168-17m-167 21 5-8m157-10 5-8" />
        <path d="M18 248h81m-81-4v8m40-6v4m41-6v8" />
      </g>
      {detailed && (
        <g fill="#f1ecda" fontFamily="monospace" fontSize="10">
          <text x="325" y="203">
            SILT BED
          </text>
          <path d="M298 222l24-17h50" fill="none" stroke="#e9e9d8" />
          <text x="304" y="75">
            ROOF EDGE +3.20
          </text>
          <path d="M255 41l42 32" stroke="#e9e9d8" />
        </g>
      )}
    </DrawingImage>
  );
}

// Four reflected R01 corner arcs form a printing plate. Each pass recedes towards the registration pin.
const quarter = superellipseCorner(1.6, 1, 1, 30).map(([x, y]) => [1 - x, 1 - y] as const);
function ring(k: number, reverse: boolean) {
  const r = 126 - k * 5.2;
  const angle = (reverse ? -0.45 : 0.31) + k * (reverse ? 0.032 : -0.022);
  const points = [0, 1, 2, 3].flatMap((q) =>
    quarter.map(([a, b]) => {
      const x = [a, b, -a, -b][q]! * r,
        y = [b, -a, -b, a][q]! * r * 0.79;
      return (
        fmt(146 + (reverse ? -1 : 1) * k * 1.45 + x * Math.cos(angle) - y * Math.sin(angle)) +
        "," +
        fmt(145 + y * Math.cos(angle) + x * Math.sin(angle))
      );
    }),
  );
  return "M" + points.join("L") + "Z";
}
const pulls = [false, true].map((reverse) => Array.from({ length: 21 }, (_, i) => ring(i, reverse)));
export function Impression({ reverse }: Readonly<{ reverse: boolean }>) {
  return (
    <DrawingImage
      className="ss-art ss-pull"
      viewBox="0 0 292 290"
      title={reverse ? "Counter-impression in plum on lilac paper" : "First impression in green on citron paper"}
    >
      <rect width="292" height="290" fill={reverse ? "#d9bddf" : "#e4e6a3"} />
      {pulls[Number(reverse)]!.map((d, i) => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke={reverse ? "#63385e" : "#315c41"}
          strokeWidth={i % 4 === 0 ? 3.9 : 1.8}
        />
      ))}
      <path d="M10 15h10m-5-5v10m257 255h10m-5-5v10" stroke={reverse ? "#63385e" : "#315c41"} />
    </DrawingImage>
  );
}

export const readings = [
  1.32, 1.38, 1.42, 1.54, 1.6, 1.71, 1.85, 1.9, 2.1, 2.19, 2.25, 2.3, 2.47, 2.56, 2.6, 2.76, 2.84,
];
export function Trace({ detailed }: Readonly<{ detailed: boolean }>) {
  const y = (v: number) => 126 - (v - 1) * 49;
  const line = readings.map((v, i) => `${i === 0 ? "M" : "L"}${24 + i * 24} ${y(v)}`).join(" ");
  return (
    <DrawingImage
      className="ss-art ss-trace"
      viewBox="0 0 434 156"
      title="Synthetic rising tide, from 1.32 to 2.84 metres in six hours"
    >
      <g stroke="currentColor" opacity=".22">
        {[1, 2, 3].map((v) => (
          <path key={v} d={`M24 ${y(v)}h384`} />
        ))}
        {[0, 4, 8, 12, 16].map((i) => (
          <path key={i} d={`M${24 + i * 24} 12v115`} />
        ))}
      </g>
      <path d={line + "V126H24Z"} fill="currentColor" opacity=".1" />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="3" />
      {(detailed ? [0, 2, 4, 6, 8, 10, 12, 14, 16] : [0, 16]).map((i) => (
        <circle key={i} cx={24 + i * 24} cy={y(readings[i]!)} r="3.5" fill="currentColor" />
      ))}
      <g fontSize="12" fontFamily="monospace" fill="currentColor">
        {[1, 2, 3].map((v) => (
          <text key={v} x="2" y={y(v) + 4}>
            {v}
          </text>
        ))}
        <text x="24" y="148">
          06:00
        </text>
        <text x="192" y="148">
          09:00
        </text>
        <text x="371" y="148">
          12:00
        </text>
        <text x="387" y="25">
          2.84
        </text>
      </g>
    </DrawingImage>
  );
}
