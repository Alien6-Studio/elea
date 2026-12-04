---
title: Light & Chromatic Fields
description: Calculated studies of light, ink, colour interpolation and regional contrast.
stylesheet: light-fields
---

# Light & Chromatic Fields

**How does the distribution of colour suggest light on a flat surface?** A continuous wash and a mosaic can share every colour stop. Across the wash, the transition occupies the whole surface. In a mosaic, adjacent facets bring particular colours into contact. Where those contacts fall matters for a reader trying to distinguish type from its background.

<!-- elea-light:mosaic -->

The opening figure holds the palette, frame and tile geometry fixed. Only the right half receives the diamond ink screen. Farther down, a second comparison holds two endpoints fixed and varies the interpolation space. The [atlas](light-and-chromatic-fields/atlas.md) presents each composition as a vertical band. Opening a plate in the laboratory preserves its proportions. The Field view reinterprets the same recipe in the wide frame used for the opening figure.

## Where does the light appear to come from?

In [*Sodium quay*](light-and-chromatic-fields/atlas.md#plate-sodium-quay), blue slate occupies the upper courses and brass spreads across the lower ones. A woven screen gives each course a horizontal grain. In *Occultation*, the same eye movement down the page crosses two sets of diagonal edges. To isolate that spatial difference, open the illustration in the laboratory, switch the mark between Crosshatch and Diamond dots, and keep the colours and screen frequency fixed.

A directional light gives each point the same incoming direction. On an ideal matte surface, irradiance from that direction varies with the positive part of the cosine between the light direction and the surface normal. For Lambertian reflection the scattering function equals diffuse reflectance divided by π. Specular reflection also depends on the viewing direction. In microfacet models roughness spreads the highlight, Fresnel weights reflection by angle, and masking accounts for neighbouring facets. An extended emitter subtends a range of directions, so an occluder can hide part of it and produce a penumbra. Light transported below a translucent surface can emerge at another point. These are physical accounts with different inputs and units. [Physically Based Rendering, reflection models](https://pbr-book.org/4ed/Reflection_Models) · [Light sources](https://pbr-book.org/4ed/Light_Sources)

The atlas uses image-plane geometry. Its opaque ground serves the visual role of ambient fill. An angled colour progression suggests a direction. Grouping nearby samples into facets breaks that progression into small planes. Linear-light source-over sets the relative contribution of two painted layers. A violet shadow in *Kiln mouth* and the abrupt change in *Gnomon* are authored choices. Predicting either from an object would require geometry, source intensity and material measurements. Likewise the coloured fold of *Nacre fold* suggests interference through hue order alone. SVG’s diffuse and specular lighting filters offer a different approximation. They estimate normals from a height map and can use a distant, point or spot source. The height-map approach would suit embossed type where the highlight needs to follow the same contour at every size. [SVG Filter Effects](https://www.w3.org/TR/filter-effects-1/)

## Colour along a path

A gradient has a spatial parameter and a colour path. Moving a stop changes where an interval falls. Changing the colour space changes the colours inside it. In encoded sRGB the midpoint of black and white is approximately byte 128. With the same endpoints in linear sRGB, half the linear intensity encodes to about 188. Oklab puts the middle at half its perceptual lightness scale, around byte 99. None of these coordinates describes illuminance in a room. Relative luminance for an sRGB display uses linear RGB with weights 0.2126, 0.7152 and 0.0722. [CSS Color 4](https://www.w3.org/TR/css-color-4/) · [WCAG relative luminance](https://www.w3.org/TR/WCAG22/#dfn-relative-luminance)

<!-- elea-light:interpolation -->

Display P3 has wider primaries and the sRGB transfer curve. Its saturated red can produce linear sRGB coordinates above one and below zero. Keeping those coordinates through interpolation postpones the decision until the output gamut is known. For an 8-bit sRGB display, two possible mappings are component clipping and reducing Oklch chroma at fixed lightness and hue. Component clipping is cheap and can shift hue. Chroma reduction sacrifices saturation. Both are explicit export decisions. Rectangular Oklab supports soft neutrals, while polar Oklch follows the shorter hue arc. At an achromatic endpoint the neighbouring hue supplies the missing direction. In a fade, alpha premultiplies the non-angular components so a fully transparent stop contributes no hidden colour. [CSS Color 4 interpolation and gamut mapping](https://www.w3.org/TR/css-color-4/) · [Porter and Duff, Compositing Digital Images](https://cseweb.ucsd.edu/~viscomp/classes/cse163/sp17/readings/p253-porter.pdf)

Linear gradients project positions onto a directed line through the centre of the frame. The projection uses physical width and height so rotating a field in a wide frame changes its projected extent. Radial fields measure elliptical distance from a declared centre. Conic fields measure clockwise angle from noon. Repeated stop positions form a hard edge. The bilinear mesh stores a rectangular lattice of colour vertices. Each cell blends its four corners in premultiplied linear light. Shared vertices give continuous colour across cell boundaries, though the derivative can jump there. Adobe Illustrator allows editable mesh geometry and curved patches. Orzan and colleagues instead constrain colours along curves and solve a diffusion problem. ELEA’s regular lattice has neither free control handles nor a diffusion solver. [CSS Images 4](https://www.w3.org/TR/css-images-4/) · [Illustrator mesh objects](https://helpx.adobe.com/illustrator/desktop/paint-and-fill/create-and-edit-meshes/create-mesh-objects.html) · [Diffusion Curves](https://www.cs.jhu.edu/~misha/ReadingSeminar/Papers/Orzan08.pdf)

## From a wash to a mosaic

A geometric mosaic has two independent scales. The colour stops control the broad progression from light to dark. Tile pitch controls how often a boundary interrupts it. At four grid units across the short edge, each facet can occupy much of a narrow plate. At twenty-four, the joins become a finer variation within the wash. In a uniform part of the field even a large tile can disappear.

Geometric faceting uses a representative point inside each tile. Moving the sample partway towards that point leaves a gentle variation within the tile. Moving it all the way assigns one field colour to the entire tile. Squares alternate their sample height, brick courses offset every other row, paired triangles sample their centroids, and diamonds use a grid rotated by 45 degrees. Tile proportions follow the physical frame. This construction can be applied to a linear wash or to colours interpolated across mesh vertices.

James Turrell’s *Aten Reign* and Olafur Eliasson’s *The weather project* both give a large area of colour a spatial presence. The second work places a visible disc in a much larger illuminated volume. Here the artistic question is how much of a surface must share a colour for it to read as illuminated. Damir Sokolovsky’s textured-gradient sheets supplied the editorial reference for long colour bands and their measured swatches. In the atlas, near-neutral passages separate the cooler aquatic sheets from the warmer earth colours. [Guggenheim, Aten Reign](https://web.guggenheim.org/exhibitions/turrell/?pp=0) · [Studio Olafur Eliasson](https://olafureliasson.net/artwork/the-weather-project-2003)

In the opening figure, a diamond screen sits over this fine faceting. The screen varies smoothly from bare colour at the ends to full ink strength towards the middle. It mixes the chosen ink and the field in linear light. In [*Cleavage*](light-and-chromatic-fields/atlas.md#plate-cleavage) the triangular marks use a muted mauve ink against blue-grey and clay. In [*Pumice*](light-and-chromatic-fields/atlas.md#plate-pumice) irregular grain softens the transition through chalk. A mosaic changes where the field is sampled. A third operation, ordered dithering, distributes 8-bit rounding error across neighbouring pixels. A low-contrast wash is a good place to compare the three operations independently. Fine marks can alias when a preview is reduced.

## A contrast claim has a region

Specify the frame dimensions, an opaque foreground, a rectangle in normalized coordinates and a threshold. Over one opaque linear gradient interpolated in in-gamut linear sRGB, the spatial parameter is affine. Its extrema on the rectangle occur at corners. Between knots luminance is affine too. The solver intersects each continuous stop segment with that projected interval. Its closest luminance to the foreground gives the segment’s contrast infimum. Taking the smallest of these bounds and the four actual corner ratios also covers constant tails. Separate segments preserve a hard jump that skips the foreground luminance. A solid ground also admits a direct calculation. The guarantee applies to the continuous field before display quantization.

For mosaics, print textures, meshes, polar interpolation or superimposed fields, the laboratory checks an inclusive grid of 33 × 33 points in its marked rectangle (x 8–42%, y 19–52% of the current frame). A sampled failure gives a witness that at least one location falls below target. A pass describes only the tested points. A narrow bright line between columns can escape every sample. Repositioning the rectangle, rasterizing to another pixel grid and changing the browser compositor can change the observed minimum. The software compares the unrounded ratio to the threshold. [WCAG contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

## Controlled comparisons

A test field places a white crest at x = 0.374 between black stops at 0.36 and 0.375. With white type, the linear-light bound reaches 1:1. In encoded sRGB the same white knot still has contrast 1:1. A 9 × 9 grid samples the surrounding black and reports 21:1. Both numbers can be reproduced by point sampling and the continuous bound. One describes the crest, the other the visited points.

For Display P3 (1, 0.25, 0), clipping produces 8-bit sRGB (255, 27, 0). Reducing chroma produces (255, 81, 42). Across the first 512-pixel row of a grey ramp from byte 20 to 28, rounding alone yields eight changes of code. The ordered dither yields 248. This is a measurement of spatial distribution. Viewing distance and display response affect the visible result.

At 320 × 180 pixels on macOS arm64 with Node 24.22.3, the median of five warm rasterizations was 11.3 ms for *Indigo ledger*, 18.0 ms for *Occultation* and 13.1 ms for *Sounding line*. Each timing includes field compilation and RGBA8 allocation. Each of the five runs produced the same SHA-256 for its plate. The timings exclude PNG compression, file I/O, painting and layout.

Playwright 1.65.1 exercised the atlas and laboratory in Chromium 159, Firefox 159 and WebKit 27.2. Browser checks covered the 36 sheets and twelve review originals with scripting disabled, editing and downloading, native CSS syntax in all five interpolation spaces, and rendered geometry. The last check compared five pixels in each of three native CSS gradients against the reference raster in a 96 × 64 frame, allowing three code values per channel for rasterization differences. These checks cover SDR output and neutral opaque ramps in the pixel comparison. They leave wide-gamut display hardware, calibrated print and human visual judgements unmeasured.

## What transfers to an interface API

| Observation | Consequence for the interface |
| --- | --- |
| The same endpoints produce three different greys at halfway. | Store the interpolation space alongside the stops. Preserve it when sampling and exporting. |
| A hard stop can skip an entire luminance interval. A small highlight can fall between every point on a sampling grid. | Ask for the text colour, its region and the frame dimensions. Return the method and the lowest ratio alongside the verdict. |
| The colours on either side of a tile boundary depend on sample position, pitch and aspect ratio. | Store tile geometry independently of colour stops. Record the frame when comparing or exporting two treatments. |
| Changing a mesh vertex colour affects each cell that shares it. An ink screen has its own pitch and phase. | Represent the lattice and the mark separately so either can change without altering the underlying stops. |

In ELEA these results inform the optional `fields` entry in the tokens package. `compileField` evaluates the recorded geometry at a point. `qualifyRegion` reports an analytic lower bound or an estimate with its sample count. `toDTCG` publishes the colours and stops as standard tokens. Its group extension records the geometry, tile sampling, layer order, interpolation and texture for readers that can reconstruct the whole field. [DTCG Format 2025.10](https://www.designtokens.org/tr/2025.10/format/) · [DTCG Color 2025.10](https://www.designtokens.org/tr/2025.10/color/)

The [Gradients API](../gradients.md) includes an executable sampling example, a regional contrast check and the public collection identifiers used in this edition.
