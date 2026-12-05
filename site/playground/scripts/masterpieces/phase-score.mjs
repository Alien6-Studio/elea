import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { filmLoop, orbit } from "../../../../packages/ui/instruments/orbits.mjs";

// A synchronous reading of the same orbit as the instrument. Retiming each
// filament by s/8 aligns its azimuth to the reference filament before sampling.
const dest = fileURLToPath(
  new URL("../../../docs/assets/masterpieces/", import.meta.url),
);
const width = 1680,
  height = 660,
  samples = 950,
  filaments = 83;
const colors = [
  [210, 249, 108],
  [121, 192, 218],
  [218, 161, 250],
];
const ink = (a, b, f) =>
  "rgb(" + a.map((c, i) => Math.round(c * (1 - f) + b[i] * f)).join(",") + ")";
const strokes = [];
function point(t, offset, axis) {
  const spread = (1 - Math.cos(t)) / 2;
  const delta = (1 - spread) * offset * (3 / 8 - 1);
  const position = orbit(t - offset / 8, offset, 2, 3, delta);
  return [
    36 + ((width - 72) * t) / (2 * Math.PI),
    38 + (height - 76) * (0.5 + (position[axis] - 0.5) * 0.98),
  ];
}
const pair = (p) => p.map((x) => x.toFixed(2)).join(" ");
for (const axis of [0, 1]) {
  const tracks = [];
  for (let i = 0; i < filaments; i++) {
    const f = i / (filaments - 1),
      offset = (f - 0.5) * 2.65;
    const points = Array.from({ length: samples + 1 }, (_, k) =>
      point((k * 2 * Math.PI) / samples, offset, axis),
    );
    tracks.push(points);
    // Keep fine discrete hairs in the mass at maximum separation.
    const color = ink(colors[axis], colors[axis + 1], f);
    strokes.push(
      '<path stroke="' +
        color +
        '" opacity="' +
        (axis === 0 ? 0.73 : 0.97) +
        '" stroke-width="' +
        (i % 8 === 0 ? 1.9 : 1.04) +
        '" d="M' +
        points.map(pair).join("L") +
        '"/>',
    );
  }
  for (let k = 4; k < samples; k += 11) {
    strokes.push(
      '<path stroke="' +
        ink(colors[axis], colors[axis + 1], 0.5) +
        '" opacity=".19" stroke-width=".8" d="M' +
        tracks.map((points) => pair(points[k])).join("L") +
        '"/>',
    );
  }
}
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="' +
  width +
  '" height="' +
  height +
  '" fill="none"><rect width="100%" height="100%" fill="#181523"/>' +
  strokes.join("") +
  "</svg>";
await sharp(Buffer.from(svg))
  .webp({ quality: 92 })
  .toFile(dest + "phase-score.webp");

// A second exposure prints a complete outer filament at each stop of the
// cycle. The two sides of the fold retain a shared registration point.
async function exposeFilm(width, height, vertical, name) {
  const loops = [];
  for (let stop = 0; stop <= 132; stop++) {
    const time = stop / 132;
    for (const side of [-1, 1]) {
      const points = filmLoop(time, side, vertical).map(pair);
      const color =
        side === 1
          ? ink([138, 106, 223], [251, 141, 177], time)
          : ink([178, 245, 143], [139, 204, 249], time);
      loops.push(
        '<path d="M' +
          points.join("L") +
          'Z" stroke="' +
          color +
          '" stroke-width="' +
          (stop % 11 === 0 ? 1.7 : 1.04) +
          '" opacity="' +
          (stop % 11 === 0 ? 0.97 : 0.66) +
          '"/>',
      );
    }
  }
  const film =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    width +
    '" height="' +
    height +
    '" fill="none"><rect width="100%" height="100%" fill="#181523"/>' +
    loops.join("") +
    "</svg>";
  await sharp(Buffer.from(film))
    .webp({ quality: 93 })
    .toFile(dest + name + ".webp");
}
await exposeFilm(width, height, false, "phase-film");
await exposeFilm(640, 760, true, "phase-film-upright");

// At the seam the tube and axial oscillators both come back to zero.
// Draw their two coordinates together as the final unspread trace.
const knots = Array.from({ length: 721 }, (_, k) => {
  const t = (k * Math.PI) / 360;
  return pair([205 + 181 * Math.sin(2 * t), 102 + 88 * Math.sin(3 * t)]);
});
const seam =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 410 204" fill="none"><path stroke="#303129" stroke-width="2" d="M' +
  knots.join("L") +
  'Z"/><circle cx="205" cy="102" r="5" fill="#303129"/></svg>';
const { writeFile } = await import("node:fs/promises");
await writeFile(dest + "seam.svg", seam);
