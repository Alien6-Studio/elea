// Computes the movements of the "Motion and time" study and writes its figures and
// table between the `<!-- figure:id -->` markers of the page.
// Needs the built UI package: `npm run build -w @alien6-studio/elea-ui`.
// Usage: node scripts/research/motion.mjs [--numbers]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { cubicBezier, derivatives, profileOf, settlingTime, springAt, springProfile } from "../../../packages/ui/dist/motion/kinematics.js";

const PAGE = fileURLToPath(new URL("../../docs/research/motion-and-time.md", import.meta.url));
const SAMPLES = 400;

// The curves of the study. Time and position are both normalised to 0..1, so a
// velocity of 1 is the mean speed of the movement.
const minimumJerk = (t) => 10 * t ** 3 - 15 * t ** 4 + 6 * t ** 5;
export const curves = {
  linear: { label: "Linear", curve: (t) => t },
  standard: { label: "ELEA standard, cubic-bezier(0.2, 0, 0, 1)", curve: cubicBezier(0.2, 0, 0, 1) },
  exit: { label: "ELEA exit, cubic-bezier(0.4, 0, 1, 1)", curve: cubicBezier(0.4, 0, 1, 1) },
  spring: { label: "ELEA spring, cubic-bezier(0.34, 1.2, 0.64, 1)", curve: cubicBezier(0.34, 1.2, 0.64, 1) },
  minimumJerk: { label: "Minimum jerk, 10t³ − 15t⁴ + 6t⁵", curve: minimumJerk },
};
const CLASS = { linear: "linear", standard: "standard", exit: "exit", spring: "spring", minimumJerk: "jerk" };

const steps = (count) => Array.from({ length: count + 1 }, (_, index) => index / count);
const round = (value) => Number(value.toFixed(2));
const path = (points) => `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join("L")}`;

/** A plot area that maps data to the figure, with the y axis pointing up. */
function frame(left, top, width, height, [x0, x1], [y0, y1]) {
  const x = (value) => left + ((value - x0) / (x1 - x0)) * width;
  const y = (value) => top + height - ((value - y0) / (y1 - y0)) * height;
  return { x, y, left, top, width, height, right: left + width, bottom: top + height };
}

function axes(plot, { xTicks = [0, 1], yTicks, xLabel, yLabel, yFormat = (value) => String(value) }) {
  const out = [];
  out.push(`<path class="geo-rule" d="M${plot.left} ${plot.bottom}L${plot.right} ${plot.bottom}"/>`);
  out.push(`<path class="geo-rule" d="M${plot.left} ${plot.top}L${plot.left} ${plot.bottom}"/>`);
  for (const value of yTicks) {
    out.push(`<path class="geo-guide" d="M${plot.left} ${round(plot.y(value))}L${plot.right} ${round(plot.y(value))}"/>`);
    out.push(`<text class="geo-note" x="${plot.left - 8}" y="${round(plot.y(value) + 4.5)}" text-anchor="end">${yFormat(value)}</text>`);
  }
  for (const value of xTicks) out.push(`<text class="geo-note" x="${round(plot.x(value))}" y="${plot.bottom + 20}" text-anchor="middle">${value}</text>`);
  if (xLabel) out.push(`<text class="geo-note" x="${round((plot.left + plot.right) / 2)}" y="${plot.bottom + 38}" text-anchor="middle">${xLabel}</text>`);
  if (yLabel) out.push(`<text class="geo-note" x="${plot.left}" y="${plot.top - 12}">${yLabel}</text>`);
  return out;
}

function figure(id, width, height, title, body, caption) {
  return `<figure class="geo-figure" id="figure-${id}">
<svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="figure-${id}-title">
<title id="figure-${id}-title">${title}</title>
${body.join("\n")}
</svg>
<figcaption>${caption}</figcaption>
</figure>`;
}

