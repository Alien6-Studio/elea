---
name: elea-soviet-socialist-realism
description: Exact rules for building a website in the spirit of Soviet socialist realism posters and painting (1930s-50s: heroic figure seen from below, frontal monumental composition, warm gold light, legible narrative, framed slogan), built on ELEA. Use when a prompt asks for a site "inspired by socialist realism", "heroic Soviet poster" or "monumental propaganda painting".
---

# Soviet socialist realism, rules for a site

Influence, not copy. Never reproduce a painting or poster of the period, nor a state emblem or a real leader's
image. Photographs are original or licensed (CC0 or public domain, credit shown). Fonts: OFL only. The slogan
serves the client's subject, never a political message. Each rule is binary. Conclude from captures.
Nothing is committed or pushed without the user's go.

## The operation (write it first, one sentence)

A socialist realist site **shows one person or one structure as monumental, seen from below, in warm light**,
**frontal and symmetrical**, with **one framed slogan**. State: the subject, the viewpoint height, the light
direction, the slogan. Example: "One engineer seen from below at 60 % of the height, a tower behind on the central
axis, golden light from the left, one framed line at the foot."

## Rules

### Subject and viewpoint
1. **One heroic subject** (a person, a team of at most three, or a structure), clearly legible, never abstract.
2. **Low viewpoint**: the horizon sits in the lower third; the subject rises above it.
3. The subject occupies at least 45 % of the view height.
4. The subject is shown at work or in purpose (a gesture, a tool, a direction), not posing for the camera, unless
   a monument.

### Composition
5. **Frontal and axial**: a central vertical axis organises the view; left and right halves may differ in detail
   but share the same weight.
6. Depth in three bands only: foreground figure, middle structure, sky or horizon. No fourth band.
7. A light source comes from one side and its beams are visible in the photograph (light through haze, a lit
   edge), at most five beams. No drawn sunburst.
8. The structure behind (tower, building, machine) is on the central axis and shorter than the foreground figure.

### Colour and rendering
9. **Warm palette**: gold, brick red, cream, deep shadow brown or black. No cold hue except sky at under 15 % of
   the area.
10. The figure is a **photograph printed in flat steps**: graded warm, then posterized to at most three tones per
    colour (shadow, base, highlight), hard-edged. No drawn shape, no hatching, no halftone, no glitch.
11. Sky may use a **vertical two-stop gradient** (gold to cream) as the only gradient on the page.
12. Contrast between the figure and the ground at least 3:1 in luminance.

### Type
13. One serif or grotesque for the slogan, in a **framed cartouche** (solid fill, thick rule, square corners).
14. The slogan is one line of eight words or fewer, declarative and positive. Text contrast at least 4.5:1.
15. Headline size is the largest text on the page and sits at the foot or the top, never over the face.

### Interface and motion
16. Interface is plain and warm: cream on brown or brown on cream, thin rules, square corners.
17. Interaction **raises the light** (a ray brightens, the figure warms); it never moves the figure.
18. Motion: slow light change (2 s or more), a held frame, a long dissolve. No parallax, spring, zoom.
19. Nothing loops faster than every 4 s. `prefers-reduced-motion`: static view is complete.

### Content and credits
20. Copy is declarative and optimistic about the subject's work; no irony, no superlatives about the client.
21. A footer line states: "Inspired by Soviet socialist realism, not its works."

## ELEA mapping (verify each export before use)

| Rule | ELEA capability to check |
|---|---|
| 10 Flat-step photograph | `grade`, `tone`, then `posterize` (three tones) in the photo recipe |
| 11 Sky gradient | `gradient-*` plates and the fields of tokens `/fields`; one gradient only |
| 9, 12 Colour and contrast | `/palette` and `/qualification` of tokens, warm brand theme with `makeBrandTheme` |
| 13-15 Type | ELEA Sans or an OFL serif added with its licence file; `data-elea-type="masthead"` |
| 17-19 Motion | `--elea-motion-intent-*`, `data-elea-cue="reveal"` |

**Likely GAPS** (add to ELEA, not to the site): an **arch or monumental crop** (a clipped frame for photographs),
and a **light-beam layer** (side light through haze over a photograph). Package, test, `site/docs` page, changelog entry,
no version bump.

## Verify (the site passes only if all hold)

- Capture at 390, 768 and 1440 px. Measure the horizon height (rule 2) and the subject height share (rule 3).
- Count the bands (rule 6) and the rays (rule 7).
- Check that there is exactly one gradient on the page (rule 11).
- Contrast computed for every text pair and the figure-ground luminance ratio.
- Reduced motion on: still complete. Keyboard reaches every interaction with visible focus.
- Console clean. Photographs credited. Two variants of the opening composition compared, one recommended; the art
  director decides.

Report which rules were met, which were broken and why, which ELEA capabilities were added. Then wait.

## Observed on the art director's reference sheet (priority over any rule above that conflicts)

Measured on the reference sheet the user supplied, then stated as photography: the style is built from
photographs and the light, grade, print and framing applied to them, never from drawn subjects. A mock built
from posterized photographs was rejected because it lacked the action, the light, the base layer, the type and
the paper below; the answer is a better photograph and print, not a drawing.

A1. **The figure is a photograph**, lit hard from one side so the print reduces it to two or three flat inks
    (`posterize`, `registration`), with a hard contour cut from the photograph itself. No drawn silhouette,
    no hatching, no traced shape, no illustration.
A2. **The figure acts**: a raised hammer, an outstretched arm, a pointing hand, a stride, a lifted object. A
    passive, smiling, frontal portrait breaks A2. The gesture follows one strong diagonal.
A3. **The figure is cropped by the frame** and fills 70 % or more of the height; hands and feet may exit it.
A4. **Light sits behind the figure**: a backlit halo, a bright disc of sky or lamp in the photograph, or one
    circle primitive in cream or black on the red field; lit edge on the figure's side. No drawn rays.
A5. **A dense small-scale layer sits at the base or behind**: a photographed strip (chimneys, a crowd, rows of
    buildings) printed in one ink, at a scale at least ten times smaller than the figure.
A6. **Field**: saturated red-orange or paper-cream, with black and cream as the two other inks. A fourth ink
    (gold, teal, blue) appears once at most.
A7. **Type is heavy capitals**, condensed or extended, from one OFL face, cut into the image on a solid band or
    reversed from the photograph, never a clean geometric brand wordmark and never drawn lettering. The brand
    name sits small (signature or band), the slogan is the loud line.
A8. **Paper is the print surface**: a cream to ochre paper ink and photographic grain under 8 % opacity over the
    whole sheet, or a photograph or scan of real paper. No drawn folds, stains or edge wear.

ELEA gaps to build if general: **cut-out** (a hard-edged alpha mask from a photograph's subject or a polygon).
The art director judges the result against the reference sheet, side by side.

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
site; a page only tags its elements. `node skills/tools/check.mjs elea-soviet-socialist-realism` (ELEA must accept every theme and
recipe, contrasts must hold), then `node skills/tools/apply.mjs elea-soviet-socialist-realism <out>` writes `direction.css` and
`recipes.json`. Change the style in `direction.json`, never in a page.
