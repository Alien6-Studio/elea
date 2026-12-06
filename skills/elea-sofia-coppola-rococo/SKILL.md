---
name: elea-sofia-coppola-rococo
description: Exact rules for building a website in the spirit of Sofia Coppola's Marie Antoinette (confectionery pastels, costume and set as fairy tale, rococo ornament meeting a modern sensibility, intimate close framing, idle moments, soft daylight), built on ELEA. Use when a prompt asks for a site, landing page or microsite "inspired by Marie Antoinette", "Sofia Coppola", "rococo", "pastel confectionery", "macaron" or "royal court".
---

# Sofia Coppola, rococo, rules for a site

Influence, not copy. Never reproduce a still, a poster, a costume design, a character or a mark of the film, nor
any real confectioner's or palace's brand. Fonts: OFL only. Every image is original, made for the subject of the
site. Each rule below is binary: the site satisfies it or it breaks it. Conclude from captures and measurements,
not from intent. Nothing is committed or pushed without the user's go.

## The operation (write it first, one sentence)

A rococo site **dresses one ordinary subject as a confection, in soft daylight, close and idle, and lets one
modern object break the period**. State: the subject, the confection motif, the palette, the one modern
intrusion, what the reader unwraps. Example: "A tea room shown as a pastry box: macaron-tinted cards in a tiered
stand, ribbon rules, one phone left on the table; the reader lifts one card at a time."

## Rules

### Subject and framing
1. One subject, treated as **an object of desire**: a dress, a cake, a room, a person at leisure. Not a product
   feature list.
2. **Close, intimate framing**: the main image is cropped at 60 % or more of the frame's height on its subject,
   with the face or object slightly off-centre. A distant, centred, symmetric tableau belongs to another skill
   and breaks rule 2.
3. **Idle moments over action**: the images show waiting, dressing, eating, looking away. No gesture toward the
   camera, no pose.
4. **One modern intrusion** per page (a sneaker, a phone, a neon word, a modern track name). Exactly one; zero or
   two breaks rule 4.

### Space and ornament
5. Ornament is **flourish, not structure**: scrolls, ribbons, bows, swags and lace edges decorate cards and
   rules. The grid underneath is plain and rectangular.
6. **Tiered and stacked**: items sit on layered stands, shelves or stacked plates, in rows of three to five,
   with small even gaps.
7. **Soft, shallow space**: gentle depth through overlap and a light drop shadow under cards. A shadow's blur
   stays under 24 px and its opacity under 12 %. No glass, no heavy blur.
8. Edges are **scalloped or arched** on at least two containers in the first view (ELEA arch crop, scalloped
   border by repeating radial gradient).
9. Borders are thin gilt or ribbon lines in one metallic tint, never heavy.

### Colour
10. **Macaron palette**: 5 to 7 colours in two families, pastel (pink, mint, butter, powder blue, lilac) over a
    cream ground, plus one accent (raspberry, gold). Chroma stays low; no neon except the single modern
    intrusion of rule 4.
11. **Cream is the page ground**; a pastel covers at most 40 % of any view; no pure white and no pure black.
12. **Gradients are allowed only as sky, sugar glaze or sunrise**: soft, two stops of one family, angle near
    vertical. No rainbow, no mesh.
13. Text on any pastel reaches 4.5:1 (large 3:1): choose a deep raspberry or cocoa text colour, not black.

### Type
14. **Two voices**: a high-contrast didone or old-style serif for names and titles, in mixed case with
    italic for emphasis, and a clean sans (small caps or wide tracking) for labels. No third voice.
15. Titles are **moderately large and airy** (line height 1.1 to 1.25); no display scale beyond a 2 : 1 ratio
    against body text on any page below the opening.
16. **Ornamental initials and ampersands** are used once or twice per page, in the title serif, never as a
    wordmark.
17. Numbers and prices read as **a menu or card**: dotted leader lines, small caps, a fleuron as separator.

### Image
18. Photographs are **daylit, soft, high-key**, with a warm pastel grade (lift shadows, bleed highlights); no hard
    flash, no crushed black. Grain is fine and low (ELEA `grain`, under 6 % opacity).
19. Illustrations are **sugar-work**: hand-drawn bows, cakes, sprigs, in outline with a flat pastel fill; no
    gradient except rule 12.
20. Images sit in **frames** (oval, arch or rectangular with a gilt line); no full-bleed edge-to-edge hero
    except one.

### Motion
21. Motion is **slow and floating**: cards ease in over 600 to 1200 ms, drift by under 12 px, never spring or
    bounce. Reveal by opacity and a small rise.
22. **Unwrapping**: the reader's one change is lifting, opening or stacking a card; nothing resizes the grid.
23. Looped motion (a drifting ribbon, a slow float) is slower than once every 6 s, small, and stops under
    `prefers-reduced-motion`, where the page is a complete still composition.

### Content and credits
24. The voice is **light, personal and a little ironic**: first-person asides, lists of pleasures, a
    sentence of gossip. No superlatives, no urgency.
