---
title: Visual utilities
description: Use named ELEA gradients, masks, photographic treatments and lit materials in a product.
stylesheet: visual-utilities
---

# Visual utilities

## Compose an editorial spread

<!-- elea-visual:spread -->

The reading column and the print share a row when their container reaches 35 rem. At smaller widths the print follows the text. Switch off the overprint to see the same silver-gelatin photograph on lit paper. The cut of warm ink and the orbital lines change independently of the caption and control.

Import `@alien6-studio/elea-ui/css/layout.css` for the layer layout. Add `@alien6-studio/elea-tokens/visuals.css` when you use named field or mask classes. This HTML pattern also works without React.

```html
<section data-elea-composition aria-labelledby="edition-title">
  <div data-elea-layers aria-hidden="true" inert>
    <div class="gradient-red-earth"></div>
    <img class="mask-fade-left" src="/photos/facade.jpg" alt=""
         style="width: 100%; height: 100%; object-fit: cover">
  </div>
  <h2 id="edition-title">Hong Kong façades</h2>
  <a href="/photographs/">Browse the photographs</a>
</section>
```

The region takes its height from the foreground. Give a purely visual region its own size or aspect ratio. Its direct layer wrapper fills that box and clips artwork at the edges. Each child occupies the same grid cell, painted in source order. Apply masks, blend modes and transforms to individual children. Give text and controls a legible surface across all states.

Keep decorative children out of the tab order. Place meaningful descriptions, credits and actions in the foreground. In a Spatial grid, put the layer wrapper inside a region or alongside the grid. The grid's direct children are the registered regions.

Explore complete compositions in the [Studio editions](research/studio-editions.md).

## Creative foundations inventory

| Capability | Available in this version | Composition and limits |
| --- | --- | --- |
| Geometry | [Geometry study](research/geometry-of-interfaces.md), Graphics coordinates and transforms | Use public polar, Cartesian and affine helpers to position marks. Optical contour and corner audits belong to the research site. |
| Typography | Token stylesheet `typography.css`, optional ELEA Sans | Display, reading and annotation roles style ordinary headings, paragraphs and captions. The author supplies the heading levels and reading order. |
| Spatial Engine | UI `/spatial` and `/spatial/browser` | Compile region sizes into container queries and inspect their boxes in the browser. The inspector expects direct children in semantic order in a horizontal grid. |
| Graphics | [Graphics API](graphics-api.md) and its React adapter | Compose orbital, harmonic, contour or vector paths with photo and ink. Use the accessible figure and data table for a graphic that communicates values. |
| Artworks | The current workspace has no Artworks package or Artistic Profiles. | Field recipes handle layers of colour. The UI layout stylesheet places independent HTML, SVG and media elements in a region. Neither requires a profile. |
| Motion | UI `/motion`, motion tokens and stylesheet | Use a Bézier curve or spring for a layer transition. The host chooses the trigger and honours reduced motion. |
| Gradients | Tokens `/fields`, `/fields/collection` and `visuals.css` | Combine linear, radial, conic and mesh fields with patterns. Named CSS utilities stretch a 256 px tile. Rasterize at the target size for geometry that depends on the frame. |
| Photographic Rendering | Media `/photographic` and `/photographic/image` | Treat each image independently. Simple recipes use CSS, other recipes in the image adapter require readable pixels. The original source is available during server rendering and if processing fails. |
| Materials & Light | Tokens `/materials`, media `/material-surface` | Light a gradient under a masked photo. The live surface limits its canvas to 320,000 pixels and 960 px on its longest side. |
| Visual Hierarchy | [Visual Hierarchy study](research/visual-hierarchy.md), UI `/measurement` | The laboratory measures alignment, occupied space and local contrast. The public plot presents supplied measurements. Reading order and artistic judgment remain editorial decisions. |
| Observe | [Observe](observe.md) and its motion collectors | Record registered interactions or transitions under an explicit collection grant, in bounded local memory. Rendering the spread requires no collection. |

## Compare the photographic layers

<!-- elea-visual:utilities -->

## Apply a gradient in HTML

Import the optional stylesheet once. Each of the 36 [Light Atlas plates](research/light-and-chromatic-fields/atlas.md) lists its class. Apply the class to an element with dimensions or content.

```css
@import "@alien6-studio/elea-tokens/visuals.css";
```

```html
<section class="gradient-west-window" aria-label="Evening edition">
  <h2>Evening edition</h2>
</section>
```

