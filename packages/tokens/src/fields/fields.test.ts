import assert from "node:assert/strict";
import { test } from "node:test";
import { compositions, reviewTitles } from "./collection.js";
import {
  colourValue,
  compileField,
  cssBackground,
  encodeRGB,
  flatField,
  paperAge,
  fromLinear,
  mapGamut,
  pixel,
  qualifyRegion,
  patternIds,
  withPattern,
  rasterize,
  series,
  tileShapes,
  toDTCG,
  toLinear,
  type Field,
  type Gradient,
  type Space,
  type Triple,
} from "./index.js";

const frame = { width: 160, height: 90 };
const full = { x: 0, y: 0, width: 1, height: 1 };
const base: Gradient = {
  kind: "linear",
  angle: 90,
  space: "srgb-linear",
  stops: [
    { position: 0, color: "#000000" },
    { position: 1, color: "#ffffff" },
  ],
};
const field = (layer: Gradient): Field => ({ ground: "#000000", layers: [layer] });
const near = (a: number, b: number, tolerance = 1e-6) => assert.ok(Math.abs(a - b) < tolerance, `${a} vs ${b}`);

test("D65 conversions agree with reference primaries, neutral and transfer-function midpoints", () => {
  near(pixel("#808080").rgb[0], 0.2158605001);
  const red = fromLinear("oklab", [1, 0, 0]);
  [0.62795536, 0.22486306, 0.1258463].forEach((value, i) => near(red[i]!, value));
  const spaces: Space[] = ["srgb", "srgb-linear", "display-p3", "oklab", "oklch"];
  for (const space of spaces) {
    for (const rgb of [
      [1, 0, 0],
      [0.2, 0.7, 0.9],
      [0.005, 0.002, 0.001],
      [1, 1, 1],
    ] satisfies Triple[]) {
      const result = toLinear(space, fromLinear(space, rgb));
      rgb.forEach((value, i) => near(result[i]!, value));
    }
  }
  assert.ok(toLinear("display-p3", [1, 0, 0])[0] > 1.22);
  near(encodeRGB([0.5, 0.5, 0.5])[0], 0.73535698);
  assert.deepEqual(mapGamut([-1, 0.5, 2], "clip"), [0, 0.5, 1]);
  const wide = toLinear("display-p3", [1, 0.25, 0]);
  const reduced = mapGamut(wide, "reduce-chroma");
  near(fromLinear("oklab", reduced)[0], fromLinear("oklab", wide)[0]);
  assert.ok(reduced.every((v) => v >= 0 && v <= 1));
});

