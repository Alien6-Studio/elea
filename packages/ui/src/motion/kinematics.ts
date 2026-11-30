/**
 * The mathematics of a movement along one axis, without a browser and without React.
 * A curve is a function of progress in time, from 0 to 1, that gives the position from 0 to 1.
 * Velocity and acceleration are derivatives with respect to that normalised time.
 */

export type Curve = (progress: number) => number;

export interface SpringParams {
  /** Stiffness k, in newtons per metre in the model; any consistent unit. Greater than 0. */
  readonly stiffness: number;
  /** Damping c, in the same units. Zero or more. */
  readonly damping: number;
  /** Mass m. Greater than 0. */
  readonly mass: number;
}

export interface Kinematics {
  readonly position: number;
  readonly velocity: number;
  readonly acceleration: number;
}

export interface CurveProfile {
  /** Greatest position reached; above 1 the movement overshoots its destination. */
  readonly peak: number;
  /** `peak - 1` when positive, else 0. */
  readonly overshoot: number;
  /** Velocity where the movement starts and where it ends, per unit of progress. */
  readonly startVelocity: number;
  readonly endVelocity: number;
  readonly maxVelocity: number;
  /** Greatest magnitude of the acceleration. */
  readonly maxAcceleration: number;
  /** Whether the position never goes back. */
  readonly monotonic: boolean;
  /** Whether the velocity is zero at both ends, so the movement joins its neighbours without a jump of speed. */
  readonly restsAtBothEnds: boolean;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The CSS `cubic-bezier()` curve through (0,0), (x1,y1), (x2,y2) and (1,1). The x values must lie in [0,1]. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): Curve {
  if (!(x1 >= 0 && x1 <= 1 && x2 >= 0 && x2 <= 1)) throw new RangeError("The x values of a cubic Bézier curve must lie in [0, 1]");
  const coordinate = (t: number, p1: number, p2: number) => 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3;
  return progress => {
    if (progress <= 0) return 0;
    if (progress >= 1) return 1;
    let low = 0;
    let high = 1;
    for (let step = 0; step < 50; step++) {
      const middle = (low + high) / 2;
      if (coordinate(middle, x1, x2) < progress) low = middle;
      else high = middle;
    }
    return coordinate((low + high) / 2, y1, y2);
  };
}

/** The first and second derivative of a curve with respect to progress, by central differences. */
export function derivatives(curve: Curve, progress: number, step = 1e-4): Pick<Kinematics, "velocity" | "acceleration"> {
  const at = (value: number) => curve(clamp(value, 0, 1));
  const before = Math.max(0, progress - step);
  const after = Math.min(1, progress + step);
  const velocity = (at(after) - at(before)) / (after - before);
  const reach = Math.min(step, progress, 1 - progress);
  const acceleration = reach > 0 ? (at(progress + reach) - 2 * at(progress) + at(progress - reach)) / (reach * reach) : 0;
  return { velocity, acceleration };
}

/** What a curve does between 0 and 1, measured on `samples` equal steps of progress. */
export function profileOf(curve: Curve, samples = 1000): CurveProfile {
  let peak = 0;
  let maxVelocity = 0;
  let maxAcceleration = 0;
  let monotonic = true;
  let previous = curve(0);
  for (let index = 0; index <= samples; index++) {
    const progress = index / samples;
    const position = curve(progress);
    peak = Math.max(peak, position);
    if (position < previous - 1e-9) monotonic = false;
    previous = position;
    const { velocity, acceleration } = derivatives(curve, progress);
    maxVelocity = Math.max(maxVelocity, Math.abs(velocity));
    // Ends are skipped for the acceleration, where the one-sided difference is not defined.
    if (index > 0 && index < samples) maxAcceleration = Math.max(maxAcceleration, Math.abs(acceleration));
  }
  const edge = 1e-3;
  const startVelocity = (curve(edge) - curve(0)) / edge;
  const endVelocity = (curve(1) - curve(1 - edge)) / edge;
  return {
    peak, overshoot: Math.max(0, peak - 1), startVelocity, endVelocity, maxVelocity, maxAcceleration, monotonic,
    restsAtBothEnds: Math.abs(startVelocity) < 0.05 && Math.abs(endVelocity) < 0.05,
  };
}

