// Swept frames and their projection on the receiver, shared by the proof press and the Studio.
export const tau = 2 * Math.PI;
const { sin, cos, abs, pow } = Math;
const signed = (x, p) => Math.sign(x) * pow(abs(x), p);
export const normalize = ([x, y, z]) => {
  const d = Math.hypot(x, y, z);
  return [x / d, y / d, z / d];
};
export const rotate = ([x, y, z], a, b, c) => {
  const u = x * cos(a) - y * sin(a),
    v = x * sin(a) + y * cos(a);
  const w = z * cos(b) - u * sin(b),
    k = u * cos(b) + z * sin(b);
  return [k, v * cos(c) - w * sin(c), v * sin(c) + w * cos(c)];
};

export function frameSurface(study, j, rings) {
  const f = j / (rings - 1),
    angle = f * [1.02, 0.16, 2.15][study];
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

export function projection(incidence, maskOnly = false, receiverDistance = 1.9) {
  const slope = Math.tan((incidence * Math.PI) / 180);
  const frames = Array.from({ length: 7 }, (_, j) => {
    const surface = frameSurface(0, j, 7);
    const points = Array.from({ length: 176 }, (_, i) => {
      const [x, y, z] = surface((i * tau) / 176, Math.PI);
      const distance = receiverDistance - z;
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
    return mask;
  }
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="660" height="420"><defs>' +
    clips +
    '<linearGradient id="emulsion" x2=".8" y2="1"><stop stop-color="#f6ae66"/><stop offset=".48" stop-color="#fff5c3"/><stop offset="1" stop-color="#9ad7d0"/></linearGradient></defs><rect width="660" height="420" fill="#19211e"/>' +
    rims +
    spot +
    "</svg>";
  return svg;
}
