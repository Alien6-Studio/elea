---
title: Materials & Light Studio
description: How direction, surface relief and photographic tone distribute attention across a page.
stylesheet: materials
---

# Materials & Light Studio

<!-- elea-material:fold -->

**Where should an interface catch the light?** A book binding, a machined edge and a photographic proof surround can carry a material without putting a texture behind a caption. Compare the [four compositions](materials-and-light/plates.md) or reverse the source in the [studio](materials-and-light/studio.md).

## One ground under two lights

<!-- elea-material:samples -->

Moving a grazing source reverses the bright side of a ridge. Increasing diffusion reduces the separation. A polished plane also carries a highlight that crosses the ground. In this experiment a two-dimensional slope function defines a local inclination for every sample. The surface has no scene geometry. The angle runs clockwise from the top of the reference plane. Frequency is measured across its shorter edge. Stretching the finished plane onto a narrow binding compresses the marks across its width.

Real rough materials scatter light according to their optical properties and the distribution of microscopic orientations. Occlusion, wavelength and viewing angle matter. This graphic model combines a directional slope, a broad spatial ramp and a bounded highlight in linear sRGB. Diffusion progressively replaces directional variation with a uniform contribution. The prism divides the highlight into RGB weights. These approximations permit reproducible graphic decisions. They cannot predict the appearance of a manufactured object. [Physically Based Rendering, roughness and microfacets](https://pbr-book.org/4ed/Reflection_Models/Roughness_Using_Microfacet_Theory)

## What changes with the material?

| Surface | Construction | Use and limit |
| --- | --- | --- |
| Paper | Two fine, slightly irregular fibre directions. | Edition margins. A high frequency disappears at small print sizes. |
| Alloy | Closely spaced parallel striations with a stronger sheen. | Instrument scales. The scene itself has no reflection. |
| Obsidian | Diagonal sawtooth planes with abrupt changes of slope. | Cut edges and dark mounts. The substrate has no optical depth. |
| Frost | Intersecting granular slopes and a soft highlight. | Dividers and inserts. Content behind the surface stays sharp. |
| Canvas | Alternating warp and weft. | Bindings. Enlarging the tile reveals the repeated crossing. |
| Concrete | Broken short slopes over a wider undulation. | Architectural surrounds. Aggregate casts no shadow. |
| Porcelain | A gently bowed slope and a continuous glaze. | Small proof rails. Subsurface scattering falls outside this model. |
| Prism | Shallow facets separate three highlight weights. | Folded colour scores. The colour split has no wavelength calibration. |
| Carbon | Diagonal paired tows and a narrow sheen. | Equipment panels. The repeat becomes visible on large grounds. |

Relief scales the full material response. Scale sets the number of cycles. Intensity controls the contribution of the light. The neutral material, zero relief and zero intensity each preserve every input channel. A solid ground with the composition treatments disabled also removes the field and restores the original photograph.

## Four placements of the same plane

Two layouts per subject were compared in the browser. The architecture spread keeps the washing lines continuous and moves the title onto the margin. The industrial detail crops away white space to expose the grip. In the colour score, the full-width folds leave room for the warm end of the ramp. The proof desk gives more width to the photograph than to the output ticket. Both layouts remain available for comparison. These are editorial selections for four specific subjects.

The building and lens use photographic prints from the same five-image corpus as the [photographic study](photographic-rendering.md). The programme applies the field and its surface finish to a separate region. A light change therefore leaves the photographic exposure intact. In the proof desk the type and its background inherit the product theme. The other three editions place type on opaque editorial grounds. A new combination of foreground and background requires its own contrast check. [WCAG contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

## What travels with a composition?

A versioned pair records both layouts, the selected slot, the original reference identifiers, the complete field and photographic recipes and the light settings. The source photographs stay in the local corpus. Identical source bytes, dimensions and recipe values define the reference raster. The pair follows the host’s typeface, theme and viewport on reopening. Matching these settings restores the same layout. Browser decoding and display scaling can change the final screen pixels.

The 256 × 256 surface PNG contains the flat painted plane before placement. The token export describes the effective field, its standard gradient stops and an ELEA surface extension. The pair JSON also carries the photographic operations and comparison settings. The [gradient API](../gradients.md) and [photographic API](../photographic-api.md) document their respective colour boundaries. [Design Tokens Format 2025.10](https://www.designtokens.org/tr/2025.10/format/)


## Measurements on the four planes

On a local machine with Node 24, fifteen warm runs per composition gave median times of 13.4–15.0 ms to rasterize the 256 × 256 field and 5.4–8.5 ms to light it. Moving a light reuses the field. The timers cover the numerical work and exclude PNG encoding, browser layout and display. The four initial surfaces and the full-strength photographic prints are precomputed.

The three editorial pairs of opaque text and ground measured 13.42∶1, 15.16∶1 and 14.73∶1. The proof desk measured 18.26∶1 for its main text in the default site profile in light and dark appearances. The configured samples sit outside the reading areas. These values apply to the observed foreground and background pairs.

Browser checks cover the calculated surface against the API, independent edits, restoration from a file, motion reduction and the solid-ground fallback. Without scripts the compositions and paired material samples remain available as prints. With Canvas unavailable, an adjusted photographic recipe retains its source and can still be saved for another renderer.
