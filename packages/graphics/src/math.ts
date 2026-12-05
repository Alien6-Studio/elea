import { scaleBand, scaleLinear, scaleLog, scaleUtc } from "d3-scale";
import { bin, range } from "d3-array";
import { bounded, oneOf, type AxisKind, type Domain, type Point } from "./model.js";

export function checkDomain(domain: Domain, kind: Exclude<AxisKind, "category">) {
  oneOf(kind, ["linear", "log", "utc"], "scale");
  const [a, b] = domain;
  if (domain.length !== 2 || !Number.isFinite(a) || !Number.isFinite(b) || b <= a || !Number.isFinite(b - a))
    throw new RangeError("Expected a finite, increasing domain");
  if (kind === "log" && a <= 0) throw new RangeError("Logarithmic values must be positive");
  if (kind === "utc" && (a < -8.64e15 || b > 8.64e15)) throw new RangeError("Invalid UTC timestamp");
}
export function continuous(kind: Exclude<AxisKind, "category">, domain: Domain, output: Domain, count = 5) {
  checkDomain(domain, kind);
  bounded(count, 2, 64, "tick count", true);
  if (
    output.length !== 2 ||
    !output.every(Number.isFinite) ||
    !Number.isFinite(output[1] - output[0]) ||
    output[0] === output[1]
  )
    throw new RangeError("Invalid scale range");
  const scales = {
    utc: () => scaleUtc().domain(domain),
    log: () => scaleLog().domain(domain),
    linear: () => scaleLinear().domain(domain),
  };
  const scale = scales[kind]();
  scale.range(output);
  const candidates = scale.ticks(count).map(Number);
  const ticks =
    kind === "log" && candidates.length > count * 2
      ? candidates.filter((_, i) => i % Math.ceil(candidates.length / count) === 0)
      : candidates;
  return { map: (v: number) => scale(v), invert: (v: number) => Number(scale.invert(v)), ticks };
}
export function categorical<T extends string | number>(domain: readonly T[], output: Domain) {
  if (output.length !== 2 || !output.every(Number.isFinite) || output[0] === output[1])
    throw new RangeError("Invalid band range");
  const scale = scaleBand<T>().domain(domain).range(output);
  return {
    domain: scale.domain(),
    width: scale.bandwidth(),
    map(value: T) {
      const start = scale(value);
      if (start === undefined) throw new RangeError("Unknown category");
      return start + scale.bandwidth() / 2;
    },
  };
}
export function extent(values: Iterable<number>, kind: Exclude<AxisKind, "category">, zero = false): Domain {
  let min = Infinity,
    max = -Infinity;
  for (const n of values) {
    if (!Number.isFinite(n) || (kind === "log" && n <= 0)) throw new RangeError("Value outside scale domain");
    min = Math.min(min, n);
    max = Math.max(max, n);
  }
  if (min === Infinity) return kind === "log" ? [1, 10] : [0, 1];
  if (zero) {
    min = Math.min(0, min);
    max = Math.max(0, max);
  }
  if (min !== max) return [min, max];
  return singleValueDomain(min, kind, zero);
}
function singleValueDomain(min: number, kind: Exclude<AxisKind, "category">, zero: boolean): Domain {
  if (kind === "log") return [min / 2, min * 2];
  const pad = kind === "utc" ? 86400000 : Math.max(1, Math.abs(min) * 0.05);
  return zero && min === 0 ? [0, 1] : [min - pad, min + pad];
}
export function histogram(values: readonly number[], domain: Domain, count: number) {
  checkDomain(domain, "linear");
  bounded(count, 1, 200, "bins", true);
  if (!values.every(Number.isFinite)) throw new TypeError("Expected finite histogram samples");
  const step = (domain[1] - domain[0]) / count;
  const cuts = range(1, count).map((i) => domain[0] + i * step);
  if (step <= 0 || new Set([domain[0], ...cuts, domain[1]]).size !== count + 1)
    throw new RangeError("Unrepresentable bin edges");
  return bin<number, number>()
    .domain([domain[0], domain[1]])
    .thresholds(cuts)(values)
    .map((b) => ({ from: b.x0!, to: b.x1!, count: b.length }));
}
export function cartesian(x: number, y: number, xMap: (v: number) => number, yMap: (v: number) => number): Point {
  return [xMap(x), yMap(y)];
}
/** Radians increase clockwise in screen coordinates. */
export function polar(centre: Point, radius: number, radians: number): Point {
  return [centre[0] + radius * Math.cos(radians), centre[1] + radius * Math.sin(radians)];
}
export function transform([x, y]: Point, translate: Point, scale: Point = [1, 1], rotation = 0): Point {
  const a = x * scale[0],
    b = y * scale[1],
    c = Math.cos(rotation),
    s = Math.sin(rotation);
  return [translate[0] + a * c - b * s, translate[1] + a * s + b * c];
}
