---
name: elea-kubrick-2001
description: Exact rules for building a website in the spirit of Stanley Kubrick's 2001: A Space Odyssey (clinical one-point perspective, white and red interiors, centred machinery, geometric monoliths, silence and classical music pacing, grid-like control rooms), built on ELEA. Use when a prompt asks for a site, landing page or microsite "inspired by 2001", "Kubrick", "one-point perspective", "HAL", "white and red interior" or "clinical sci-fi".
---

# Kubrick, 2001, rules for a site

Influence, not copy. Never reproduce a still, a poster, HAL's eye as an exact copy, the monolith poster, a
character or a mark of the film. Fonts: OFL only (never a clone of the film's titling). Every image is
original, made for the subject of the site. Each rule below is binary: the site satisfies it or it breaks it.
Conclude from captures and measurements, not from intent. Nothing is committed or pushed without the user's go.

## The operation (write it first, one sentence)

A 2001 site **shows one machine or interior in exact one-point perspective, centred, white and red, lit evenly
and clinically, and advances at a deliberate, silent pace**. State: the machine, the vanishing point, the two
colours, the single intrusion, what the reader steers. Example: "A banking system shown as a corridor in one-point
perspective, white walls, a red door at the vanishing point; the reader advances one frame per scroll step."

## Rules

### Perspective and axis
1. **One vanishing point at the centre of the first view**: converging lines meet within 2 % of the viewport
   centre. No second vanishing point, no tilt.
2. **The subject is centred**: a machine, a door, a lens, a monolith sits on the axis with exact symmetry; its
   centre is within 1 % of the viewport width of the axis.
3. **Corridors and grids**: floors, ceilings and walls are panelled in a regular module, receding evenly; panel
   lines are straight and parallel in the plane.
4. **No handheld energy**: no rotation, skew or diagonal. The only diagonals are the converging lines of
   rule 1.

### Space and light
5. **Clinical, even, shadowless light**: no cast shadow darker than a 12 % luminance step; no vignette,
   no rim light.
6. **Interior is a sealed volume**: white or pale grey surfaces, round or rectangular windows and screens;
   no outdoor scene except the single exterior shot of rule 8.
7. **Machines are readable objects**: rings, wheels, pods and consoles are drawn with simple geometry
   (circles, rectangles, hairlines); panels carry small labels and indicator lights.
8. **One vast exterior** (stars, a planet, a station) is permitted: black field, a single bright object,
   at most one per page.
9. **One monolith**: a plain black slab, perfect rectangle in the ratio 1 : 4 : 9, appears once per page.

### Colour
10. **White and red, with black**: a white or pale grey field, one red (a saturated vermilion), near-black.
    Three colours plus tints. No pastel, no neon, no gradient.
11. **Red appears as an object**: a door, a seat, a lens or one band; never a field covering more than 20 % of the
    view, and never as text body.
12. **Instrument colours** (amber, green, blue) appear only as tiny indicator lights, under 1 % of the view each.
13. Text on white reaches 4.5:1 (large 3:1); red text is large and bold only.

### Type
14. **One voice**: a wide, even grotesque (of the Eurostile / Microgramma family; use an OFL alternative such as
    Michroma or Orbitron after reading the licence), capitals, wide tracking for labels; sentence case in body.
15. **Small, labelled and numbered**: titles are modest and sit in the lower or upper third, never over the
    machine; every panel carries a short code ("B-12", "AE-35").
16. **Lines of computer text** (dialogue lines, status readouts) appear in monospace or in the grotesque
    in small capitals, one line at a time, left aligned.
17. Text never overlaps the machine or the vanishing point.

### Image
18. Photographs and renders are **sharp, deep-focus, wide-angle**, with no depth blur, centred composition,
    flat white lighting; any grade is neutral.
19. **Grain is absent** or under 2 %; no halftone, no posterize.
20. Illustrations are **blueprints and control panels** in a single hairline ink; no cartoon.
21. **Aspect**: wide (2.2:1 or wider) for hero views; subject centred (rule 2).

### Motion
22. **Advance, never wander**: the camera moves straight along the axis (a push-in or a slow track), at a
    constant speed under 3 % of the view per second; no cuts shorter than 2 s.
23. **Rotation is circular and slow**: a wheel or ring rotates at under 6° per second around its centre; the
    page's only rotation.
24. The reader's one change is **advancing, opening or answering**: a step, a door, a prompt; the layout never
    resizes.
25. `prefers-reduced-motion`: advance and rotation stop; the first view is a complete still composition. No
    autoplay audio.

### Content and credits
26. The voice is **calm, courteous and exact** (a machine that is polite): full sentences, no exclamation mark,
    no superlatives, no emotion words.
27. The site contains **a system's own log**: a status readout, a checklist, a list of subsystems, with times.
28. Credits and legal: an honest "Inspired by the visual language of Kubrick's 2001, not its images or marks"
    line in the footer or colophon.

## ELEA mapping (verify each export before use)

| Rule | ELEA capability to check |
|---|---|
| 1, 2, 3 Axis, corridor | Spatial Engine `data-elea-layout="spatial"` with a symmetrical grid; a one-point corridor is **likely GAP** (a perspective-corridor primitive) and must not use `data-elea-tilt` |
| 4 No tilt | no `data-elea-axis`, no `data-elea-tilt`, no `data-elea-cut`, no `rotate` except rule 23; the dogfood check flags them |
| 5, 10 Even light, flat colour | tokens `flatField`, solid surface tokens, `gradient-none` |
| 7, 20 Machines, panels | no ELEA primitive; draw per site and annotate `gap:Gnn` |
| 10, 11 Palette | `makeBrandTheme({ ...editions.X, seed, accent: "#c1121f" })` with a white neutral |
| 13 Contrast | `/palette` and `/qualification` of the tokens |
| 14 Type | OFL wide grotesque (Michroma) added to `packages/ui` fonts with its licence; ELEA Sans for body |
| 16 Computer lines | `data-elea-type="annotation"` in monospace; typed reveal: **likely GAP** (a typewriter line cue) |
| 18, 19 Photo | `PhotographicDirection` with a neutral curve, no grain; verify |
| 22, 23 Advance and rotation | `data-elea-cue="pin"`, `--elea-motion-intent-*`; a **straight-axis advance cue** and a **slow rotation** are **likely GAP** (G15, already open for wes-anderson, covers camera cues) |
| 25 Reduced motion | host honours it; verify |

Likely general gaps: a **one-point perspective corridor** (grid receding to a centred vanishing point), a
**status readout** row (label, value, light), a **typewriter line cue**, a **slow circular rotation cue**.
Each is a row in `.claude/dogfood/GAPS.md` first, then the right package with a test, a `site/docs` page and
a changelog entry, no version bump.

## Verify (the site passes only if all hold)

- Capture at 390, 768 and 1440 px. Rule 1: measure the convergence point of the receding lines against the
  viewport centre (2 % or less). Rule 2: the subject's centre against the axis (1 % or less).
- Rule 5: sample the darkest cast shadow's luminance step (12 % or less). Rule 10: the colour count (three,
  plus tints). Rule 11: red's area share (20 % or less). Rule 12: indicator light sizes (under 1 % each).
