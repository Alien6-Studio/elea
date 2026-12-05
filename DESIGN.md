---
name: elea-design-system
description: Design and review ELEA interfaces using its Research studies, semantic tokens, React components and responsive compositions. Use when integrating ELEA into a product or adapting a Studio composition.
---

# ELEA design system

Start in [Research](https://elea.alien6.com/research/). Each study examines a design decision. Its figures show the alternatives and its laboratory lets a designer vary the inputs. The package exports and working examples below identify what an application can reuse.

## Product interface

Use the semantic surface, text, border, accent and focus roles from ELEA. The base scales and the dark overrides live in [the token sources](packages/tokens/tokens). Read aliases in the context of the selected theme. The colours sampled from a Studio edition belong to that work. [Typography](packages/tokens/typography.css) defines the type roles. Preserve the difference between a display heading, running copy and a figure annotation at the width where each will be read.

Use the actual React controls for actions, fields, dialogs and data tables. The host chooses the stylesheets. The UI bundle includes tokens and component CSS. [Button variants](site/playground/src/examples/button/ButtonVariants.tsx) and [field validation](site/playground/src/examples/field/ValidatedField.tsx) show the props and behaviour in context. The component source, public exports and theme integration are in [ELEA UI](packages/ui).

When importing the kit into a design tool, build interactive previews from these examples. Use the supplied component styles for field borders, help text and keyboard focus. Check them on the default, subtle and muted surfaces in both appearances.

| Component | Working preview | What to check in the design tool |
| --- | --- | --- |
| Dialog | [Publish an article](site/playground/src/examples/dialog/PublishArticle.tsx) | Open the dialog from its button, tab through the summary and notification controls, then press Escape. Focus returns to the opener. |
| Select | [Publication language](site/playground/src/examples/select/PublicationLanguage.tsx) | Open the labelled field with the keyboard. Select Español past the disabled Deutsch option. The selected value replaces the placeholder and clears the required-field error. |
| Table | [Weekly word count](site/playground/src/examples/table/WeeklyWords.tsx) | Keep the caption, row headings, selected article and numeric alignment. The footer totals the three counts to 4,205 words. Check the same table in a narrow container. |

## Compose an editorial site

Before selecting sections or colours, declare the operation in one sentence. Name the source material, what the reader changes, what remains fixed and what visible evidence will survive at rest. Make at least one original image specifically for the new subject. Never reuse an example plate, screenshot or frame as artwork in a new composition. Use the supplied sources to study crops and treatments and the proofs to compare decisions. Choose sections after two variants reveal where the operation reads most clearly.

Aperture turns one light through a fixed set of frames. Impressions lifts a registered ink layer off the underlying photograph. Resonance advances the separation of two strands through a phase cycle. The [editorial API](packages/ui/README.md#reader-controls-and-rendering) exposes the reader controls and drawing functions. Use the [photographic API](site/docs/photographic-api.md) to keep treatment separate from source. Study the untitled [chamber](site/docs/assets/masterpieces/chamber.webp), [portrait](site/docs/assets/photographs/portrait.png) and [flight deck](site/docs/assets/masterpieces/cockpit.webp) when comparing source and treatment. In `site/playground/scripts/masterpieces/phase-film.mjs`, vary `--frames`, `--threads` and `--winding`, and point `--poster` at a new file. The script emits a stream of PNG frames. Use the encoder command in the [Research study](site/docs/research/studio-editions.md).

Study the markup in the [six-section React example](site/playground/src/components/PhaseReading.tsx) and its [film and poster](site/docs/assets/masterpieces). Its `assets` prop points to the directory you serve those files from. Choose sections to match the material, including a full-height opening, chapter, gallery, case study, quotation and credits. Import the UI bundle, the token typography sheet and the editorial type sheet. Set `data-elea-type="masthead"` for a fluid title up to 240 px. Pair it with a short annotation. The supplied Source Serif 4 includes real italics.

1. Write down what the reader should notice at the opening and recognise at the close. Choose one dominant image or operation per screen. Leave enough unprinted space for its contour to read.
2. Work out the still composition first. Compare two crops of the same source. Keep a recognisable detail through the phone crop, and keep credits, captions and actions in semantic HTML.
3. Give motion a subject and an endpoint. Reveal an incision, register two photographic plates, or advance through a measured phase. Pin a short observation beside a changing plate only while they belong together. Keep the final reading meaningful with reduced motion.
4. Inspect the complete page at phone and desktop width, with keyboard focus and the film paused. Compare the work against the [Aperture](site/docs/assets/masterpieces/aperture-1440.webp), [Impressions](site/docs/assets/masterpieces/impressions-1440.webp) and [Resonance](site/docs/assets/masterpieces/resonance-1440.webp) proofs. A passing build verifies delivery. Ask the art director which composition to retain.

## What transfers from Research

| Design decision | Working reference | Use in a product |
| --- | --- | --- |
| Which regions must stay together when the available width changes? | [Computational architecture](site/docs/research/computational-architecture.md) | Give regions semantic reading order and use the container rules from the [Spatial Engine](site/docs/spatial-engine.md). Check the width where the two regions first stop fitting together. |
| How can ink, light or a photograph change independently of the text? | [Between windows](site/docs/visual-utilities.md) | In the layout stylesheet, a region with `data-elea-composition` can contain a decorative `data-elea-layers` stack. Keep the title, meaningful image descriptions and actions in the HTML reading order. |
| How should a figure represent a missing observation? | [Graphics & Visualisation](site/docs/research/graphics-and-visualisation.md) | Use [Graphics](packages/graphics) with the actual series, units and missing values. Its React figure and SVG can be generated from the same specification. |
| How does a fragment establish continuity between sections? | [Impressions](site/docs/research/studio-editions/impressions.md) and its [full mobile proof](site/docs/assets/masterpieces/impressions-390.webp) | Follow the checklist from the portrait back to the cockpit photograph. For another story, choose a detail in the new source, establish its first appearance and give the reader a reason to recognise it later. |

## A brief to check adoption

Build a Research reading page about two tide gauges. Give their readings a unit, leave one observed gap in the figure, add an ELEA button that reveals the source values, and preserve the caption and keyboard access when the figure stacks on a phone. Compare the output with the component example and the research figure. A useful review can point to the source component, the visible gap and the actual narrow-width behaviour.

For a branded design extraction, use the [ELEA mark](site/docs/assets/elea-mark.svg), the token sources and a newly made, credited composition. When an importer strips SVG styles, render the original path with the theme colour from the SVG, including its light ink on dark surfaces. The [button sizes](site/playground/src/examples/button/ButtonSizes.tsx) use the supplied [example icons](site/playground/src/examples/icons.tsx). The [loading button](site/playground/src/examples/button/LoadingButton.tsx), [input sizes](site/playground/src/examples/field/InputSizes.tsx) and [tide figure](docs/examples/graphics/ScientificPublication.tsx) supply the other preview examples.

Use the commit and package versions in `SOURCE.json` for preview notes and source comments. Read the [changelog](CHANGELOG.md) for release dates and for the status of each feature. For example, the layout stylesheet shipped before its decorative layer selectors. A workspace version alone cannot date a feature.