test("projection respects aspect ratio, polar angles use noon and stops are right-continuous", () => {
  const horizontal = compileField(field(base), frame);
  near(horizontal(0.25, 0.9).rgb[0], 0.25);
  near(compileField(field({ ...base, angle: 0 }), frame)(0.8, 0.2).rgb[0], 0.8);
  const radial = {
    kind: "radial",
    centre: { x: 0.5, y: 0.5 },
    radii: { x: 0.25, y: 0.5 },
    space: base.space,
    stops: base.stops,
  } as const;
  near(compileField(field(radial), frame)(0.625, 0.5).rgb[0], 0.5);
  const conic = { kind: "conic", centre: radial.centre, angle: 0, space: base.space, stops: base.stops } as const;
  near(compileField(field(conic), frame)(1, 0.5).rgb[0], 0.25);
  const cut = {
    ...base,
    stops: [
      { position: 0.25, color: "#212121" },
      { position: 0.5, color: "#212121" },
      { position: 0.5, color: "#ffffff" },
    ],
  };
  const sample = compileField(field(cut), frame);
  near(sample(0, 0.5).rgb[0], pixel("#212121").rgb[0]);
  near(sample(0.5, 0.5).rgb[0], 1);
  assert.match(cssBackground(field(radial))!, /ellipse 25% 50%/);
  assert.match(cssBackground(field(conic))!, /conic-gradient\(from 0deg/);
});

test("interpolation is premultiplied and compositing is ordered in linear light", () => {
  const transparent = {
    ...base,
    stops: [
      { position: 0, color: "#ff000000" },
      { position: 1, color: "#0000ff" },
    ],
  };
  const midpoint = compileField(field(transparent), frame)(0.5, 0.5);
  assert.deepEqual(midpoint.rgb, [0, 0, 0.5]);
  const red = {
    ...base,
    stops: [
      { position: 0, color: "#ff000080" },
      { position: 1, color: "#ff000080" },
    ],
  };
  const over = compileField({ ground: "#000000", layers: [transparent, red] }, frame)(1, 0.5);
  near(over.rgb[0], 128 / 255);
  near(over.rgb[2], 127 / 255);
  const polar: Gradient = {
    ...base,
    space: "oklch",
    stops: [350, 10].map((h, i) => ({ position: i, color: { colorSpace: "oklch", components: [0.6, 0.1, h] } })),
  };
  const hue = fromLinear("oklch", compileField(field(polar), frame)(0.5, 0.5).rgb)[2];
  assert.ok(hue < 0.001 || hue > 359.999);
  const neutral = compileField(field({ ...polar, stops: [{ position: 0, color: "#777777" }, polar.stops[1]!] }), frame)(
    0.5,
    0.5,
  );
  near(fromLinear("oklch", neutral.rgb)[2], 10, 0.001);
});

test("a four-vertex mesh reproduces corners, midpoint and adjacent patch boundaries", () => {
  const tile: Field = {
    ground: "#ffffff",
    layers: [
      {
        kind: "mesh",
        rows: [
          ["#000000", "#ff0000", "#ffffff"],
          ["#00ff00", "#0000ff", "#ffffff"],
        ],
      },
    ],
  };
  const sample = compileField(tile, frame);
  assert.deepEqual(sample(0.25, 0.5).rgb, [0.25, 0.25, 0.25]);
  assert.deepEqual(sample(0.5, 0).rgb, [1, 0, 0]);
  near(sample(0.5 - 1e-7, 0.5).rgb[2], sample(0.5 + 1e-7, 0.5).rgb[2]);
  assert.equal(cssBackground(tile), null);
  const dtcg = toDTCG(tile);
  const vertices = dtcg.field["mesh-1"] as Record<string, unknown>;
  assert.equal(Object.keys(vertices).length, 6);
  assert.deepEqual(vertices["vertex-2-2"], { $type: "color", $value: colourValue("#0000ff") });
});

test("continuous linear region bound accounts for stops and interior luminance crossings", () => {
  const g = field(base);
  assert.equal(qualifyRegion(g, frame, full, "#808080").minimum, 1);
  const report = qualifyRegion(g, frame, { ...full, width: 0.1 }, "#ffffff");
  near(report.minimum, 7);
  assert.equal(report.verdict, "guaranteed");
  const spikes = field({
    ...base,
    stops: [
      base.stops[0]!,
      { position: 0.374, color: "#ffffff" },
      { position: 0.375, color: "#000000" },
      { position: 1, color: "#000000" },
    ],
  });
  assert.equal(qualifyRegion(spikes, frame, full, "#ffffff").minimum, 1);
  assert.equal(qualifyRegion(spikes, frame, full, "#ffffff").verdict, "below-threshold");
  const cut = field({
    ...base,
    stops: [
      { position: 0, color: "#000000" },
      { position: 0.5, color: "#000000" },
      { position: 0.5, color: "#777777" },
      { position: 0.5, color: "#ffffff" },
      { position: 1, color: "#ffffff" },
    ],
  });
  const jump = qualifyRegion(cut, frame, full, "#777777", 4);
  assert.equal(jump.verdict, "guaranteed");
  assert.ok(jump.minimum > 4);
  const flat = qualifyRegion({ ground: "#000000", layers: [] }, frame, full, "#ffffff");
  assert.equal(flat.minimum, 21);
  const graphic = { ...g, material: { kind: "halftone", frequency: 24, strength: 0.3, seed: 1 } } as const;
  const estimate = qualifyRegion(graphic, frame, full, "#ffffff", 4.5, 9);
  assert.equal(estimate.method, "sampled");
  assert.equal(estimate.samples, 81);
  assert.equal(estimate.verdict, "below-threshold");
  assert.equal(qualifyRegion(graphic, frame, { ...full, width: 0.03 }, "#ffffff").verdict, "sampled-pass");
});

test("print screens leave distinct, repeatable marks on the same ink", () => {
  const signatures = new Set<string>();
  for (const kind of ["rings", "numerals", "diamonds", "scanlines"] as const) {
    const field = { ground: "#ffffff", layers: [], material: { kind, frequency: 6, strength: 0.8, seed: 39 } };
    const pixels = rasterize(field, { width: 48, height: 48 });
    signatures.add(Buffer.from(pixels).toString("base64"));
    const red = pixels.filter((_value, index) => index % 4 === 0);
    assert.ok(Math.max(...red) - Math.min(...red) > 60);
    assert.deepEqual(pixels, rasterize(structuredClone(field), { width: 48, height: 48 }));
  }
  assert.equal(signatures.size, 4);
});

test("facets preserve continuous colour at zero mix and sample one colour per tile at full mix", () => {
  const size = { width: 96, height: 48 };
  const wash = field({ ...base, angle: 145 });
  const signatures = new Set<string>();
  for (const shape of tileShapes) {
    const mosaic = { shape, cells: 4, mix: 1 };
    const tiled = { ...wash, mosaic };
    const sample = compileField(tiled, size);
    // Points (2.1, 3.8) and (2.3, 4.1) lie inside the same tile in all four grids (pitch 12 px).
    assert.deepEqual(sample(2.1 / 96, 3.8 / 48), sample(2.3 / 96, 4.1 / 48));
    assert.notDeepEqual(sample(0, 0), sample(1, 1));
    signatures.add(Buffer.from(rasterize(tiled, size)).toString("base64"));
    assert.deepEqual(rasterize({ ...wash, mosaic: { ...mosaic, mix: 0 } }, size), rasterize(wash, size));
    assert.equal(cssBackground(tiled), null);
    assert.equal(qualifyRegion(tiled, size, full, "#ffffff").method, "sampled");
    assert.deepEqual(toDTCG(tiled).field.$extensions, { "com.alien6.elea.chromatic-fields": { version: 1, field: tiled } });
    assert.equal(cssBackground({ ...wash, mosaic: { ...mosaic, mix: 0 } }), cssBackground(wash));
  }
  assert.equal(signatures.size, tileShapes.length);
  for (const cells of [0, 2.5, 81]) {
    assert.throws(() => compileField({ ...wash, mosaic: { shape: "bricks", cells, mix: 1 } }, size));
  }
  assert.throws(() => compileField({ ...wash, mosaic: { shape: "diamonds", cells: 8, mix: NaN } }, size));
});

test("a coloured screen fades to unprinted paper and preserves pitch in proportionally scaled frames", () => {
  const size = { width: 120, height: 360 };
  const drawing: Field = { ground: "#173140", layers: [] };
  const screen = { kind: "triangles", frequency: 12, strength: 0.6, seed: 2, ink: "#e5bfab", scale: "short-edge", fade: 0.12 } as const;
  const rendered = compileField({ ...drawing, material: screen }, size);
  const larger = compileField({ ...drawing, material: screen }, { width: 240, height: 720 });
  const base = pixel(drawing.ground);
  assert.deepEqual(rendered(0.45, 0), base);
  assert.deepEqual(rendered(0.55, 1), base);
  const samples = Array.from({ length: 60 }, (_, i) => rendered(i / 60, 0.514).rgb[0]);
  assert.ok(Math.max(...samples) - Math.min(...samples) > 0.1);
  assert.deepEqual(larger(0.42, 0.514), rendered(0.42, 0.514));
  assert.throws(() => compileField({ ...drawing, material: { ...screen, fade: 0.6 } }, size));
  assert.throws(() => compileField({ ...drawing, material: { ...screen, ink: "#00000050" } }, size));
});

test("the atlas regenerates deterministically and keeps every family and use represented", () => {
  assert.equal(compositions.length, 36);
  assert.equal(new Set(compositions.map((c) => c.title)).size, 36);
  for (const family of new Set(compositions.map((c) => c.family))) {
    assert.equal(new Set(compositions.filter((c) => c.family === family).map((c) => c.use)).size, 3);
  }
  assert.equal(new Set(reviewTitles).size, 12);
  for (const c of compositions) {
    assert.ok(c.field.material && c.field.material.strength > 0);
    const data = rasterize(c.field, { width: 12, height: 16 }, "clip", true);
    const copy = structuredClone(c.field);
    assert.deepEqual(data, rasterize(copy, { width: 12, height: 16 }, "clip", true));
    assert.deepEqual(toDTCG(copy).field.ground, { $type: "color", $value: colourValue(c.field.ground) });
  }
  const exportToken = toDTCG(field(base)).field["ramp-1"];
  assert.deepEqual(exportToken, {
    $type: "gradient",
    $value: base.stops.map((s) => ({ position: s.position, color: colourValue(s.color) })),
  });
  assert.equal(colourValue({ colorSpace: "oklch", components: [0.5, 0.1, -10] }).components[2], 350);
});

test("malformed coordinates, dimensions, stops, geometry and sampling budgets are rejected", () => {
  assert.throws(() => pixel("red"));
  assert.throws(() => pixel({ colorSpace: "srgb", components: [2, 0, 0] }));
  assert.throws(() => pixel({ colorSpace: "oklch", components: [0.5, -1, 0] }));
  assert.throws(() => pixel({ colorSpace: "oklab", components: [0.5, 1e305, 1e305] }));
  assert.throws(() => compileField(field({ ...base, angle: NaN }), frame));
  assert.throws(() => compileField(field({ ...base, stops: [] }), frame));
  assert.throws(() => compileField(field({ ...base, stops: [...base.stops].reverse() }), frame));
  assert.throws(() => compileField({ ground: "#ffffff00", layers: [] }, frame));
  assert.throws(() => compileField({ ground: "#121212", layers: [{ kind: "mesh", rows: [["#ffffff"]] }] }, frame));
  assert.throws(() => compileField(field(base), { width: 0, height: 1 }));
  assert.throws(() => compileField(field(base), frame)(NaN, 0));
  assert.throws(() => qualifyRegion(field(base), frame, { ...full, x: 0.2 }, "#ffffff"));
  assert.throws(() => qualifyRegion(field(base), frame, full, "#ffffff50"));
  assert.throws(() => qualifyRegion(field(base), frame, full, "#ffffff", 1, 1000));
  assert.throws(() => rasterize(field(base), { width: 99999, height: 99999 }));
});

test("every catalogue colour field excludes the authored screen and mosaic", () => {
  for (const { field, gradient, pattern } of compositions) {
    assert.deepEqual(gradient, { ground: field.ground, layers: field.layers });
    assert.ok(field.material);
    assert.deepEqual(withPattern(gradient, pattern), field);
  }
  const plate = compositions.find(item => item.field.mosaic)!;
  for (const id of patternIds) {
    const decorated = withPattern(plate.gradient, id);
    assert.deepEqual(withPattern(decorated, "none"), plate.gradient);
    assert.notDeepEqual(rasterize(decorated, frame), rasterize(plate.gradient, frame));
  }
  assert.deepEqual(withPattern(plate.gradient, { material: plate.field.material!, mosaic: plate.field.mosaic }), plate.field);
  assert.throws(() => withPattern(plate.gradient, "missing" as never));
});

test("white ink uses the same numeral drawing and retains the ground through its margins", () => {
  const gradient = { ground: "#808080", layers: [] };
  const frame = { width: 144, height: 96 };
  const dark = rasterize(withPattern(gradient, "numerals"), frame);
  const white = rasterize(withPattern(gradient, "numerals", true), frame);
  let marks = 0;
  for (let i = 0; i < dark.length; i += 4) {
    if (dark[i]! < 127) {
      marks++;
      assert.ok(white[i]! > 128);
    }
  }
  assert.ok(marks > 100);
  assert.deepEqual(withPattern(gradient, "none", true), gradient);
  const mosaic = withPattern(gradient, "mosaic-bricks");
  assert.deepEqual(withPattern(mosaic, undefined, true), mosaic);
});

test("a flat field holds exactly its blocks, with hard edges, and validates like any field", () => {
  const blocks = ["#ff2a6d", "#ffd400", "#00a8e8"];
  const field = flatField(blocks, 90);
  const sample = compileField(field, frame);
  const seen = [0.1, 0.32, 0.34, 0.66, 0.68, 0.9].map((x) => encodeRGB(sample(x, 0.5).rgb).map((v) => Math.round(v * 255)));
  assert.deepEqual(seen[0], seen[1]);
  assert.deepEqual(seen[2], seen[3]);
  assert.deepEqual(seen[4], seen[5]);
  assert.equal(new Set(seen.map(String)).size, 3);
  assert.ok(cssBackground(field)?.startsWith("linear-gradient(90deg"));
  assert.deepEqual(flatField(["#000000", "#ffffff"], 180, [0.25]).layers[0]!.kind, "linear");
  assert.throws(() => flatField(["#000000"]), RangeError);
  assert.throws(() => flatField(blocks, 90, [0.6, 0.4]), RangeError);
  assert.throws(() => flatField(blocks, 90, [0.5]), RangeError);
});
test("a halftone screen takes an angle and a coverage, both exact and bounded", () => {
  const ground = "#ffffff";
  const screen = (extra: object): Field => ({
    ground, layers: [],
    material: { kind: "halftone", drawing: 2, frequency: 8, strength: 1, seed: 1, ink: "#000000", scale: "short-edge", ...extra },
  });
  const ink = (field: Field) => {
    const sample = compileField(field, { width: 64, height: 64 });
    let total = 0;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) total += 1 - sample((x + 0.5) / 64, (y + 0.5) / 64).rgb[0];
    return total / 4096;
  };
  assert.ok(Math.abs(ink(screen({ coverage: 0.2 })) - 0.2) < 0.03);
  assert.ok(Math.abs(ink(screen({ coverage: 0.5 })) - 0.5) < 0.05);
  const rotated = rasterize(screen({ coverage: 0.3, angle: 30 }), { width: 32, height: 32 });
  assert.notDeepEqual(rotated, rasterize(screen({ coverage: 0.3 }), { width: 32, height: 32 }));
  assert.deepEqual(rotated, rasterize(screen({ coverage: 0.3, angle: 30 }), { width: 32, height: 32 }));
  assert.throws(() => compileField(screen({ coverage: 0.9 }), frame), RangeError);
  assert.throws(() => compileField(screen({ angle: NaN }), frame), RangeError);
  assert.throws(() => compileField(screen({ coverage: 0.3, drawing: 1 }), frame), RangeError);
});
test("a series never repeats a ground between neighbours and registers every copy differently", () => {
  const palette = ["#ff2a6d", "#ffd400", "#00a8e8", "#7bd500", "#ff7a00"];
  for (const columns of [1, 3, 4, 6]) for (const seed of [0, 1, 7, 41]) {
    const copies = series(palette, 12, { columns, seed });
    assert.equal(copies.length, 12);
    copies.forEach((copy, i) => {
      if (i % columns) assert.notEqual(copy.ground, copies[i - 1]!.ground);
      if (i >= columns) assert.notEqual(copy.ground, copies[i - columns]!.ground);
      assert.equal(new Set([copy.ground, ...copy.blocks]).size, 3);
      const size = Math.hypot(copy.registration.x, copy.registration.y);
      assert.ok(size >= 0.01 - 1e-12 && size <= 0.04 + 1e-12);
    });
    assert.equal(new Set(copies.map((c) => `${c.registration.x.toFixed(6)},${c.registration.y.toFixed(6)}`)).size, 12);
  }
  assert.deepEqual(series(palette, 8, { columns: 4, seed: 3 }), series(palette, 8, { columns: 4, seed: 3 }));
  assert.notDeepEqual(series(palette, 8, { columns: 4, seed: 3 }), series(palette, 8, { columns: 4, seed: 4 }));
  assert.equal(series(palette, 5, { blocks: 3 })[0]!.blocks.length, 3);
  for (const bad of [
    () => series(["#000000", "#ffffff"], 4),
    () => series(["#000000", "#000000", "#ffffff"], 4),
    () => series(palette, 0),
    () => series(palette, 4, { blocks: 5 }),
    () => series(palette, 4, { registration: { min: 0.05, max: 0.01 } }),
  ])
    assert.throws(bad, RangeError);
});

test("paperAge layers stains, folds and worn edges over the stock, and is deterministic", () => {
  const field = paperAge("#eee3c8", { seed: 5, wear: 0.6, stains: 3, folds: 2 });
  assert.equal(field.ground, "#eee3c8");
  assert.equal(field.layers.length, 3 + 2 + 1);
  assert.deepEqual(paperAge("#eee3c8", { seed: 5 }), paperAge("#eee3c8", { seed: 5 }));
  assert.notDeepEqual(paperAge("#eee3c8", { seed: 5 }), paperAge("#eee3c8", { seed: 6 }));
  assert.match(String(cssBackground(field)), /radial-gradient/);
  assert.equal(paperAge("#eee3c8", { wear: 0, stains: 0, folds: 0 }).layers.length, 1);
  const clean = rasterize(paperAge("#eee3c8", { wear: 0 }), frame);
  const worn = rasterize(paperAge("#eee3c8", { wear: 1 }), frame);
  assert.notDeepEqual(clean, worn);
  assert.throws(() => paperAge("#eee3c8", { wear: 2 }), RangeError);
  assert.throws(() => paperAge("#eee3c8", { folds: 9 }), RangeError);
  assert.throws(() => paperAge("#eee3c8", { tint: "brown" }), TypeError);
});
