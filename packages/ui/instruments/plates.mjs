import { trace, windings } from "./orbits.mjs";
import { projection } from "./optics.mjs";

function bounded(value, min, max, name) {
  if (!Number.isFinite(value) || value < min || value > max) throw new RangeError(name + " is outside its range");
  return value;
}

/** Project seven apertures onto a receiver. Distances are in the sculpture's model units. */
export function lightPlate(angle = 0, distance = 1.9) {
  return projection(bounded(angle, -24, 24, "angle"), false, bounded(distance, 1.4, 4, "distance"));
}

/** A standalone SVG from the same filament equation and film framing as Resonance. */
export function weavePlate({ winding = "2:3", threads = 83, phase = 90 } = {}) {
  const index = windings.findIndex(pair => pair.join(":") === winding);
  if (index < 0) throw new RangeError("Unknown winding");
  if (!Number.isInteger(threads)) throw new RangeError("threads must be an integer");
  bounded(threads, 2, 120, "threads");
  const spread = (1 - Math.cos(bounded(phase, 0, 360, "phase") * Math.PI / 180)) / 2;
  const paths = [];
  trace(index, threads, 0, (points, color) => {
    const curve = points.map(([x, y]) => [(140 + 680 * x).toFixed(2), (25 + 490 * y).toFixed(2)].join(",")).join(" ");
    paths.push('<polygon points="' + curve + '" stroke="' + color + '"/>');
  }, 300, spread);
  return '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540"><rect width="100%" height="100%" fill="#181523"/><g fill="none" stroke-width="1">' + paths.join("") + '</g></svg>';
}

export { reliefCoverage, screenCoverage } from "./ink.mjs";
