---
name: elea-wes-anderson
description: Exact rules for the photographic and compositional language of Wes Anderson's films (frontal wide-angle shots, central axis, flat even light, pastel grade per chapter, planimetric framing, deadpan ensemble, title cards, lateral and snap camera moves), built on ELEA's photographic engine. Use when a prompt asks for a site, landing page or microsite "inspired by Wes Anderson", "Grand Budapest", "Moonrise Kingdom", "symmetrical pastel" or "dollhouse".
---

# Wes Anderson, rules for a site built on photographs

Influence, not copy. Never reproduce a still, poster, title card, character or costume from a film, nor any mark of
a film, studio or hotel. Never set the page in Futura (commercial): use an OFL geometric sans of the same family
(Jost) added to ELEA with its licence, or ELEA Sans if declined. **The image carries the style**: the page is
composed from photographs and the light, grade and framing applied to them. Do not hand-draw scenes, buildings or
figures in SVG. Each rule is binary and is judged from captures and measurements, not intent. Nothing is committed
or pushed without the user's go.

## The operation (write it first, one sentence)

A Wes Anderson site **shoots one subject frontally, centred, wide-angle, in flat even light, graded to one pastel
palette per chapter, and moves the camera only on axes or by cut**. State: the subject, the axis, the grade of each
chapter, the aspect ratio of each chapter, what moves.

## Rules

### Framing (photograph composition)
1. **The subject sits on the vertical axis of the frame**: the centre of the main subject is within 1 % of the frame
   width of the centre. Headline and action sit on the same axis.
2. **Planimetric**: the camera is level and square to the subject. No tilt, no Dutch angle, no low or high angle.
   Verticals stay vertical (measured on the photograph: dominant lines within 2° of the vertical).
3. **Mirror balance**: the left and right halves of the photograph carry about the same visual mass (mean
   luminance of the halves within 8 % of each other). One deliberate imbalance per page at most.
4. **Wide lens look**: a wide-angle recipe operation, mild barrel, deep focus. Everything is sharp, no depth-of-field
   blur anywhere.
5. **Layered frontal planes**: the frame reads as a few stacked flat planes (foreground figures, a middle wall, a
   back wall), not as a receding perspective. Figures stand in a row, facing the camera, equal in size.
6. **Frames inside frames**: a door, window, arch, mirror or sign encloses the subject. At least one nested frame
   in each hero photograph.
7. Crops keep the axis: any crop (card, arch, banner) is symmetric about the subject's centre.

### Light
8. **Flat, even, shadowless light**: no hard cast shadow, no rim or back light, no dramatic key. Measured on the
   photograph: the luminance histogram is compressed (the 5th to 95th percentile spread stays within a mid range,
   no clipped blacks, no clipped highlights, at most 2 % of pixels at either end).
9. **Soft fill, lifted shadows**: the curve raises the toe; blacks are never black.
10. No bloom beyond a faint halation; no vignette darker than 10 %; no lens flare; no glow.

### Grade (colour as an effect of the photograph)
11. **One grade per chapter**, a fixed look moving the whole photograph toward a palette of 4 to 6 colours (pink,
    mustard, powder blue, teal, cream, tan, one deep red or brown). The chapter's photographs share it; chapters differ.
12. **One dominant hue covers at least half of the frame after grading**; a second hue about a quarter; the rest
    are accents. Measured by hue buckets of the graded image.
13. **Warm and cool do not share a field**: a warm chapter has no cold cast beyond one object, and the reverse.
14. Saturation is moderate and even: pastel or muted-saturated, never neon, never monochrome.
15. Grain is fine and uniform, as on 35 mm stock, or absent. No digital noise, no gradient overlay.
16. Text and UI colours reach 4.5:1 (3:1 for large text) on their field, including on top of a photograph. Where a
    pastel pair fails, darken the text, not the field.
17. A chapter change is a **cut**, not a fade (one dissolve allowed, at the end).

### Type and page
18. **One geometric sans voice**, bold, in capitals for titles with wide tracking at small sizes; optional serif
    italic or typewriter for captions and letters. No third voice.
19. **Title cards**: each chapter opens on a centred card on a flat colour field or over the photograph: number,
    name, short subtitle. Held at least 1.2 s.
20. Text is centred and symmetric in titles and captions; long copy may be left-aligned in a centred column.
21. Letters, lists and maps appear as **objects** photographed or set on a plate (card, telegram, sheet).
22. **Aspect ratio is a device**: each chapter has a fixed stage ratio (4:3 for one era, 2.39:1 for another) held
    while on screen; the photograph is cropped to it, never stretched.
23. Spacing is a module: gutters between neighbours are one constant, measured.

### Motion
24. **The camera moves only on axes**: lateral pan, vertical tilt, straight push-in or out, whip pan, snap zoom.
    Never orbit, rotate or parallax. Everything else is a cut or a hold.
25. Holds are at least 1.2 s; the rhythm is deadpan, never springy.
26. Reader input changes one thing: the next chapter, the next frame.
27. `prefers-reduced-motion`: pans and zooms become cuts and the chapter is a complete still composition. Nothing
    loops faster than once every 4 s; no autoplay audio.

