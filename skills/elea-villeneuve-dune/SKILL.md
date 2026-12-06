---
name: elea-villeneuve-dune
description: Exact rules for building a website in the spirit of Denis Villeneuve's Dune (monumental brutalist architecture, desert ochre and bleached sand, vast scale contrast, desaturated daylight and ash, silence and ritual, sparse sacral type), built on ELEA. Use when a prompt asks for a site, landing page or microsite "inspired by Dune", "Villeneuve", "desert brutalism", "sand and ochre" or "monumental sci-fi".
---

# Villeneuve, Dune, rules for a site

Influence, not copy. Never reproduce a still, a poster, a character, a creature, a House sigil, the film's logo
or Herbert's invented script as a font clone. Fonts: OFL only. Every image is original, made for the subject of
the site. Each rule below is binary: the site satisfies it or it breaks it. Conclude from captures and
measurements, not from intent. Nothing is committed or pushed without the user's go.

## The operation (write it first, one sentence)

A Dune site **sets one ritual subject against an immense, plain, sun-bleached form, in a desaturated ochre
daylight, and lets silence do the work**. State: the monolith, the subject, the sand colour, the ritual
gesture, what the reader changes. Example: "A watch brand shown as a single concrete slab in a pale desert, one
tiny figure at its foot; the reader raises the sun (a slider) and the slab's shadow crosses the page."

## Rules

### Scale and form
1. **One immense plain form**: a slab, wall, dune ridge or vault covers 60 % or more of the first view,
   smooth and unadorned (no windows, no ornament), cut with hard edges.
