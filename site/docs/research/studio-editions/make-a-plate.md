---
title: Make a plate
description: A notebook of reader operations, source photographs and reproducible instruments for printing a plate or exposing a film.
---

# Make a plate

Begin with a verb and a material. Name what the reader changes, what stays fixed, and the mark that will let someone recognise the change with the film paused. Draw two states before choosing the sections of the page.

## The operations notebook

| Edition | Operation | What to keep fixed | Test at the bench |
| --- | --- | --- | --- |
| [Aperture](aperture.md) | Turn the incident light through seven twisted apertures. The slider moves from −24° to +24° in 12° stops. | The seven frames, screen coordinates and receiver depth. | Compare −24°, 0° and +24°. Watch the common opening move across the receiver and change area. The chamber image is a separate generated installation view. |
| [Impressions](impressions.md) | Lift the violet printing pass to reveal the colour photograph below. Press again to replace it. | The scale, crop and position of the flight-deck photograph. | Follow the white edge of the checklist. Its colour changes while its contour remains registered. |
| [Resonance](resonance.md) | Advance one phase from 0° to 360°. The spread of the 83 strands follows (1 − cos φ) / 2. | The winding pair, projection and filament count. | Stop at 0°, 90° and 180°. At 270° the still matches 90°, although the direction of travel has reversed. |
| [Gathering](gathering.md) | Withdraw one folded sheet at a time from a sixteen-page book. Turn it to read the reverse. | Four nested sheets, their common fold and the page numbering. | The first outer pair is 16 and 1. The last reverse pair is 8 and 9. Both sum to 17. |

