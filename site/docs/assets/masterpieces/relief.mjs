// Mix a continuous ink tone with the relief lines, at source coordinates so a
// cropped proof has the same screen phase as the edition.
export function reliefCoverage(value, x, y, toneWeight = 0.62, frequency = 1.47) {
  const screen = 0.5 + 0.46 * Math.sin((x * 0.26 + y) * frequency + 0.9 * Math.sin(x * 0.019) + 0.6 * value);
  const tone = Math.max(0, Math.min(1, (0.89 - value) / 0.77));
  const hatch = Math.max(0, Math.min(1, (tone - screen) * 3.2 + 0.5));
  return toneWeight * tone + (1 - toneWeight) * hatch;
}

export const reliefPlates = {
  "collins-cut": {
    source: "../photographs/portrait.png",
    width: 1024,
    height: 1024,
    viewBox: "0 0 320 320",
    outline:
      "M 117 20 Q 146 -1 168 17 Q 183 21 187 44 Q 194 64 180 77 L 172 83 Q 170 99 161 107 L 160 115 Q 180 128 191 146 Q 213 155 219 184 L 227 215 Q 255 210 275 219 Q 314 231 314 288 L 320 320 H 10 L 13 237 Q 15 190 35 159 Q 49 144 70 132 Q 74 105 93 98 L 114 94 L 111 78 Q 94 72 96 53 Q 91 33 117 20 Z",
    pigment: [20, 32, 67],
    paper: [246, 232, 200],
    crop: {
      left: 30,
      top: 15,
      width: 990,
      height: 1009,
    },
  },
  "checklist-cut": {
    source: "cockpit.webp",
    width: 1300,
    height: 900,
    viewBox: "0 0 650 450",
    outline:
      "M 143 224 L 150 215 210 199 219 199 239 231 Q 254 218 263 232 L 279 230 280 235 270 239 Q 284 254 274 268 L 258 256 276 290 270 300 214 324 254 339 260 332 299 356 Q 283 384 267 388 Q 214 365 187 329 L 165 303 Q 157 283 169 288 L 175 287 148 246 Z",
    pigment: [139, 34, 24],
    paper: [255, 183, 123],
    crop: {
      left: 280,
      top: 390,
      width: 326,
      height: 400,
    },
  },
  "cockpit-ink": {
    source: "cockpit.webp",
    width: 1041,
    height: 683,
    viewBox: "0 0 650 450",
    outline: "M0 0H650V450H0Z",
    pigment: [48, 28, 83],
    paper: [251, 203, 166],
    crop: {
      left: 0,
      top: 0,
      width: 1041,
      height: 683,
    },
  },
};

export function screenCoverage(light, x, y, pitch, negative) {
  const angle = 0.31;
  const u = ((x * Math.cos(angle) + y * Math.sin(angle)) * 2 * Math.PI) / pitch;
  const v = ((y * Math.cos(angle) - x * Math.sin(angle)) * 2 * Math.PI) / pitch;
  const screen = 0.5 + 0.24 * (Math.cos(u) + Math.cos(v));
  return Math.max(0, Math.min(1, ((negative ? light : 1 - light) - screen) * 3.2 + 0.49));
}
