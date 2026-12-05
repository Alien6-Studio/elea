// The three maquettes are swept metal sections. Each section carries the
// reflection of the same three studio lights in its own surface normal.
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const dest = fileURLToPath(
  new URL("../../../docs/assets/masterpieces/", import.meta.url),
);
const tau = 2 * Math.PI;
const { sin, cos, abs, exp, max, min, pow } = Math;
const signed = (x, p) => Math.sign(x) * pow(abs(x), p);
const normalize = ([x, y, z]) => {
  const d = Math.hypot(x, y, z);
  return [x / d, y / d, z / d];
};
const rotate = ([x, y, z], a, b, c) => {
  const u = x * cos(a) - y * sin(a),
    v = x * sin(a) + y * cos(a);
  const w = z * cos(b) - u * sin(b),
    k = u * cos(b) + z * sin(b);
  return [k, v * cos(c) - w * sin(c), v * sin(c) + w * cos(c)];
};

function frameSurface(study, j, rings) {
  const f = j / (rings - 1),
    angle = study === 0 ? f * 1.02 : study === 1 ? f * 0.16 : f * 2.15;
  const depth = (f - 0.5) * [2.62, 3.8, 1.8][study];
  const radius =
    [0.95, 0.98, 1.08][study] *
    (1 + (study === 2 ? 0.29 * cos(f * 3.4) : 0.06 * sin(4 * f)));
  return function point(t, u) {
    const curve = (t) => [
      signed(cos(t), [0.58, 0.29, 0.88][study]) * radius,
      signed(sin(t), [0.58, 0.42, 0.9][study]) *
        radius *
        [1.23, 1.5, 0.87][study],
    ];
    const [x, y] = curve(t),
      next = curve(t + 0.0002),
      prev = curve(t - 0.0002);
    const n = normalize([next[1] - prev[1], prev[0] - next[0], 0]);
    const wall = [0.165, 0.195, 0.23][study] * (1 + 0.23 * sin(t * 2 + f * 3));
    const lip = (1 + 0.025 * cos(t * 11 + f)) * signed(cos(u), 0.69) * wall;
    const shape = rotate(
      [x + n[0] * lip, y + n[1] * lip, 0.091 * signed(sin(u), 0.69)],
      angle,
      0,
      0,
    );
    return [
      shape[0] + 0.23 * sin(f * 3.5),
      shape[1] + 0.28 * (f - 0.5),
      shape[2] + depth,
    ];
  };
}

