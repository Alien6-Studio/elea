import { Alert, Button, Select, Slider, Toggle } from "@alien6-studio/elea-ui";
import { cubicBezier, profileOf, settlingTime, springProfile } from "@alien6-studio/elea-ui/motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { eleaEasings, retarget, springOf, stateAt, velocityJump, type Bezier, type Model, type Segment } from "../../motion/index.js";

const WINDOW = 3;
const SPEEDS = [{ value: "1", label: "Real time" }, { value: "0.25", label: "Quarter speed" }, { value: "0.1", label: "One tenth speed" }];
const PRESETS = [
  { value: "standard", label: "ELEA standard" }, { value: "exit", label: "ELEA exit" }, { value: "spring", label: "ELEA spring token" },
  { value: "linear", label: "Linear" },
];
const BEZIERS: Record<string, Bezier> = { ...eleaEasings, linear: [0, 0, 1, 1] };
const track = (value: number) => `${value.toFixed(3)}`.replace("-", "−");
const fixed = (value: number, digits = 2) => value.toFixed(digits).replace("-", "−");

interface Trace { model: Model; segments: readonly Segment[] }

function Chart({ traces, clock, pick, range, label, ticks }: Readonly<{
  traces: readonly Trace[]; clock: number; pick: "position" | "velocity"; range: readonly [number, number]; label: string; ticks: readonly number[];
}>) {
  const [left, top, width, height] = [56, 14, 560, 120];
  const x = (t: number) => left + t / WINDOW * width;
  const y = (v: number) => top + height - (Math.max(range[0], Math.min(range[1], v)) - range[0]) / (range[1] - range[0]) * height;
  const upTo = Math.min(clock, WINDOW);
  return (
    <svg className="gp mot-chart" viewBox="0 0 640 170" role="img" aria-label={label}>
      <path className="gp-dim" d={`M${left} ${top + height}H${left + width}M${left} ${top}V${top + height}`} />
      {ticks.map(value => (
        <g key={value}>
          <path className="gp-guide" d={`M${left} ${y(value)}H${left + width}`} />
          <text className="gp-muted" x={left - 8} y={y(value) + 4} textAnchor="end">{value}</text>
        </g>
      ))}
      {[0, 1, 2, 3].map(t => <text key={t} className="gp-muted" x={x(t)} y={top + height + 20} textAnchor="middle">{t} s</text>)}
      {traces.map(({ model, segments }, index) => {
        const count = Math.max(2, Math.round(upTo * 80));
        const points = Array.from({ length: count + 1 }, (_, step) => {
          const t = upTo * step / count;
          return `${x(t).toFixed(1)} ${y(stateAt(model, segments, t)[pick]).toFixed(1)}`;
        });
        return segments.length ? <path key={index} className={`gp-curve mot-curve--${index ? "spring-b" : "standard"}`} d={`M${points.join("L")}`} /> : null;
      })}
      <path className="gp-ring" d={`M${x(upTo)} ${top}V${top + height}`} />
    </svg>
  );
}

