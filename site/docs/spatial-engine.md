---
title: Spatial engine
description: Compile a bounded composition to native CSS and compare its region envelopes with the boxes in a browser.
stylesheet: spatial-engine
---

# Spatial engine

A print proof has a specimen, a paper stock and an editable edition note. With enough room the three can sit on one line. At intermediate widths the specimen takes a line of its own. The field below retains its value and focus as the container crosses either threshold.

<!-- elea-spatial:proof -->

## Set the layout once for a site

Load the UI bundle, or the ELEA tokens and `@alien6-studio/elea-ui/css/layout.css`. Set the layout and frame width on the document or on a section. HTML and React accept the same attributes.

```html
<html lang="en" data-elea-layout="spatial" data-elea-width="content">
  <body>
    <main class="elea-frame">
      <section class="elea-grid" aria-label="Related studies">
        <article>Geometry</article>
        <article>Composition</article>
        <article>Motion</article>
      </section>
    </main>
  </body>
</html>
```

A plain grid fits as many items as its own width allows. The default minimum is 16rem and a narrower item can occupy the whole row. Set `--elea-spatial-min` once on a section to give its collections a different minimum. Existing span and start classes also adapt to their grid. A grid with declared columns uses four columns below 48rem, eight from 48rem and twelve from 72rem of **local width**. Set `--elea-layout-gutter` to change the gap and its track calculation together. Both layouts preserve source order. The optional bare stylesheet accepts `frame`, `grid` and the unprefixed utilities.

**Content** centers each frame within the site’s configured measure and outer margins. **Full** fills its containing block and uses the frame margin as an inner gutter. Set `--elea-layout-margin: 0px` on a full frame for edge-to-edge media. To place a full-width band around centered content, put the band outside the constrained frame and give an inner `elea-frame` the attribute `data-elea-width="content"`.

Set **`data-elea-layout="classic"`** on the root to restore the viewport-based grids throughout the site, or on one section during migration. A nested spatial scope can opt back in. Width is independent. A site with no layout setting starts in classic mode. Browsers without scoped CSS or stepped CSS calculations also use the classic ruling. These settings apply to ELEA frames and grids. A separately compiled composition keeps its declared model.

Try either setting on this site. The preview follows navigation in this tab.

<div id="spatial-layout-settings"></div>

## From a brief to a stylesheet

[Download the proof sheet model](examples/spatial-proof.json). It is a versioned JSON document. The engine is available at the spatial entry point of the UI package. Compile the document once and serve the resulting stylesheet alongside the HTML.

```ts
import { compileSpatial } from "@alien6-studio/elea-ui/spatial";
import { tokens } from "@alien6-studio/elea-tokens";
import proof from "./spatial-proof.json" with { type: "json" };

const sheet = compileSpatial(proof, tokens);
const css = sheet.css;
const layout = sheet.solve(30); // content width in the model's rem units
const choice = layout.selected?.id; // "paired-notes"
```

```html
<section data-elea-spatial="proof-sheet">
  <div data-elea-spatial-grid>
    <div data-elea-region="proof">Type proof</div>
    <div data-elea-region="stock">Warm white</div>
    <div data-elea-region="edition"><label>Edition note <input></label></div>
  </div>
</section>
```