Each class paints the continuous colour field at 256 × 256 in sRGB. It includes the plate’s gradient geometry, including any mesh. The Light Atlas adds its authored print screen and mosaic when rendering a plate. The browser stretches the plane to the element and requests the images it displays. For a poster whose geometry must be calculated at its final aspect ratio, pass that frame to the [Gradients API](gradients.md). Use `gradient-none` to clear the field.

## Reveal an underlying surface

Apply a mask to the image or a decorative layer. Captions and controls can sit alongside that layer to keep them fully visible.

```html
<figure class="gradient-pumice">
  <img class="mask-fade-bottom" style="--elea-mask-start: 40%"
       src="/photos/facade.jpg" alt="Windows and balconies on a Hong Kong façade">
</figure>
```

| Class | Visible region |
| --- | --- |
| `mask-fade-top`, `mask-fade-right`, `mask-fade-bottom`, `mask-fade-left` | Fully opaque through 55% by default, then fading to the named edge. Set `--elea-mask-start` to change the start of the fade. |
| `mask-circle` | A centred disc fitting the shorter edge. |
| `mask-none` | The entire element. |

## Choose a pattern independently

```tsx
import { MaterialSurface } from "@alien6-studio/elea-media/material-surface";

<MaterialSurface gradient="pumice" />
<MaterialSurface gradient="pumice" pattern="rings" />
<MaterialSurface gradient="pumice" material="alloy" />
<MaterialSurface gradient={{ ground: "#dccbb0", layers: [] }} pattern="rings" material="alloy" />
```

Give each surface dimensions or children. `pattern` accepts a print screen such as `rings`, a mosaic such as `mosaic-bricks`, or a recipe with `material` (printed ink) and/or `mosaic` (tile sampling). Mosaics sample the underlying gradient, so a uniform ground stays uniform under a mosaic alone. `pattern="none"` clears both decorations, including those embedded in a custom field. The independent `material` prop sets the finish that responds to light. Without Canvas, the optional stylesheet displays the named colour gradient.

## Combine a material and a photographic treatment

```tsx
import "@alien6-studio/elea-tokens/visuals.css";
import { MaterialSurface } from "@alien6-studio/elea-media/material-surface";
import { PhotographicImage } from "@alien6-studio/elea-media/photographic/image";

export function Facade({ src, alt }: { src: string; alt: string }) {
  return (
    <MaterialSurface gradient="pumice" material="alloy"
      light={{ direction: 60, diffusion: 0.3 }}>
      <PhotographicImage src={src} alt={alt} treatment="silver-gelatin"
        intensity={0.75} className="mask-fade-bottom"
        style={{ display: "block", width: "100%", height: "auto" }} />
    </MaterialSurface>
  );
}
```

`MaterialSurface` accepts a catalogue identifier or a full field recipe. The material options are paper, alloy, obsidian, frost, canvas, concrete, porcelain, prism, carbon and neutral. Direction runs clockwise from the top in degrees. Diffusion, light intensity and relief range from 0 to 1. Scale ranges from 1 to 32. The defaults are neutral, 315°, diffusion 0.6, light intensity 1, relief 0.5 and scale 32. Set `invert` for white screen ink and illuminated relief. The component paints a decorative plane beneath ordinary DOM children. With the optional stylesheet a named gradient is visible before hydration.

`PhotographicImage` accepts a named treatment from the [Photographic Atlas](research/photographic-rendering/atlas.md) or a versioned `recipe`. Intensity 0 displays the original photograph. Set treatments on individual photographs or use the [asset classification API](photographic-api.md) for a product default. Logos and documents can use the regular image component. Geometric masks also work on ordinary HTML images.

The [Materials & Light Studio](research/materials-and-light/studio.md) generates JSX from the active composition under **Use these settings in a product**. The snippet reproduces the field, light, surface and photographic settings. Supply your own image, alternative text and layout.

## Compose on a tilted axis

Set `data-elea-axis` on a composition to give it one angle, `--elea-axis` (15° by default). Inside it, `data-elea-tilt` rotates a bar against the axis from its start edge (`data-elea-tilt="end"` mirrors it). `data-elea-cut="bottom" | "top" | "both"` cuts a band along the same diagonal and pads it by the depth the cut needs, so a bar and a band edge stay parallel at any width. The depth is `100cqi * tan(axis)`, measured on the axis container, so no viewport unit is involved.

