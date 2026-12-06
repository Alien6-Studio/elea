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

### A projected print

A still `scratches` operation marks a print once. On screen, `projectPrint` runs it like a worn print through a projector: grade the photograph without its `scratches`, paint it, then hand the canvas and the operation over.

```js
import { paintPhoto, projectPrint } from "@alien6-studio/elea-media/photographic/canvas";

const wear = recipe.operations.find(op => op.kind === "scratches");
paintPhoto(canvas, renderPhoto(source, { ...recipe, operations: recipe.operations.filter(op => op !== wear) }));
const stop = projectPrint(canvas, wear, { frames: 8, fps: 12 });
```

Each scratch keeps its place, shakes sideways by 0.2 % of the width and drops out one frame in five. The dust is new on every frame. The overall light never changes, so the print does not flicker. `frames` is 1 to 48 and `fps` 1 to 24. The canvas plays only while it is on screen, expressive motion is on (`data-elea-motion="on"` on it or an ancestor) and the reader has not asked for reduced motion. Otherwise the first frame stays. `printFrame(op, width, height, frame)` returns one of those layers as RGBA: white light marks and black dark marks, with alpha set by the cover and `amount`. The canvas lays it over the photograph in encoded sRGB, close to the linear blend of the still operation.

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

## Techniques and aesthetics

`treatments` are authored aesthetics. `techniques` are the processes, lenses and shutters underneath them. Each technique reproduces how one film, plate, lens or shutter forms the image, and the system serves it by id. A direction composes techniques into an aesthetic. It never redraws a technique by hand.

| Family | Techniques |
|---|---|
| Slide film | `chrome-slide` |
| Instant | `instant-square`, `instant-mini`, `light-leak` |
| Video | `surveillance` |
| Screen plate | `screen-plate` |
| Silver plate | `silver-plate` |
| Exposure | `double-exposure` |
| Infrared | `false-colour-infrared` |
| Lens | `pinhole`, `soft-focus`, `tilt-shift`, `telephoto`, `macro`, `fisheye`, `fisheye-circle` |
| Shutter | `panning`, `long-exposure` |

```tsx
import { techniques } from "@alien6-studio/elea-media/photographic/collection";

<PhotographicImage src="/photos/square.jpg" alt="The square from the clock tower" treatment="tilt-shift" />;
const pinhole = techniques.find(t => t.id === "pinhole").recipe;
```

Lens and shutter techniques work on the captured frame. A sharp band or spot holds the region the photographer focused on or followed. The source fixes the depth, the movement and the viewpoint.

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

The same callback receives the resolved source, file reference, alternative text and class in the reader, editing canvas and editor preview. Captions remain in their normal ELEA components. A host using responsive sources can instead return its usual picture element with precomputed derivatives at each breakpoint. The optional client image uses CSS for representable brightness and otherwise computes a local PNG preview at up to 1280 pixels on the long edge. Until that preview is ready the image keeps its box but stays transparent, so the source never shows before its treatment. Images with the same source and recipe share one render and one object URL. On an unreadable cross-origin image it displays the original. The lab accepts local JPEG, PNG and WebP files through a browser object URL.

## Operation contract

