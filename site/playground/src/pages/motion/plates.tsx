import { cubicBezier, derivatives, profileOf, settlingTime, springAt, springProfile, type Curve } from "@alien6-studio/elea-ui/motion";
import type { ReactNode } from "react";
import { eleaEasings, retarget, stateAt, velocityJump, type Model } from "../../motion/index.js";
import { Drawing, Plate as GeometryPlate, type Status } from "../geometry/plates.js";

export { statuses } from "../geometry/plates.js";

const PLATES = 5;
const Plate = (props: Omit<Parameters<typeof GeometryPlate>[0], "total" | "study" | "basis"> & { basis?: string }) =>
  <GeometryPlate total={PLATES} study="Motion and time" basis="Computed, normalised time" {...props} />;

const unit = (value: number, digits = 2) => value.toFixed(digits).replace("-", "−");
const steps = (count: number) => Array.from({ length: count + 1 }, (_, index) => index / count);

interface Plot { x: (value: number) => number; y: (value: number) => number; left: number; top: number; right: number; bottom: number }
function plot(left: number, top: number, width: number, height: number, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number]): Plot {
  return {
    left, top, right: left + width, bottom: top + height,
    x: value => left + (value - x0) / (x1 - x0) * width,
    y: value => top + height - (value - y0) / (y1 - y0) * height,
  };
}
const d = (points: readonly (readonly [number, number])[]) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;
const line = (frame: Plot, f: (t: number) => number, domain: readonly [number, number], count = 160) =>
  d(steps(count).map(step => { const t = domain[0] + step * (domain[1] - domain[0]); return [frame.x(t), frame.y(f(t))] as const; }));

function Axes({ frame, xTicks, yTicks, xLabel, yLabel, format = unit }: Readonly<{
  frame: Plot; xTicks: readonly number[]; yTicks: readonly number[]; xLabel: string; yLabel: string; format?: (value: number) => string;
}>) {
  return (
    <>
      <path className="gp-dim" d={`M${frame.left} ${frame.bottom}H${frame.right}M${frame.left} ${frame.top}V${frame.bottom}`} />
      {yTicks.map(value => (
        <g key={`y${value}`}>
          <path className="gp-guide" d={`M${frame.left} ${frame.y(value).toFixed(1)}H${frame.right}`} />
          <text className="gp-muted" x={frame.left - 8} y={frame.y(value) + 4} textAnchor="end">{format(value)}</text>
        </g>
      ))}
      {xTicks.map(value => <text key={`x${value}`} className="gp-muted" x={frame.x(value)} y={frame.bottom + 20} textAnchor="middle">{value}</text>)}
      <text className="gp-muted" x={frame.right} y={frame.bottom + 40} textAnchor="end">{xLabel}</text>
      <text className="gp-muted" x={frame.left} y={frame.top - 12}>{yLabel}</text>
    </>
  );
}

interface Entry { id: string; name: string; curve: Curve }
const ENTRIES: readonly Entry[] = [
  { id: "linear", name: "Linear", curve: t => t },
  { id: "standard", name: "ELEA standard", curve: cubicBezier(...eleaEasings.standard) },
  { id: "exit", name: "ELEA exit", curve: cubicBezier(...eleaEasings.exit) },
  { id: "spring", name: "ELEA spring token", curve: cubicBezier(...eleaEasings.spring) },
  { id: "jerk", name: "Minimum jerk", curve: t => 10 * t ** 3 - 15 * t ** 4 + 6 * t ** 5 },
];
const PROFILES = ENTRIES.map(entry => ({ ...entry, profile: profileOf(entry.curve, 400) }));

function Key({ entries }: Readonly<{ entries: readonly { id: string; name: string }[] }>) {
  return (
    <ul className="mot-key" aria-label="Curves">
      {entries.map(({ id, name }) => (
        <li key={id}><svg className="gp gp-swatch" viewBox="0 0 28 8" aria-hidden="true"><path className={`gp-curve mot-curve--${id}`} d="M1 4H27" /></svg>{name}</li>
      ))}
    </ul>
  );
}

function Row({ name, cells }: Readonly<{ name: ReactNode; cells: readonly ReactNode[] }>) {
  return <tr><th scope="row">{name}</th>{cells.map((cell, index) => <td key={index}>{cell}</td>)}</tr>;
}

export function CurvesPlate() {
  const frame = plot(70, 40, 640, 330, [0, 1], [-0.1, 1.2]);
  return (
    <Plate number={1} title="A movement is a position over time" status="geometry" drawing={
      <Drawing width={760} height={440} title="Five curves of position against time"
        description="Linear, the three ELEA easings and a minimum-jerk curve all go from 0 to 1. The spring token passes above 1 before it returns.">
        <Axes frame={frame} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="time, from 0 to 1" yLabel="position, from 0 to 1" />
        {ENTRIES.map(({ id, curve }) => <path key={id} className={`gp-curve mot-curve--${id}`} d={line(frame, curve, [0, 1])} />)}
      </Drawing>
    }>
      <Key entries={ENTRIES} />
      <p>Time and position are both normalised, so the same drawing holds for 100 ms or a second and for 8 px or 800.
        The duration only stretches the horizontal axis.</p>
      <table className="geo-table">
        <caption>Measured on 400 steps</caption>
        <thead><tr><th scope="col">Curve</th><th scope="col">Peak</th><th scope="col">Monotonic</th></tr></thead>
        <tbody>{PROFILES.map(({ id, name, profile }) => (
          <Row key={id} name={name} cells={[unit(profile.peak), profile.monotonic ? "yes" : "no"]} />
        ))}</tbody>
      </table>
    </Plate>
  );
}