`data-elea-crop="arch"` rounds the top of a plate into a half-ellipse; `--elea-arch-rise` (40% by default) sets how much of the height it takes. In a `data-elea-layers` stack, `data-elea-bleed` sizes a figure to `--elea-fill` of the frame height (0.86 by default), anchors it at the end edge (`data-elea-bleed="start"` for the start) and moves it by `--elea-bleed-x` and `--elea-bleed-y` as fractions of its own size. The layer clip cuts what leaves the frame.

`data-elea-crop="oval"` cuts a plate to the oval window of a cased photograph. `data-elea-mount="instant"` sets a stage in a paper mount whose foot is deeper than its sides, as an instant print. `--elea-mount-paper` colours the mount; `--elea-mount-edge` (5.5%) and `--elea-mount-foot` (20%) size it as shares of its width.

```html
<section data-elea-composition data-elea-axis style="--elea-axis: 18deg">
  <div data-elea-layers><img data-elea-bleed style="--elea-fill: .9; --elea-bleed-x: .08" src="figure.png" alt=""></div>
  <div data-elea-cut="bottom"><h1>Title</h1></div>
  <p data-elea-tilt>Slogan</p>
</section>
```

## Move the camera over a photograph

`data-elea-camera` moves the photograph inside a frame. Every move is scaled by the motion factor, so it runs only under `data-elea-motion="on"` and stays still under reduced motion. Scroll-linked moves also need scroll timelines; without them the frame shows its resting state.

| Move | What the reader sees | Settings |
|---|---|---|
| `push` | the photograph grows slowly while it crosses the viewport | `--elea-camera-push` (1.12) |
| `track` | a rig taller than the viewport keeps its `data-elea-camera-stage` on screen while its `data-elea-camera-subject` advances | `--elea-camera-travel` (240svh), `--elea-camera-depth` (2.2), `--elea-camera-focus` |
| `pan` | the photograph, wider than its frame, travels sideways across the margin while it crosses the viewport | `--elea-camera-pan` (.12 of the width) |
| `rise` | the photograph, taller than its frame, shows its foot first and rises to its top while it crosses the viewport, a slow crane upward | `--elea-camera-rise` (.12 of the height) |
| `drift` | the photograph sways sideways in a loop | `--elea-camera-drift` (at most 12px), `--elea-camera-period` (6s or more) |
| `breathe` | the light on the photograph swells and settles | `--elea-camera-breathe` (.08), `--elea-camera-period` (4s or more) |
| `turn` | the photograph rotates once per period | `--elea-camera-period` (150s or more) |

A pan, a rise or a drift sizes the frame's child itself, so the frame needs a definite size (a `data-elea-stage` with its `--elea-stage` ratio) and the child takes no size of its own. Without `--elea-stage`, a stage takes the ratio its direction gives the chapter (`--elea-direction-stage`, written by a style direction on each chapter theme), then 16 / 9. On a phone (under 48rem) a stage reads `--elea-stage-narrow` and `--elea-stage-focus-narrow` first, so a 2.39 vista can stand 3 / 4 and keep its subject in the frame; each falls back to the wide value. `data-elea-stage="fill"` sets a stage beside copy to fill the cell that copy sets: from 48rem it drops its ratio, lends its grid track no height of its own and covers what the row gives it, never under `--elea-stage-least` (12rem); alone on its row on a phone it keeps its ratio.

```html
<figure data-elea-stage data-elea-camera="rise" data-elea-motion="on" style="--elea-stage: 1.85 / 1; --elea-camera-rise: .1">
  <img src="hill.jpg" alt="A hill at sunset, seen from below">
</figure>
```

## Play an entrance once

`data-elea-reveal` plays an entrance the first time an element enters the viewport. Call `eleaReveal()` from `@alien6-studio/elea-ui/reveal` once; without it, or under reduced motion, every element shows in place. Each entrance is scaled by the motion factor and lasts `--elea-reveal-duration` (1200ms, never under 400ms).

| Entrance | What the reader sees | Settings |
|---|---|---|
| `fade` | the element appears | |
| `rise` | it climbs into place | `--elea-reveal-distance` |
| `slide-axis` | it slides in along the tilted axis of its composition | `--elea-reveal-distance`, `--elea-axis` |
| `advance` | its children arrive one after another | `--elea-reveal-step` (600ms) |
| `smear` | it slides in sideways in jerks, blurred until it lands, as a step-printed frame | `--elea-reveal-steps` (6, at least 2), `--elea-reveal-smear` (6px), `--elea-reveal-distance` |
| `bloom` | it stands in place in monochrome and its colour comes in, as a grey world turning to colour | |

