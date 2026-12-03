---
title: Spatial engine qualification
description: Browser reference grids, limits and build-time costs for spatial model version 1.
---

# Spatial engine qualification

The [spatial engine](../spatial-engine.md) compiles an ordered set of equal-track alternatives. The qualification compares its output with independently authored CSS at the same container width. The reference fixtures use synthetic data. The site examples use the actual home page controls and Laboratory panels.

## Reference layouts

The opening-hours reference changes to two columns at 252 px. The address reference places the city beside the postcode at 296 px, pairs the four fields at 432 px and fits one row at 656 px. The chart reference pairs its notes at 228 px, its charts at 420 px and fits a caption beside the charts at 640 px. The alternatives and region envelopes come from the R05.1 reference briefs. The reference CSS uses fixed, handwritten breakpoints and spans. It shares no threshold calculation with the compiler.

## Results

In Chromium, Firefox and WebKit, all three reference grids had the same region positions and sizes as the compiled CSS at the ten feasibility or selection thresholds and at one CSS pixel on either side. That is 30 frame comparisons per browser. The numerical envelopes of admissible choices agreed with browser geometry within 0.05 CSS pixel. The nine R05.1 briefs, including long labels and enlarged type, also passed 90 numerical checks at the bounds and at offsets of ±0.01 px.

The print proof exercises fractional rem thresholds on a padded frame inside a wider container. Narrowing its inner grid independently produced a measurable deficit even while the frame continued selecting three tracks. German and Arabic fixtures grew in height under a font change, RTL, doubled root type and 125% CSS zoom. Changing density or surface radius preserved the declared grid gap. A 320 px viewport fitted the proof. Chromium also preserved the field and the geometry at 2× visual viewport zoom. That last check uses Chromium’s protocol and was run in that browser only.

Across the tested width changes, the controlled React input retained its DOM identity, focus and edited value. With JavaScript disabled, the server-rendered sheet still changed tracks and the native input kept its value. Forcing a 256-character unbroken string onto one line produced a positive overflow reading even when its region met the declared minimum. Missing registrations and reordered children produced errors. A pair constrained to share both row and start track had no admissible alternative at any width. The solver identified a different violated relation in each proposed template.

The experiment test used the public Code Signal resolver with a synthetic transport. The assigned compact arm and the default arm produced distinct breakpoints. This qualification did not contact a production attribution service. Box comparisons provide no evidence about perceived hierarchy or comprehension.

## Component specimens on the home page

The four specimens share a 9rem width floor and a 1rem gutter. At a 16 px root, the widest control measured 125.5 px in ELEA Sans, 132.1 px in Instrument Sans and 126.5 px in Roboto in Chromium. The floor rounds the largest width plus the two 1 px borders up to the next whole rem. The site compiles a scoped stylesheet before rendering the page. It contains two container queries, at 19rem and 39rem. The page no longer assigns column spans to the specimens or reduces button and tab padding on small screens.

We compared the [previous home layout](https://github.com/Alien6-Studio/elea/blob/02fc05c/site/playground/scripts/site-home.tsx) with the compiled layout in Chromium, using ELEA Sans. We crossed ten viewport widths (320, 375, 500, 680, 767, 768, 820, 1024, 1152 and 1440 px) with root sizes of 16, 20, 24 and 32 px. A frame failed when a control's border box extended more than one rounded CSS pixel past its tile. The count fell from **16 of 40 frames to zero**. At 320 px with a 24 px root, the Toggle exceeded its old tile by 71 px. Its new tile occupies a full row. Four rows take more vertical space than two. Native `auto-fit` with the same width floor also contained the controls in all 40 frames. It placed three items on one row and one on the next in 12 frames.

The same compiler places the 34rem drawing and 16rem inspector side by side from a 52rem Laboratory frame, including their 2rem gap. The site declares each panel once. Narrowing the workbench preserves the inspector controls and the nested drawing.

With four stable items, the author maintains the IDs, width floor and gap. The engine can derive both thresholds again when those inputs change. Handwritten container queries with the same thresholds give the same grid. For changing counts or unknown text widths, the [collection study](computational-architecture.md#when-should-every-row-be-full) gives the limits of this choice.

## Inherited site layout

A 1440 px window held independently sized grids on either side of the 48rem and 72rem column thresholds. The tests compared track counts, row placement and start edges, then changed the layout on the document and on a nested section while a field retained focus and its edited value. A separate HTML fixture exercised the namespaced public stylesheet with scripting disabled.

The site alignment audit covered 32 pages and 42 component guides at eight viewport widths from 320 to 1920 px, once with content-width frames and once with full-width frames. All 1,184 measurements fit the viewport and passed the heading and minimum-width checks. With content-width frames, two alignment checks flag internal edges of the home specimens at 1280, 1440 and 1920 px. Their independent 1rem gutter also produced this difference in classic mode. At full width the checks additionally flag internal edges on the home comparison and controls, and in the Laboratory workbench.

## Repeating the checks

Run `npm run check` at the repository root. Build the site with `site/scripts/build.sh`, then run `site/scripts/browser-check.sh tests/spatial-engine.spec.ts`. The browser fixtures use the freshly packed public entry points. Tests read only the regions registered by the fixture. The site example uses the same adapter when the reader activates **Inspect boxes**.

## Cost and scope

Run `node packages/ui/scripts/benchmark-spatial.mjs` after building the packages. Each timing is the mean cost per call within a batch of 100 calls. The script warms each operation with 100 calls and reports the median and 95th percentile across 31 batches. Each solve returns the reports for every alternative. Layout on resize needs no calls.

On an Apple M4 Max running Node 22.22.2, one run gave these per-call measurements (median / p95).

| Input | Compile, median / p95 | Solve, median / p95 | CSS bytes |
| --- | ---: | ---: | ---: |
| Proof, including token lookup | 18.50 / 30.56 µs | — | 1,295 |
| Resolved proof | 14.23 / 26.15 µs | 9.18 / 15.48 µs | 1,295 |
| 32 regions, 16 explicit alternatives, 64 relations | 119.15 / 211.89 µs | 196.38 / 236.86 µs | 1,253 |
| Two Laboratory panels, inferred | 7.17 / 28.70 µs | 2.48 / 3.28 µs | 787 |
| 32 different width minima, inferred | 134.61 / 139.75 µs | 64.71 / 66.20 µs | 7,440 |

CSS sizes are before compression. The compiler shares declarations between regions and emits changes only at widths where the grid or its spans change.

A separate Playwright measurement recorded a single explicit snapshot of the three settled boxes. After 50 warm-up reads, 31 batches of 100 inspections gave median / p95 times of **10 / 14 µs** in Chromium, **10 / 20 µs** in WebKit and **20 / 120 µs** in Firefox. Chromium and WebKit ran natively on macOS and Firefox in the project’s Linux amd64 container. These runs used Playwright 1.65.1. Font loading, a forced relayout and painting are outside this timing. Each browser writes its own `settled-inspection.json` in the Playwright output directory. Reading text or the input value would throw during this check.

The proof has three regions and three alternatives. The capacity fixture uses 32 regions, 16 alternatives and 64 hard relations. It exercises contradictory alternatives and repeated geometries. CSS byte counts and timings depend on how many alternatives become selected. Measurements describe these inputs and the stated machine. They do not predict frame rate, painting time or semantic quality.