export function SpeedPlate() {
  const top = plot(70, 40, 640, 220, [0, 1], [-0.5, 5]);
  const bottom = plot(70, 340, 640, 220, [0, 1], [-60, 60]);
  return (
    <Plate number={2} title="Speed and acceleration" status="geometry" drawing={
      <Drawing width={760} height={620} title="Velocity and acceleration of the five curves"
        description="The ELEA standard curve starts at rest and peaks at about four times the mean speed. The linear curve has the mean speed from the first instant to the last.">
        <Axes frame={top} xTicks={[0, 0.5, 1]} yTicks={[0, 1, 2, 3, 4, 5]} xLabel="time" yLabel="velocity, in mean speeds (1 = distance / duration)" />
        {ENTRIES.map(({ id, curve }) => <path key={id} className={`gp-curve mot-curve--${id}`} d={line(top, t => derivatives(curve, Math.min(0.999, Math.max(0.001, t))).velocity, [0, 1])} />)}
        <Axes frame={bottom} xTicks={[0, 0.5, 1]} yTicks={[-60, -30, 0, 30, 60]} xLabel="time" yLabel="acceleration, in mean speeds per unit of time" />
        {ENTRIES.filter(({ id }) => id !== "linear").map(({ id, curve }) =>
          <path key={id} className={`gp-curve mot-curve--${id}`} d={line(bottom, t => derivatives(curve, Math.min(0.99, Math.max(0.01, t))).acceleration, [0.01, 0.99])} />)}
      </Drawing>
    }>
      <Key entries={ENTRIES} />
      <table className="geo-table">
        <caption>Speeds are in mean speeds</caption>
        <thead><tr><th scope="col">Curve</th><th scope="col">Start</th><th scope="col">Peak</th><th scope="col">End</th><th scope="col">Rests at both ends</th></tr></thead>
        <tbody>{PROFILES.map(({ id, name, profile }) => (
          <Row key={id} name={name} cells={[unit(profile.startVelocity), unit(profile.maxVelocity), unit(profile.endVelocity), profile.restsAtBothEnds ? "yes" : "no"]} />
        ))}</tbody>
      </table>
      <p>A curve that does not rest at an end meets its neighbour with a jump of speed. Whether that jump is seen,
        and at what size, is a question for a perception study, not for this plate.</p>
    </Plate>
  );
}

const STIFFNESS = 144;
const RATIOS = [0.3, 0.6, 1, 1.5] as const;
const paramsOf = (ratio: number, stiffness = STIFFNESS) => ({ stiffness, mass: 1, damping: 2 * ratio * Math.sqrt(stiffness) });

export function SpringPlate() {
  const frame = plot(70, 40, 640, 330, [0, 1.2], [-0.1, 1.5]);
  return (
    <Plate number={3} title="Springs: damping decides" status="geometry" drawing={
      <Drawing width={760} height={440} title="Four damped springs from 0 to 1"
        description="With the same stiffness, a damping ratio of 0.3 overshoots by 37 per cent and rings, 0.6 overshoots by 9.5 per cent, 1 arrives without overshoot and 1.5 creeps in.">
        <Axes frame={frame} xTicks={[0, 0.4, 0.8, 1.2]} yTicks={[0, 0.5, 1, 1.5]} xLabel="time, seconds (stiffness 144, mass 1)" yLabel="position" />
        <path className="gp-guide" d={`M${frame.left} ${frame.y(1.02)}H${frame.right}M${frame.left} ${frame.y(0.98)}H${frame.right}`} />
        {RATIOS.map((ratio, index) => (
          <path key={ratio} className={`gp-curve mot-curve--spring-${"abcd"[index]}`}
            d={line(frame, t => springAt(paramsOf(ratio), 0, 1, t).position, [0, 1.2], 240)} />
        ))}
      </Drawing>
    }>
      <Key entries={RATIOS.map((ratio, index) => ({ id: `spring-${"abcd"[index]}`, name: `ζ = ${ratio}` }))} />
      <table className="geo-table">
        <caption>Settling is to within 2 % of the distance</caption>
        <thead><tr><th scope="col">ζ</th><th scope="col">Overshoot</th><th scope="col">Settled at</th></tr></thead>
        <tbody>{RATIOS.map(ratio => {
          const settled = settlingTime(paramsOf(ratio), 0.02);
          return <Row key={ratio} name={ratio} cells={[`${unit(springProfile(paramsOf(ratio)).overshoot * 100, 1)} %`, settled === null ? "not within the horizon" : `${Math.round(settled * 1000)} ms`]} />;
        })}</tbody>
      </table>
      <p>The overshoot and the damping ratio are exact for a spring at rest. The settling time depends on the tolerance
        chosen, so no single figure can be called the duration of a spring.</p>
    </Plate>
  );
}

