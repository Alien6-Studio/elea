# Gradients API

A product can reuse the 36 fields from the [Light Atlas](research/light-and-chromatic-fields/atlas.md) or describe its own. Both public entry points work in Node and in a browser. The colour library, the named collection and React have independent imports.

Use the [visual utilities and image components](visual-utilities.md) to apply a named result directly in HTML or JSX.

## Define and sample a ramp

```js
import { compileField, cssBackground, encodeRGB, qualifyRegion, rasterize, toDTCG }
  from "@alien6-studio/elea-tokens/fields";

const field = {
  ground: "#000000",
  layers: [{
    kind: "linear", angle: 90, space: "srgb-linear",
    stops: [{ position: 0, color: "#000000" }, { position: 1, color: "#ffffff" }]
  }]
};
const frame = { width: 320, height: 180 };
const sample = compileField(field, frame);
const grey = encodeRGB(sample(0.5, 0.5).rgb);
Math.round(255 * grey[0]); // 188
const region = { x: 0, y: 0, width: 0.1, height: 1 };
const contrast = qualifyRegion(field, frame, region, "#ffffff", 4.5);
const background = cssBackground(field);
const pixels = rasterize(field, frame, "clip", true);
const tokens = toDTCG(field);
```

A sample returns linear sRGB and alpha. Geometry uses the frame's aspect ratio and normalized sample positions. Supply physical pixel dimensions to rasterize to RGBA8. Setting the interpolation space to encoded sRGB gives byte 128 at the same midpoint. Oklab gives about 99. In the example above the darkest tenth of the ramp admits a continuous lower bound of 7:1 for white text. Read the returned method, verdict and unrounded minimum.

## Reuse a gradient or a printed plate

```js
import { getComposition } from "@alien6-studio/elea-tokens/fields/collection";

import { rasterize, withPattern } from "@alien6-studio/elea-tokens/fields";

const plate = getComposition("occultation");
const smooth = plate.gradient;
const engraved = withPattern(smooth, "engraving");
const borrowed = withPattern(smooth, getComposition("pressure-bell").pattern);
const pixels = rasterize(plate.field, { width: 280, height: 1680 }, "clip", true);
```

A collection item exposes its public ID, family, title, intended use, smooth gradient, independent pattern recipe and finished field. The gradient contains the ground and ordered colour layers. The field also records the print screen and any mosaic chosen for that plate. Unknown IDs return `undefined`. Use the 280 × 1680 frame to reproduce the plate's painted area. The adjacent swatches and type belong to the Atlas layout.

| Input | Meaning |
| --- | --- |
| Linear, radial, conic | Supply an angle in degrees, ellipse centre and fractional radii, or centre and start angle. |
| Mesh | Supply a rectangular grid of colour vertices. Each cell blends its four corners. |
| Layers | Supply an opaque ground and an ordered array painted from back to front. |
| Mosaic and material | Tile geometry determines sample position. A print screen then adds ink. Their parameters travel separately. |
| Flat field | `flatField(["#ff2a6d", "#ffd400", "#00a8e8"], 90)` describes two or three flat blocks as hard-stop linear layers, so they pass through `compileField`, `rasterize`, `cssBackground`, `withPattern` and region qualification like any gradient. Optional `cuts` place the edges. |
| Screen angle and coverage | A drawing 2 material accepts `angle` in degrees and, for the halftone, `coverage` as the fraction of each cell the dot covers (0 to π/4). The dot is a constant size, so ink density is exact and testable. |
| Colour | Use a hex colour or a colour object with space, components and optional alpha. Interpolate in sRGB, linear sRGB, Display P3, Oklab or Oklch. |
| Output | Native CSS is available for representable backgrounds. A null result selects the raster path. At output, choose channel clipping or Oklch chroma reduction. |

## Contrast and token interchange

For solid fields and eligible opaque linear-light gradients, analytical bounds cover the declared rectangle. For layered fields, mesh, print screens and other nonlinear cases, a sampled pass covers the visited grid points. A failed sample identifies a real sub-threshold point. The default grid has 33 × 33 points.

The current print screens use `material.drawing: 2`. Numerals are drawn from ten custom outlines in groups of three. Engraving pairs a main stroke with a finer cut, woven alternates over and under, and the dot screen changes dot diameter over the plate. The gallery shows a detail of each drawing. Earlier recipes without a drawing number keep their original marks. Pass `withPattern(field, "numerals", true)` to print the same drawing with white ink. A mosaic changes where the field is sampled and has no ink of its own.

`toDTCG` writes standard gradient stops and colour vertices. The versioned group extension `com.alien6.elea.chromatic-fields` records geometry, interpolation, layer order, mosaics and ink. Save the frame, gamut method and dither choice alongside the group for pixel-identical replay. Consumers that only understand standard tokens can read the ramps. [Research and numerical comparisons](research/light-and-chromatic-fields.md)

## A series of variants

`series(palette, count, { columns, seed, blocks, registration })` returns `count` copies for one key image. Every copy has a `ground`, flat `blocks` that differ from it and from each other, and a `registration` offset in fractions of the shorter edge. The ground never equals the one to the left or above, with `columns` cells per row. Offsets follow golden-angle headings, so no two copies share one. The same arguments always give the same result. A palette needs at least three distinct colours and one more than `blocks`. Pass `registration` to the media `registration` operation, or to `copyStyle` from `@alien6-studio/elea-ui/editorial/series` for the variant grid described in [Visual utilities](visual-utilities.md).

## Aged paper

`paperAge(paper, { seed, wear, stains, folds, tint })` returns a field: the stock colour with soft radial stains, light and dark fold creases and darkened edges, all ordinary gradient layers. `wear` runs from 0 (clean stock) to 1, `stains` from 0 to 8, `folds` from 0 to 4. It needs no filter, so `cssBackground`, `rasterize` and the qualification tools handle it like any field. The same arguments always give the same sheet.