function legend(items, left, top) {
  return items.flatMap(({ id, label }, index) => [
    `<path class="geo-curve mot-curve--${id}" d="M${left} ${top + index * 24}h40"/>`,
    `<text x="${left + 52}" y="${top + index * 24 + 4.5}">${label}</text>`,
  ]);
}

const sampled = (fn, count = SAMPLES) => steps(count).map((t) => [t, fn(t)]);

function describe(curve) {
  // The end velocity over the last 1/100 of the movement, relative to the mean speed.
  return { ...profileOf(curve), endVelocity: (curve(1) - curve(0.99)) / 0.01 };
}

// A spring of unit mass; ω0 = √stiffness per unit of time.
const spring = (ratio, stiffness = 144) => ({ stiffness, mass: 1, damping: 2 * ratio * Math.sqrt(stiffness) });

const SLOW = 36; // ω0 = 6: a spring that takes about one unit of time to settle.

function numbers() {
  const report = { curves: Object.fromEntries(Object.entries(curves).map(([id, { curve }]) => [id, describe(curve)])) };
  report.springs = Object.fromEntries([0.3, 0.5, 0.7, 1, 2].map((ratio) => [ratio, {
    ...springProfile(spring(ratio)),
    settling: settlingTime(spring(ratio), 0.01, 1 / 4000, 10),
  }]));
  // Interruption at 35 % of a movement from 0 to 1 that is sent back to 0.
  const at = 0.35;
  const standard = curves.standard.curve;
  const before = derivatives(standard, at);
  report.interruption = {
    at,
    positionAtInterruption: standard(at),
    velocityBefore: before.velocity,
    restartVelocityJump: before.velocity,
  };
  const park = spring(0.8, SLOW);
  const state = springAt(park, 0, 1, at);
  const after = springAt(park, state.position, 0, 0, state.velocity);
  report.interruption.spring = { position: state.position, velocity: state.velocity, velocityAfter: after.velocity };
  report.scale = { linearMidpoint: (1 + 4) / 2, geometricMidpoint: Math.sqrt(1 * 4) };
  return report;
}

function curvesFigure() {
  const plot = frame(60, 50, 380, 240, [0, 1], [-0.1, 1.2]);
  const body = axes(plot, { yTicks: [0, 0.5, 1], xLabel: "Time, as a share of the duration", yLabel: "Position, as a share of the distance", yFormat: (v) => v });
  for (const [id, { curve }] of Object.entries(curves)) body.push(`<path class="geo-curve mot-curve--${CLASS[id]}" d="${path(sampled(curve).map(([t, p]) => [plot.x(t), plot.y(p)]))}"/>`);
  body.push(...legend(Object.entries(curves).map(([id, { label }]) => ({ id: CLASS[id], label })), 480, 76));
  return figure("curves", 760, 340, "Position against time for five movements over the same distance", body,
    "Five ways to cover the same distance in the same time. Only the spring-token curve passes above 1; the others arrive from below.");
}

function derivativesFigure() {
  const body = [];
  const specs = [
    { name: "Velocity", range: [-0.5, 5], ticks: [0, 1, 2, 3, 4], pick: (c, t) => derivatives(c, t, 5e-4).velocity, top: 40 },
    { name: "Acceleration", range: [-60, 60], ticks: [-50, 0, 50], pick: (c, t) => derivatives(c, t, 5e-3).acceleration, top: 250 },
  ];
  for (const spec of specs) {
    const plot = frame(60, spec.top, 380, 150, [0, 1], spec.range);
    body.push(...axes(plot, { yTicks: spec.ticks, yLabel: spec.name === "Velocity" ? "Velocity, in mean speeds" : "Acceleration, in mean speeds per duration", xLabel: spec.top > 100 ? "Time, as a share of the duration" : undefined }));
    for (const [id, { curve }] of Object.entries(curves)) {
      if (id === "linear" && spec.name === "Acceleration") continue;
      const points = steps(SAMPLES).slice(4, SAMPLES - 3).map((t) => [plot.x(t), plot.y(Math.max(spec.range[0], Math.min(spec.range[1], spec.pick(curve, t))))]);
      body.push(`<path class="geo-curve mot-curve--${CLASS[id]}" d="${path(points)}"/>`);
    }
  }
  body.push(...legend(Object.entries(curves).map(([id, { label }]) => ({ id: CLASS[id], label })), 480, 76));
  return figure("derivatives", 760, 470, "Velocity and acceleration of five movements", body,
    "The first and second derivative of the curves above. The velocity of the standard curve peaks early at 4.0 mean speeds and falls to zero at the end; the exit curve is still gaining speed when it stops. The ELEA exit curve ends at 1.6 mean speeds, the only one of the three ELEA curves that does not come to rest.");
}

