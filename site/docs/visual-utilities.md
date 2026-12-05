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

## Show a series of variants

`[data-elea-series]` lays same-size cells on one gutter. Each `[data-elea-copy]` holds a `key` layer fixed on the cell and a `colour` layer that slides by a fraction of the cell width. `copyStyle(copy)` from `@alien6-studio/elea-ui/editorial/series` turns a copy from `series()` into its custom properties, and `toggleCopy(cell)` switches a cell to its alternate state. The state recolours and re-registers over `--elea-series-duration` (2.4 s by default) and never changes a size, so the grid does not move. With reduced motion the change is instant.

```html
<div data-elea-series style="--elea-series-columns: 4; --elea-series-gutter: 2px">
  <button data-elea-copy aria-pressed="false" style="--elea-copy-ground: #ff2a6d; --elea-copy-block: #ffd400; --elea-copy-x: .02; --elea-copy-y: -.01; --elea-copy-alt-ground: #00a8e8">
    <svg data-elea-layer="colour" aria-hidden="true">…</svg>
    <svg data-elea-layer="key" role="img" aria-label="Portrait, copy 1">…</svg>
  </button>
</div>
```

## Compose on a tilted axis

Set `data-elea-axis` on a composition to give it one angle, `--elea-axis` (15° by default). Inside it, `data-elea-tilt` rotates a bar against the axis from its start edge (`data-elea-tilt="end"` mirrors it). `data-elea-cut="bottom" | "top" | "both"` cuts a band along the same diagonal and pads it by the depth the cut needs, so a bar and a band edge stay parallel at any width. The depth is `100cqi * tan(axis)`, measured on the axis container, so no viewport unit is involved.

`data-elea-crop="arch"` rounds the top of a plate into a half-ellipse; `--elea-arch-rise` (40% by default) sets how much of the height it takes. In a `data-elea-layers` stack, `data-elea-bleed` sizes a figure to `--elea-fill` of the frame height (0.86 by default), anchors it at the end edge (`data-elea-bleed="start"` for the start) and moves it by `--elea-bleed-x` and `--elea-bleed-y` as fractions of its own size. The layer clip cuts what leaves the frame.

```html
<section data-elea-composition data-elea-axis style="--elea-axis: 18deg">
  <div data-elea-layers><img data-elea-bleed style="--elea-fill: .9; --elea-bleed-x: .08" src="figure.png" alt=""></div>
  <div data-elea-cut="bottom"><h1>Title</h1></div>
  <p data-elea-tilt>Slogan</p>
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
