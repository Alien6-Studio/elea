---
name: elea-design-system
description: Design and review ELEA interfaces using its Research studies, semantic tokens, React components and responsive compositions. Use when integrating ELEA into a product or adapting a Studio composition.
---

# ELEA design system

Start in [Research](https://elea.alien6.com/research/). Each study examines a design decision. Its figures show the alternatives and its laboratory lets a designer vary the inputs. The package exports and working examples below identify what an application can reuse.

## Product interface

Use the semantic surface, text, border, accent and focus roles from ELEA. The base scales and the dark overrides live in [the token sources](packages/tokens/tokens). Read aliases in the context of the selected theme. The colours sampled from a Studio edition belong to that work. [Typography](packages/tokens/typography.css) defines the type roles. Preserve the difference between a display heading, running copy and a figure annotation at the width where each will be read.

Use the actual React controls for actions, fields, dialogs and data tables. The host chooses the stylesheets. The UI bundle includes tokens and component CSS. [Button variants](site/playground/src/examples/button/ButtonVariants.tsx) and [field validation](site/playground/src/examples/field/ValidatedField.tsx) show the props and behaviour in context. The component source, public exports and theme integration are in [ELEA UI](packages/ui).

## What transfers from Research

| Design decision | Working reference | Use in a product |
| --- | --- | --- |
| Which regions must stay together when the available width changes? | [Computational architecture](site/docs/research/computational-architecture.md) | Give regions semantic reading order and use the container rules from the [Spatial Engine](site/docs/spatial-engine.md). Check the width where the two regions first stop fitting together. |
| How can ink, light or a photograph change independently of the text? | [Between windows](site/docs/visual-utilities.md) | In the layout stylesheet, a region with `data-elea-composition` can contain a decorative `data-elea-layers` stack. Keep the title, meaningful image descriptions and actions in the HTML reading order. |
| How should a figure represent a missing observation? | [Graphics & Visualisation](site/docs/research/graphics-and-visualisation.md) | Use [Graphics](packages/graphics) with the actual series, units and missing values. Its React figure and SVG can be generated from the same specification. |
| How does a fragment establish continuity between sections? | [Impressions](site/docs/research/studio-editions/impressions.md) and its [full mobile proof](site/docs/assets/masterpieces/impressions-390.webp) | Follow the checklist from the portrait back to the cockpit photograph. For another story, choose a detail in the new source, establish its first appearance and give the reader a reason to recognise it later. |

## A brief to check adoption

Build a Research reading page about two tide gauges. Give their readings a unit, leave one observed gap in the figure, add an ELEA button that reveals the source values, and preserve the caption and keyboard access when the figure stacks on a phone. Compare the output with the component example and the research figure. A useful review can point to the source component, the visible gap and the actual narrow-width behaviour.

For a branded design extraction, use the [ELEA mark](site/docs/assets/elea-mark.svg), the token sources and one credited composition. When an importer strips SVG styles, render the original path with the theme colour from the SVG, including its light ink on dark surfaces. The [button sizes](site/playground/src/examples/button/ButtonSizes.tsx) use the supplied [example icons](site/playground/src/examples/icons.tsx). The [loading button](site/playground/src/examples/button/LoadingButton.tsx), [input sizes](site/playground/src/examples/field/InputSizes.tsx) and [tide figure](docs/examples/graphics/ScientificPublication.tsx) supply the other preview examples.

Use the commit and package versions in `SOURCE.json` for preview notes and source comments. Read the [changelog](CHANGELOG.md) for release dates and for the status of each feature. For example, the layout stylesheet shipped before its decorative layer selectors. A workspace version alone cannot date a feature.