function springsFigure() {
  const plot = frame(60, 50, 380, 240, [0, 1], [-0.1, 1.5]);
  const body = axes(plot, { yTicks: [0, 0.5, 1, 1.5], xLabel: "Time, in units where the natural frequency is 12 per unit", yLabel: "Position, as a share of the distance" });
  const ratios = [0.3, 0.7, 1, 2];
  const classes = ["spring-a", "spring-b", "spring-c", "spring-d"];
  ratios.forEach((ratio, index) => {
    const points = sampled((t) => springAt(spring(ratio), 0, 1, t).position).map(([t, p]) => [plot.x(t), plot.y(p)]);
    body.push(`<path class="geo-curve mot-curve--${classes[index]}" d="${path(points)}"/>`);
  });
  const report = numbers().springs;
  body.push(...legend(ratios.map((ratio, index) => ({
    id: classes[index],
    label: `ζ = ${ratio}, overshoot ${(report[ratio].overshoot * 100).toFixed(1)} %, settles at ${report[ratio].settling.toFixed(2)}`,
  })), 480, 76));
  return figure("springs", 760, 340, "A damped spring at four damping ratios", body,
    "The same spring, at four damping ratios. Overshoot depends on the ratio alone: exp(−πζ/√(1−ζ²)). The settling time is the last instant at which the spring is more than 1 % from its destination.");
}

function retargetFigure() {
  const at = 0.35;
  const damped = spring(0.8, SLOW);
  const standard = curves.standard.curve;
  const restartAt = (t) => {
    const from = standard(at);
    return t < at ? standard(t) : from + (0 - from) * standard(Math.min(1, t - at));
  };
  const springPosition = (t) => (t < at ? springAt(damped, 0, 1, t).position : (() => {
    const start = springAt(damped, 0, 1, at);
    return springAt(damped, start.position, 0, t - at, start.velocity).position;
  })());
  const horizon = 1;
  const velocityOf = (fn) => (t) => (fn(Math.min(horizon, t + 1e-4)) - fn(Math.max(0, t - 1e-4))) / (Math.min(horizon, t + 1e-4) - Math.max(0, t - 1e-4));
  const body = [];
  const top = frame(60, 40, 380, 150, [0, horizon], [-0.2, 1.2]);
  body.push(...axes(top, { yTicks: [0, 1], yLabel: "Position" }));
  body.push(`<path class="geo-measure" d="M${round(top.x(at))} ${top.top}L${round(top.x(at))} ${top.bottom}"/>`);
  for (const [id, fn] of [["standard", restartAt], ["spring-b", springPosition]]) {
    body.push(`<path class="geo-curve mot-curve--${id}" d="${path(sampled(fn).map(([t, p]) => [top.x(t), top.y(p)]))}"/>`);
  }
  const bottom = frame(60, 250, 380, 150, [0, horizon], [-3.5, 3.5]);
  body.push(...axes(bottom, { yTicks: [-3, 0, 3], yLabel: "Velocity", xLabel: "Time", xTicks: [0, 0.35, 1] }));
  body.push(`<path class="geo-measure" d="M${round(bottom.x(at))} ${bottom.top}L${round(bottom.x(at))} ${bottom.bottom}"/>`);
  for (const [id, fn] of [["standard", restartAt], ["spring-b", springPosition]]) {
    const points = steps(SAMPLES).map((t) => [t, velocityOf(fn)(t)]).filter(([t]) => Math.abs(t - at) > 2e-3);
    const split = [points.filter(([t]) => t < at), points.filter(([t]) => t > at)];
    for (const part of split) body.push(`<path class="geo-curve mot-curve--${id}" d="${path(part.map(([t, v]) => [bottom.x(t), bottom.y(Math.max(-3.5, Math.min(3.5, v)))]))}"/>`);
  }
  body.push(...legend([{ id: "standard", label: "Restart from rest, standard curve" }, { id: "spring-b", label: "Spring, same position and velocity" }], 480, 76));
  body.push(`<text class="geo-note" x="480" y="150">The destination changes at 0.35.</text>`);
  return figure("retarget", 760, 440, "A movement redirected at 35 % of its course", body,
    "A movement towards 1 is redirected towards 0 at 0.35 of its duration. A new curve starts at rest, so the velocity drops to zero in one instant. A spring that keeps its position and velocity changes direction by deceleration alone, with no jump.");
}

