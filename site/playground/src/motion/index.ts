// The movements of the motion laboratory, as pure functions of time. The mathematics is the UI package's
// `motion` module; this file only chains movements together when the destination changes.
import { cubicBezier, derivatives, springAt, type Kinematics, type SpringParams } from "@alien6-studio/elea-ui/motion";

export type Bezier = readonly [x1: number, y1: number, x2: number, y2: number];

export type Model =
  | { readonly kind: "curve"; readonly bezier: Bezier; /** Seconds. */ readonly duration: number }
  | { readonly kind: "spring"; readonly stiffness: number; readonly dampingRatio: number };

/** One movement from `from` to `to`, started at `time` seconds with the speed the thing already had. */
export interface Segment { readonly time: number; readonly from: number; readonly to: number; readonly velocity: number }

/** The easings of the ELEA theme, copied from `packages/tokens` and checked against it by the tests. */
export const eleaEasings = {
  standard: [0.2, 0, 0, 1],
  exit: [0.4, 0, 1, 1],
  spring: [0.34, 1.2, 0.64, 1],
} as const satisfies Record<string, Bezier>;

export const springOf = ({ stiffness, dampingRatio }: Extract<Model, { kind: "spring" }>): SpringParams =>
  ({ stiffness, mass: 1, damping: 2 * dampingRatio * Math.sqrt(stiffness) });

const REST: Kinematics = { position: 0, velocity: 0, acceleration: 0 };

function within(model: Model, segment: Segment, time: number): Kinematics {
  const elapsed = Math.max(0, time - segment.time);
  if (model.kind === "spring") return springAt(springOf(model), segment.from, segment.to, elapsed, segment.velocity);
  const progress = elapsed / model.duration;
  const distance = segment.to - segment.from;
  if (progress >= 1) return { position: segment.to, velocity: 0, acceleration: 0 };
  const curve = cubicBezier(...model.bezier);
  const { velocity, acceleration } = derivatives(curve, progress);
  return {
    position: segment.from + distance * curve(progress),
    velocity: distance * velocity / model.duration,
    acceleration: distance * acceleration / model.duration ** 2,
  };
}

/** Where the thing is, how fast it moves and how hard it accelerates at `time`, units per second. */
export function stateAt(model: Model, segments: readonly Segment[], time: number): Kinematics {
  for (let i = segments.length - 1; i >= 0; i--) {
    const segment = segments[i]!;
    if (segment.time <= time) return within(model, segment, time);
  }
  return REST;
}

/** A new destination at `time`: the movement leaves from where the thing is, and the spring also from its speed. */
export function retarget(model: Model, segments: readonly Segment[], time: number, to: number): Segment[] {
  const kept = segments.filter(segment => segment.time <= time);
  const now = stateAt(model, kept, time);
  return [...kept, { time, from: now.position, to, velocity: now.velocity }];
}

/** The speed a movement has the instant after it starts. A curve starts at its own initial slope, whatever came before. */
export function launchVelocity(model: Model, segment: Segment): number {
  if (model.kind === "spring") return segment.velocity;
  const [x1, y1] = model.bezier;
  const slope = x1 > 0 ? y1 / x1 : derivatives(cubicBezier(...model.bezier), 0.001).velocity;
  return (segment.to - segment.from) * slope / model.duration;
}

/** The jump in speed the last change of destination made: zero when the movement is continuous in velocity. */
export function velocityJump(model: Model, segments: readonly Segment[]): number | null {
  const last = segments.at(-1);
  const previous = segments.at(-2);
  if (!last || !previous) return null;
  return Math.abs(launchVelocity(model, last) - within(model, previous, last.time).velocity);
}