export interface SpringProfile {
  /** ω0 = √(k/m), in radians per unit of time. */
  readonly naturalFrequency: number;
  /** ζ = c / (2√(km)): under 1 the spring oscillates, at 1 it is critically damped, over 1 it creeps. */
  readonly dampingRatio: number;
  /** Greatest excess over the destination for a start at rest, as a fraction of the distance; exact below ζ = 1. */
  readonly overshoot: number;
}

export function springProfile({ stiffness, damping, mass }: SpringParams): SpringProfile {
  if (!(stiffness > 0 && mass > 0 && damping >= 0)) throw new RangeError("A spring needs a positive stiffness and mass and a damping of zero or more");
  const dampingRatio = damping / (2 * Math.sqrt(stiffness * mass));
  return {
    naturalFrequency: Math.sqrt(stiffness / mass),
    dampingRatio,
    overshoot: dampingRatio < 1 ? Math.exp(-Math.PI * dampingRatio / Math.sqrt(1 - dampingRatio ** 2)) : 0,
  };
}

/**
 * The state of a damped spring at `time`, from `from` with `velocity` towards `to`, in closed form.
 * A new destination at any moment is a new call with the current position and velocity, so the
 * position and the velocity stay continuous when a movement is interrupted or retargeted.
 */
export function springAt(params: SpringParams, from: number, to: number, time: number, velocity = 0): Kinematics {
  const { naturalFrequency: w0, dampingRatio: zeta } = springProfile(params);
  const t = Math.max(0, time);
  const e0 = from - to;
  let offset: number;
  let rate: number;
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const decay = Math.exp(-zeta * w0 * t);
    const a = e0;
    const b = (velocity + zeta * w0 * e0) / wd;
    const cos = Math.cos(wd * t);
    const sin = Math.sin(wd * t);
    offset = decay * (a * cos + b * sin);
    rate = decay * ((b * wd - zeta * w0 * a) * cos - (a * wd + zeta * w0 * b) * sin);
  } else if (zeta === 1) {
    const b = velocity + w0 * e0;
    const decay = Math.exp(-w0 * t);
    offset = (e0 + b * t) * decay;
    rate = (b - w0 * (e0 + b * t)) * decay;
  } else {
    const root = w0 * Math.sqrt(zeta * zeta - 1);
    const r1 = -zeta * w0 + root;
    const r2 = -zeta * w0 - root;
    const c2 = (velocity - r1 * e0) / (r2 - r1);
    const c1 = e0 - c2;
    offset = c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t);
    rate = c1 * r1 * Math.exp(r1 * t) + c2 * r2 * Math.exp(r2 * t);
  }
  const acceleration = -(params.stiffness / params.mass) * offset - (params.damping / params.mass) * rate;
  return { position: to + offset, velocity: rate, acceleration };
}

/**
 * The time after which a spring started at rest stays within `tolerance` of its destination, as a
 * fraction of the distance, found on steps of `step` up to `horizon`. Null if it has not settled by then.
 */
export function settlingTime(params: SpringParams, tolerance = 0.01, step = 1 / 1000, horizon = 10): number | null {
  let last = 0;
  for (let time = 0; time <= horizon; time += step) {
    if (Math.abs(springAt(params, 0, 1, time).position - 1) > tolerance) last = time;
  }
  return last + step > horizon ? null : last + step;
}

/** A spring from 0 to 1 at rest as a curve of progress, stretched over its settling time. */
export function springCurve(params: SpringParams, tolerance = 0.01): Curve {
  const duration = settlingTime(params, tolerance);
  if (duration === null) throw new RangeError("The spring does not settle within the horizon");
  return progress => springAt(params, 0, 1, clamp(progress, 0, 1) * duration).position;
}

/** A CSS `linear()` easing that follows a curve on `points` equal steps, ending on exactly 1. */
export function toLinear(curve: Curve, points = 32): string {
  if (!Number.isInteger(points) || points < 2) throw new RangeError("A linear() easing needs at least two points");
  const values = Array.from({ length: points }, (_, index) => (index === points - 1 ? 1 : Number(curve(index / (points - 1)).toFixed(3))));
  values[0] = 0;
  return `linear(${values.join(", ")})`;
}