function chronophotographFigure() {
  const rows = [["linear", "Linear"], ["standard", "Standard"], ["exit", "Exit"], ["spring", "Spring token"], ["minimumJerk", "Minimum jerk"]];
  const left = 130;
  const width = 560;
  const body = [`<path class="geo-rule" d="M${left} 36L${left} ${rows.length * 44 + 20}"/>`, `<path class="geo-rule" d="M${left + width} 36L${left + width} ${rows.length * 44 + 20}"/>`];
  rows.forEach(([id, label], index) => {
    const y = 60 + index * 44;
    body.push(`<text x="${left - 14}" y="${y + 4.5}" text-anchor="end">${label}</text>`);
    body.push(`<path class="geo-guide" d="M${left} ${y}L${left + width} ${y}"/>`);
    for (let frame = 0; frame <= 12; frame += 1) {
      const position = curves[id].curve(frame / 12);
      body.push(`<circle class="geo-fill mot-frame--${CLASS[id]}" cx="${round(left + position * width)}" cy="${y}" r="5"/>`);
    }
  });
  return figure("chronophotograph", 760, rows.length * 44 + 56, "Thirteen equal instants of five movements, drawn as a chronophotograph", body,
    "Thirteen equal steps of time. The spacing is the velocity: dots that crowd together mark a slow part of the movement, and dots that spread out mark a fast one. The spring token passes the destination by 1.2 % before it returns.");
}

function table() {
  const report = numbers().curves;
  const row = (id) => {
    const value = report[id];
    return `| ${curves[id].label} | ${(value.peak - 1 > 1e-6 ? "+" : "") + (value.overshoot * 100).toFixed(1)} % | ${value.startVelocity.toFixed(2)} | ${value.endVelocity.toFixed(2)} | ${value.maxVelocity.toFixed(2)} | ${value.maxAcceleration.toFixed(1)} |`;
  };
  return ["| Movement | Overshoot | Start velocity | End velocity | Peak velocity | Peak acceleration |", "| --- | --: | --: | --: | --: | --: |", ...Object.keys(curves).map(row)].join("\n");
}

if (process.argv.includes("--numbers")) {
  console.log(JSON.stringify(numbers(), null, 2));
} else {
  let page = readFileSync(PAGE, "utf8");
  const parts = {
    curves: curvesFigure(), derivatives: derivativesFigure(), springs: springsFigure(),
    retarget: retargetFigure(), chronophotograph: chronophotographFigure(), table: table(),
  };
  for (const [id, markup] of Object.entries(parts)) {
    const pattern = new RegExp(String.raw`<!-- figure:${id} -->[\s\S]*?<!-- /figure:${id} -->`);
    if (!pattern.test(page)) throw new Error(`Missing marker for figure ${id}`);
    page = page.replace(pattern, () => `<!-- figure:${id} -->\n${markup}\n<!-- /figure:${id} -->`);
  }
  writeFileSync(PAGE, page);
}
