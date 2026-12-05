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
