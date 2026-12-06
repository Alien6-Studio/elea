---
name: elea-andy-warhol
description: Exact rules for building a website in the spirit of Andy Warhol (serial silkscreen, flat saturated colour, mis-registration, grid of variants, commodity and celebrity, Interview-era print, Factory and screen-test time), built on ELEA. Use when a prompt asks for a site, landing page or microsite "inspired by Andy Warhol", "pop art", "silkscreen" or "the Factory".
---

# Andy Warhol, rules for a site

Influence, not copy. Never reproduce a Warhol work, a Campbell's, Brillo, Coca-Cola, Marilyn, Mao or
Velvet Underground image, nor any brand mark. Every image is original, made for the subject of the site. Fonts: OFL only.
Each rule below is binary: the site satisfies it or it breaks it. Conclude from captures, not from intent.
Nothing is committed or pushed without the user's go.

## The operation (write it first, one sentence)

A Warhol site takes **one ordinary subject** (a product, a person, a place, an event), **mechanically
reproduces it**, and **varies only colour and registration** across the copies. State: the subject, how many
copies, what varies, what stays fixed. Example: "One portrait of the client, 12 copies in a 4×3 grid, each
copy re-coloured and slightly mis-registered; the grid and the name never move."

## Rules

### Subject
1. One subject per site, shown as itself. It is a commodity or a celebrity: something already
   familiar. No illustration of an abstract idea.
2. The subject is neutral and unflattering by default: no retouch, no mood. The look comes from
   the process, not from the subject.

### Image (silkscreen process)
3. The source is a photograph, reduced to **two or three tones with high contrast** (a threshold or posterised
   key), the way a photo is burned onto a screen. No gradients, no soft shadow, no blur inside the image.
4. **Colour is laid in flat blocks beneath or beside the key**, as underpainting. Blocks are not required to
   match the contours of the key: face, hair, background and lips each get one flat colour.
5. **Mis-registration is visible**: the key and the colour blocks are offset by a few percent of the image
   width (1 to 4 %), and the offset differs per copy. If every copy is perfectly registered, rule 5 is broken.
6. Ink imperfection is allowed and expected: uneven density, dropouts, a pinhole, a squeegee edge. Texture is
   the screen mesh (halftone / coarse dot), never film grain or paper noise.
7. Palette per copy: **one background hue and 2 to 3 more**, all saturated (chroma at the top of the gamut),
   no pastel, no tint, no black-and-white copy except as deliberate contrast. Adjacent copies must not share
   a background hue.
8. The same key appears in every copy. A copy that uses a different photo breaks the series.

### Series and layout
9. **Repetition is the layout.** Minimum 4 copies visible in the first view on desktop, 2 on a 390 px phone.
   A single hero image breaks rule 9. Allowed forms: grid (same size, same gutter), diptych (one copy in colour,
   one fading or broken), column or strip (film-frame rhythm).
10. Copies share one size and one gutter. Gutters are thin and constant (a hairline to one module).
    No overlaps except the intended mis-registration.
11. Variation is carried by colour, never by size, crop or position. Only one copy per series may differ
    structurally (cropped, blank or inverted), as the exception that proves the grid.
12. The grid is rigid and visible. Alignment is exact; rule 11 relies on it.
13. Scale: the subject name or the page title is set at the largest size on the page, flat, no shadow.

### Colour of the page
14. The page itself is a flat colour field or white. No page gradient, no glass, no blur, no soft shadow.
    ELEA: use `gradient-none` or a single flat token surface; never a `gradient-*` plate behind copies.
15. Text colour on any field has contrast of at least 4.5:1 (large text 3:1). Where a Warhol-saturated pair
    fails, change the text colour, not the field.
16. One accent colour for interface (links, focus, buttons), taken from the series palette.

### Type
17. Two voices only: a **plain, commercial grotesque** for names, labels and captions, and an optional
    **hand-lettered or typewriter** voice for one short handwritten line per page. No display-font collage.
18. Labels read like product packaging or a magazine masthead: short, uppercase or title case, numeric.
    Captions give a number or a flavour/name (e.g. "No. 07", "Plum"), as a catalogue would.