```html
<figure data-elea-stage data-elea-reveal="smear" style="--elea-reveal-duration: 900ms; --elea-reveal-steps: 8">
  <img src="corridor.jpg" alt="A red corridor seen through a half-open door">
</figure>
```

## Cut a wide shot to a close-up

`data-elea-stage-row` sets stages side by side at one height: each `data-elea-stage` takes a width in proportion to its `--elea-stage` ratio, so a 2.39 wide shot and a square close-up cut edge to edge, as two shots in an edit. In a row, write each ratio as one number (`2.39`, not `2.39 / 1`). Below `--elea-stage-break` (560px) of row width, each stage takes a full line at its own ratio. `--elea-stage-gap` (0) parts them.

```html
<div data-elea-stage-row style="--elea-stage-gap: 4px">
  <figure data-elea-stage style="--elea-stage: 2.39"><img src="street.jpg" alt="A village street at noon"></figure>
  <figure data-elea-stage style="--elea-stage: 1"><img src="key.jpg" alt="A hand turning an iron key"></figure>
</div>
```

To caption each shot, wrap its stage in a `data-elea-take`: the take takes the stage's place in the row and keeps its caption under its own shot, beside the other one above the break and right after it below. Set the ratio on the take; its stage reads it. `--elea-take-gap` (`--elea-space-3`) parts the shot from its caption.

```html
<div data-elea-stage-row style="--elea-stage-gap: 4px">
  <div data-elea-take style="--elea-stage: 1">
    <figure data-elea-stage><img src="cup.jpg" alt="A hand pouring water into a tin cup"></figure>
    <p>6:40, coffee on the stove.</p>
  </div>
  <div data-elea-take style="--elea-stage: 2.39">
    <figure data-elea-stage><img src="station.jpg" alt="A water tower and a small station on a plain at dusk"></figure>
    <p>18:50, the evening train.</p>
  </div>
</div>
```

## Light a band from its source

`data-elea-atmosphere` lays light over a band or a photograph, drawn from gradients in `--elea-atmosphere-color` at `--elea-atmosphere-amount` (`.6`), so a ground is never a flat field of one colour. `haze` thins upward from the floor; `beams` fans five shafts from `--elea-atmosphere-origin`; `rays` draws fine lines from it every `--elea-atmosphere-step`. `pool` is the light of one source the picture shows, a lamp or a lit window, falling on the ground around `--elea-atmosphere-origin` and dying off within `--elea-atmosphere-reach` (`60%`); it lies under the copy, so it lights the ground and never washes the type. Put its origin under the source, so the light on the page continues the light in the frame.

```html
<section data-elea-ground="green" data-elea-atmosphere="pool" style="--elea-atmosphere-color: #c08a3e; --elea-atmosphere-amount: .3; --elea-atmosphere-origin: 70% 20%">
  <figure data-elea-stage style="--elea-stage: 2.39"><img src="window.jpg" alt="One lit office window in a dark facade"></figure>
  <h2>A window stays lit.</h2>
</section>
```

## Set copy inside a frame

`data-elea-cover` on a stage sets its copy over the picture, in the part of the frame that holds no subject: a title in a night sky, a running head along the top of a chapter's opening plate. Every child after the picture shares its cell; `--elea-cover-block` and `--elea-cover-inline` (`start`, `center`, `end`; `end` and `start` by default) place each one, inside `--elea-cover-inset`, no wider than `--elea-cover-measure` (`36rem`). The inset is a track of the frame (`clamp(16px, 4cqi, 64px)` by default; state it as a length, in `cqi` to follow the frame's width), not a margin of the copy, so a page that resets the margins of its titles, paragraphs or lists keeps its copy off the edge. No scrim or gradient is drawn: choose the place where the frame is dark or light enough and measure the contrast on the graded picture. A camera move on the stage moves the picture only. Under 48rem the frame is too low to hold copy, so the copy follows the picture, which keeps its ratio. On a cover that runs to the page's edges, `data-elea-cover="bleed"` keeps that copy on a phone one page margin from the sides and closes it on the band's rhythm.

```html
<figure data-elea-stage data-elea-cover style="--elea-stage: 2.39">
  <img src="street.jpg" alt="A wet street at night under one street lamp">
  <nav style="--elea-cover-block: start; --elea-cover-measure: none">…</nav>
  <h1>Fourth floor, no lift.</h1>
</figure>
```