const CURVE: Model = { kind: "curve", bezier: eleaEasings.standard, duration: 0.5 };
const SPRING: Model = { kind: "spring", stiffness: 36, dampingRatio: 0.6 };
const INTERRUPTION = 0.2;

export function InterruptionPlate() {
  const run = (model: Model) => {
    const out = retarget(model, retarget(model, [], 0, 1), INTERRUPTION, 0);
    return { out, at: (t: number) => stateAt(model, out, t), jump: velocityJump(model, out) ?? 0 };
  };
  const curve = run(CURVE);
  const spring = run(SPRING);
  const top = plot(70, 40, 640, 210, [0, 1.2], [-0.1, 1.1]);
  const bottom = plot(70, 330, 640, 210, [0, 1.2], [-8, 9]);
  const marker = (frame: Plot) => <path className="gp-ring" d={`M${frame.x(INTERRUPTION)} ${frame.top}V${frame.bottom}`} />;
  return (
    <Plate number={4} title="Changing the destination in flight" status="geometry" drawing={
      <Drawing width={760} height={620} title="A movement reversed at 0.2 seconds, as a curve and as a spring"
        description="Both start toward 1 and are sent back toward 0 at 0.2 seconds. The curve restarts from its initial slope and its velocity jumps. The spring keeps its velocity and turns smoothly.">
        <Axes frame={top} xTicks={[0, 0.4, 0.8, 1.2]} yTicks={[0, 0.5, 1]} xLabel="time, seconds" yLabel="position" />
        {marker(top)}
        <path className="gp-curve mot-curve--standard" d={line(top, t => curve.at(t).position, [0, 1.2], 240)} />
        <path className="gp-curve mot-curve--spring-b" d={line(top, t => spring.at(t).position, [0, 1.2], 240)} />
        <Axes frame={bottom} xTicks={[0, 0.4, 0.8, 1.2]} yTicks={[-8, -4, 0, 4, 8]} xLabel="time, seconds" yLabel="velocity, distances per second" />
        {marker(bottom)}
        <path className="gp-curve mot-curve--standard" d={line(bottom, t => curve.at(t).velocity, [0, 1.2], 240)} />
        <path className="gp-curve mot-curve--spring-b" d={line(bottom, t => spring.at(t).velocity, [0, 1.2], 240)} />
      </Drawing>
    }>
      <Key entries={[{ id: "standard", name: "ELEA standard, 0.5 s, restarted" }, { id: "spring-b", name: "Spring, k = 36, ζ = 0.6, retargeted" }]} />
      <p>At the vertical line the destination goes back to 0. A spring is called again with its current position and
        velocity, so both stay continuous. A curve has no memory of the speed and starts again from its own initial slope.</p>
      <table className="geo-table">
        <caption>Change of velocity at the interruption</caption>
        <thead><tr><th scope="col">Model</th><th scope="col">Jump</th></tr></thead>
        <tbody>
          <Row name="Curve" cells={[`${unit(curve.jump)} distances per second`]} />
          <Row name="Spring" cells={[`${unit(spring.jump)} distances per second`]} />
        </tbody>
      </table>
    </Plate>
  );
}

const FRAMES = 12;
export function ChronophotographPlate() {
  const rows = ENTRIES.filter(({ id }) => id !== "jerk");
  const frame = plot(150, 30, 560, 220, [0, 1], [0, 1]);
  return (
    <Plate number={5} title="Equal intervals of time, unequal steps" status="perception" drawing={
      <Drawing width={760} height={290} title="Position at twelve equal intervals of time for four curves"
        description="Each row is one curve photographed twelve times at equal time steps. The ELEA standard curve covers most of the distance in the first frames; the exit curve crowds its frames at the start.">
        {rows.map(({ id, name, curve }, index) => {
          const y = 40 + index * 62;
          return (
            <g key={id}>
              <text x={frame.left - 14} y={y + 4} textAnchor="end">{name}</text>
              <path className="gp-guide" d={`M${frame.x(0)} ${y}H${frame.x(1)}`} />
              {steps(FRAMES).map(step => (
                <circle key={step} className={`mot-frame mot-curve--${id}`} cx={frame.x(Math.min(Math.max(curve(step), -0.2), 1.2) )} cy={y} r="5" />
              ))}
            </g>
          );
        })}
      </Drawing>
    }>
      <p>Each dot is the position after one twelfth more of the time. Close dots read as slow, wide gaps as fast.
        That the eye reads a gap as speed is the premise of every chronophotograph; how well it reads the
        <em> differences</em> between these rows at 60 frames per second is a hypothesis that has to be tested.</p>
      <p>The ELEA theme sets its three durations at 100, 150 and 250 ms and its easings at the curves above.
        Those are design decisions of this theme, not derived values.</p>
    </Plate>
  );
}

export type { Status };
