// Orthographic projection of a family of curves on a torus. Each filament
// has a different offset s; coprime winding counts close after one turn of t.
export const windings = [
  [2, 3],
  [3, 5],
  [1, 4],
];
const tau = 2 * Math.PI;
export function orbit(t, s, p, q, phase = 0) {
  const azimuth = p * t + s * 0.25,
    meridian = q * t + s + phase;
  const radius = 1 + 0.38 * Math.cos(meridian);
  const x = radius * Math.cos(azimuth),
    y = radius * Math.sin(azimuth),
    z = 0.86 * Math.sin(meridian);
  const v = 0.57 * y - 0.82 * z;
  return [
    (x * 0.96 - v * 0.28) * 0.35 + 0.5,
    (x * 0.28 + v * 0.96) * 0.35 + 0.5,
  ];
}
const stops = [
  [208, 254, 92],
  [113, 231, 173],
  [114, 175, 250],
  [191, 148, 253],
];
export function ink(f) {
  const n = Math.min(2, Math.floor(f * 3)),
    t = f * 3 - n;
  return (
    "rgb(" +
    stops[n]
      .map((c, i) => Math.round(c * (1 - t) + stops[n + 1][i] * t))
      .join(",") +
    ")"
  );
}
export function trace(index, count, phase, visit, samples = 480, spread = 1) {
  const [p, q] = windings[index];
  for (let i = 0; i < count; i++) {
    const f = i / (count - 1),
      offset = (f - 0.5) * 2.65;
    const points = [];
    // At zero spread, every line is a reparametrisation of the same orbit.
    const compensation = (1 - spread) * offset * (q / (4 * p) - 1);
    for (let k = 0; k <= samples; k++)
      points.push(
        orbit((k * tau) / samples, offset, p, q, phase + compensation),
      );
    visit(points, ink(f), f);
  }
}

// A film frame superposes the two outside filaments at one point in the cycle.
export function filmLoop(time, side, vertical, samples = 420) {
  const phi = time * tau;
  const spread = (1 - Math.cos(phi)) / 2;
  const offset = 1.325 * side;
  const delta = (1 - spread) * offset * (3 / 8 - 1);
  const xCentre = vertical ? 640 * (0.5 - 0.06 * Math.sin(phi)) : 108 + 1464 * time;
  const yCentre = vertical ? 760 * (0.08 + 0.83 * time) : 660 * (0.54 - 0.09 * Math.sin(phi));
  const xScale = vertical ? 640 * (0.2 + 0.82 * spread) : 250 + 275 * spread;
  const yScale = vertical ? 760 * (0.13 + 0.37 * spread) : 100 + 555 * Math.sin(Math.PI * time) ** 0.72;
  return Array.from({ length: samples }, (_, k) => {
    const [x, y] = orbit((k / (samples - 1)) * tau - offset / 8, offset, 2, 3, delta);
    return [xCentre + (x - 0.5) * xScale, yCentre + (y - 0.5) * yScale];
  });
}
