---
title: Photographic Rendering
description: How tone, ink and highlight spread change what survives across five photographic subjects.
stylesheet: photography
---

# Photographic Rendering

<!-- elea-photo:comparison -->

**Which parts of a direction survive the change from an illuminated street to a face, a metal lens, a forest floor or a building?** Holding the photographs fixed lets the same editorial choice meet very different distributions of light. The [Photographic Atlas](photographic-rendering/atlas.md) contains five untreated references and 75 calculated prints. Each print opens its own source and treatment in the [laboratory](photographic-rendering/laboratory.md).

## Where does the print begin?

A curve describes an input value and its assigned output. The first and last ordinates set the printed black and white. Raising black can retain distinctions between nearby dark values while reducing their distance from grey. Pulling down white changes how a bright background separates from its subject. The slope between knots determines local contrast. Applying that curve independently to red, green and blue may also change hue. A grey response chart shows what happens to neutral values. A photograph's histogram shows which of those values the subject actually occupies. [darktable, tone curve](https://docs.darktable.org/usermanual/development/en/module-reference/processing-modules/tone-curve/)

The working source here is an oriented, already developed sRGB image. Linearizing its transfer function permits relative-light calculations within the rendered image. Sensor black level, photosite values, camera primaries and the camera's highlight decisions have already been folded into the source. A clipped studio background stays featureless even if an output curve makes it grey. RAW development works farther upstream, where demosaicing, camera calibration and scene exposure can still be reconsidered. [darktable, pixel pipeline](https://docs.darktable.org/usermanual/development/en/darkroom/pixelpipe/)

## From a photographic intention to an operation

In the American Society of Cinematographers' interview, Darius Khondji relates the colour and dense blacks of his early work to experiments with silver retention. A separate control over colourfulness and density carries that question into a digital print. *Chalk bypass* reduces saturation before bending the curve. Against the forest floor that steep toe costs shadow detail. Anna Atkins made her botanical cyanotypes by placing specimens against sensitized paper. Her work suggested looking at the interval between a deep blue and a light support. *Prussian wash* reads the incoming luminance into that interval while retaining photographic tonal order. The recipes specify display colours. They make no measurements of silver, dyes, exposure chemistry or named film stocks. [ASC, Darius Khondji](https://theasc.com/article/darius-khondji-cinematic-rhythms/) · [Metropolitan Museum of Art, Anna Atkins](https://www.metmuseum.org/art/collection/search/286656)

