---
title: Computational architecture
description: When should information stay side by side? Three synthetic cases compare wrapping, breakpoint rules and a finite search over compositions.
stylesheet: architecture-lab
---

# Computational architecture

**When the space or the content changes, which parts of an interface should stay together?** On an opening-hours notice, a day and a time can share a line. On a comparison page, two charts may need a common edge even when a shorter arrangement would put them on different rows. Both questions concern composition. Only the first can be settled by adding two widths.

<figure class="arch-plate" aria-label="Two opening-hours notices">
<section><h3>Short day label</h3><dl><dt>Saturday</dt><dd>10:00–18:00</dd></dl></section>
<section><h3>Long day label</h3><dl><dt class="arch-long">Saturdays during the school holidays</dt><dd>10:00–18:00</dd></dl></section>
<figcaption>At a pane width of 320 px the first pair shares a line and the second stacks. The constructed day widths are 96 and 224 px. The time occupies 120 px and the gap is 12 px.</figcaption>
</figure>

The short row needs **228 px**. The long row needs **356 px**. If the editor also wants equal columns, the long row needs **460 px** because both columns must accommodate the wider entry. At 360 px the entries fit side by side if each takes the space it needs. Equal columns would give the day only 174 px, so that setting has to stack. The threshold follows from the content **and** the relation the editor wants to preserve.

This study asks when ordinary wrapping is enough, when rules fixed in advance remain accurate, and what is gained by comparing several permitted arrangements. It compares three unrelated synthetic briefs. Their dimensions are constructed inputs. Compare the three cases in the [atlas](computational-architecture/atlas.md) or vary their widths in the [laboratory](computational-architecture/laboratory.md?family=hours).

## What earlier work can answer

Different traditions expose different decisions to the designer. A useful comparison begins with what each takes as given and what it returns.

