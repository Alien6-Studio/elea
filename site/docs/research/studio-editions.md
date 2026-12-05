---
title: Studio editions
description: Three experiments on what a still image can carry across a change of light, print scale or phase, with the original editions, measured proofs and reproducible readings.
stylesheet: masterpieces/editions
---

# Studio editions

What can a still image tell us about the movement that made it? A bright slit can move because the lamp turned. A printed face can change because the ink screen slipped. A ribbon can open and close through exactly the same shape. Each edition lets us change one of those conditions and return to the image to see what it explains.

<nav class="edition collection studio-works" aria-label="View a complete work"><div class="works gutter">
  <a href="aperture/"><img src="../../assets/masterpieces/chamber.webp" alt=""><h2>Aperture</h2><p>Follow the light →</p></a>
  <a href="impressions/"><span class="cut-print" aria-hidden="true"></span><h2>Impressions</h2><p>Find the hand →</p></a>
  <a href="resonance/"><img class="wave" src="../../assets/masterpieces/phase-film.webp" alt=""><h2>Resonance</h2><p>Read the cycle →</p></a>
</div></nav>

[Make a plate](studio-editions/make-a-plate.md) to reproduce an instrument or invent an operation. [Gathering](studio-editions/gathering.md) applies the method to four folded sheets.

## The common opening