Give each distinct stylesheet its own model ID. Several instances of the same model can share the stylesheet. Put padding and borders on the outer frame. Keep the inner grid full-width and its regions as in-flow direct children in the declared order. Nested frames can sit inside any region. The emitted rules use the ELEA cascade layer, CSS Grid and named inline-size containers. A host can place a frame inside any ELEA column or flex item. [CSS Grid placement](https://www.w3.org/TR/css-grid-2/#auto-placement-algo) · [CSS container queries](https://www.w3.org/TR/css-contain-3/#container-queries).

## Responsive layout from region widths

Declare the regions in reading order and give each its own width floor. The engine derives the arrangements and their inclusive container thresholds once. The browser applies the generated CSS whenever the frame changes size.

```ts
import { compileSpatial } from "@alien6-studio/elea-ui/spatial";

const sheet = compileSpatial({
  version: 1, id: "laboratory", unit: "rem", gap: 2,
  regions: [{ id: "sheet", minInline: 34 }, { id: "inspector", minInline: 16 }],
});
```

This is the Laboratory’s own workbench. Its two panels share a row at **52rem**. At the threshold the sheet spans two tracks and occupies 34rem including the gutter inside its span. The inspector occupies 16rem. Below 52rem the editor follows the drawing. Below 34rem the drawing can still scale down, and the solver reports the sheet’s width deficit. The home page supplies the same API with four equal 9rem minima and a minimum 1rem gap. Once four fit, the specimens use spare space to match the site gutter. That produces one, two or four columns with transitions at 19rem and 39rem. Neither page supplies breakpoints. [Laboratory](research/computational-architecture/laboratory.md) · [Component specimens](/#home-components)

For each capacity up to twelve items per row, the compiler groups consecutive regions. It prefers fewer rows, then balances the number of items across rows. It tests up to twelve equal tracks and assigns spare tracks to the region imposing the largest width bound. This allows neighbours with different minima to share space. Among the resulting arrangements, the first feasible one with the fewest rows wins. Known minima and a stable region list are inputs. Recompile if they change.

A same-row relation prevents a break between its endpoints. For an aligned start, the compiler first checks the inferred track positions, then tries starting the related regions on fresh rows. This bounded search can miss an admissible authored grouping. Supply explicit alternatives to require a particular grouping, proportion or priority. [Comparison with intrinsic CSS Grid](research/computational-architecture.md#when-should-every-row-be-full)

## The version 1 contract

`parseSpatialModel(json, tokens?)` validates unknown input and returns a detached, immutable declaration. A gap or a regional minimum can be a number or a binding such as `{ "token": "space.3" }`. Supply the flat ELEA tokens or a resolved theme token list in the same unit. Missing, mixed-unit and ambiguous bindings are errors. The returned model contains numeric lengths and can travel as JSON without the token catalogue. A malformed declaration throws before any CSS is emitted. A well-formed but impossible composition produces conflict records.

- Set `version` to 1. Supply an `id`, one common `unit` (`px` or `rem`) and a `gap`. Identifiers start with a lowercase ASCII letter and contain up to 64 lowercase letters, digits or hyphens.
- List 1–32 semantic `regions` in reading order. Each has a unique `id`, a minimum border-box width `minInline` and an optional minimum height `minBlock` (default 0). All declared lengths accept finite values from 0 to 65,536. Real text can increase the block size.
- Declare up to 64 `relations` as `{ kind, from, to }`. Both endpoints must exist. A `same-row` or `aligned-start` relation is mandatory in every admissible template. A `larger-surface` relation is a design intention checked against measured border-box areas during inspection.
- To override automatic layout, list 1–16 distinct `alternatives` in order of editorial preference. Each has an `id`, 1–12 equal `tracks` and one positive integer span per region. Consecutive spans must fill each row exactly. The first admissible alternative wins a tie.

`compileSpatial(model, tokens?)` returns the validated model, CSS, the ordered `transitions` and a `solve(width)` function. A transition records the inclusive starting width and selected alternative. A width from 0 to 10,000,000 yields every candidate with its minimum feasible width, region envelopes, named checks and conflicts. The `admissible` list retains author order. A candidate with incompatible relations has a null minimum. When none fits, `selected` is null and the baseline CSS presents every region in a single column. A stack can still fall short of a declared minimum.

For a span of *s* out of *n* tracks, first subtract its *s − 1* internal gaps from the required width. Divide the remainder, floored at zero, by *s*. Multiply by *n* and add all *n − 1* track gaps. The public `minimumFrame(minInline, span, tracks, gap)` helper returns this bound in model units. The largest regional bound determines when that template fits. In the proof sheet the limits are 13, 16.75 and 40.5 rem. The first is a feasibility threshold even though the fallback is also stacked. Intrinsic wrapping, aspect-ratio constraints, masonry, writing modes with a vertical inline axis and arbitrary rearrangements are outside version 1.

## Inspecting a rendered composition

```ts
import { inspectSpatial } from "@alien6-studio/elea-ui/spatial/browser";

const report = inspectSpatial(sheet, grid, [proofElement, stockElement, editionElement]);
```

Pass connected HTML elements or the current values of React refs after layout. The one-shot call validates the registration and source order, then reads geometry. Call it after fonts have loaded when comparing type settings. There are no listeners, element discovery, input-value reads or outgoing events in the adapter.

The solution is expressed in model units. The inspector reports the frame’s content width and the rendered grid width separately. The observations use CSS pixels from the logical start of the grid, including in RTL. Each region reports its measured border box, predicted minimum envelope, signed alignment residual, width difference, block growth, dimensional checks and horizontal scroll overflow. Adjacent pairs report expected and actual box separation. The surface report measures occupied and free rectangles inside each frame, counting overlaps once. The relations report signed differences in pixels for alignments and square pixels for surface hierarchy. A 0.05 CSS pixel tolerance accommodates layout rounding for box comparisons.

These are R04 geometry measurements. A border box includes transparent corners and can grow when a new font wraps a label. Box area cannot establish painted coverage, occlusion, contrast, perceived prominence, reading comprehension or accessibility conformance. The model assumes a horizontal grid with no margins on its children, grid padding, extra grid items, individual transforms or intervening scrollbars. Put visual decoration and transforms inside the registered boxes. [DOM bounding boxes](https://drafts.csswg.org/cssom-view/#dom-element-getboundingclientrect).

## Themes and experiment variants

Use the resolved spacing of the target density for the model gap. The proof uses the comfortable action gap of 0.75 rem, the `space.3` token. The same value enters the track equation and the generated grid. A compact arm can compile its own smaller gap under another model ID. A runtime change to the grid gap alone would invalidate the derived thresholds. Root-relative lengths respond to changes in the root font size. Recheck the declared minima when changing typeface, locale, font weight or shape clearance.

The specimen uses the ELEA surface shape and typography. The note uses the existing Input, its density and focus treatment. Its focus accent follows the select motion intent and the reduced-motion preference. The grid changes tracks immediately, so width changes preserve the same elements and focus order.

```ts
import { defineExperiment, resolveExperiment, readExperiment } from "@alien6-studio/elea-ui/experiments";
import { createCodeSignalResolver } from "@alien6-studio/elea-ui/experiments/code-signal";
import { compileSpatial } from "@alien6-studio/elea-ui/spatial";

const design = defineExperiment({ key: "proof-layout", revision: "1",
  fallback: "comfortable", variants: { comfortable: proof, compact: { ...proof, id: "proof-compact", gap: { token: "space.1" } } } });
const resolve = createCodeSignalResolver({ origin, apiKey }); // server only
const snapshot = await resolveExperiment(design, subject, resolve);
const arm = readExperiment(design, snapshot);
const compiled = compileSpatial(arm.value, tokens);
```

Here `proof` is the JSON document imported above, and the host supplies `origin`, `apiKey` and `subject`. The existing provider handles assignment and fallback. Transport its snapshot with the selected markup. An application already using Observe can pass `arm.experiment` to its granted instrumentation. Inspecting the sheet emits no exposure or interaction event.

## Qualification

The browser reference cases and performance measurements are described in the [qualification report](research/spatial-engine-qualification.md). The [computational architecture study](research/computational-architecture.md) compares finite template search with intrinsic wrapping and conventional grids.

[Build and export a composition in the laboratory](research/computational-architecture/laboratory.md).
