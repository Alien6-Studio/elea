import type { ChartTarget } from "./chart-presentation.js";

/** Keep pointer movement independent of the total series length for separated x coordinates. */
export function hitIndex(targets: readonly ChartTarget[], continuous: boolean) {
  if (targets[0]?.sector) {
    return (x: number, y: number) => {
      const centre = targets[0]!.sector!.centre;
      const dx = x - centre[0],
        dy = y - centre[1];
      const radius = Math.hypot(dx, dy);
      const turn = 2 * Math.PI;
      const angle = (Math.atan2(dx, -dy) + turn) % turn;
      return targets.find(
        ({ sector }) =>
          sector &&
          radius >= sector.inner &&
          radius <= sector.outer &&
          angle >= sector.start &&
          angle < sector.end,
      );
    };
  }
  const ordered = [...targets].sort((a, b) => a.x - b.x);
  return (x: number, y: number) => {
    const lo = lowerBound(ordered, x);
    let left = lo - 1,
      right = lo;
    let best: ChartTarget | undefined;
    let bound = Infinity,
      tie = Infinity;
    while (left >= 0 || right < ordered.length) {
      const dl = left >= 0 ? x - ordered[left]!.x : Infinity;
      const dr = right < ordered.length ? ordered[right]!.x - x : Infinity;
      if (Math.min(dl, dr) ** 2 > bound) break;
      const target = dl <= dr ? ordered[left--]! : ordered[right++]!;
      const dx = (target.x - x) ** 2,
        dy = (target.y - y) ** 2;
      const distance = continuous ? dx : dx + dy;
      if (distance < bound || (distance === bound && dy < tie)) {
        bound = distance;
        tie = dy;
        best = target;
      }
    }
    return best;
  };
}

function lowerBound(ordered: ChartTarget[], x: number) {
  let lo = 0,
    hi = ordered.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (ordered[mid]!.x < x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
