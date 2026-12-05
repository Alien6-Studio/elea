---
title: Graphics qualification
description: Browser captures, numerical checks and measured SVG rendering costs for R07.
---

# Graphics qualification

![The same two synthetic tide gauges shown in Precision, Editorial and Instrument. The gap in the inner gauge is present in all three.](/assets/graphics/editions.png)

The three drawings use the same 98 records, plot dimensions and domains. Each station has a directly labelled strip and its own reporting count. The muted ribbon follows the prescribed bounds. The four short ticks along the lower rail identify missing inner-basin readings. Instrument adds ticks on the opposing rails. [Open this comparison in Graphics Studio](laboratory.md)

## Reading the plates

![Editorial tide plate with a two-hour gap in the inner basin and an uninterrupted outer harbour series.](/assets/graphics/tide.png)

At full width the half-hour samples are individually visible. The studio also offers an overlay for inspecting intersections between the two stations. Both versions were inspected at viewport widths of 390 and 1440 pixels. The strips were selected for the opening plate because each station can be followed across its reporting gap on a common scale. Four missing samples split the inner trace. Missing values and both bounds can be inspected below the drawing. The comparison uses the same smaller frame for every edition, so its axes and symbols remain readable side by side. [Graphics Atlas](atlas.md)

![Four computed constructions showing a rotating elliptical lattice, five-lobed polar harmonics, scalar isolines and a directional vector grid.](/assets/graphics/constructions.png)

The opening plate and the eight data charts use the theme accents for measured values. In light mode the series match the profile swatches. In dark mode they use the corresponding foreground inks. Across the 18 profile and appearance combinations in Chromium, the smallest contrast against the paper was 6.29 to 1 for the tidal observation outlines and 18.26 to 1 for labels. Heatmap cells and legend keys share a seven-step ramp. In Chromium, the four default constructions used the three profile inks in all nine site profiles, in light and dark appearance (72 comparisons).

The construction parameters are printed below the drawing. In Contour, the drawn lines are level sets of a sampled scalar function. In Vector, the short arrows around a stationary point preserve the drop in magnitude. The default strokes use the active theme on a transparent ground. Selecting a colour field samples its inks along those strokes. The specimens are mathematical or synthetic throughout.

## Numerical and browser checks

| Question | Check |
| --- | --- |
| Can a recipe be reproduced? | Replay the saved JSON, compare deterministic SVG strings, change the rotation and check that the geometry changes. Export an edited studio recipe and compare it with the standalone API. |
| Can an edition change a reading? | For every data mark, compare the exact table and projected coordinates of all three editions. Test the positive log domain, inverse mappings, UTC month ticks, common zero and inclusion of the last histogram edge. |
| What happens at a gap or outside the view? | Exercise an empty series, a single reading, an absent centre with valid bounds, a missing interval, signed values, a clipped annotation and a 25,000-point series in a 280 × 200 drawing. Invalid bounds and incompatible scales are rejected. |
| What survives without a browser? | Compile the scene and serialize SVG in Node. Render the React figure on the server. Embed two figures and verify that their clipping and description IDs differ. Install the packed adapter in React 18 and 19 consumers. |
| Can the reader navigate the result? | Open the table from the keyboard, advance to the second page and read the missing samples. The server-rendered atlas exposes all thirteen figures and the remaining readings through native disclosures with scripting disabled. |
| Are the studio and component examples live? | Switch paper, expression, scale, annotation, domain, series or frequency. Compare the downloaded SVG with the recipe, reload a saved construction and reject a malformed file. Check the component guide’s source after changing its expression. |

All nine R07 journeys passed on Chromium, Firefox and WebKit in the project’s pinned Playwright Linux image (27 runs). Each engine compared the opening chart and all eight data plates against the nine site profiles in both appearances, including their legend keys. The package suite passed 784 tests, including 12 dedicated graphics tests. The packed adapter also rendered in clean React 18.3.1 and 19.3.1 consumers. The compact check uses 320 CSS pixels and reduced motion. The wider viewport is 1440 pixels. Measurements of geometry and browser behaviour support these results. Reader comprehension and aesthetic preference were outside the protocol.

## Rendering costs

These are local medians from 20 repetitions following four warm-ups. The line uses a sine wave sampled at integer coordinates, one series, and a 760 × 360 drawing. The Node phases measure scene construction and SVG serialization separately. The Chromium phase inserts the already generated string in a fresh container and requests the graphic bounding box. It includes parsing and synchronous layout. Compositing, screen paint, network transfer and font download are outside that timer.

| Specimen | Build scene, ms | Serialize SVG, ms | SVG bytes | Chromium insertion and layout, ms |
| --- | ---: | ---: | ---: | ---: |
| Line, 100 observations | 0.14 | 0.08 | 13,494 | 0.20 |
| Line, 1,000 observations | 0.76 | 0.57 | 111,479 | 1.30 |
| Line, 10,000 observations | 7.99 | 6.91 | 1,091,262 | 13.60 |
| Contour, 20 levels | 4.04 | 0.04 | 87,830 | — |
| Vector field, 20 rows | 1.50 | 0.40 | 128,430 | — |