19. Headline scale per rule 13; body at ordinary reading size. No in-between decorative sizes.
20. Fonts: ELEA Sans (OFL) as the commercial grotesque. For the handwritten line use an OFL hand face added to
    ELEA with its licence file, or draw it as SVG for this site only. Never a Warhol or Interview typeface clone.

### Interface and motion
21. The interface is plain: black or white, thin rules, no rounded decoration. It must disappear behind
    the series.
22. Interaction **re-colours or re-registers** a copy (hover, tap, scroll); it never moves or resizes the grid.
    This is the reader's one change (the operation's "what the reader changes").
23. Time, if used, follows the **screen tests and Empire**: slow, locked, with no camera move. Cue = a copy
    changes colour slowly (seconds), a held frame, a long dissolve. No parallax, no spring, no zoom.
24. `prefers-reduced-motion`: the static grid is a complete composition; colour changes become instant on
    interaction only.
25. Nothing loops faster than once every 4 s. No autoplay audio.

### Content
26. Copy is deadpan, declarative and short. State what it is. No marketing superlatives, no irony markers.
27. The site contains **commerce or fame as a theme in a neutral voice**: price, number, edition, famous name.
    Where the client has none, use edition numbers.
28. Credits and legal: an honest "Inspired by Andy Warhol's silkscreen method, not his images" line in the
    footer or colophon.

## ELEA mapping (verify each export before use)

| Rule | ELEA capability to check |
|---|---|
| 3 Two-tone key | `PhotographicDirection` with `curve` / `tone` threshold, `silver-gelatin` as a base; verify in `packages/media/src/photographic/collection.ts` |
| 4, 7 Flat colour blocks | tokens fields with solid layers (`/fields`), `gradient-none`; a flat `MaterialSurface` with `neutral` material |
| 5 Mis-registration | **likely GAP**: an offset between key and colour layers. Check `renderPhoto` operations; otherwise use two stacked layers in `data-elea-composition` offset by `translate` |
| 6 Mesh | `halftone` in `textures` (`tokens/src/fields/material.ts`), via `withPattern(field, "halftone")` |
| 9–12 Grid | Spatial Engine `data-elea-layout="spatial"` and `elea-grid`; copies as same-size cells |
| 13, 19 Scale | `data-elea-type="masthead"` (fluid up to 240 px) |
| 15 Contrast | `/palette` and `/qualification` of the tokens |
| 16 Accent | `makeBrandTheme({ ...editions.Precision, seed, accent })` |
| 22, 23 Slow colour | `--elea-motion-intent-*` and `data-elea-cue="reveal"`; durations above 1 s |
| 24 Reduced motion | host honours it; verify |

If a rule needs something ELEA cannot do and the capability is general (a two-tone threshold operation, a
registration offset between layers of an image), **add it to ELEA** instead of working around it: the right
package (`media` for image operations, `tokens` for fields), a test next to the code, the matching
`site/docs` page, a changelog entry, no version bump. A one-off effect for this site stays in the site.

## Verify (the site passes only if all hold)

- Capture at 390, 768 and 1440 px: rule 9 (copy count), 10 (gutters), 12 (alignment) measured, not eyeballed.
- Measure the key/colour offset per copy (rule 5): at least two copies have different offsets above 1 %.
- Count distinct background hues among neighbours (rule 7): none equal.
- Contrast computed for every text/field pair (rule 15).
- Reduced motion on: still a complete composition (rule 24). Keyboard reaches every interaction with focus visible.
- Console clean. Original images only (rule: no existing artwork or brand).
- Two variants of the opening grid compared; recommend one; the art director decides.

Report which rules were met, which were broken and why, which ELEA capabilities were added. Then wait.

## System direction

`direction.json` next to this file is the machine form of these rules: theme per chapter, photo recipe per
chapter, stage ratio, motion cues, thresholds, and what ELEA still lacks (`missing`). ELEA applies it to the whole
site; a page only tags its elements. `node skills/tools/check.mjs elea-andy-warhol` (ELEA must accept every theme and
recipe, contrasts must hold), then `node skills/tools/apply.mjs elea-andy-warhol <out>` writes `direction.css` and
`recipes.json`. Change the style in `direction.json`, never in a page.
