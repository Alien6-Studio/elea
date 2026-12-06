---
name: elea-soviet-photomontage
description: Exact rules for building a website in the spirit of Soviet photomontage (Klutsis, Rodchenko, Lissitzky, 1920s-30s: cut-out photographs, violent scale jumps, radial lines, crowds as repeated modules, red field), built on ELEA. Use when a prompt asks for a site "inspired by Klutsis", "Soviet photomontage", "agitprop collage" or "monumental propaganda poster".
---

# Soviet photomontage, rules for a site

Influence, not copy. Never reproduce a Klutsis, Rodchenko or other Soviet work, nor a state emblem or a real
leader's image. Photographs are original or licensed (CC0 or public domain, credit shown). Fonts: OFL only. The
slogan serves the client's subject, never a political message. Each rule is binary. Conclude from captures.
Nothing is committed or pushed without the user's go.

## The operation (write it first, one sentence)

A photomontage site **cuts photographs to hard edges and assembles them at impossible scale** on a **red or
paper field with radial or perspective lines**, so that **one figure dominates a crowd of small repeated
modules**. State: the dominant figure, the module that repeats, the field, the vanishing point. Example: "One
cropped hand at 70 % of the page height over 40 repeated window modules, converging on a point at the lower
third, red field, three-ink posterize."

## Rules

### Figures and cut-outs
1. Every figure is a **drawn silhouette with a hard-cut contour**. No feathered mask, no round crop, no drop shadow.
2. Modelling is by **cream highlights and black hatching only**, in at most three inks. No continuous tone, and no
   posterized or halftoned photograph in the view. A photograph may only be the source traced into these shapes.
3. At most **five cut-outs** per view, from at least **two different subjects**.
4. **Scale jumps**: the largest cut-out is at least eight times the area of the smallest.
5. One figure (hand, face, machine, building) is the **dominant cut-out**, at least 70 % of the view height,
   **acting** (raised, pointing, striding), cropped by the frame.
6. Cut-outs overlap with hard edges. Overlaps are flat (multiply of two inks or occlusion), never blended.

### Field and lines
7. The field is **red or paper**, flat. No gradient, no glass.
8. **Radial or perspective lines** from one vanishing point organise the composition (three to nine lines, thin,
   paper on red or black on paper). A second vanishing point breaks rule 8.
9. The vanishing point lies in the lower half of the view (low viewpoint) or outside the frame.

### Crowd and module
10. A **module repeats** at least 12 times (window, figure, brick, rank), same size, same gutter, aligned to
    the perspective lines. The module is one cut-out, not twelve different photographs.
11. Variation across the repeats is carried by ink only (one repeat in red, the rest black).

### Type
12. One heavy grotesque, uppercase, weight 800 or more, headline as the second largest element after the dominant
    cut-out. Type may overlap a photograph if contrast holds (rule 14).
13. Headline sits on a **solid bar** (black or red) or is reversed out of a photograph. No outline, no shadow.
14. Text contrast at least 4.5:1 (large text 3:1).
15. Captions are short, numeric or imperative, at most one sentence.

### Interface and motion
16. Interface is plain: thin rules, square corners, black or paper. It disappears behind the montage.
17. Interaction **swaps the ink or the scale of one cut-out**; it does not rearrange the composition.
18. Motion: one element moves toward the vanishing point, slowly (1 s or more). No parallax, spring or zoom.
19. Nothing loops faster than every 4 s. `prefers-reduced-motion`: the static montage is complete.

### Content and credits
20. Copy is imperative and short. Photograph credits and rights are listed in the colophon.
21. A footer line states: "Inspired by Soviet photomontage, not its works."

## ELEA mapping (verify each export before use)

| Rule | ELEA capability to check |
|---|---|
| 1-2 Drawn cut-outs | **GAP**: `trace` and `hatch` in `packages/media`; `posterize` only to pick source tones |
| 6 Flat overprint | CSS `mix-blend-mode: multiply`, `registration` for offset |
| 7 Flat field | `flatField` in tokens `/fields`, `gradient-none` |
| 10-11 Repeated module | `series()` and the editorial variant grid (`[data-elea-series]`) |
| 12-14 Type and contrast | ELEA Sans 900, `/palette`, `/qualification` |
| 17-19 Motion | `--elea-motion-intent-*`, host honours reduced motion |

**Likely GAPS** (add to ELEA, not to the site): a **trace** and **hatch** operations and a **polygon cut-out** (hard-edged alpha
from a polygon), and a **radial layout** helper placing modules on lines from a vanishing point. Package, test,
`site/docs` page, changelog entry, no version bump.

## Verify (the site passes only if all hold)

- Capture at 390, 768 and 1440 px. Measure the dominant cut-out height share (rule 5) and the area ratio
  (rule 4).
- Count distinct inks per cut-out: three at most, and no continuous tone anywhere (check pixel histograms).
- Count repeats of the module and check their alignment with the lines (rule 10).
- Verify every photograph has a credit and a licence in the colophon.
- Contrast computed for every text pair. Reduced motion on: still complete. Keyboard reaches every interaction.
- Console clean. Two variants of the opening composition compared, one recommended; the art director decides.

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
site; a page only tags its elements. `node skills/tools/check.mjs elea-soviet-photomontage` (ELEA must accept every theme and
recipe, contrasts must hold), then `node skills/tools/apply.mjs elea-soviet-photomontage <out>` writes `direction.css` and
`recipes.json`. Change the style in `direction.json`, never in a page.