| Approach | Given | Result and scope |
| --- | --- | --- |
| Cassowary | Linear equalities, inequalities and preferences of different strengths | Incrementally updates a solution as constraints change. A change of topology, such as placing a note below a figure, requires a representation of that alternative. [Cassowary project and papers](https://constraints.cs.washington.edu/cassowary/) |
| ORC Layout and ORCSolver | Alternative relations within a layout specification | ORC Layout (CHI 2019) expresses grid and flow behaviours through disjunctions. ORCSolver (CHI 2020) exploits layout structure, heuristic preprocessing and branch-and-bound search. They establish adaptive choice among alternatives as prior work. [ORC Layout](https://yuejiang-nj.github.io/Publications/2019CHI_ORCLayout/paper.pdf) · [ORCSolver](https://yuejiang-nj.github.io/Publications/2020CHI_ORCSolver/project_page/main.html) |
| O’Donovan, Agarwala and Hertzmann | Examples of single-page designs, graphic elements and design principles | A learned energy model synthesizes layouts. DesignScape offers local refinements and alternative arrangements during editing. Either can help an author discover possibilities beyond a predefined catalogue. [Learning Layouts](https://www.dgp.toronto.edu/~donovan/layout/) · [DesignScape](https://www.dgp.toronto.edu/~donovan/design/) |
| Conditional generation and rendered feedback | Constraints expressed to a generator, or feedback from its output | LayoutFormer++ restricts decoding using serialized constraints. Guo et al. use visual feedback and a reward incorporating OCR accuracy for rendered text. Generated plausibility, readable pixels and accessible reading order require different evidence. [Jiang et al., CVPR 2023](https://www.microsoft.com/en-us/research/publication/layoutformer-conditional-graphic-layout-generation-via-constraint-serialization-and-decoding-space-restriction/) · [Guo et al., CVPR 2026](https://arxiv.org/abs/2603.22187) |

Müller-Brockmann’s editorial grids allow text and pictures to occupy different spans while preserving shared edges across a publication. Palladio’s room proportions and Le Corbusier’s Modulor show two ways to set proportions before distributing material. One offers a repertoire of room shapes, the other a series tied to an assumed stature. These are precedents for specifying relationships. Their proportions supply no empirical threshold for fitting a translated word or an enlarged control. [Grid systems in graphic design](https://niggli.ch/en/products/rastersysteme-fur-die-visuelle-gestaltung) · [Parametric experiments on Palladio’s villas](https://link.springer.com/article/10.1007/s00004-022-00592-1) · [Fondation Le Corbusier](https://www.fondationlecorbusier.fr/en/thematic-folder/corbusean-vocabulary/)

IBM’s 2x Grid describes repeated divisions of a surface. Microsoft Fluent describes spacing based on a four-pixel unit and exceptions for specific alignments. Pentagram’s account of *The New Republic* shows how several typographic voices can coexist inside a recurring editorial structure. A common edge or recurring interval can therefore be specified as an editorial preference and measured across views. Whether a reader likes the result is a different research question. [IBM Design Language](https://www.ibm.com/design/language/2x-grid/) · [Fluent layout](https://fluent2.microsoft.design/layout) · [The New Republic](https://www.pentagram.com/work/the-new-republic/story)

### What CSS already does

Flexbox collects items into lines using their outer hypothetical main sizes. For entries that must remain unbroken, their max-content sizes give a useful basis. Min-content allows soft wrapping where the content permits it. Fit-content bounds a size using the available space and intrinsic limits. These choices determine which measurement enters a row’s width calculation. [CSS Flexbox](https://www.w3.org/TR/css-flexbox-1/) · [CSS Sizing](https://www.w3.org/TR/css-sizing-3/) · [Every Layout’s Sidebar](https://every-layout.dev/layouts/sidebar/)

Grid can express named placements and shared tracks. Subgrid carries those tracks into descendants. A container query changes a placement according to the containing pane, including a narrow pane inside a wide window. For a known brief, thresholds calculated in advance can select the permitted arrangements with ordinary CSS. A stale measurement can still select a placement that no longer fits. [CSS Grid and Subgrid](https://www.w3.org/TR/css-grid-2/) · [Container size queries](https://www.w3.org/TR/css-conditional-5/)

## A model of the composition

A brief declares regions in reading order, minimum widths, block heights, the gaps between regions and any pairs that should remain close. A candidate placement assigns each region to a rectangle. Three kinds of decision have different consequences.

- **Requirements.** Preserve every region exactly once, in source order. Grant each its minimum width and height, avoid overlap, and let the page grow downwards. In a working interface, preserve semantics, keyboard order, accessible names and content when text grows. A rectangle calculation checks geometry. Keyboard and browser tests address the rendered example. [Meaningful sequence](https://www.w3.org/WAI/WCAG22/Understanding/meaningful-sequence.html)
- **Preferences.** The measurable quantities are total height, deviation from a chosen reading width, the greatest separation of a declared pair, row-start deviation from a baseline rhythm, deviation from a chosen fraction of open space, and the greatest shift in a corresponding leading edge between views. Open area counts empty space outside assigned boxes. The chosen measure, rhythm and desired openness are editorial inputs.
- **Permitted changes.** An author can allow stacking, juxtaposition, moving a note alongside a figure, or regrouping fields. Intrinsic flow can form any row break compatible with order and width. A template can impose additional relationships such as keeping both charts on the same row. This difference in freedom is a variable in the comparison.

For equal tracks, let W be the available width after margins, N the track count, g the gutter, s the region’s span and m its minimum width. Its slot is (W + g)s/N − g. Inverting that relation gives a minimum pane width of **(m + g)N/s − g**. The whole arrangement requires the largest regional bound and at least (N − 1)g for its gutters. This is exact for fixed measurements, complete rows and unconstrained page height. Changing a string, font or minimum target size changes the inputs.

A rejection can name the conflicting requirements. In a 320 px pane with two equal columns and a 12 px gutter, each column is 154 px wide. The longer day needs 224 px, a 70 px deficit. Stacking grants it 320 px. At a width below 224 px, even stacking cannot keep that entry on one line. An interface can then allow the text to wrap and explain which requirement was relaxed.

Among feasible arrangements, A dominates B if A is at least as good on every specified measure and strictly better on one. Other candidates remain on the **Pareto frontier**. The prototype calculates the frontier before applying a stated preference, such as least height. Independent units stay visible. A compact page, two aligned plots and continuity across views can favour different choices.

## Comparing six layout methods

**Testable question.** Do arrangements selected from current content measurements incur fewer avoidable width failures than rules calibrated once on reference content? Equality or a reversal in the direction of the difference would count against that hypothesis. A separate comparison asks whether searching a catalogue yields a shorter arrangement than wrapping in source order. Feasibility, height and continuity are evaluated independently.

| Synthetic brief | Regions in source order | Permitted templates |
| --- | --- | --- |
| Opening hours | Day, hours | Stack or two equal columns |
| Address form | Street, city, postcode, submit | Stack, city and postcode together, two pairs, or one row |
| Chart comparison | Title, first chart, second chart, legend, source | Stack, paired notes, paired charts with paired notes, or caption beside charts |

Each family has three settings. The reference uses the dimensions in the fixture. The long-label setting increases one minimum only (day 96→224, city 128→272 or legend 104→280 px). The large-type setting multiplies all region widths and heights by 1.6. Each is swept across 65 pane widths, 256–1,280 px in steps of 16. The viewport either follows the pane or stays at 1,280 px throughout. This gives **1,170 frames per method**, with no random sampling, participants, product fonts, design tokens or product-specific measurements.

All template methods receive the same catalogue per family. Viewport and container rules are calibrated from the reference brief, giving each the best feasible height in that reference catalogue before the content changes. Per-brief rules refresh the bounds and height order for each setting. Finite search tests every permitted template at each width, retains the non-dominated set and selects least height, then closest measure and least drift. Stack is a stability control. Intrinsic wrap takes as many consecutive regions as fit and shares remaining width equally among each row’s members.

## Results and trade-offs

A failure means a region’s minimum exceeds its allocated slot. It is avoidable if stacking would fit every region. All methods encounter 24 frames in which even the widest possible slot is too small. Height comparisons use only the **749 identical frames where every method satisfies all requirements**. A change counts when the grouping of regions into rows changes between adjacent, feasible widths. The denominator for that measure varies by method.

| Method | All requirements met / 1,170 | Avoidable failures | Greatest width deficit (px) | Mean height on common frames (px) | Changes / feasible adjacent pairs |
| --- | --- | --- | --- | --- | --- |
| Stack | 1,146 | 0 | 76.8 | 267.5 | 0 / 1,128 |
| Viewport rules | 749 | 397 | 258.1 | 123.2 | 5 / 726 |
| Container rules | 814 | 332 | 162.0 | 123.2 | 10 / 786 |
| Intrinsic wrap | 1,146 | 0 | 76.8 | 99.7 | 66 / 1,128 |
| Per-brief rules | 1,146 | 0 | 76.8 | 123.2 | 36 / 1,128 |
| Finite search | 1,146 | 0 | 76.8 | 123.2 | 36 / 1,128 |

**Wrapping used the least height.** It averaged 99.7 px against 123.2 px for the searched templates. It could also produce row groupings that the catalogue did not allow. In the 201 chart frames feasible for every method, wrapping kept both charts on one row 174 times. The searched templates did so 186 times. At 592 px with reference content, wrapping the chart comparison separates the two plots and takes 308 px of height. The paired-chart template keeps them together in 280 px. Even the ordering by height can reverse for an individual brief. They do not measure whether people compare the charts more accurately.

**Knowing the local width helped, but the content could still outgrow its slot.** Switching the fixed rules from viewport to container removed 65 avoidable failures, from 397 to 332. With fresh measurements, intrinsic wrap, per-brief rules and finite search all matched the stack on feasibility. For fixed region heights the height of each template is constant. Sorting the templates once by height and testing their width bounds can therefore recover the minimum feasible height. Equality with finite search here is expected from the model.

**Continuity has a cost.** At a fixed pane width we also changed from reference content to each of the other settings. Of 780 such pairs per method, 756 were feasible at both ends for stack, intrinsic wrap, per-brief rules and search. Stack changed row grouping zero times, wrap 346 times, and both adaptive template methods 332 times. For each pair we measured the largest movement of any leading edge, divided by pane width. Its mean was 0%, 34.7% and 27.6% respectively. The frozen rules kept their grouping throughout the pairs they could satisfy, covering 408 pairs for viewport rules and 424 for container rules.

**Configuration and computation.** Intrinsic flow needs a gap and a basis per region. The three catalogues contain 2, 4 and 4 templates with 4, 16 and 20 span entries respectively. Frozen policies need bounds for ten templates, per-brief policies derive thirty bounds across the nine briefs, and finite search evaluates 3,900 template placements per sweep of the corpus. On one Apple M4 Max with Node 22.22.2, eleven warmed runs gave median implementation times of about 0.6 µs per frame for wrapping, 3 µs for per-brief rules and 11 µs for finite search. These are JavaScript model timings including the audit path, not measurements of browser layout or paint.

## When should every row be full?

A catalogue of controls raises a different question from the paired charts. Can the author require equal numbers of tiles in every row and leave the breakpoints to the available space? CSS Grid’s `auto-fit` already fits equal columns to a container. Once a track contains an item in an earlier row, an empty cell in the last row leaves that track in place. [CSS Grid, repeat-to-fill](https://www.w3.org/TR/css-grid-2/#auto-repeat)

**Prediction.** For *n* equal-width items, minimum tile width *m* and gap *g*, *k* columns fit from *k × m + (k − 1) × g*. Every row is full exactly when *k* divides *n*. Choosing the largest fitting divisor therefore minimizes the row count among layouts that satisfy both requirements. This assumes a known collection size and a common width floor. Below that floor even a single column cannot guarantee the minimum.

**Browser comparison.** We rendered collections of 2 through 12 tiles, each 48 px high with a 128 px width floor and a 16 px gap. For each collection we tested the exact width for every capacity from one column to the full collection. We compared three arrangements with identical items, source order and CSS Grid rendering. Across these 77 frames, native `auto-fit` left an incomplete row in 43. The divisor rule left none and needed more rows in 26 frames. At 416 px, four tiles went from **3 + 1** to **2 + 2** at the same height. With eleven tiles and room for ten, the rule produced eleven rows against two for `auto-fit`. A third policy kept the smallest possible number of rows and distributed items across them as evenly as possible. It matched the height of `auto-fit` in all 77 frames, with row populations differing by at most one. For eleven items at ten-column capacity it produced **6 + 5**. The cells of a shorter row may have different widths to fill the available space. This comparison measures row count and occupancy at constant height. It leaves typography, content-dependent row heights and aesthetic preference open.

## What transfers

**Derived result.** A stable group of two items with known unbroken widths has an exact side-by-side threshold. A finite template with fixed block envelopes likewise has an exact width bound. This conclusion follows from the geometry.

**Observed result.** Content-driven wrapping was shorter on the common sample. A constrained catalogue kept the charts aligned more often. Fresh rules and finite search achieved the same feasible coverage and mean height. None of these observations justifies a universal choice of layout strategy.

**Limits.** The experiment samples three constructed briefs in horizontal, left-to-right flow. It models growth in content demand, not actual translations or font metrics. Height as a function of wrapping, vertical writing, nested constraints, intentional overlap and pagination would change the problem. Reading speed, aesthetic preference and the usefulness of alignment to a viewer remain open questions.
