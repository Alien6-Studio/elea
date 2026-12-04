# Photographic API

Store the source asset and its treatment separately. The treatment can be applied to an oriented sRGB frame, including a frame produced by the media cropper. Store the existing `CropRecipe` and original source reference alongside the photographic sidecar. Framing comes first so the vignette, grain and halation use final image coordinates.

Use the [visual utilities and image components](visual-utilities.md) to apply a named result directly in HTML or JSX.

## Render, bypass and replay

```js
import { parseRecipe, renderPhoto } from "@alien6-studio/elea-media/photographic";
import { treatments } from "@alien6-studio/elea-media/photographic/collection";
import { readPhoto, exportPhoto } from "@alien6-studio/elea-media/photographic/canvas";

const preset = treatments.find(t => t.id === "clay-proof");
const recipe = { ...preset.recipe, intensity: 0.65 };
const saved = JSON.stringify(recipe);
const source = readPhoto(loadedImage);
const preview = renderPhoto(source, parseRecipe(JSON.parse(saved)));
const originalPixels = renderPhoto(source, { ...recipe, enabled: false });
const png = await exportPhoto(source, recipe);
```

The version 1 input is straight-alpha RGBA8 sRGB. `renderPhoto` allocates new pixels even for bypass. JSON records the operation order, seed, mask and output dither. Restoring the original means bypassing or removing the recipe. A clipped channel in an exported print cannot reconstruct its source. PNG export creates a new file. Keep original EXIF, ICC, caption, credit, rights and crop metadata on the source asset. The derivative contains rendered pixels.

## Product direction and per-image overrides

```tsx
import { resolveTreatment } from "@alien6-studio/elea-media/photographic";
import { PhotographicImage } from "@alien6-studio/elea-media/photographic/image";
import type { ContentImageRenderer } from "@alien6-studio/elea-content-viewer";

const renderImage: ContentImageRenderer = ({ file, ...image }) => {
  const recipe = resolveTreatment(assetDirections.get(file.id), theme.photography);
  return recipe ? <PhotographicImage {...image} recipe={recipe} /> : <img {...image} />;
};
<ContentView data={document} renderImage={renderImage} />;
<ContentProvider renderImage={renderImage}>{editor}</ContentProvider>;
```

`theme.photography` is an optional product-owned recipe. Classify a photograph with `{ kind: "photograph" }` to inherit it, set `recipe` on that asset to override it, or set `recipe: false` for faithful reproduction. Missing classification and `{ kind: "faithful" }` keep the source. Store classifications by asset identity so replacing a photo with a diagram does not inherit the previous treatment. Legacy images require explicit classification.

The same callback receives the resolved source, file reference, alternative text and class in the reader, editing canvas and editor preview. Captions remain in their normal ELEA components. A host using responsive sources can instead return its usual picture element with precomputed derivatives at each breakpoint. The optional client image uses CSS for representable brightness and otherwise computes a local PNG preview at up to 1280 pixels on the long edge. On an unreadable cross-origin image it displays the original. The lab accepts local JPEG, PNG and WebP files through a browser object URL.

## Operation contract

| Operation | Domain and parameters |
| --- | --- |
| Curve | Independent piecewise-linear RGB lookup in encoded sRGB. Strictly increasing input knots include 0 and 1. Their output values set black, white and intermediate points. |
| Grade | Per-channel gains and saturation about relative luminance in linear sRGB. |
| Tone | Compute linear luminance, encode it as neutral grey, then interpolate from shadow ink to highlight ink in encoded sRGB. |
| LUT | Trilinear RGB cube in encoded sRGB. Between 2 and 33 nodes per edge. Red index varies fastest, followed by green, then blue. |
| Brightness | Multiply encoded channels by a nonnegative factor. |
| Grain and dither | Deterministic monochrome noise in encoded sRGB, phase locked to the output raster. Final dither has amplitude at most half a byte. |
| Vignette | Quadratic falloff in normalized frame coordinates, multiplying linear intensity. |
| Halation | Select bright linear luminance above threshold, weight by alpha, spread with a separable box kernel and add a warm linear RGB contribution. Radius is a fraction of the shorter edge. |

Every operation accepts an optional two-value luminance mask. Its weight ramps from zero to one across that interval of incoming linear luminance. Stages clip to display gamut, blend their result by mask in encoded sRGB, and store Float32 working channels. The final intensity mixes the complete stack with the original in encoded sRGB before rounding. Alpha is preserved. Hidden RGB survives in transparent pixels and contributes no halo. `histogram` reports 256 coverage-weighted bins on the encoded neutral luminance scale. [Study](research/photographic-rendering.md) · [Atlas](research/photographic-rendering/atlas.md)