## Bleed a plate to the page edge

In a frame under `data-elea-width="full"`, `data-elea-plate="bleed"` on a direct child crosses the side margins and meets both edges of the page. `bleed-start` and `bleed-end` cross only the margin on their own side, for a plate in the first or last columns of a grid beside its copy. A `data-elea-take` that bleeds carries its picture to the edge, while its caption keeps the margin on the side the picture crosses. A stage keeps its ratio when it bleeds, and a picture taller than its stage (a `rise` camera) never stretches it.

```html
<section class="elea-frame" data-elea-band>
  <div class="elea-grid">
    <div class="elea-col-md-3 elea-col-lg-4"><h2>The path</h2></div>
    <figure class="elea-col-md-5 elea-col-lg-8" data-elea-stage data-elea-plate="bleed-end"><img src="path.jpg" alt="A path climbing a hill at sunset"></figure>
  </div>
</section>
```

## Compose a page without page CSS

A composed page states its layout, its type and its depth with ELEA, so its own sheet holds only colour and light. `data-elea-page` on the body removes the browser's margins from headings, paragraphs, figures and lists, spaces the blocks a grid item stacks `--elea-flow` apart (`--elea-space-4` by default; a take, a stage, a cell, a row list and an actions row keep their own gaps), drops the markers of lists in a `nav`, `header` or `footer` or with `role="list"`, clips sideways scroll and draws focus in `--elea-color-focus`; every rule is at zero specificity, so any primitive overrides it. `.elea-skip` is a skip link that waits off screen until the keyboard reaches it.

On the column ruling, `elea-row-md-N` and `elea-row-lg-N` (1 to 6) put a block on a row and `elea-rowspan-md-N` and `elea-rowspan-lg-N` (2 to 4) let it span rows, from the width where its columns exist. Under 48rem every block takes its own line in source order; `elea-order-narrow-first` and `elea-order-narrow-last` move one ahead or behind, as a title read before the picture it sits beside. An unequal split is two spans, `elea-col-lg-4` beside `elea-col-lg-8`.

`data-elea-align` sets a block on the axis of a page built symmetrically around its middle: `="center"` centres its lines, its measured children and its `data-elea-actions` on the axis; `="end"` sets them against the end edge, so a block on the start half leans on the axis. Under 48rem `end` returns to the start and `center` stays; an offset still moves the block.

`data-elea-offset` steps a block off its line and lays it over its neighbours: `--elea-offset-block` (negative to rise into the block above) and `--elea-offset-inline` move it, `--elea-offset-layer` (`1`) sets its layer, and under 48rem only `--elea-offset-narrow-block` and `--elea-offset-narrow-inline` apply, none unless stated. `data-elea-mat` draws a mat of the band's ground, `--elea-mat-size` (`10px`, `--elea-mat-size-narrow` `6px`), around a picture laid over another; the ground is read where the mat is stated, so a chapter theme on the picture never colours it.

`data-elea-rule` draws a hairline in the text colour at the `start`, the `end` or `between` the children of a block, `--elea-rule-space` from it. `data-elea-rows` sets a list of facts as rows sharing one column ruling, `--elea-rows-columns` wide (`--elea-rows-columns-narrow` under 48rem), each row opened by a rule.

Every block painted with its own ground keeps its copy one inset from its edges: `--elea-inset` (16px to 32px with the viewport) is that least distance, and the primitives below take it by default, so a page never pads a block by hand. `data-elea-cell` makes any block a cell of copy: its children stack `--elea-cell-gap` apart inside `--elea-cell-padding` (the inset), a `data-elea-actions` row sits at its foot, `data-elea-cell="center"` holds its copy in the middle and `data-elea-cell="row"` spreads its blocks side by side across a strip (a colophon, a line of figures), wrapping on a phone. `data-elea-mount="print"` sets a picture and its caption on one paper with an even border of the inset (`--elea-mount-paper` colours it, `--elea-mount-edge` sizes it), so the caption lines up with the picture. A `data-elea-marquee` keeps `--elea-marquee-padding` (the inset) above and below its line, off the rules of its strip. `data-elea-wordmark` sets a brand's mark on the line of its name, as tall as its letters and never broken from it, where the page reset would set the mark on its own line. On a `data-elea-page`, the navigation bar and the footer take the page margin, `--elea-layout-margin`, so their copy lines up with the frames between them. `data-elea-over` on the bar lays it over the opening picture from 48rem, clear, in `--elea-navbar-over-ink` (white by default), so the picture runs to the top of the page; on a phone the bar takes its own line above the picture. A `masthead` or `chapter-title` set closer than its face's height keeps `--elea-edition-overhang` (`.22em`) above and below, so its letters stay inside the box the inset is measured from.

