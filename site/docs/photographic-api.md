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

## A photographic direction for a page

Use a shared direction for a spread or a whole page. **Lomo** couples petrol shadows with warm highlights, dark corners and grain. **Wide angle** expands the middle of the existing frame and bends lines near its edges. **Redscale** maps the source into garnet, copper and straw. These are authored sRGB treatments. A captured photograph fixes the viewpoint and the available field of view.

```tsx
import { PhotographicDirection, PhotographicImage } from "@alien6-studio/elea-media/photographic/image";

<PhotographicDirection treatment="lomo" intensity={0.75}>
  <article>
    <h2>Street elevations</h2>
    <PhotographicImage src="/photos/facade.jpg" alt="Balconies above the market" />
    <PhotographicImage src="/photos/arcade.jpg" alt="Covered arcade" treatment="wide-angle" />
    <PhotographicImage src="/photos/proof.jpg" alt="Original proof" treatment="original" />
  </article>
</PhotographicDirection>
```

Only `PhotographicImage` reads this context. An image can adjust the inherited intensity, select a complete local treatment, or show the original. Ordinary images, text, interface controls and diagrams keep their own rendering.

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
| Wide angle | Radial inverse sampling about the frame centre, amount 0–1. Bilinear colour sampling in linear sRGB uses source coverage. The existing alpha silhouette stays fixed. The mapping fits inside the original bounds. |
| Halation | Select bright linear luminance above threshold, weight by alpha, spread with a separable box kernel and add a warm linear RGB contribution. Radius is a fraction of the shorter edge. |
| Posterize | Replace each pixel by one of 2 to 8 flat inks chosen by its encoded neutral luminance. `cuts` ascend strictly inside (0, 1) and `inks` has one more entry than `cuts`. No intermediate colour survives, so the result is a screen-printing key. |
| Halftone | A hard dot screen driven by tone: coverage follows the darkness of each pixel, dots grow from the cell centres on a Euclidean spot function and join at mid-grey. `pitch` is one cell as a fraction of the shorter edge (0.004–0.25), `angle` is in degrees, edges are antialiased over one pixel. Pure white and pure black stay paper and ink. |
| Registration | Pixels darker than `key` stay `ink`; the colour beneath slides by `offset` (fractions of the shorter edge, at most 0.1 either way). Where the slid colour would be a key pixel, or outside the frame, `paper` shows. Combine it after Posterize for an offset print. For a series, take a different offset per copy from `series()` in the tokens package. |

The optical model uses a radius-squared term for an artistic warp. Lens calibration models describe actual camera and distortion parameters. [OpenCV camera model](https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html)

Every operation accepts an optional two-value luminance mask. Its weight ramps from zero to one across that interval of incoming linear luminance. Stages clip to display gamut, blend their result by mask in encoded sRGB, and store Float32 working channels. Print intensity mixes the complete tonal stack with the original in encoded sRGB before rounding. In a stack with active wide-angle geometry, intensity scales the displacement and each tonal stage in order. Intermediate settings keep a single outline. A luminance mask on the lens stage also scales displacement. Alpha is preserved. Hidden RGB survives in transparent pixels and contributes no halo. `histogram` reports 256 coverage-weighted bins on the encoded neutral luminance scale. [Study](research/photographic-rendering.md) · [Atlas](research/photographic-rendering/atlas.md)
