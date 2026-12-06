---
name: elea-soviet-rosta-windows
description: Exact rules for building a website in the spirit of the ROSTA Windows (Mayakovsky and the ROSTA studio, 1919-1921: stencilled sequential panels, text-and-image satire, few flat colours, hand-cut shapes), built on ELEA. Use when a prompt asks for a site "inspired by ROSTA", "Mayakovsky posters", "stencil panels", "agitprop comic" or "Soviet cartoon posters".
---

# Soviet ROSTA Windows, rules for a site

Influence, not copy. Never reproduce a ROSTA window, nor a state emblem or a real leader's image. Every image is
original or licensed (CC0 or public domain, credit shown). Fonts: OFL only. The caption's target is a situation
or a product, never a real person. Each rule is binary. Conclude from captures. Nothing is committed or pushed
without the user's go.

## The operation (write it first, one sentence)

A ROSTA site **tells one short story in a fixed sequence of panels**, each panel **a flat stencil image with its
own line of verse or caption**, **in three or four flat colours**. State: the story, the panel count, the
colours, what changes between panels. Example: "Six panels in 3×2, one problem told in one line per panel, red,
black, gold on paper; only the figure and the caption change."

## Rules

### Sequence and layout
1. A **sequence of 4 to 9 panels**, all visible in the first view on desktop (at least 2 on a 390 px phone).
2. Panels share **one size and one gutter**, ruled with a thick border of the same weight.
3. Reading order is explicit (row by row); each panel carries a number.
4. One panel per sequence may be larger or blank, as the punchline.
5. The page title is a stencil line of the same weight as the panel captions, only larger.

### Image
6. Images are **flat stencils**: hard-edged shapes in one to three colours, **no gradient and no modelling**.
7. **No photograph appears in a panel.** Only shapes traced from one (flat contour, one to three colours) are
   allowed, set on a flat colour with multiply.
8. Stencil **bridges** (small uncut ties) interrupt large letters or shapes, at least one per panel with text
   in the image.
9. Colours: **three or four flat inks and paper**, saturated, no tint. Each panel uses at most three.
10. A **one-pixel-to-two-percent mis-registration** between ink layers is allowed and expected.

### Type
11. Captions are **short verse or slogans in uppercase**, in a heavy grotesque, weight 800 or more, one to two
    lines per panel.
12. Text is **part of the image**: cut into a shape or set on a solid bar inside the panel.
13. Text contrast at least 4.5:1 (large text 3:1). Never outline text; never add shadow.

### Interface and motion
14. Interface is plain: thick rules, square corners, black or paper.
15. Interaction **advances or re-inks one panel** (hover reveals the next caption, a tap swaps one ink). The grid
    never reflows.
16. Motion: panels appear in order, one every 600 ms or more, no easing overshoot; nothing loops faster than every 4 s.
17. `prefers-reduced-motion`: all panels appear at once.

### Content and credits
18. Copy is **satirical about a situation or a product's competitor category, never about a person**; deadpan,
    short, declarative.
19. A footer line states: "Inspired by the ROSTA Windows, not their works."

## ELEA mapping (verify each export before use)

| Rule | ELEA capability to check |
|---|---|
| 1-4 Panel grid | `series()` and the editorial variant grid (`[data-elea-series] > [data-elea-copy]`) |
| 6, 9 Flat inks | `flatField`, `gradient-none` in tokens `/fields` |
| 7 Traced shapes | **GAP**: `trace` in `packages/media`; no photograph reaches the page |
| 10 Mis-registration | `registration` operation and `copyStyle` registration offsets |
| 11-13 Type and contrast | ELEA Sans 900, `/palette`, `/qualification` |
| 15-17 Motion | `--elea-motion-intent-*`, `data-elea-cue="reveal"` |

**Likely GAPS** (add to ELEA, not to the site): a **stencil-bridge** operation (cuts uncut ties into a shape or
glyph mask), and a **numbered sequence** primitive (panel counter, reading order). Package, test, `site/docs` page,
changelog entry, no version bump.