function sculpt(study, view, width, height, incidence = 0) {
  const lightAngle = (incidence * Math.PI) / 180;
  const faces = [],
    rings = [7, 11, 8][study];
  const grid = 176,
    bevel = 24;
  const detail = view === "detail";
  const yaw = [-0.73, -0.87, 0.44][study];
  const pitch = [-0.26, 0.29, -0.36][study];
  const roll = [0.26, -0.18, -0.65][study] + (detail ? -0.46 : 0);
  for (let j = 0; j < rings; j++) {
    const f = j / (rings - 1);
    const surface = frameSurface(study, j, rings);
    const point = (t, u) => rotate(surface(t, u), roll, yaw, pitch);
    const vertices = [];
    for (let i = 0; i < grid; i++)
      for (let k = 0; k < bevel; k++) {
        const t = ((i + 0.27) * tau) / grid,
          u = ((k + 0.23) * tau) / bevel;
        const p = point(t, u),
          a = point(t + 0.0002, u),
          b = point(t, u + 0.0002);
        const d = a.map((v, q) => v - p[q]),
          e = b.map((v, q) => v - p[q]);
        const [nx, ny, nz] = normalize([
          d[1] * e[2] - d[2] * e[1],
          d[2] * e[0] - d[0] * e[2],
          d[0] * e[1] - d[1] * e[0],
        ]);
        const [rx, ry, rz] = rotate(
          [2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1],
          0,
          lightAngle,
          lightAngle * 0.4,
        );
        const strip = (a, b) => exp((-a * a) / b);
        const soft =
          0.13 +
          0.62 * strip(ry - 0.44 + 0.2 * rx, 0.16) +
          0.42 * strip(rx + 0.72, 0.038);
        const white =
          1.04 * strip(ry - 0.45 + rx * 0.48, 0.006) +
          0.89 * strip(rx - 0.13 + ry * 0.39, 0.0027);
        const cool =
          0.91 *
          strip(rx + 0.46 - ry * 0.31, 0.07) *
          (0.4 + 0.6 * strip(rz, 0.42));
        const hot = 1.02 * strip(ry + 0.32 + 0.42 * rx, 0.041);
        const ao = 0.7 + 0.3 * f;
        const color = [
          18 + 63 * soft + 175 * white + 14 * cool + 175 * hot,
          24 + 77 * soft + 180 * white + 112 * cool + 74 * hot,
          26 + 81 * soft + 174 * white + 147 * cool + 22 * hot,
        ].map((v) => min(254, v * ao));
        const perspective = 7.8 / (7.8 - p[2]);
        const scale = min(width * 0.26, height * 0.33) * (detail ? 2.45 : 1);
        const sx = width * (detail ? 0.32 : 0.5) + p[0] * scale * perspective,
          sy = height * (detail ? 0.6 : 0.49) - p[1] * scale * perspective;
        vertices.push({ x: sx, y: sy, z: p[2], color });
      }
    const at = (i, k) => vertices[(i % grid) * bevel + (k % bevel)];
    for (let i = 0; i < grid; i++)
      for (let k = 0; k < bevel; k++) {
        const a = at(i, k),
          b = at(i + 1, k),
          c = at(i + 1, k + 1),
          d = at(i, k + 1);
        faces.push([a, b, c], [a, c, d]);
      }
  }
  const pixels = Buffer.alloc(width * height * 3),
    zbuf = new Float32Array(width * height).fill(-Infinity);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const u = x / width,
        v = y / height;
      const glow = exp(-((u - 0.62) ** 2 / 0.1 + (v - 0.41) ** 2 / 0.18));
      const amber = exp(-((u - 0.67) ** 2 / 0.035 + (v - 0.77) ** 2 / 0.016));
      const shaft = exp(-((v - 0.74 + 0.31 * u) ** 2 / 0.0018)) * glow;
      const ix = (width * y + x) * 3;
      pixels[ix] = 10 + 13 * glow + 38 * amber + 10 * shaft;
      pixels[ix + 1] = 16 + 18 * glow + 16 * amber + 10 * shaft;
      pixels[ix + 2] = 18 + 19 * glow + 6 * amber + 9 * shaft;
    }
  for (const [a, b, c] of faces) {
    const den = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
    if (abs(den) < 0.002) continue;
    for (
      let y = max(0, Math.ceil(min(a.y, b.y, c.y)));
      y <= min(height - 1, Math.floor(max(a.y, b.y, c.y)));
      y++
    )
      for (
        let x = max(0, Math.ceil(min(a.x, b.x, c.x)));
        x <= min(width - 1, Math.floor(max(a.x, b.x, c.x)));
        x++
      ) {
        const s = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / den;
        const t = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / den,
          h = 1 - s - t;
        if (s < 0 || t < 0 || h < 0) continue;
        const z = s * a.z + t * b.z + h * c.z,
          ix = y * width + x;
        if (z <= zbuf[ix]) continue;
        zbuf[ix] = z;
        for (let q = 0; q < 3; q++)
          pixels[ix * 3 + q] = s * a.color[q] + t * b.color[q] + h * c.color[q];
      }
  }
  if (detail) {
    // Put the brushed grain on the visible metal. Depth bends the tooling
    // marks over the bevel instead of laying a texture over the photograph.
    for (let i = 0; i < zbuf.length; i++) {
      const depth = zbuf[i];
      if (!Number.isFinite(depth)) continue;
      const x = i % width,
        y = Math.floor(i / width);
      const grain = (sin(x * 135.7 + y * 13.9) * 8952.6) % 1;
      const striation = sin(y * 1.65 + x * 0.16 + depth * 56) * 2.8 + grain * 5;
      for (let channel = 0; channel < 3; channel++) {
        const tone = pixels[i * 3 + channel] / 255;
        const lamp = [1.29, 1.08, 0.84][channel];
        pixels[i * 3 + channel] = min(
          255,
          max(0, 7 + 236 * lamp * pow(tone, 1.52) + striation),
        );
      }
    }
  }
  return sharp(pixels, { raw: { width, height, channels: 3 } });
}
export async function sculptureStudies() {
  const prints = {};
  for (const [study, name] of ["torsion", "colonnade", "coil"].entries()) {
    prints[name] = await sculpt(study, "front", 1650, 1320)
      .resize(1320, 1056)
      .webp({ quality: 89 })
      .toBuffer();
  }
  return prints;
}