*Clay proof* changes the relative gains of three linear-light channels. *Blue watch* first cools them, then admits warmth according to the incoming luminance. For a mask with endpoints a and b, the mixing weight rises from zero at a to one at b. Moving the mask before the first grade changes which pixels qualify. A one-dimensional lookup table can model a tone curve. A three-dimensional table can send red, cyan and yellow toward different printed colours at once. *Register print* uses all eight corners of a small RGB cube and interpolates between them. The lookup domain, node order and interpolation rule travel with this operation. [OpenColorIO, available transforms](https://opencolorio.readthedocs.io/en/latest/guides/authoring/transforms.html)

## Texture, illumination and the frame edge

Grain creates a visible variation at a chosen strength. Dither is smaller and applied at final quantization, so neighbouring pixels can land on different sides of an 8-bit boundary. Replaying a grain seed keeps the same mark at the same output position. Resizing changes that correspondence. A vignette modifies the linear intensity with distance from the frame centre. It therefore changes when a photograph is cropped.

The halation study measures luminance above a threshold, spreads this bright component into nearby pixels and adds more red than green or blue. A local change of hue cannot spill across the edge of a lamp. The size of this spatial operation follows the shorter side of the frame. The separable box kernel leaves a squarer footprint than a lens point-spread function. It is an economical graphic approximation. A measured optical simulation would also require the lens, emulsion layers and spectral response.

A change of viewpoint and a change of print solve different photographic problems. The wide-angle study fixes the centre of the developed photograph, expands the surrounding image and resamples toward its corners. Straight architectural lines reveal the bend more readily than foliage. The available field of view is limited to the captured frame. The cross-processed study instead shifts shadow and highlight colour in opposite directions and lets the corners darken. [OpenCV camera and distortion models](https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html)

## Reading the same five prints

In the encoded neutral luminance scale, the untreated medians are 100 for the building, 58 for the forest, 132 for the portrait, 247 for the product and 67 for the night street. A median describes half the pixel coverage. It cannot say whether a face or a lens engraving survived.

| Print | Façade | Forest | Portrait | Lens | Night |
| --- | --- | --- | --- | --- | --- |
| Silver gelatin | 100 | 45 | 143 | 247 | 57 |
| Soft proof | 114 | 82 | 138 | 219 | 89 |
| Chalk bypass | 89 | 34 | 142 | 254 | 40 |
| Blue watch | 82 | 46 | 105 | 217 | 55 |
| Lomo | 87 | 32 | 120 | 213 | 47 |
| Wide angle | 89 | 44 | 125 | 237 | 80 |
| Redscale | 92 | 58 | 127 | 225 | 65 |

In *Silver gelatin* the windows remain separated from the wall while the forest loses separation under the boulder. The pale field around the product occupies most pixels, so its median conceals what happens around the red lens ring. *Blue watch* darkens the median of every subject. The orange suit and the road lamps still give the luminance mask different material to work on. *Lamp edge* pushes the product median to 255. That result limits its use for light-background catalogues. Inspecting the background and the fine edge of the product separately is more informative than treating a family name as a quality score.

## Rendering choices

| Path | Suitable work | Reproduction boundary |
| --- | --- | --- |
| CSS filter | Identity and representable encoded brightness. A plain image retains its normal responsive layout. | Browser compositor and output rounding can differ from a saved 8-bit buffer. |
| SVG filters | Component-transfer tables, matrices and channel combinations. | Colour-interpolation defaults and filter regions must be specified. Spatial seeds and border rules differ from this reference. |
| Canvas 2D and CPU | Decode and orient to sRGB, run the ordered numerical stack, display and explicitly export. | Identical decoded bytes and dimensions are the reference. Decoder, profile conversion and alpha premultiplication can change input bytes. |
| WebGL | Texture lookup and multipass blur at interactive large sizes. | Shader precision, filtering, readback and context setup add another qualification target. Version 1 ships the CPU renderer. |

A display-P3 photograph is converted by the decoder to sRGB for this calculation. Each stage limits output to the display gamut. A previously clipped colour cannot be recovered by applying a later inverse grade. Fractional alpha stays attached to its source pixel, and fully transparent colour cannot seed a halo. The PNG export is a new image. Local-file previews read only within the browser. [CSS Color 4](https://www.w3.org/TR/css-color-4/) · [Filter Effects](https://www.w3.org/TR/filter-effects-1/) · [HTML Canvas](https://html.spec.whatwg.org/multipage/canvas.html) · [WebGL 2](https://registry.khronos.org/webgl/specs/latest/2.0/)

A separate test multiplied three opaque encoded greys (32, 128 and 240) by 0.75. CSS brightness, an SVG component-transfer filter explicitly set to sRGB, and the reference renderer all yielded bytes 24, 96 and 180 in Chromium, Firefox and WebKit. A high-precision WebGL 2 shader returned the same bytes in Chromium and WebKit. The headless Firefox container supplied no WebGL 2 context. The three greys check the brightness path only. The photographic stacks use the CPU renderer.

## Timing and repeatability

The initial twelve-treatment reference run decoded each source once, saved each version 1 recipe to JSON and replayed it four times. All 60 output digests matched the decoded lossless WebP prints. All twelve prints differed on each subject. On the 720 × 481 night frame using Node 24.22.3 on macOS arm64, median CPU times after the first run were 28.3 ms for *Silver gelatin*, 28.5 ms for *Lamp edge* and 45.9 ms for the *Register print* cube. These timings include allocation and final quantization. They exclude decoding, image compression and presentation to the screen.

With Lomo, Wide angle and Redscale included, all 75 decoded browser canvases matched the atlas RGBA digests in Chromium, Firefox and WebKit on the bundled opaque sRGB PNGs. A separate local-file test compared the exported PNG at 99% intensity and the bypassed portrait with independent reference bytes. These observations cover the tested inputs. ICC conversions, translucent hidden RGB and browser resampling remain decode-dependent.

## Consequences for an image API

An asset carries its source and rights independently of its framing and photographic sidecars. Store the recipe version, colour domain, operation order, mask, grain seed and final intensity. Bypass renders the source again. Freeze output dimensions when evaluating a spatial treatment, and compare the treatment on a common corpus before choosing it as a product default. Explicit photographic classification lets an editorial direction coexist with faithful reproductions of documents, diagrams and logos. [Photographic API](../photographic-api.md) · [Gradients API](../gradients.md)