## Verify (the site passes only if all hold)

- Capture at 390, 768 and 1440 px. Measure panel count visible (rule 1), size and gutter equality (rule 2).
- Count inks per panel: three at most (rule 9). Check every panel has a number (rule 3).
- Contrast computed for every caption pair.
- Reduced motion on: all panels visible at once. Keyboard reaches every interaction with visible focus.
- Console clean. Photograph credits listed. Two variants of the opening sequence compared, one recommended; the
  art director decides.

Report which rules were met, which were broken and why, which ELEA capabilities were added. Then wait.

## Observed on the art director's reference sheet (priority over any rule above that conflicts)

Measured on the reference sheet the user supplied, not on a posterized photograph. A mock built from posterized
photographs was rejected because it lacked every point below.

A1. **The figure is drawn, not photographed**: a flat silhouette with a hand-cut contour, modelled only by a
    few cream highlights and black hatching or engraved lines (metal, folds, hair). No continuous tone, no
    posterized photo face. A photograph may only be a source to be traced into such shapes.
A2. **The figure acts**: a raised hammer, an outstretched arm, a pointing hand, a stride, a lifted object. A
    passive, smiling, frontal portrait breaks A2. The gesture follows one strong diagonal.
A3. **The figure is cropped by the frame** and fills 70 % or more of the height; hands and feet may exit it.
A4. **A burst or halo sits behind the figure**: radial rays, a disc, a hoop or a gear in cream or black on the
    red field, lit edge on the figure's side.
A5. **A dense small-scale layer sits at the base or behind** (factory chimneys, rows of tanks, crowds, buildings),
    in one ink, at a scale at least ten times smaller than the figure.
A6. **Field**: saturated red-orange or paper-cream, with black and cream as the two other inks. A fourth ink
    (gold, teal, blue) appears once at most.
A7. **Type is hand-lettered**: condensed or extended heavy capitals with slight slant and irregular edges, cut
    into the image on a solid band or reversed from the figure, never a clean geometric brand wordmark. The
    brand name sits small (signature or band), the slogan is the loud line.
A8. **Paper is aged**: cream to ochre, fold lines, edge wear and mesh grain at under 8 % opacity, over the whole sheet.

ELEA gaps to build if general: **trace** (photograph to flat contour shapes with a cut-out threshold and
simplification), **hatch** (line-engraving fill from a tone map), **burst** (radial ray field), **paper age**
(an aged-paper surface). The art director judges the result against the reference sheet, side by side.

## Sourcing the photographs (the skill finds them, the user approves the download)

The corpus rarely holds the right figure. Before building, check it against A1–A3: a person who acts (arm raised,
striding, pointing, hauling), on a diagonal, croppable at 70 % or more of the frame height, lit from one side, a
plain or removable background. If no corpus photo passes, search for one:
1. Search only sources with clear reuse terms: Wikimedia Commons (public domain or CC0, or CC BY with credit),
   NASA, Library of Congress, national archives, Unsplash/Pexels (licence page read). Query by pose, not subject:
   "worker raising arm low angle", "crowd marching", "welder at work", "runner mid-stride".
2. Shortlist 3 to 5 candidates. For each: page URL, author, licence, size, and which of A1–A3 it meets.
3. **Ask the user before any download** (filename, source, size). Then store it under the site's photographs with a
   line in `CREDITS.txt`. No photo of a real identifiable person without a licence that covers that use.
4. Never use an original Soviet poster or photograph as a source image: influence, not copy.
Report the shortlist and wait.

## System direction

`direction.json` next to this file is the machine form of these rules: theme per chapter, photo recipe per
chapter, stage ratio, motion cues, thresholds, and what ELEA still lacks (`missing`). ELEA applies it to the whole
site; a page only tags its elements. `node skills/tools/check.mjs elea-soviet-rosta-windows` (ELEA must accept every theme and
recipe, contrasts must hold), then `node skills/tools/apply.mjs elea-soviet-rosta-windows <out>` writes `direction.css` and
`recipes.json`. Change the style in `direction.json`, never in a page.