2. **One or few tiny figures** (under 6 % of the view's height), in file or alone, never facing the camera.
3. **Geometric massing**: elements are blocks, planes, long horizons. No curves except the dune's horizon and
   one deliberate arch.
4. **Vast empty areas**: at least 55 % of the first view is plain colour; at most four items of text or
   control.

### Space and light
5. **Horizon is high or low, never mid**: it sits in the top 25 % or the bottom 25 % of the view.
6. **Sun as a disc or a haze**: one pale disc (or none, with an even overcast), flat-lit; shadows are
   long and soft at the edge, with the sun low.
7. **Dust and ash**: haze as a layer of 10 to 25 % opacity in the sand hue; no rain, no neon, no glass.
8. Interiors are **cavernous and single-source**: one light from above or a slit; the rest in deep shadow.
9. Surfaces are **matte and mineral**: concrete, sandstone, rock, cloth. No glossy, no metallic sheen.

### Colour
10. **A desaturated desert palette**: sand, ochre, bleached bone, rust, warm grey, plus one deep shadow
    (umber, near-black). 4 to 6 colours. Chroma stays low.
11. **Sand ochre is the dominant hue**, at least 50 % of the view in every chapter; a warm grey takes
    most of the rest.
12. **Accent is rare and either a pale blue (water, sky) or a deep red (ritual)**; once per page; no
    neon, no saturated primaries.
13. Gradients are **sky and haze only**: one-axis, long, low-contrast. No mesh, no conic.
14. Text on sand reaches 4.5:1 (large 3:1); choose umber or near-black, not pure black.

### Type
15. **One sacral voice**: a wide, light or regular grotesque or a stone-cut roman, capitals with generous
    tracking (0.15 to 0.35 em), for names and titles. A body serif or sans for reading text.
16. Titles are **small and plain**: the monolith outranks the title; no title exceeds 5 % of the view's height
    on desktop.
17. Text is **set as inscription**: short, centred or left, in one to three lines, large margins; no
    headline stacking.
18. Numbers and dates are **spelled in full** or as roman numerals; a single-letter chapter mark at most.

### Image
19. Photographs are **wide, soft, desaturated and flat-lit**, with sand tones lifted; no crushed black
    except in an interior, no flare, no neon.
20. **Fine grain and ash** (ELEA `grain`, 4 to 8 % opacity); no halftone, no posterize.
21. There are **no illustrations**: the monolith is photographed at scale against the sand; no plan, no cartoon.
22. **Wide aspect** (2:1 or wider) for hero views; subject at a third.

### Motion
23. **Almost still**: motion is a slow crawl of shadow, dust or a single figure at under 1 % of the view per
    second; no cut shorter than 3 s; fades 2 s or more.
24. The reader's one change is **moving the sun** or **walking toward the form**: shadow and scale change,
    not layout.
25. `prefers-reduced-motion`: crawl and dust stop; the view is a complete still composition. No autoplay
    audio.

### Content and credits
26. The voice is **liturgical and spare**: short sentences, a proverb, a name and a year; no marketing
    superlatives, no exclamation marks.
27. The site contains **one ritual** (a procedure, a pledge, an order of steps) in three to seven lines.
28. Credits and legal: an honest "Inspired by the visual language of Villeneuve's Dune, not its images or
    marks" line in the footer or colophon.

## ELEA mapping (verify each export before use)

| Rule | ELEA capability to check |
|---|---|
| 1, 3, 4 Slab, empty | Spatial Engine `data-elea-layout="spatial"` with large empty cells; `data-elea-bleed` for the form; `[data-elea-crop="arch"]` for the one arch |
| 5, 6, 7 Horizon, sun, haze | `data-elea-composition` with `data-elea-layers`; tokens radial field for the disc, linear field for the haze |
| 10, 11 Desert palette | `makeBrandTheme({ ...editions.X, seed, accent, palette: { neutral: "Sand" } })`; verify the neutral names in `palette` |
| 12, 13 Accent, gradients | tokens gradients, `cssBackground` |
| 14 Contrast | `/palette` and `/qualification` of the tokens |
| 15 Type | ELEA Sans with tracking; an OFL stone-cut roman (for example Cinzel) added with licence |
| 19, 20 Grade and grain | `PhotographicDirection` with a lifted, desaturated curve, `grain`; verify in `collection.ts` |
| 23, 24 Sun and shadow | `--elea-motion-intent-*`; a **sun control** that moves a shadow is **likely GAP** (a light-direction binding, see "light projection" in the editorial API) |
| 25 Reduced motion | host honours it; verify |

Likely general gaps: a **shadow-crawl cue** (a long soft shadow driven by a light direction), a **dust/haze
layer**, a **monolith primitive** (a plain massing block with hard edges), an **inscription block** (a
centred, tracked, sparse text block). Each is listed in `missing` of `direction.json` first, then the right package
with a test, a `site/docs` page and a changelog entry, no version bump.

## Verify (the site passes only if all hold)

- Capture at 390, 768 and 1440 px. Rule 1: the form's share of the view (60 % or more). Rule 2: the figure's
  height share (under 6 %). Rule 4: empty area share (55 % or more) and item count (four or fewer).
- Rule 5: the horizon's vertical position (top or bottom 25 %). Rule 10: palette count (4 to 6) and chroma.
  Rule 11: the sand hue's area share (50 % or more). Rule 12: count accents (one).
- Rule 14: contrast for every text and field pair. Rule 16: the largest title's height share (5 % or less).
- Rule 23: measure drift speed from computed animations. Reduced motion on is a complete still composition.
- Keyboard reaches every interaction with visible focus. Console clean. `node skills/tools/check.mjs
  elea-villeneuve-dune` passes. Original images only.
- Two variants of the opening compared; recommend one; the art director decides.

Report which rules were met, which were broken and why, which ELEA capabilities were added. Then wait.

## Observed on the art director's reference sheet (priority over any rule above that conflicts)

None supplied yet. The rules above come from the general language of the film (monolithic brutalism, sand and
ochre, vast scale contrast, silence), not from a measured sheet. Ask the art director for a reference sheet
before building, measure it, and write the observed points here as D1…Dn; they win over a conflicting rule.

## Sourcing the photographs (the skill finds them, the user approves the download)

Photographs are wide, flat-lit and mineral: a desert horizon, a concrete slab or dam, a gorge, a quarry, a
single figure at the foot of a wall. Before building, check the corpus; if nothing passes, search:
1. Search only sources with clear reuse terms: Wikimedia Commons (public domain, CC0, or CC BY with credit),
   NASA, USGS, national archives, Unsplash/Pexels (licence page read). Query by form and light, not film:
   "desert dune horizon overcast", "brutalist concrete wall sand", "lone person large wall desert",
   "quarry stone slab low sun".
2. Shortlist 3 to 5 candidates. For each: page URL, author, licence, size, and which of rules 1, 2, 19 it meets.
3. **Ask the user before any download** (filename, source, size). Then store it under the site's photographs
   with a line in `CREDITS.txt`. No photograph of a real identifiable person without a licence that covers it.
4. Never use a film still, a promotional photograph or a fan render as a source: influence, not copy.
Report the shortlist and wait.

## System direction

`direction.json` next to this file is the machine form of these rules: theme per chapter, photo recipe per
chapter, stage ratio, motion cues, thresholds, and what ELEA still lacks (`missing`). ELEA applies it to the whole
site; a page only tags its elements. `node skills/tools/check.mjs elea-villeneuve-dune` (ELEA must accept every theme and
recipe, contrasts must hold), then `node skills/tools/apply.mjs elea-villeneuve-dune <out>` writes `direction.css` and
`recipes.json`. Change the style in `direction.json`, never in a page.
