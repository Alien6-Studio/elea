---
name: elea-villeneuve-blade-runner
description: Exact rules for building a website in the spirit of Denis Villeneuve's Blade Runner 2049 (neon through haze, orange and teal fog fields, monumental architecture against tiny figures, sparse slow pacing, holographic advertising, rain and glass), built on ELEA. Use when a prompt asks for a site, landing page or microsite "inspired by Blade Runner 2049", "Villeneuve cyberpunk", "neon noir", "orange fog" or "dystopian megacity".
---

# Villeneuve, Blade Runner 2049, rules for a site

Influence, not copy. Never reproduce a still, a poster, a spinner, a character, a Tyrell or Wallace mark, or
the film's logo. Fonts: OFL only. Every image is original, made for the subject of the site. Each rule below is
binary: the site satisfies it or it breaks it. Conclude from captures and measurements, not from intent.
Nothing is committed or pushed without the user's go.

## The operation (write it first, one sentence)

A Blade Runner 2049 site **puts one tiny human subject under one monumental structure in a single tinted
fog, lets a sole neon source speak, and moves slowly**. State: the structure, the subject, the fog colour,
the neon source, what the reader changes. Example: "A logistics company seen as a mile-high warehouse wall
in orange haze, a lone courier at its base, a single teal sign reading the site's name; the reader walks
the facade by scrolling."

## Rules

### Scale and subject
1. **One monumental element** (a wall, tower, statue, wall of screens) fills 70 % or more of the first view's
   height, far larger than any human figure.
2. **One tiny figure** (under 8 % of the view's height) gives scale, seen from behind or in profile, not
   facing the camera.
3. **Sparse content**: no more than three text items in the first view. Empty space is at least 50 % of
   the first view.
4. The subject is **solitary and observational**: no crowds, no smiling, no direct address in images.

### Space and light
5. **Atmospheric depth**: three or more planes (near dark, mid fog, far glow), separated by haze, not by
   outline.
6. **A fog field fills the view in one hue** (orange-amber, or teal-grey, or rain-white), soft and uniform, at
   least 60 % of the first view.
7. **One light source drives the scene**: a neon sign, a hologram, a sun disc. Edge light on the subject comes
   only from it.
8. **Strong silhouette**: foreground figures and structures are near-black against the fog, at 8 % luminance or
   less.
9. Shadows are **long and crushed**; no even fill light. No white backgrounds anywhere.

### Colour
10. **A two-tone scheme**: one warm (amber, orange, rust) and one cool (teal, cyan, steel), 4 to 6 colours in
    all, with a near-black. Warm and cool split the page by plane or by chapter, not by element.
11. **A single neon accent** (magenta, cyan or hologram blue) appears at most three times per view and never as
    text body.
12. **Gradients are fog and glow only**: radial or linear, long soft ramps. No hard-edged gradient plate.
13. Text on the fog reaches 4.5:1 (large 3:1); where a fog fails, darken the field behind the text, not the text.

### Type
14. **One restrained voice**: a wide, light-to-regular grotesque in capitals with generous tracking (0.12 to
    0.3 em) for titles and labels. A monospace is permitted for data lines only. No display decoration.
15. Titles are **small to medium**, never the loudest element: the structure outranks the title.
16. **Holographic and diegetic text**: one or two signs, lines of ticker text or serial numbers appear as
    in-world advertising; each is under 3 words per line.
17. Numeric and code strings (coordinates, years, serials) are used as labels, set in the monospace.

### Image
18. Photographs and renders are **wide, low-key, soft and desaturated** under one hue; no full-colour
    saturated image except the neon accent.
19. **Grain and glass**: fine film grain (ELEA `grain`, 4 to 8 % opacity), subtle chromatic edge on the
    neon, rain streaks or condensation allowed at under 15 % opacity.
20. Illustrations are **architectural diagrams** and wireframes in thin hairlines, one ink; no cartoon.
21. **Aspect and framing**: wide or ultrawide frames (2.39:1 or wider) for hero views; subject in the lower
    third, structure above.

### Motion
22. **Very slow camera**: a continuous push-in or lateral drift at under 2 % of the view per second; no cuts
    shorter than 2 s; fades long (1.5 s or more).
23. **Light breathes**: the neon or fog pulses slowly (period 4 s or more, amplitude under 15 %). No flicker
    faster than 1 Hz.
24. The reader's one change is **walking the space** (scroll moves the camera along the structure) or
    **tuning the light** (a control shifts the fog hue); the grid never resizes.
25. `prefers-reduced-motion`: drift and breathing stop; the first view is a complete still composition. No
    autoplay audio.

### Content and credits
26. The voice is **terse and clinical**: short statements, dated records, serial numbers, a question. No
    marketing superlatives.
27. The site has **an in-world archive**: a log, a record, an index of entries, dated and numbered.
28. Credits and legal: an honest "Inspired by the visual language of Blade Runner 2049, not its images or
    marks" line in the footer or colophon.

## ELEA mapping (verify each export before use)

| Rule | ELEA capability to check |
|---|---|
| 1, 3 Scale, sparse | Spatial Engine `data-elea-layout="spatial"` with large empty cells; `data-elea-bleed` for the figure or the structure |
| 5, 7 Planes, one light | `data-elea-composition` with `data-elea-layers`; tokens radial fields for the glow |
| 6, 12 Fog | tokens `cssBackground` with radial and linear layers (long ramps, `makeBrandTheme` for the warm/cool pair) |
| 8 Silhouette | near-black surface tokens; verify luminance ≤ 8 % in qualification |
| 10, 11 Palette | `makeBrandTheme({ ...editions.X, seed, accent })` for warm; a second theme for cool |
| 13 Contrast | `/palette` and `/qualification` of the tokens |
| 14 Type | ELEA Sans (OFL) in capitals with tracking; a monospace OFL (for example IBM Plex Mono) added with licence |
| 18, 19 Grade and grain | `PhotographicDirection` with a low-key curve, `grain`, `vignette` from the photographic API |
| 21 Ultrawide | a named stage frame: **likely GAP** (G13, already open for wes-anderson) |
| 22, 23, 24 Slow drift | `data-elea-cue="parallax"` and `pin`, `--elea-motion-intent-*`; a **slow drift cue** at under 2 % per second is **likely GAP** |
| 25 Reduced motion | host honours it; verify |

Likely general gaps: a **fog layer** (a layered haze with depth bands), a **neon glow** (soft emissive text
and shapes), a **slow drift cue**, a **rain/condensation overlay**. Each is a row in
`.claude/dogfood/GAPS.md` first, then the right package with a test, a `site/docs` page and a changelog entry,
no version bump.

## Verify (the site passes only if all hold)

- Capture at 390, 768 and 1440 px. Rule 1: structure height share (70 % or more). Rule 2: figure height share
  (under 8 %). Rule 3: count text items (three or fewer) and the empty area share (50 % or more).
- Rule 6: the dominant hue's area share (60 % or more). Rule 8: sample the luminance of silhouettes (8 % or
  less). Rule 10: count palette colours (4 to 6). Rule 11: count neon uses per view (three or fewer).