Each type role takes its size from `--elea-type-<role>` (`display`, `page`, `section`, `reading`, `label`, `caps`, `annotation`, `masthead`, `chapter-title`), so a page sets a fluid title as a variable and never declares `font-size`; the face, weight, tracking and case of `masthead` and `chapter-title` come from the style direction. `caps` is set in the theme's accent; `--elea-caps-ink` changes it. To make tracked capitals follow the text of every ground they sit on, set `--elea-caps-ink: currentColor`: a `var()` of a colour token would be read where the variable is declared and keep that block's ink on a ground of the other value.

```html
<body data-elea-page>
  <a class="elea-skip" href="#main">Skip to content</a>
  <section class="elea-frame" data-elea-band id="main">
    <div class="elea-grid">
      <h2 class="elea-col-lg-4 elea-row-lg-1 elea-order-narrow-first" data-elea-type="chapter-title" style="--elea-type-chapter-title: clamp(2rem, 5cqi, 5rem)">The camp</h2>
      <figure class="elea-col-lg-7 elea-start-lg-5 elea-row-lg-1 elea-rowspan-lg-2" data-elea-stage><img src="tents.jpg" alt="Tents on a ridge at dusk"></figure>
      <figure class="elea-col-lg-4 elea-row-lg-2" data-elea-stage data-elea-offset data-elea-mat style="--elea-offset-block: -6rem"><img src="fire.jpg" alt="A camp fire seen from behind a seated figure"></figure>
    </div>
    <div data-elea-cell data-elea-ground="paper"><p data-elea-type="caps">Night 3</p><p data-elea-type="reading">The wind dropped before dawn.</p></div>
    <figure data-elea-mount="print"><img src="ridge.jpg" alt="A ridge under first light"><figcaption>The ridge, 5 a.m.</figcaption></figure>
    <dl data-elea-rows style="--elea-rows-columns: 10rem 1fr"><div><dt>Lens</dt><dd>40mm</dd></div><div><dt>Stock</dt><dd>Daylight, pushed one stop</dd></div></dl>
  </section>
</body>
```

## Cut a page into a mosaic

`data-elea-mosaic` cuts photographs, solid blocks and copy into one sheet with no gutter, as a pasted-up print. Its direct children are cells on a grid of 12 columns over rows of at least `8rem`, which copy may grow; cells given no start fill the holes left by the others. Below a width of `48rem` every cell takes the full width. A photograph in a cell covers it around `--elea-stage-focus`.

Two marks are drawn over a cell and never take the reader's input: `data-elea-patch`, a solid block of the accent centred on a point of the cell, so a block on a corner straddles the join of four cells, or with `data-elea-patch="line"` the same block drawn as an outline, a frame laid over the subject; and `data-elea-stroke`, brushed bands of the accent across the cell, dry at both ends, blended by multiply.

`data-elea-slices` cuts any frame, in a mosaic or not, into vertical strips of equal width parted by thin gaps through which the ground shows, as a print cut with a blade and laid back on the page. The outer edges stay whole. Below `48rem` the frame keeps fewer strips.

| Attribute | Settings |
|---|---|
| `data-elea-mosaic` | `--elea-mosaic-columns` (12), `--elea-mosaic-row` (8rem), `--elea-mosaic-gap` (0) |
| a cell | `--elea-cols` (4), `--elea-rows` (2), `--elea-col` and `--elea-row` (a start, optional), `--elea-rows-narrow` (its rows below 48rem) |
| `data-elea-patch` | `--elea-patch-x` and `--elea-patch-y` (100% 0%, the top right corner), `--elea-patch-w` and `--elea-patch-h` (30% by 40% of the cell), `--elea-patch-color`, `--elea-patch-line` (1px, the outline of a `line` patch), `--elea-patch-x-narrow` (100%: below 48rem the patch moves to the outer edge, clear of the copy) |
| `data-elea-stroke` | `--elea-stroke-angle` (-28deg), `--elea-stroke-color`, `--elea-stroke-blend` (multiply) |
| `data-elea-slices` | `--elea-slices` (6 strips), `--elea-slices-narrow` (3, below 48rem), `--elea-slices-gap` (2px) |