- Rule 13: contrast for every text and field pair. Rule 17: no text bounding box intersects the subject's.
- Rule 22 and 23: measure advance speed and rotation rate from computed animations. Reduced motion on is a
  complete still composition.
- Keyboard reaches every interaction with visible focus. Console clean. `node .claude/dogfood/check.mjs
  <pages>` clean or annotated. Original images only.
- Two variants of the opening compared; recommend one; the art director decides.

Report which rules were met, which were broken and why, which ELEA capabilities were added. Then wait.

## Observed on the art director's reference sheet (priority over any rule above that conflicts)

None supplied yet. The rules above come from the general language of the film (one-point perspective, white and
red interiors, centred machinery, clinical light, slow advance), not from a measured sheet. Ask the art director
for a reference sheet before building, measure it, and write the observed points here as K1…Kn; they win over a
conflicting rule.

## Sourcing the photographs (the skill finds them, the user approves the download)

Photographs are sharp, deep-focus and centred: a long white corridor, a control room, a round window, a
space-station model, a laboratory, a machine hall. Before building, check the corpus; if nothing passes,
search:
1. Search only sources with clear reuse terms: Wikimedia Commons (public domain, CC0, or CC BY with credit),
   NASA (image library licence page read), ESA, national archives, Unsplash/Pexels (licence page read). Query by
   geometry, not film: "white corridor one point perspective", "control room panels symmetrical", "circular
   window interior", "space station module interior".
2. Shortlist 3 to 5 candidates. For each: page URL, author, licence, size, and which of rules 1, 2, 18 it meets.
3. **Ask the user before any download** (filename, source, size). Then store it under the site's photographs
   with a line in `CREDITS.txt`. No photograph of a real identifiable person without a licence that covers it.
4. Never use a film still, a promotional photograph or a fan render as a source: influence, not copy.
Report the shortlist and wait.

## System direction

`direction.json` next to this file is the machine form of these rules: theme per chapter, photo recipe per
chapter, stage ratio, motion cues, thresholds, and what ELEA still lacks (`missing`). ELEA applies it to the whole
site; a page only tags its elements. `node skills/tools/check.mjs elea-kubrick-2001` (ELEA must accept every theme and
recipe, contrasts must hold), then `node skills/tools/apply.mjs elea-kubrick-2001 <out>` writes `direction.css` and
`recipes.json`. Change the style in `direction.json`, never in a page.
