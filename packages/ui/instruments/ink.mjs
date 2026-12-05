// Mix a continuous ink tone with the relief lines, at source coordinates so a
// cropped proof has the same screen phase as the edition.
export function reliefCoverage(value, x, y, toneWeight = 0.62, frequency = 1.47) {
  const screen = 0.5 + 0.46 * Math.sin((x * 0.26 + y) * frequency + 0.9 * Math.sin(x * 0.019) + 0.6 * value);
  const tone = Math.max(0, Math.min(1, (0.89 - value) / 0.77));
  const hatch = Math.max(0, Math.min(1, (tone - screen) * 3.2 + 0.5));
  return toneWeight * tone + (1 - toneWeight) * hatch;
}

export function screenCoverage(light, x, y, pitch, negative) {
  const angle = 0.31;
  const u = ((x * Math.cos(angle) + y * Math.sin(angle)) * 2 * Math.PI) / pitch;
  const v = ((y * Math.cos(angle) - x * Math.sin(angle)) * 2 * Math.PI) / pitch;
  const screen = 0.5 + 0.24 * (Math.cos(u) + Math.cos(v));
  return Math.max(0, Math.min(1, ((negative ? light : 1 - light) - screen) * 3.2 + 0.49));
}
