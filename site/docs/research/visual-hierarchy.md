---
title: Visual Hierarchy
description: What remains of an interface hierarchy when the same notice is moved, sampled or rendered at a different scale?
stylesheet: visual-hierarchy-lab
---

# Visual Hierarchy

The 14:00 listening session has moved upstairs. The notice has three
things to keep together: the session, the changed room and the action
that opens the directions. Move the change note down. The frame and
the overall amount of space stay the same, while the note's nearest
neighbour changes.

<!-- elea-hierarchy:gaps -->

How much of a hierarchy can be specified by geometry and colour? This
study starts with an exact counterexample to area as a summary of a
composition, derives a limit of local contrast and applies both
calculations to a working notice. The [atlas](visual-hierarchy/atlas.md)
shows the four constructions. The
[laboratory](visual-hierarchy/laboratory.md) lets two versions of the
notice be built and operated side by side.

## Keep the area and move the relationship

Draw a 180 × 120 frame. The session heading is a 120 × 15 rectangle
starting at y = 16. The action is 108 × 18 and starts at y = 94. An
18-unit-high change note can sit at y = 36 or y = 72. Its width is
120 in both settings and all three boxes share their left edge.

Let y be the top of the note. For y between 31 and 76 the two gaps
are y − 31 and 76 − y. They are equal at y = 53.5. At y = 36 the
gaps are 5 and 40. At y = 72 they are 41 and 4. In either setting,
the three boxes cover exactly 5,904 of 21,600 square units, or
27.3% of the field. Thus the same density can carry different spacing
relationships. The complement of the clipped box union gives the
amount and distribution of unoccupied space. It also avoids counting
overlapping boxes twice.