// Project the seven inner lips onto a screen behind the assembly. Only
// points lying inside every aperture receive the unobstructed beam.
export function exposure(incidence, maskOnly = false) {
  const slope = Math.tan((incidence * Math.PI) / 180);
  const frames = Array.from({ length: 7 }, (_, j) => {
    const surface = frameSurface(0, j, 7);
    const points = Array.from({ length: 176 }, (_, i) => {
      const [x, y, z] = surface((i * tau) / 176, Math.PI);
      const distance = 1.9 - z;
      return [
        (330 + 125 * (x + distance * slope)).toFixed(2),
        (205 - 125 * (y + distance * 0.09)).toFixed(2),
      ].join(",");
    });
    return "M" + points.join("L") + "Z";
  });
  const clips = frames
    .map(
      (d, i) =>
        '<clipPath id="frame' + i + '"><path d="' + d + '"/></clipPath>',
    )
    .join("");
  const rims = frames
    .map(
      (d) =>
        '<path d="' +
        d +
        '" fill="#e1a95e" fill-opacity=".09" stroke="#f8c58a" stroke-opacity=".42" stroke-width="1.2"/>',
    )
    .join("");
  const spot = frames.reduce(
    (beam, _, i) => '<g clip-path="url(#frame' + i + ')">' + beam + "</g>",
    '<rect width="660" height="420" fill="url(#emulsion)"/>',
  );
  if (maskOnly) {
    const mask =
      '<svg xmlns="http://www.w3.org/2000/svg" width="660" height="420"><defs>' +
      clips +
      '</defs><rect width="100%" height="100%" fill="black"/>' +
      spot.replace("url(#emulsion)", "white") +
      "</svg>";
    return sharp(Buffer.from(mask), { density: 144 });
  }
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="660" height="420"><defs>' +
    clips +
    '<linearGradient id="emulsion" x2=".8" y2="1"><stop stop-color="#f6ae66"/><stop offset=".48" stop-color="#fff5c3"/><stop offset="1" stop-color="#9ad7d0"/></linearGradient></defs><rect width="660" height="420" fill="#19211e"/>' +
    rims +
    spot +
    "</svg>";
  return sharp(Buffer.from(svg), { density: 120 });
}
async function renderEdition() {
  for (const angle of [-24, -12, 0, 12, 24]) {
    await sculpt(0, "detail", 1500, 900, angle)
      .resize(1160)
      .webp({ quality: 87 })
      .toFile(
        dest + "torsion-detail" + (angle === 0 ? "" : "-" + angle) + ".webp",
      );
    await exposure(angle)
      .webp({ quality: 88 })
      .toFile(dest + "exposure-" + angle + ".webp");
  }

  // Expose the common opening at equal angular intervals on a moving sheet.
  // Each stop advances the sheet; its optical density records accumulated light.
  const paperWidth = 1460,
    paperHeight = 610;
  const dose = new Float32Array(paperWidth * paperHeight);
  for (let index = 0; index <= 32; index++) {
    const angle = -24 + index * 1.5;
    const { data, info } = await exposure(angle, true)
      .resize(840, 534)
      .removeAlpha()
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const left = Math.round(20 + index * 17);
    for (let y = 0; y < info.height; y++)
      for (let x = 0; x < info.width; x++) {
        dose[(38 + y) * paperWidth + left + x] +=
          data[y * info.width + x] / 255;
      }
  }
  const paper = Buffer.alloc(paperWidth * paperHeight * 3);
  for (let index = 0; index < dose.length; index++) {
    const density = 1 - Math.exp(-dose[index] * 0.12);
    const x = index % paperWidth,
      y = Math.floor(index / paperWidth);
    const fleck = (Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1;
    const base = [228, 225, 199],
      dye = [13, 43, 51];
    for (let channel = 0; channel < 3; channel++) {
      paper[index * 3 + channel] =
        base[channel] + (dye[channel] - base[channel]) * density + fleck * 3;
    }
  }
  await sharp(paper, {
    raw: { width: paperWidth, height: paperHeight, channels: 3 },
  })
    .webp({ quality: 89 })
    .toFile(dest + "receiver-print.webp");

  // Project sections from the same swept lips as the bevel and receiving screen.
  const engrave = (x, y, z) =>
    [
      (360 + z * 154 + x * 70).toFixed(2),
      (153 - y * 78 + z * 8 + x * 12).toFixed(2),
    ].join(" ");
  const rings = [];
  for (let j = 6; j >= 0; j--) {
    const surface = frameSurface(0, j, 7);
    const lip = (u) =>
      "M" +
      Array.from({ length: 176 }, (_, k) =>
        engrave(...surface((k * tau) / 176, u)),
      ).join("L") +
      "Z";
    rings.push(
      '<path d="' +
        lip(0) +
        lip(Math.PI) +
        '" fill-rule="evenodd" fill="#d0d5c9" stroke="#38463f" stroke-width="1.25"/>',
    );
    for (let k = 0; k < 88; k++) {
      const t = (k * tau) / 88;
      rings.push(
        '<path d="M' +
          engrave(...surface(t, 0)) +
          "L" +
          engrave(...surface(t, Math.PI)) +
          '" fill="none" stroke="#52605a" stroke-width=".67"/>',
      );
    }
  }
  const engraving =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 295"><path d="M10 166L710 104 710 142 10 174Z" fill="#cf8a54" opacity=".34"/>' +
    rings.join("") +
    '<path d="M10 170L710 123" fill="none" stroke="#9e532f" stroke-dasharray="4 5"/></svg>';
  const { writeFile } = await import("node:fs/promises");
  await writeFile(dest + "optical-section.svg", engraving);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await renderEdition();