| Operation | Domain and parameters |
| --- | --- |
| Curve | Independent piecewise-linear RGB lookup in encoded sRGB. Strictly increasing input knots include 0 and 1. Their output values set black, white and intermediate points. |
| Grade | Per-channel gains and saturation about relative luminance in linear sRGB. |
| Tone | Compute linear luminance, encode it as neutral grey, then interpolate from shadow ink to highlight ink in encoded sRGB. |
| Split | Three-band split tone that keeps the colour. The encoded luminance of each pixel weights its shadow band (`1 - 2l`, clamped), its highlight band (`2l - 1`, clamped) and its mid band (the remainder, full at middle grey). The pixel is multiplied in linear sRGB by the blend of the three RGB gains, each 0–4. Black stays black, `[1, 1, 1]` in every band is the identity, and unlike Tone the hue of the source survives. |
| LUT | Trilinear RGB cube in encoded sRGB. Between 2 and 33 nodes per edge. Red index varies fastest, followed by green, then blue. |
| Brightness | Multiply encoded channels by a nonnegative factor. |
| Grain and dither | Deterministic monochrome noise in encoded sRGB, phase locked to the output raster. Final dither has amplitude at most half a byte. |
| Vignette | Quadratic falloff in normalized frame coordinates, multiplying linear intensity. |
| Wide angle | Radial inverse sampling about the frame centre, amount 0–1. Bilinear colour sampling in linear sRGB uses source coverage. The existing alpha silhouette stays fixed. The mapping fits inside the original bounds. |
| Halation | Select bright linear luminance above threshold, weight by alpha, spread with a separable box kernel and add a warm linear RGB contribution. Radius is a fraction of the shorter edge. |
| Flare | An anamorphic streak. Linear luminance above `threshold`, weighted by alpha, is carried left and right along its own row with an exponential tail: as bright as the source at its centre, a third as bright `length` of the frame width away (0.01–1). It adds `ink` in linear light by `amount`, so it only adds light and never leaves its row. |
| Ghosts | A spherical flare. Linear luminance above `threshold`, weighted by alpha, gives a source at its light-weighted centre. `count` (1–8) hexagonal ghosts of `size` (0.005–0.3 of the shorter edge) sit on the line from the source through the frame centre: one between them, the rest beyond the centre. Each adds `ink` in linear light by `amount`, never brighter than the source. A frame with no light above the threshold is unchanged. Where Flare streaks light sideways like an anamorphic lens, Ghosts reflects it inside a spherical one. |
| Posterize | Replace each pixel by one of 2 to 8 flat inks chosen by its encoded neutral luminance. `cuts` ascend strictly inside (0, 1) and `inks` has one more entry than `cuts`. No intermediate colour survives, so the result is a screen-printing key. |
| Halftone | A hard dot screen driven by tone: coverage follows the darkness of each pixel, dots grow from the cell centres on a Euclidean spot function and join at mid-grey. `pitch` is one cell as a fraction of the shorter edge (0.004–0.25), `angle` is in degrees, edges are antialiased over one pixel. Pure white and pure black stay paper and ink. |
| Registration | Pixels darker than `key` stay `ink`; the colour plate beneath slides by `offset` (fractions of the shorter edge, at most 0.1 either way). The plate is painted under the key: each key pixel takes the colour of its nearest lighter pixel, so the slid plate never repeats the photograph's lines. The plate is wider than the frame and carries on with the edge colour; `paper` shows only under transparent pixels. Combine it after Posterize for an offset print. |
| Key | A colour matte read from the original pixels, not the working ones: where the hue lies within `range` degrees (1–180) of `hue` and the chroma (maximum minus minimum encoded channel) reaches `chroma`, the pixel takes `ink`. The matte fades in over the next 0.1 of chroma, so a desaturated fringe keeps its working colour. Placed after Posterize, it gives a backdrop or a garment its own flat ink whatever its tone. `offset` slides the matte off its zone (fractions of the shorter edge, at most 0.1 either way; past the frame it carries on with the edge), and pixels of the working image darker than `under` print over the ink, so a hand-laid colour screen falls off register while the key stays put. |
| Blur | Defocus in linear light by three box passes, close to a Gaussian. `radius` is a fraction of the shorter edge (0.001–0.1). Transparent pixels add no colour. |
| Motion | Averages up to 65 coverage-weighted samples in linear light along a streak centred on the pixel. `length` is a fraction of the shorter edge (0.002–0.2), `angle` is in degrees. |
| Sharp region | Blur and Motion accept `sharp`: a level `band` (tilt-shift) or a round `spot` about `centre` (fractions of the frame), untouched within `extent` and at full effect `falloff` further out (fractions of the shorter edge). |
| Diffuse | Soft focus: each linear channel moves towards the maximum of itself and its blurred neighbourhood, by `amount`. Light spreads into shadow, never the reverse. |
| Fisheye | Inverse radial mapping: output radius r over the frame radius R samples the source at R·tan(rα)/tan α, α up to about 83°. Coverage-weighted bilinear sampling as for Wide angle. With `circle`, the whole diagonal fits the inscribed disc and the corners turn black. Like Wide angle, intensity scales the projection. |
| Echo | A second exposure of the same frame, moved by `offset`, scaled by `scale` (0.5–2) and optionally mirrored, screened in linear light by `amount`. It only adds light. |
| Scanlines | A raised-cosine darkening every `pitch` (fraction of the shorter edge, 0.002–0.05), multiplying linear intensity by up to `amount`. |
| Mosaic | A random mosaic of 2 to 4 colour filters, one per grain of `pitch`, rows offset at random from `seed`. Filters are scaled so that none passes more light than it receives and the mosaic as a whole passes white as an even grey in linear light. |
| Leak | Adds `ink` in linear light from `origin` (fractions of the frame), falling off quadratically over `radius` (fraction of the shorter edge, 0.05–2), by `amount`. |
| Scratches | A worn print. `count` (0–64) vertical hairlines placed from `seed`, each over 30 to 100 % of the height with a slight wander; two in three lift towards white (cut through the emulsion), the third darkens (dirt on the base). `dust` (0–1) is the share of cells, 2 % of the shorter edge each, that hold one round speck, light or dark. `amount` scales both in linear light. |

The optical model uses a radius-squared term for an artistic warp. Lens calibration models describe actual camera and distortion parameters. [OpenCV camera model](https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html)

Every operation accepts an optional two-value luminance mask. Its weight ramps from zero to one across that interval of incoming linear luminance. Stages clip to display gamut, blend their result by mask in encoded sRGB, and store Float32 working channels. Print intensity mixes the complete tonal stack with the original in encoded sRGB before rounding. In a stack with active wide-angle geometry, intensity scales the displacement and each tonal stage in order. Intermediate settings keep a single outline. A luminance mask on the lens stage also scales displacement. Alpha is preserved. Hidden RGB survives in transparent pixels and contributes no halo. `histogram` reports 256 coverage-weighted bins on the encoded neutral luminance scale. [Study](research/photographic-rendering.md) · [Atlas](research/photographic-rendering/atlas.md)