That calculation specifies a cue and gives the designer a boundary
to watch. Wertheimer illustrated cases where closely spaced marks
group and cases where another organisation prevails. Palmer's
common-region demonstrations put enclosure in competition with
proximity and similarity. In a separate menu search study, Brumby
and Zhuang found that boxing randomly organised items increased mean
correct search time from 3.95 to 4.51 seconds. The words stayed in place.
Those experiments give reasons to check what a group means before
tightening a gutter or enclosing it.
[Wertheimer, 1923](https://psychclassics.yorku.ca/Wertheimer/Forms/forms.htm) ·
[Palmer, 1992](https://doi.org/10.1016/0010-0285(92)90014-S) ·
[Brumby and Zhuang, 2015](https://discovery.ucl.ac.uk/id/eprint/1499240/1/DuncanBrumby_Visual%20Grouping_paper359final.pdf)

## Two properties of the same swatches

The atlas places opaque sRGB red `#ff0000` beside green `#009400`.
Their WCAG luminance ratio is **1.003:1**. The Euclidean distance
between their Oklab coordinates is **0.384 ΔEOK**. A large change in
hue can sit across a boundary with almost no luminance difference.
Calculate both properties separately. For text on a gradient or
translucent surface, specify the effective composited background
before applying a contrast check.
[WCAG 2.2 contrast](https://www.w3.org/TR/2024/REC-WCAG22-20241212/#contrast-minimum) ·
[CSS Color 4 ΔEOK](https://www.w3.org/TR/css-color-4/#color-difference-OK)

## What changes when the surround grows

Itti, Koch and Niebur combined intensity, colour and orientation
over several scales. The construction here uses one narrower
operation. Sample the colour of the topmost declared box at each
cell centre. Measure the Oklab distance to the mean of the
neighbouring centres in a square. Exclude the centre and clip the
window at the frame. A summed-area table per channel makes each
neighbourhood sum a four-corner calculation.
[Itti, Koch and Niebur, 1998](https://doi.org/10.1109/34.730558)

For a centre of colour P, with a fraction f of neighbours also P
and the rest colour B, the mean is fP + (1 − f)B. Its distance from
P is (1 − f) times the distance between P and B. In the atlas's
3 × 3 square, all eight neighbours at radius one are P. At radius
three, 40 of the 48 neighbours are B. The centre reading grows from
zero to 5/6 of the swatch distance while its centre colour and
position stay fixed.

The radius hardly matters inside an unbounded uniform fill. It
matters at an edge and inside a finite field once the window reaches
its boundary. This operation omits strokes, textures and orientation.
Wolfe's Guided Search also considers the target, previous searches
and scene semantics. Leiva and colleagues tested saliency models
against gaze data for 193 mobile interfaces. Attention in their
dataset favoured position, text and images, and classic saliency
models fitted weakly. A computed contrast field is a description
of this specimen. The published gaze and search findings apply to
their respective tasks.
[Wolfe, 2021](https://doi.org/10.3758/s13423-020-01859-9) ·
[Leiva et al., 2020](https://arxiv.org/abs/2101.09176)

## Check the scale before comparing the roles

Keep the shape of the notice fixed. Subtract the field label's
mean local contrast from the title's mean. A positive value means
the title's model region has the higher mean at that radius.
A box containing no sample centre has no mean.

| Setting | At radius 1 | At radius 3 | First positive sample |
| --- | ---: | ---: | ---: |
| Ledger | −0.286 | −0.212 | Radius 6 |
| Folio | −0.210 | +0.181 | Radius 3 |

The sweep uses 32 × 24 cells. At radius two, the outer centres
reach 30 model units from the measured centre on each axis. A
48 × 36 grid reaches the same distance at radius three. The folio
gives **−0.004** on the first grid and **+0.003** on the finer grid.
At a 60-unit reach both grids give a positive gap, **+0.288** and
**+0.265**. The sign near zero is sensitive to the sampling
lattice. The specimen and palette were held fixed. This is a
limit of the calculation that a single heat map cannot show.

Other computational design methods answer different questions.
Wattenberg and Fisher extract multiresolution groupings from grayscale
graphics. O'Donovan and colleagues use alignment, whitespace and
importance features to lay out single-page designs. Microsoft Research
optimises the placement of typography over images under constraints.
Google Research's visual grounding work checks whether a model can
identify an interface element described in language. Here the designer
declares the roles and we test which conclusions survive a change in
the construction.
[IBM Research](https://research.ibm.com/publications/a-model-of-multi-scale-perceptual-organization-in-information-graphics) ·
[O'Donovan, Agarwala and Hertzmann](https://www.dgp.toronto.edu/~donovan/layout/) ·
[Microsoft Research](https://www.microsoft.com/en-us/research/publication/automatic-generation-of-visual-textual-presentation-layout/) ·
[Google Research](https://research.google/pubs/visual-grounding-for-user-interfaces/)

## From the drawing to the notice

The specimen returns to the listening programme used in the
[composition study](composition-of-interfaces.md). The working view
keeps the session, the earlier room and the replacement in source
order. It opens the upstairs directions with the same ELEA Dialog
in both settings. The margins, typography and field placement are
artistic decisions. The guide lines and the exact gaps belong to
the calculation. The laboratory reads the live button's bounding
rectangle in CSS pixels and shows it alongside the model dimensions.
In Chromium at a 1,440-pixel viewport, the default ledger button
measured 109 × 38 CSS pixels and the compact folio button 92 × 30.
The drawn heights were 32 and 22 model units. The browser measurement
includes the button's typography, padding and density.
Check spacing and the exceptions in WCAG 2.5.8 when assessing
an actual interface. A nominal size alone gives only a dimension check.
[WCAG 2.2 Target Size (Minimum)](https://www.w3.org/TR/2024/REC-WCAG22-20241212/#target-size-minimum)

IBM's shared grid, Fluent's type ramp and Apple's Dynamic Type
guidance show how a system can keep a named role while its setting
changes. Pentagram's work on *Hudson Transparencies* uses an archive
as the source of the show's graphic language. The two notice editions
use a quiet field, a room plan and a limited type scale.
[IBM Design Language](https://www.ibm.com/design/language/2x-grid/) ·
[Microsoft Fluent](https://fluent2.microsoft.design/typography) ·
[Apple HIG](https://developer.apple.com/design/human-interface-guidelines/typography) ·
[Pentagram](https://www.pentagram.com/work/the-hudson-transparencies-exhibition)

## Rules for a design system

1. **Keep the reference and the changed fact connected.** Verify
   their label, reading order and focus in the working interface at
   the narrow width. Measure both gaps if a shared visual group
   matters to the design.
2. **State the frame and the backgrounds.** Report negative space
   by region as well as total area. Keep relative luminance and
   chromatic distance in separate columns.
3. **Check a claim against another scale.** Keep the specimen fixed
   and repeat the contrast calculation with a second radius and
   lattice. Record a conclusion as scale-sensitive when the sign
   changes.
4. **Read the action where it runs.** Compare the real target in
   each supported density and viewport. Preserve its name and
   outcome when the artwork or motion setting changes.

The plates supply geometric measurements and model sensitivities.
A stronger cue in the drawing might help find the revised room.
This study has no evidence about the effect on that task.

## Variant delivery

The laboratory declares `ledger` and `folio` with `defineExperiment`
from `@alien6-studio/elea-ui/experiments`. An application can pair the
same definition with Code Signal or implement the resolver contract
for its own provider. The Code Signal server adapter sends the stable
subject ID to
`GET /sdk/v1.2/experiments/{key}/variant?userId=…` and accepts the
returned arm key. Signal owns allocation. ELEA carries the experiment
key, revision, arm and origin into `ExperimentProvider`. The first client
render uses the server snapshot. The public lab starts with the ledger
fallback and uses synthetic settings and local controls.

The multivariate flag SDK and the experiments route are separate
contracts. The reviewed beta route also resolves draft and paused
experiments. An active host integration must choose the experiment
and preserve its revision and weights for the intended comparison.
The framework exposes the experiment context of an assigned variant
to label an Observe event under a host grant.
The API key and subject stay out of the browser snapshot, and this
adapter issues assignment requests only. Durable attribution would
need a stable assignment identifier, revision and exposure
deduplication declared by Code Signal.
[Code Signal](https://code-signal.app/en/features/feature-flags/) ·
[Design experiments API](https://github.com/Alien6-Studio/elea/tree/main/packages/ui#design-experiments)

## Reproduce the constructions

Run `npm --prefix site/playground run test:hierarchy` after the site
build. The reference fixtures check the equal-area fields, the
square's two surrounds, the scale sweep and the change in lattice.
The browser checks operate the two notices and exercise both
keyboard focus and reduced motion.

With a built Code Signal checkout available, set
`ELEA_CODE_SIGNAL_CHECKOUT=/path/to/signal-platform` for the same
command. The optional test calls that checkout's controller and
assignment service with an in-memory repository and synthetic
subjects. The hydration fixture renders the same snapshot on both
sides of the boundary. All data added for this study describe
constructed scenes, assigned fixtures or automated browser runs.