```html
<section data-elea-mosaic>
  <figure style="--elea-cols: 8; --elea-rows: 4">
    <img src="door.jpg" alt="A canteen seen through a half-open door">
    <span data-elea-patch style="--elea-patch-x: 100%; --elea-patch-y: 100%"></span>
  </figure>
  <div style="--elea-cols: 4; --elea-rows-narrow: 1" data-elea-ground="paper"><h1>Night canteen</h1></div>
  <figure style="--elea-cols: 4; --elea-rows: 2">
    <img src="alley.jpg" alt="A wet alley under a street lamp">
    <span data-elea-stroke style="--elea-stroke-angle: -24deg"></span>
  </figure>
</section>
```

## Move the page with the scroll

`scroll.css` moves whole elements of a page, where `data-elea-camera` moves a photograph inside its frame. Moves are scaled by the motion factor, so they run only under `data-elea-motion="on"` and every element shows its resting place under reduced motion or without scroll timelines.

| Attribute | What the reader sees | Settings |
|---|---|---|
| `data-elea-depth` | the element drifts against the scroll while it crosses the viewport, so layers at different depths part (parallax) | `--elea-depth` (.2 of half a screen; negative runs ahead; held between -.5 and .5) |
| `data-elea-stack` | each child holds at the top while the next one slides over it, a pile of sections or cards; layout, so it always holds | `--elea-stack-top` (0) |
| `data-elea-marquee` | its `data-elea-marquee-track` loops across the frame and stops under the pointer or the focus | `--elea-marquee-period` (40s, at least 20s), `--elea-marquee-gap` (0) |
| `data-elea-progress` | a bar at the top of the window fills as the document is read, also under reduced motion since it reports a position; hidden without scroll timelines | `--elea-progress-size` (3px), `--elea-progress-color`, `--elea-progress-layer` |
| `data-elea-light-shift` | the light over a band turns from one colour to another while the band crosses the viewport, as a sky changing over a scene; at rest, under reduced motion or without scroll timelines, it holds the first light | `--elea-light-from`, `--elea-light-to`, `--elea-light-blend` (soft-light), `--elea-light-strength` (.5) |

A marquee track carries its content twice, the second copy hidden from assistive technologies, so the loop never shows a gap.

```html
<body data-elea-motion="on">
  <div data-elea-progress style="--elea-progress-color: var(--elea-color-accent)"></div>
  <h1 data-elea-depth style="--elea-depth: .15">The sky begins here</h1>
  <div data-elea-marquee>
    <p data-elea-marquee-track style="--elea-marquee-gap: 3rem"><span>Open every clear night</span><span aria-hidden="true">Open every clear night</span></p>
  </div>
  <section data-elea-light-shift style="--elea-light-from: #d8462b; --elea-light-to: #2f7f8a"><img src="crater.jpg" alt="A crater lake at dusk"></section>
  <div data-elea-stack><section>…</section><section>…</section></div>
</body>
```

## Count in columns and title a chapter

`.elea-measurement__columns` draws one bar per list item over a shared floor: `--elea-measurement-value` (0 to 1) sets each bar against `--elea-measurement-height` (12rem). Put the value first, the `.elea-measurement__bar` second and the label last, so the figure stays readable as text. An item marked `data-empty` draws a dotted floor in the accent (`--elea-measurement-empty`). `--elea-measurement-bar` and `--elea-measurement-gap` set the bar colour and the spacing.