**Invent another operation.** For Gathering, the question was which pages meet before binding. An end-on drawing made the nesting legible and hid the page numbers. A flat imposition drawing showed the pairings and hid the depth. The opening uses the first drawing. The reader’s bench uses the second. Both were drawn for this subject from the four sheets. Try the experiment on paper before opening the code. [Folding reference](https://www.folger.edu/explore/shakespeare-in-print/diy-first-folio/)

## From a drawing to a file

Extract the [design kit](../../assets/design-system/elea-design-system.zip) and run these commands from the directory containing `SKILL.md`. Node 22 or later can generate either SVG without dependencies. The paths in this notebook also work from the repository root.

```sh
tool=site/playground/scripts/masterpieces/make-plate.mjs
node "$tool" light --angle=-24 --distance=1.9 > oblique.svg
node "$tool" light --angle=0 --distance=1.9 > axial.svg
node "$tool" weave --winding=3:5 --threads=13 --phase=90 > open.svg
node "$tool" weave --winding=3:5 --threads=13 --phase=180 > widest.svg
```

| Instrument | Inputs | Output |
| --- | --- | --- |
| Light projection | Angle −24 to +24 degrees, receiver distance 1.4–4 model units, default 1.9 | A 660 × 420 SVG. The nested mask is the intersection of seven projected openings. |
| Weave | Winding 2:3, 3:5 or 1:4. Between 2 and 120 threads. Phase 0–360 degrees. | A 960 × 540 SVG. The [orbit source](../../assets/masterpieces/orbits.mjs) exposes `trace(index, count, phase, visit, samples, spread)` for custom frames. Its low-level phase argument is a meridian offset in radians. To reproduce the edition, keep that offset at zero and pass the cosine spread above. Each visit receives a normalised polyline and its ink. |
| Relief print | An image, a continuous-tone weight from 0 to 1, default 0.62 | A PNG in two inks at the oriented source dimensions. Weight 0 isolates the hatching and 1 retains the continuous tone. Alpha is preserved. |
| Phase film | 2–2,400 frames, winding, thread count and poster path. Default 96 frames and 83 threads. | A stream of PNG frames and a WebP poster sampled near half a turn. The encoder sets the frame rate. |

For a raster print or a film, install the optional image dependency in the extracted kit. The last command also requires an FFmpeg build with the H.264 encoder. Keep a separate output filename for each experiment.

```sh
npm install --no-save --package-lock=false sharp@0.35.5
tool=site/playground/scripts/masterpieces/make-plate.mjs
node "$tool" ink --source=site/docs/assets/photographs/portrait.png --weight=0.25 > hatch.png
node "$tool" ink --source=site/docs/assets/photographs/portrait.png --weight=0.85 > tone.png
node --input-type=module -e 'import sharp from "sharp"; await sharp("open.svg").png().toFile("open.png")'
node site/playground/scripts/masterpieces/phase-film.mjs --frames=48 --winding=3:5 --threads=21 --poster=rest.webp | ffmpeg -loglevel error -framerate 24 -f image2pipe -i pipe:0 -c:v libx264 -pix_fmt yuv420p -crf 19 -movflags +faststart variation.mp4
```

The example film lasts two seconds and returns to its starting curve on the last frame. Compare it with a 1:4 control. At that winding the compensation factor q/(4p) − 1 is zero, so sweeping the spread leaves the drawing still. To change the framing, edit the mapping between the normalised orbit coordinates and the SVG view box. To change the drawing, vary the winding or spread.

## Work from a source

- [Aperture chamber, bare image](../../assets/masterpieces/chamber.webp). ELEA’s generated installation view. The heading and amber veil in the edition are separate HTML and CSS layers. For a calculated receiver image, run the light instrument.
- [Eileen Collins, unscreened portrait](../../assets/photographs/portrait.png). NASA photograph, distributed through scikit-image. [Portrait credit and checksum](../../assets/photographs/CREDITS.txt)
- [Collins on the flight deck, colour working source](../../assets/masterpieces/cockpit.webp). The white checklist is the registration mark for the violet plate. [NASA image record](https://www.nasa.gov/image-article/eileen-collins-discovery-pilot/)

Store the original, crop and treatment separately. Apply the crop first and keep the photographic recipe alongside it so you can toggle, save and replay the print. The kit includes the complete [photographic API](../../photographic-api.md).

## Give the reader an instrument

Use the public `@alien6-studio/elea-ui/editorial/plates` entry for `lightPlate(angle, distance)`, `weavePlate({ winding, threads, phase })`, `reliefCoverage` and `screenCoverage`. These functions run in the browser or in Node. The two plate renderers return standalone SVG strings.

The public `@alien6-studio/elea-ui/editorial/reader` entry binds labelled native controls to your drawing. Each binding paints its initial state immediately and returns a cleanup function. Keyboard and pointer input use the same path. A reader can inspect every state with reduced motion enabled.

```js
import { bindReaderRange, studioOperations } from "@alien6-studio/elea-ui/editorial/reader";
import { lightPlate } from "@alien6-studio/elea-ui/editorial/plates";

// range is a labelled input[type=range], image is an img with an alt,
// and reading is an output associated with the input.
const unbind = bindReaderRange(range, studioOperations.aperture, degrees => {
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(lightPlate(degrees));
  reading.value = degrees + "°";
});
// Call unbind() when removing the instrument.
```

Use `bindReaderToggle(button, initial, paint)` to lift an ink and expose the underlying source. Use `bindReaderSteps(previous, next, { min, max, step, initial }, paint)` when the subject has a finite sequence. Gathering sets the domain to sheets 1–4. The boundaries disable the corresponding button. Keep the static figure and its caption visible before attaching controls.

## Reproduce the fourth edition

Open [Gathering](gathering.md). The opening, reading bench and closing observation are one React component. Its only ELEA imports are the public editorial controls, sections and the Graphics path helper. No plate file is required. To install the built packages in an extracted kit, run this command from the directory containing `SKILL.md`. npm reads ELEA from the local directories and installs their declared dependencies.

```sh
npm install --no-save --package-lock=false --install-links ./packages/tokens ./packages/ui ./packages/graphics react@19 react-dom@19 sharp@0.35.5
```

In a React app using those packages, copy `site/playground/src/components/Gathering.tsx` and its sibling `gathering.css`. Render `<Gathering />` and load these sheets in order.

```js
import "@alien6-studio/elea-ui/bundle.css";
import "@alien6-studio/elea-tokens/typography.css";
import "@alien6-studio/elea-tokens/editorial.css";
import "./gathering.css";
```

The example exports `SpinePlate` and `ImposedPlate`. To print a particular face, render `<ImposedPlate sheet={4} reverse={true} />` with React’s `renderToStaticMarkup` and write the resulting SVG to a file. The paper exercise and the image should both give 8 on the left and 9 on the right.