In Anthony McCall’s *Line Describing a Cone* (1973), a line drawn on the screen gradually gives a beam a volume in the room. In Aperture we worked backwards from the receiving surface. If the centre of the model looks open, will the largest pool of transmitted light occur when the lamp is straight ahead? [Whitney Museum of American Art](https://whitney.org/collection/works/15286)

We fixed seven twisted frames and turned the light from −24° to +24° in 33 steps of 1.5°. At each angle we projected the seven inner contours onto the same 660 × 420 screen. A pixel receives light where all seven openings coincide. We summed its fractional coverage, including the antialiased boundary, and measured the horizontal centre of that light. The generated view of the chamber sets the scene. The measurements come from the geometric model.

<figure class="studio-proof"><img src="../../assets/masterpieces/study-beam.webp" width="1002" height="210" alt="Three masks show a narrow white patch on the left, a broader central opening and a smaller patch on the right."><figcaption>One fixed screen, viewed at −24°, 0° and +24°. White marks the common opening. Each panel keeps the same origin and scale.</figcaption></figure>

| Light angle | Illuminated screen area | Centre from left edge |
| --- | ---: | ---: |
| −24° | 4.02% | 212.9 px |
| −12° | 9.62% | 275.3 px |
| 0° | 11.85% | 334.1 px |
| +12° | 8.09% | 380.4 px |
| +24° | 2.77% | 437.9 px |

The largest **sampled** opening occurs at −1.5° (11.91%). The two extreme settings also leave unequal patches. In this sculpture both the position and the area of the light matter. That is why the edition puts the lit bevel beside the receiving screen. A highlight on metal alone cannot tell us how much light passed through. These numbers describe projected area under a directional light. They give no estimate of real lamp brightness or scattering. [Turn the light in Aperture](studio-editions/aperture.md#ap-cut-title)

## A face at four print sizes

Bearden’s *The Dove* (1964) assembles faces, hands and fragments of buildings at different scales. The ledges and bands of brick give the eye a place to resume after a cut. We borrowed the idea of a recoverable detail. Collins’s hand and checklist cross into the formal portrait on the cover, then settle back onto their source in the cockpit. The photograph records Collins at Discovery’s pilot station. [MoMA](https://www.moma.org/collection/works/36572) · [NASA flight-deck photograph](https://www.nasa.gov/image-article/eileen-collins-discovery-pilot/)

The portrait raised a separate question. How sensitive is the printed face to the placement of its hatching after reduction? We took the same 224 × 160 crop around the eyes from the portrait at 1024 × 1024. We printed it three ways using the edition’s ink function. The first uses hatching alone. The second mixes 62% continuous tone with 38% hatching. The third is a continuous-tone control. The ink study follows Ulichney’s distinction between a tone and the arrangement of marks that conveys it. The edition uses softened lines and a continuous layer. [Portrait source](https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.astronaut) · [Robert Ulichney, *Digital Halftoning*](https://mitpress.mit.edu/9780262526470/digital-halftoning/)

<figure class="studio-proof"><img src="../../assets/masterpieces/study-ink.webp" width="684" height="160" alt="The same crop across Collins’s eyes printed with hatching alone, mixed tone and hatching, and continuous tone."><figcaption>Left to right, the screen alone, the edition’s mixture and the continuous control. The three proofs use a neutral ink so hue cannot explain the difference.</figcaption></figure>

We advanced the screen by one source row while holding the face still, then reduced each pair with the same Lanczos filter. The table gives the mean absolute change per pixel on a 0–255 grey scale. Zero would mean the screen shift left exactly the same image.

| Width of eye crop | Hatching alone | Edition mixture | Continuous control |
| --- | ---: | ---: | ---: |
| 224 px | 94.47 | 35.90 | 0 |
| 112 px | 58.54 | 22.45 | 0 |
| 56 px | 5.04 | 1.93 | 0 |
| 28 px | 4.34 | 1.62 | 0 |

Most of the change disappears between 112 and 56 px. Even at 28 px, the hatch-only plate still differs from the continuous control by **10.75 grey levels** on average. A texture can become relatively stable and still shift the tone of a face. We retained some hatching because its direction links the portrait to the printed hand. The 62% mixture is an editorial choice. This single crop and filtering method cannot establish an ideal ink ratio or tell us how readily someone recognises Collins. [See the hand return to the archive](studio-editions/impressions.md#discovery)

## Two instants with one shape

Casey Reas’s *Process* series separates an instruction from its visible realisations. Resonance poses the inverse question. Given the drawing, can we recover the instant in the instruction that produced it? The 83 filaments follow two coupled rotations in a 2∶3 ratio. Their separation depends on the phase φ through the spread **(1 − cos φ) / 2**. [Casey Reas, *Process*](https://reas.com/process/)

<figure class="studio-proof"><img src="../../assets/masterpieces/study-phase.webp" width="1002" height="246" alt="Three projected trefoils. The drawings at 90 and 270 degrees coincide. The middle drawing at 180 degrees has a more open weave."><figcaption>Successive quarters of one cycle, from left to right at 90°, 180° and 270°. The same colours identify the same filaments throughout.</figcaption></figure>

We compared 421 corresponding points on each filament in a fixed 1100 × 820 projection. At 45° and 315°, at 90° and 270°, and at 135° and 225°, the largest discrepancy was below one trillionth of a pixel. As a control, the same computation at 90° and 180° found a displacement of **90.40 px**. The two phases φ and 360° − φ share the same cosine. Even a perfectly sharp still of the knot leaves the direction of travel undecided.

The edition therefore gives the knot a second register. A reading head locates the instant on a horizontal score. The film at the opening lays its 133 exposures in time order, running down the page on a phone. Set the instrument to 90° and then to 270°. The knot returns to the same shape while the reading head crosses half the score. [Compare the two instants](studio-editions/resonance.md#phase-name)

## What the three tests leave open

Aperture keeps the receiving screen because the reflected and transmitted light describe different events. Impressions keeps the source photograph because a moving fragment can land precisely where it came from. Resonance keeps a time axis because the projection loses the sign of the motion. These are three decisions about what a reader needs beside the image to interpret it.

A reader study would answer a different question. A reader could predict which side the beam reaches, locate the checklist in the archive, or identify the opening half of a cycle. Showing the companion cue on alternate trials and counterbalancing the order would let us compare accuracy on those tasks. No readers took part in the measurements above. The three compositions remain open to artistic review. For a related example of testing transitions with people, Heer and Robertson compared transitions in statistical graphics. [Heer and Robertson, 2007](https://idl.uw.edu/papers/animated-transitions)

The film below runs the same winding and spread through one turn. Its poster holds the maximum separation. Replay or pause with the film controls.

<!-- elea-edition:phase -->

[Use these editions, sections and motion cues in an application](../visual-utilities.md#compose-with-a-studio-edition).

## Edit an edition

Open [Creative Studio](studio-editions/studio.md) to edit Impressions, Aperture or Resonance. From a work, **Edit in Creative Studio** opens that edition directly. In Impressions, choose **Printing plates → Checklist cut** to change the ink, line frequency or closed cut contour. Both impressions of the hand use that plate. Replacing the flight-deck source also changes the cockpit proof. Use **Layers** for placement and overprinting, **Grid placement** for the overlap between Columbia and the free-flight window, and **Regions** for the order of the page and the proportions of paired regions.

Aperture exposes the five measured light positions on the bench. Moving the receiver recalculates the projected intersection of the seven openings. Resonance exposes phase, winding ratio, filament count and cycle speed in its instrument. All three works share the controls for copy, images, layers and regions.

The Studio keeps a draft for each edition in this browser. **Save edition** writes an editable JSON document with its changes and replacement photographs. **Open edition** restores it against the matching edition. **Export HTML** embeds the composition, typefaces, images and interactions in one file. Open that file directly or embed it in an application with an iframe.

## Reproduce the proofs

From the repository root, with the site playground dependencies installed, run `node site/playground/scripts/masterpieces/study.mjs`. It regenerates the three figures and the complete readings from the production geometry, ink function and filament equation. The data include all 33 lamp positions, all four crop widths, the control prints and the four phase comparisons. [Download the measurements (JSON)](../assets/masterpieces/studio-measurements.json)

To regenerate the silent film, pipe the instrument’s PNG frames to FFmpeg from the repository root. The generator also writes the poster.

```sh
node site/playground/scripts/masterpieces/phase-film.mjs | ffmpeg -y -loglevel error -framerate 24 -f image2pipe -i pipe:0 -c:v libx264 -pix_fmt yuv420p -crf 19 -movflags +faststart site/docs/assets/masterpieces/phase-cycle.mp4
```

<div id="studies">
  <details><summary>Opening studies and full captures</summary>
    <ul>
      <li>Aperture · <a href="../../assets/masterpieces/aperture-studies.webp">Opening studies</a> · <a href="../../assets/masterpieces/aperture-1440.webp">Desktop</a> · <a href="../../assets/masterpieces/aperture-390.webp">Phone</a></li>
      <li>Impressions · <a href="../../assets/masterpieces/impressions-studies.webp">Opening studies</a> · <a href="../../assets/masterpieces/impressions-1440.webp">Desktop</a> · <a href="../../assets/masterpieces/impressions-390.webp">Phone</a></li>
      <li>Resonance · <a href="../../assets/masterpieces/resonance-studies.webp">Opening studies</a> · <a href="../../assets/masterpieces/resonance-1440.webp">Desktop</a> · <a href="../../assets/masterpieces/resonance-390.webp">Phone</a></li>
    </ul>
  </details>
</div>