`data-elea-section="intertitle"` sets a dark card at the stage ratio (`--elea-stage`, then the direction's, then 16 / 9) with its lines at the centre, as a title card between two sequences. It takes the theme's surface darkened, or `--elea-intertitle-surface`, and grows when its lines need more height, so a 2.39 card stays readable on a phone.

```html
<ol class="elea-measurement__columns" aria-label="Hours of sun a day">
  <li style="--elea-measurement-value: .79"><span>19 h</span><span class="elea-measurement__bar"></span><span>February</span></li>
  <li data-empty><span>night</span><span class="elea-measurement__bar"></span><span>June</span></li>
</ol>
<section data-elea-section="intertitle" style="--elea-stage: 2.39" aria-labelledby="june">
  <p>June</p><h2 id="june">The heart of the night.</h2>
</section>
```

## Use Tailwind variants

For a Tailwind v4 project, import the utility definitions in your Tailwind entry stylesheet. This entry generates the classes found in your source, including responsive and interaction variants.

```css
@import "tailwindcss";
@import "@alien6-studio/elea-tokens/tailwind-visuals.css";
```

```html
<div class="gradient-pumice md:gradient-west-window">
  <img class="mask-fade-bottom hover:mask-none" src="/photos/facade.jpg"
       alt="Windows and balconies on a Hong Kong façade">
</div>
```

For Tailwind v3, add `require("@alien6-studio/elea-tokens/tailwind-visuals")` to the `plugins` array. Both compilers embed only the requested field images into their output CSS. Products with a policy restricting data images can use the plain stylesheet and same-origin assets.

Use complete class names in source or register the complete candidates with Tailwind's `@source inline()` when the product chooses them from stored data. The plain stylesheet includes the full catalogue for runtime class selection. [Tailwind custom utilities](https://tailwindcss.com/docs/adding-custom-styles#adding-custom-utilities)

## Compose with a Studio edition

The three Studio works supply editable defaults for an application. An EditorialPage opens in Impressions unless the host selects Aperture or Resonance. Import the public styles once. The typographic roles scale against the width of the composition. At a 1,440 px container the masthead is 180 px, and at 1,920 px it reaches 240 px. An annotation keeps its own reading size. Source Serif 4 includes upright and italic Latin variable fonts, distributed under the SIL Open Font License.

```tsx
import "@alien6-studio/elea-ui/bundle.css";
import "@alien6-studio/elea-tokens/typography.css";
import "@alien6-studio/elea-tokens/editorial.css";
import { EditorialPage, EditorialSection } from "@alien6-studio/elea-ui/editorial";

export function FlightRecord() {
  return <EditorialPage edition="impressions">
    <EditorialSection kind="opening" data-elea-cue="sequence">
      <p data-elea-type="annotation">Discovery · Flight record</p>
      <h1 data-elea-type="masthead">At the controls.</h1>
    </EditorialSection>
  </EditorialPage>;
}
```

| Edition | Paper, ink and material | Rhythm |
| --- | --- | --- |
| Aperture | Carbon, pale lettering and a warm oblique light field | Broad intervals and a slow reveal along the light path |
| Impressions | Uncoated paper, blue-black ink, vermilion and an angled print screen | Source Serif 4, close cuts and short registration movements |
| Resonance | Violet-black ground, lime accents and a ruled score | ELEA Sans, a regular interval and a short phase shift |

**Sections.** Use `opening` for a full-height first reading, `chapter` for a passage, `gallery` for related plates, `case-study` for a figure with a reading cue, `quote` for a sourced quotation, and `credits` for the close. Choose the ones your story needs. Each renders semantic HTML. For plain HTML apply `data-elea-edition` to an ancestor and `data-elea-section` to the corresponding header, section or footer. Override the local `--elea-edition-paper`, `-ink`, `-accent`, `-face`, `-space`, `-grain` and `-duration` properties using their full `--elea-edition-` prefix.

**Motion.** Apply `data-elea-cue="sequence"` to a group of entering elements, `reveal` to a plate, `parallax` to a decorative image inside its clipped frame, and `pin` to a short companion note inside a taller section. The latter follows normal scrolling on narrow or short screens. Scroll-linked cues use CSS view timelines where supported. Add `@alien6-studio/elea-ui/editorial-navigation.css` to both same-origin documents for native cross-document transitions. With reduced motion or unsupported animation features, contents retain their static reading order.

**Photography and film.** Wrap a picture or video in `data-elea-media="frame"`. Set `--elea-media-ratio` and `--elea-media-focal-point` on that frame. For a reversible colour grade on moving footage, set `--elea-media-grade: saturate(.8) contrast(1.05)`. Use a portrait source in a native `picture` when cropping changes the subject. Apply a treatment from the [photographic API](photographic-api.md) to the image and add `data-elea-grain` to a frame for the edition's overlay. Keep captions and controls clear of the overlay. `EditorialFilm` takes a labelled, muted native video with a required poster and playback controls. The optional `ambient` prop plays it once when half the frame enters view. Reduced motion keeps the poster until the reader chooses Play.

The [Research film](research/studio-editions.md#two-instants-with-one-shape) and the [complete React example](https://github.com/Alien6-Studio/elea/blob/main/site/playground/src/components/PhaseReading.tsx) use the same public components. The downloadable design kit includes the example, both typefaces, the film and its source drawing.