### Voice and credits
28. Deadpan, precise, formal and a little absurd: dated lists, house rules, numbered facts. Short declarative
    sentences. No superlative, no exclamation mark.
29. Credits: "Inspired by the work of Wes Anderson, not his films or characters", and a `CREDITS.txt` line for every photograph.

## ELEA mapping (verified against `packages/media/src/photographic/recipe.ts`)

| Rule | ELEA capability |
|---|---|
| 4 Wide lens | recipe operation `wide-angle` |
| 8, 9 Flat light, lifted toe | operation `curve` (raised toe, compressed shoulder); measured with `histogram` |
| 10 Halation, vignette | operations `halation` and `vignette` kept small; no flare exists and none is used |
| 11, 14 Grade to a palette | operations `grade` (gain, saturation), `tone` (shadows and highlights tinted) and `lut`; one `PhotoRecipe` per chapter |
| 15 Grain | operation `grain` (low amount, fixed seed) |
| 7 Symmetric crop | `data-elea-crop="arch"` and the media crop; centred focal point |
| 11, 12 Chapter palette | `makeBrandTheme({ ...editions.X, seed, accent })` per chapter, solid surface tokens for flat fields |
| 16 Contrast on photograph | `/palette` and `/qualification`; a scrim only if flat and solid |
| 19 Title card | `EditorialSection kind="opening"`, `data-elea-type="masthead"`, `data-elea-cue="reveal"` |
| 21 Object plate | `MaterialSurface` with the `paper` material behind a photographed object |
| 22 Stage ratio, 24 Camera cues, 3 and 12 measurements | **candidate gaps**, see below |

### Candidate gaps (each is listed in `missing` of `direction.json` first)
- **Palette grade**: derive a `grade` + `tone` recipe from a target palette so that a chapter's photographs land in
  its 4 to 6 colours, instead of tuning gains by hand (rules 11, 12).
- **Light check**: a measurement from `histogram` that reports clipped ends, spread and half-to-half luminance balance
  for a photograph (rules 3, 8, 9), so the skill can pass or fail a photograph on numbers.
- **Stage frame**: a named fixed aspect ratio per chapter with a symmetric crop (rule 22).
- **Axis cues**: lateral pan and snap zoom as named motion cues (rules 24, 25).
Add each only after a photograph rendered with the existing operations proves it is missing. Test, `site/docs`
page, changelog entry, no version bump.

## Verify (the site passes only if all hold)

- Capture at 390, 768 and 1440 px. For every hero photograph report: subject centre offset (rule 1), half-to-half
  luminance (rule 3), histogram spread and clipped share (rules 8, 9), dominant hue share after grade (rule 12).
- Contrast for every text/field pair, including text on a photograph (rule 16). Gutter values (rule 23).
- Motion: record a pan, measure hold time, confirm no rotation or parallax in computed transforms (rules 24, 25).
- Reduced motion on: a complete still. Keyboard reaches every interaction with focus visible. Console clean.
- `node skills/tools/check.mjs elea-wes-anderson` passes. Original or licensed photographs only.
- Two grades of the same hero photograph compared; recommend one; the art director decides.

Report which rules passed or failed with the numbers, and which ELEA capabilities are missing. Then wait.

## Sourcing the photographs (the skill finds them, the user approves the download)

Wanted: frontal, level, evenly lit photographs with a clear axis: a façade, a row of people facing the camera, a
symmetrical interior or lobby, a shelf or a table of objects, a corridor in one-point perspective. Check the
existing corpus first; if nothing passes rules 1 to 8, search:
1. Only sources with clear reuse terms: Wikimedia Commons (public domain, CC0, or CC BY with credit), Library of
   Congress, national archives, museum open-access collections, Unsplash or Pexels (licence page read).
   Query by composition, not by film: "symmetrical hotel facade", "row of uniformed staff", "flat lay of vintage
   objects", "pastel building front", "one-point perspective corridor".
2. Shortlist 3 to 5. For each: page URL, author, licence, size, and which of rules 1 to 8 it meets.
3. **Ask the user before any download** (filename, source, size). Store it with a line in `CREDITS.txt`. No
   identifiable person without a licence that covers the use.
4. Never use a film still, promotional photograph or fan recreation as a source.
Report the shortlist and wait.

## Observed on the art director's reference sheet (priority over any rule above that conflicts)

Not yet supplied. The rules come from the general photographic language of the films. Ask the art director for a
reference sheet, measure it, and write the observed points here as W1…Wn; they win over a conflicting rule.

## System direction

`direction.json` next to this file is the machine form of these rules: theme per chapter, photo recipe per
chapter, stage ratio, motion cues, thresholds, and what ELEA still lacks (`missing`). ELEA applies it to the whole
site; a page only tags its elements. `node skills/tools/check.mjs elea-wes-anderson` (ELEA must accept every theme and
recipe, contrasts must hold), then `node skills/tools/apply.mjs elea-wes-anderson <out>` writes `direction.css` and
`recipes.json`. Change the style in `direction.json`, never in a page.