25. The site has **a menu of delights** (a list of items with a price, a number, a name).
26. Credits and legal: an honest "Inspired by the sensibility of Sofia Coppola's Marie Antoinette, not its
    images or costumes" line in the footer or colophon.

## ELEA mapping (verify each export before use)

| Rule | ELEA capability to check |
|---|---|
| 5, 6 Plain grid, stands | Spatial Engine `data-elea-layout="spatial"`, `elea-grid`; the variant grid `data-elea-series` as a tiered stand |
| 7 Soft shadow | surface tokens; verify blur and opacity limits against the theme's elevation tokens |
| 8, 20 Arch and frames | `[data-elea-crop="arch"]`; scalloped edge: **likely GAP** (a scalloped or lace border shape) |
| 10, 11 Macaron palette | `makeBrandTheme({ ...editions.X, seed, accent, palette: { neutral: "Ivory" } })`; `flatField` for blocks |
| 12 Glaze gradient | tokens linear field with two stops, `cssBackground` |
| 13 Contrast | `/palette` and `/qualification` of the tokens |
| 14 Type | an OFL didone serif (for example Playfair Display) added to `packages/ui` fonts with its licence; ELEA Sans for labels |
| 17 Menu leaders | dotted leader lines: **likely GAP** (a leader-line row for menus) |
| 18 Photo grade | `PhotographicDirection` with a warm high-key curve and `grain`; verify the lift in `collection.ts` |
| 19 Sugar illustration | no ELEA primitive; draw per site and annotate `gap:Gnn` |
| 21, 22 Motion | `data-elea-cue="reveal"`, `--elea-motion-intent-*`; unwrap as a native `details` or toggle |
| 23 Reduced motion | host honours it; verify |

Likely general gaps: a **scalloped / lace border**, a **leader-line menu row**, an **ornament set** (bows,
fleurons, swags as tokens), a **soft glaze surface**. Each is a row in `.claude/dogfood/GAPS.md` first, then goes
into the right package with a test, a `site/docs` page and a changelog entry, no version bump.

## Verify (the site passes only if all hold)

- Capture at 390, 768 and 1440 px. Rule 2: measure the subject's share of the main image's height (60 % or
  more). Rule 4: count modern intrusions (exactly one). Rule 8: count scalloped or arched containers (two or
  more).
- Rule 10: list the palette colours (5 to 7) and their chroma, and confirm one accent. Rule 11: the pastel
  share of the view (40 % or less); no `#fff` or `#000` computed.
- Rule 7: read computed `box-shadow` blur and alpha. Rule 13: contrast for every text and field pair.
- Rule 21 and 23: motion durations and distances from computed animations; reduced motion on is complete.
- Keyboard reaches every interaction with visible focus. Console clean. `node .claude/dogfood/check.mjs <pages>`
  clean or annotated. Original images only.
- Two variants of the opening compared; recommend one; the art director decides.

Report which rules were met, which were broken and why, which ELEA capabilities were added. Then wait.

## Observed on the art director's reference sheet (priority over any rule above that conflicts)

None supplied yet. The rules above come from the general language of the film (confectionery palette, costume and
set as fairy tale, soft daylight, intimate framing, one modern break), not from a measured sheet. Ask the art
director for a reference sheet before building, measure it, and write the observed points here as S1…Sn; they win
over a conflicting rule.

## Sourcing the photographs (the skill finds them, the user approves the download)

Photographs are soft, daylit and close: a pastry counter, a dressing table, a bed of petals, a tea service, a
garden at morning, a person looking away. Before building, check the corpus; if nothing passes, search:
1. Search only sources with clear reuse terms: Wikimedia Commons (public domain, CC0, or CC BY with credit),
   museum open-access collections (costume and decorative arts), national libraries, Unsplash/Pexels (licence
   page read). Query by object and light, not film: "macaron display window", "pastel pastry box overhead",
   "silk dress detail natural light", "tea table with flowers soft daylight".
2. Shortlist 3 to 5 candidates. For each: page URL, author, licence, size, and which of rules 2, 3, 18 it meets.
3. **Ask the user before any download** (filename, source, size). Then store it under the site's photographs
   with a line in `CREDITS.txt`. No photograph of a real identifiable person without a licence that covers it.
4. Never use a film still, a promotional photograph or a costume photograph from the production as a source:
   influence, not copy.
Report the shortlist and wait.

## System direction

`direction.json` next to this file is the machine form of these rules: theme per chapter, photo recipe per
chapter, stage ratio, motion cues, thresholds, and what ELEA still lacks (`missing`). ELEA applies it to the whole
site; a page only tags its elements. `node skills/tools/check.mjs elea-sofia-coppola-rococo` (ELEA must accept every theme and
recipe, contrasts must hold), then `node skills/tools/apply.mjs elea-sofia-coppola-rococo <out>` writes `direction.css` and
`recipes.json`. Change the style in `direction.json`, never in a page.