- Rule 13: contrast for every text and field pair.
- Rule 22 and 23: measure drift speed and pulse period from computed animations. Reduced motion on is a
  complete still composition.
- Keyboard reaches every interaction with visible focus. Console clean. `node .claude/dogfood/check.mjs
  <pages>` clean or annotated. Original images only.
- Two variants of the opening compared; recommend one; the art director decides.

Report which rules were met, which were broken and why, which ELEA capabilities were added. Then wait.

## Observed on the art director's reference sheet (priority over any rule above that conflicts)

None supplied yet. The rules above come from the general language of the film (monumental scale against a
small figure, single tinted fog, one neon source, slow pacing), not from a measured sheet. Ask the art director
for a reference sheet before building, measure it, and write the observed points here as B1…Bn; they win over a
conflicting rule.

## Sourcing the photographs (the skill finds them, the user approves the download)

Photographs are wide, hazy and low-key: a brutalist facade in fog, a lone person under a tall wall, a rain-slick
street at night under one sign, a concrete interior, industrial landscape at dusk. Before building, check the
corpus; if nothing passes, search:
1. Search only sources with clear reuse terms: Wikimedia Commons (public domain, CC0, or CC BY with credit),
   NASA, national archives, Unsplash/Pexels (licence page read). Query by light and scale, not film: "brutalist
   building fog", "lone figure large concrete wall", "neon sign in rain night street", "smog orange sky city".
2. Shortlist 3 to 5 candidates. For each: page URL, author, licence, size, and which of rules 1, 2, 18 it meets.
3. **Ask the user before any download** (filename, source, size). Then store it under the site's photographs
   with a line in `CREDITS.txt`. No photograph of a real identifiable person without a licence that covers it.
4. Never use a film still, a promotional photograph or a fan render as a source: influence, not copy.
Report the shortlist and wait.

## System direction

`direction.json` next to this file is the machine form of these rules: theme per chapter, photo recipe per
chapter, stage ratio, motion cues, thresholds, and what ELEA still lacks (`missing`). ELEA applies it to the whole
site; a page only tags its elements. `node skills/tools/check.mjs elea-villeneuve-blade-runner` (ELEA must accept every theme and
recipe, contrasts must hold), then `node skills/tools/apply.mjs elea-villeneuve-blade-runner <out>` writes `direction.css` and
`recipes.json`. Change the style in `direction.json`, never in a page.