The observations were collected on macOS ARM64, Node 24.22.3 and Chromium 159.0.8154.6. At 10,000 observations the SVG alone exceeds a megabyte, and inserting it takes nearly a 60 Hz frame before painting. The benchmark measures SVG only. It gives neither an interactive frame rate at the input ceiling nor a comparison with Canvas or GPU rendering.

The harnesses are `packages/graphics/bench.mjs` and `site/playground/scripts/measure-graphics.mjs`. With the local site running, the latter accepts `--capture` to reproduce the three unretouched browser captures.

## Repository inventory

| Source in the repository | Existing figures and their relation to the prototype |
| --- | --- |
| packages/ui/src/Measurement.tsx | MeasurementPlot positions points and ranges on clamped HTML lanes. MeasurementMap shades a two-column definition list. MeasurementLog supplies controlled, keyboard-operable selection. MeasurementRecord retains a textual trace. Existing callers keep their APIs, clamping and reading order. |
| Geometry of interfaces | The SVG plates and lab under site/playground/src/pages/geometry use circular, Bézier and superellipse corners, radius fitting, offset contours, normals, curvature combs and area estimates from src/geometry. Their coordinates are local to the specimen. A planar offset contour answers a different question from an isoline of a scalar field. |
| Composition of interfaces | The grid calculator, collectors and audit under src/composition measure columns, gutters and alignment. The layout atlas illustrates widths and margins with positioned elements. R07 applies those page conventions outside the data viewport. |
| Interaction Observatory | scripts/observatory-figures.tsx contains exposure, outcomes, slot, timestamp, dwell and contrast figures. The study and timeline functions under src/observe derive intervals from events. The log keeps event order and missingness available alongside the measurement. |
| Motion and time | src/pages/motion/plates.tsx plots sampled position and velocity. Cubic timing curves, spring parameters, interruption and retargeting live under src/motion. The current marks remain stationary during inspection and export. |
| Visual Hierarchy | The gap study, constructions and signal analysis under src/hierarchy and src/pages/hierarchy compare geometry, emphasis and area. Annotations in R07 occupy a separate foreground layer and leave scale domains intact. |
| Computational architecture | LayoutComparison, the planner and Spatial Studio Canvas and Drawings place measured regions in bounded frames. The studio manipulates document geometry. R07 uses a local clipping frame and keeps semantic data coordinates in the saved recipe. |
| Light, Photography and Materials | The fields package compiles colour spaces, layered gradients, print screens and meshes; the light atlas samples them. Photography adds histogram bins, tonal curves and source/print comparison. Material boards apply relief to surfaces. R07 samples the existing R06 gradients and optional screens on construction strokes. Data heatmaps use ordered ramps with explicit legends. |

The six geometry plates are `CornerPlate`, `CurvaturePlate`, `FamilyPlate`, `NestingPlate`, `OpticalPlate` and `SpecimenPlate`. Their source is `site/playground/src/pages/geometry/plates.tsx`. The point samplers `superellipseCorner`, `vertexCubicCorner` and `spiralCorner` in `src/geometry/corner.ts` express local shape geometry. Their output can be transformed into a drawing plane independently of any statistical scale.

The five motion plates are `CurvesPlate`, `SpeedPlate`, `SpringPlate`, `InterruptionPlate` and `ChronophotographPlate` in `site/playground/src/pages/motion/plates.tsx`. Their abscissa is elapsed time. The four drawings in `site/playground/src/spatial-studio/Drawings.tsx` are `Estuary`, `SectionDrawing`, `Impression` and `Trace`. Of these, the trace has numerical readings, while the section drawing and impression depend on the author’s spatial composition. A generic chart axis would add a quantitative claim to those drawings.

## Parametric constructions

Orbital rotates a family of ellipses with changing semi-axes. Harmonic samples a polar radius containing a cosine at integer frequency. Contour applies marching squares at explicit thresholds to a 96 × 64 scalar lattice. Vector samples sine and cosine components on a regular grid and makes arrow length proportional to magnitude. Phase and rotation are in degrees in the recipe and radians in the mathematical core. Any R06 plate can supply colour; an optional screen samples the original ink at stroke locations. The result is a discrete sampling of the field. [D3 contour polygons](https://d3js.org/d3-contour/contour)

The harmonic radius, as a fraction of the plate radius, is `0.32 + 0.35t + 0.26 cos(fa + φ + 2t)`. Here `t` selects a member of the family from 0 to 1, `a` runs through one revolution and `f` is an integer frequency. Each orbit and harmonic has 240 segments. Contours sample `sin(2fx + φ) + cos(2fy − φ/2) + 0.66 sin(2f(x + y))`. The unrotated vector at normalised coordinates `(u, v)` is `(sin(fπv + φ), cos(fπu − φ))`. Rotating the printed vectors leaves their sample sites fixed.

[Study](../graphics-and-visualisation.md) · [Atlas](atlas.md) · [Studio](laboratory.md)
