---
name: elea-soviet-constructivism
description: Exact rules for building a website in the spirit of Soviet constructivist graphic design (Rodchenko, El Lissitzky, 1919-1930s: diagonal axis, geometric primitives, text as structural bars, red, black and paper), built on ELEA. Use when a prompt asks for a site, landing page or microsite "inspired by constructivism", "Rodchenko", "Lissitzky", "Soviet poster" or "avant-garde propaganda".
---

# Soviet constructivism, rules for a site

Influence, not copy. Never reproduce a Rodchenko, Lissitzky or other Soviet poster, nor a state emblem or a
real leader's image. Every image is original. Fonts: OFL only. The slogan serves the client's subject, never a
political message. Each rule is binary: the site satisfies it or breaks it. Conclude from captures, not intent.
Nothing is committed or pushed without the user's go.

## The operation (write it first, one sentence)

A constructivist site **builds one message from geometry and type on a single diagonal axis**, in **three inks
on paper**, and **lets the text carry the structure**. State: the message, the axis angle, the three inks, the
one primitive that breaks the axis. Example: "One claim set in black bars at -12°, a red wedge entering a black
circle, a cropped portrait in two inks; nothing else moves off the axis."

## Rules

### Palette and surface
1. Exactly **three inks plus paper**: black, one red, one paper tone (cream), and at most one accent (yellow
   or a second red) used once per view. No fourth hue.
2. Flat fields only. No gradient, blur, glass, shadow, or texture except print grain at under 5 % opacity.
3. Paper is warm off-white or the red. Pure white and pure black backgrounds are not used.

### Axis and geometry
4. One **dominant diagonal** between 10° and 45° off horizontal, shared by the main text block, the main band
   and the main wedge. Two competing diagonals break rule 4.
5. Primitives only: bar, circle, triangle or wedge, square, line. Each appears at most twice per view.
6. A **wedge or bar intrudes into a circle or block** at least once (the collision is the subject).
7. Asymmetry: the visual weight sits on one side. A centred, mirrored composition breaks rule 7.
8. Scale contrast of at least 6:1 between the largest and the smallest element.
9. Overlaps are deliberate and flat (multiply of two inks). No soft overlap, no transparency gradient.

### Type
10. **Text is structure**: headline set in bars (a solid rectangle behind each line, or reversed text),
    rotated on the axis of rule 4.
11. One heavy grotesque, uppercase for headlines, weight 800 or more. A second voice only as small caption.
12. Headline is the largest element on the page; a line of three words or fewer per bar.
13. Captions are numeric or imperative ("No. 4", "Build", "Read"); a single sentence at most.
14. Text contrast at least 4.5:1 on its bar (large text 3:1).

### Image
15. Any figure is a **photograph printed in two or three inks**: hard side light, posterized to black, red and
    cream, grain under 5 %. Its contour is the photograph's own, cut hard. No drawn silhouette, no hatching.
16. At most one figure per view; it is cropped by the frame and fills at least 70 % of the view height.
17. The figure's gesture (arm, tool, stride) lies on the dominant diagonal of rule 4.

### Layout and interface
18. Content is stacked in bands or blocks aligned to the axis or to the horizontal grid, never both in one view.
19. Interface is plain: black on paper, thin rules, square corners, no shadows.
20. Interaction **slides or re-inks a band** along the axis; it never rotates the page or changes the angle.

### Motion
21. Motion follows the axis only (a bar slides in along its own diagonal). No spring, parallax or zoom.
22. Durations of 400 ms or more, ease-out; nothing loops faster than every 4 s.
23. `prefers-reduced-motion`: the static composition is complete; slides become instant.

### Content and credits
24. Copy is imperative and short ("Build the system"). State a number or a verb, no superlatives.
25. A footer line states: "Inspired by Soviet constructivism, not its posters."

## ELEA mapping (verify each export before use)

| Rule | ELEA capability to check |
|---|---|
| 1-3 Inks, flat fields | one token palette from `makeBrandTheme`, solid surface tokens, no gradient |
| 15 Printed photograph | `posterize` (two or three inks), `registration`, `grain` in the photo recipe |
| 9 Overprint | CSS `mix-blend-mode: multiply` on layers; `registration` for an offset second ink |
| 11-12 Type | ELEA Sans weight 900, `data-elea-type="masthead"` |
| 14 Contrast | `/palette` and `/qualification` of tokens |
| 20-23 Motion | `--elea-motion-intent-*`, `data-elea-cue`, reduced-motion handled by the host |

**Likely GAPS** (general capabilities, add to ELEA, not to the site): a rotated layout axis (a container that
rotates its bands to one shared angle, keeping hit areas and reading order), and a polygon crop for photographs.
Add them in the right package with a test, the matching `site/docs` page and a changelog entry, no version bump.

## Verify (the site passes only if all hold)

- Capture at 390, 768 and 1440 px. Measure the axis angle of the text, bands and wedge: one value within 2°.
- Count distinct hues: no more than three inks plus paper (rule 1).
- Compute contrast for every text and bar pair (rule 14).
- Reduced motion on: still a complete composition. Keyboard reaches every interaction with visible focus.
- Console clean. Original images only.
- Two variants of the opening composition compared, one recommended; the art director decides.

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
site; a page only tags its elements. `node skills/tools/check.mjs elea-soviet-constructivism` (ELEA must accept every theme and
recipe, contrasts must hold), then `node skills/tools/apply.mjs elea-soviet-constructivism <out>` writes `direction.css` and
`recipes.json`. Change the style in `direction.json`, never in a page.