function Rail({ models, segments, clock }: Readonly<{ models: readonly Model[]; segments: readonly (readonly Segment[])[]; clock: number }>) {
  return (
    <svg className="gp mot-rail" viewBox="0 0 640 110" role="img" aria-label="The two things on their rails, curve above and spring below">
      {models.map((model, index) => {
        const y = 30 + index * 44;
        const at = stateAt(model, segments[index] ?? [], clock).position;
        return (
          <g key={model.kind}>
            <path className="gp-guide" d={`M56 ${y}H616`} />
            <path className="gp-dim" d={`M56 ${y - 8}V${y + 8}M616 ${y - 8}V${y + 8}`} />
            <circle className={`mot-dot mot-dot--${model.kind}`} cx={56 + Math.max(-0.1, Math.min(1.3, at)) * 560} cy={y} r="9" />
            <text className="gp-muted" x="56" y={y - 14}>{model.kind === "curve" ? "Curve" : "Spring"}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Lab() {
  const [preset, setPreset] = useState("standard");
  const [bezier, setBezier] = useState<Bezier>(eleaEasings.standard);
  const [duration, setDuration] = useState(500);
  const [stiffness, setStiffness] = useState(144);
  const [ratio, setRatio] = useState(0.6);
  const [speed, setSpeed] = useState("0.25");
  const [playing, setPlaying] = useState(false);
  const [clock, setClock] = useState(0);
  const [moves, setMoves] = useState<readonly number[]>([]);
  const reduced = useMemo(() => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  const models = useMemo<readonly [Model, Model]>(() => [
    { kind: "curve", bezier, duration: duration / 1000 },
    { kind: "spring", stiffness, dampingRatio: ratio },
  ], [bezier, duration, stiffness, ratio]);
  // The destination of each move alternates between 1 and 0; the segments follow from the moves and the models.
  const segments = useMemo(() => models.map(model => moves.reduce<Segment[]>((chain, time, index) => retarget(model, chain, time, index % 2 === 0 ? 1 : 0), [])), [models, moves]);

  const frame = useRef<number | null>(null);
  useEffect(() => {
    if (!playing) return;
    let last: number | null = null;
    const step = (now: number) => {
      if (last !== null) setClock(value => value + (now - last!) / 1000 * Number(speed));
      last = now;
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => { if (frame.current !== null) cancelAnimationFrame(frame.current); };
  }, [playing, speed]);
  useEffect(() => { if (clock >= WINDOW) setPlaying(false); }, [clock]);

  const move = useCallback(() => {
    setMoves(list => [...list.filter(time => time <= clock), clock]);
    setPlaying(!reduced);
  }, [clock, reduced]);
  const reset = () => { setMoves([]); setClock(0); setPlaying(false); };

  const curveProfile = useMemo(() => profileOf(cubicBezier(...bezier), 400), [bezier]);
  const spring = springProfile(springOf(models[1] as Extract<Model, { kind: "spring" }>));
  const settled = settlingTime(springOf(models[1] as Extract<Model, { kind: "spring" }>), 0.02);
  const jumps = models.map((model, index) => velocityJump(model, segments[index] ?? []));
  const setPoint = (index: number, value: number) => { setPreset("custom"); setBezier(current => current.map((entry, at) => at === index ? value : entry) as unknown as Bezier); };
  const pickPreset = (value: string | undefined) => { const next = value ?? "standard"; setPreset(next); const known = BEZIERS[next]; if (known) setBezier(known); };

  return (
    <div className="geo-lab mot-lab">
      <form className="geo-lab__controls" aria-label="Motion parameters" onSubmit={event => event.preventDefault()}>
        <Select label="Curve" options={[...PRESETS, ...(preset === "custom" ? [{ value: "custom", label: "Custom" }] : [])]} value={preset} onChange={pickPreset} />
        <Slider label="x1" min={0} max={1} step={0.01} value={bezier[0]} onChange={value => setPoint(0, value)} showValue formatValue={track} />
        <Slider label="y1" min={-1} max={2} step={0.01} value={bezier[1]} onChange={value => setPoint(1, value)} showValue formatValue={track} />
        <Slider label="x2" min={0} max={1} step={0.01} value={bezier[2]} onChange={value => setPoint(2, value)} showValue formatValue={track} />
        <Slider label="y2" min={-1} max={2} step={0.01} value={bezier[3]} onChange={value => setPoint(3, value)} showValue formatValue={track} />
        <Slider label="Curve duration" min={100} max={1500} step={10} value={duration} onChange={setDuration} showValue formatValue={value => `${value} ms`} />
        <Slider label="Spring stiffness" min={20} max={600} step={1} value={stiffness} onChange={setStiffness} showValue />
        <Slider label="Damping ratio" min={0.1} max={2} step={0.05} value={ratio} onChange={setRatio} showValue formatValue={value => fixed(value)} />
        <Select label="Speed of the clock" options={SPEEDS} value={speed} onChange={value => setSpeed(value ?? "1")} />
        <Toggle label="Run the clock" checked={playing} onCheckedChange={setPlaying} />
      </form>

      <div className="geo-lab__stage">
        <div className="mot-actions">
          <Button onClick={move}>Send to the other end</Button>
          <Button variant="outline" onClick={reset}>Reset</Button>
        </div>
        <Rail models={models} segments={segments} clock={clock} />
        <Slider label="Time" min={0} max={WINDOW} step={0.01} value={Math.min(clock, WINDOW)}
          onChange={value => { setPlaying(false); setClock(value); }} showValue formatValue={value => `${fixed(value)} s`} />
        <Chart traces={[{ model: models[0], segments: segments[0] ?? [] }, { model: models[1], segments: segments[1] ?? [] }]}
          clock={clock} pick="position" range={[-0.2, 1.4]} ticks={[0, 1]} label="Position of the curve and of the spring over time" />
        <Chart traces={[{ model: models[0], segments: segments[0] ?? [] }, { model: models[1], segments: segments[1] ?? [] }]}
          clock={clock} pick="velocity" range={[-6, 8]} ticks={[-4, 0, 4, 8]} label="Velocity of the curve and of the spring over time, in distances per second" />
        <dl className="geo-lab__readout" aria-live="polite">
          <div><dt>Curve: peak position</dt><dd data-readout="curve-peak">{fixed(curveProfile.peak)}</dd></div>
          <div><dt>Curve: peak speed</dt><dd data-readout="curve-speed">{fixed(curveProfile.maxVelocity)} mean speeds</dd></div>
          <div><dt>Spring: overshoot</dt><dd data-readout="spring-overshoot">{fixed(spring.overshoot * 100, 1)} %</dd></div>
          <div><dt>Spring: settled within 2 %</dt><dd data-readout="spring-settling">{settled === null ? "beyond 10 s" : `${Math.round(settled * 1000)} ms`}</dd></div>
          <div><dt>Curve: jump in velocity at the last move</dt><dd data-readout="curve-jump">{jumps[0] === null || jumps[0] === undefined ? "no move yet" : fixed(jumps[0])}</dd></div>
          <div><dt>Spring: jump in velocity at the last move</dt><dd data-readout="spring-jump">{jumps[1] === null || jumps[1] === undefined ? "no move yet" : fixed(jumps[1])}</dd></div>
        </dl>
        <p className="geo-note">Send the two things to the other end, then again before they arrive: the spring keeps its velocity,
          the curve restarts. Slow the clock to see it; the time slider replays the movement frame by frame.</p>
      </div>
      {reduced && (
        <Alert tone="info" title="Reduced motion is on">
          Nothing runs by itself here. Press the button to set a destination, then move the time slider to play the movement.
        </Alert>
      )}
    </div>
  );
}
