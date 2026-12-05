# Versions and changes

The packages share one version; install the ones you use at the same
version. This site follows development on `main`. For a shipped version, open
its release: it links the package guides, the examples and the upgrade notes
at that tag.

On `main`, preview the [responsive DataTable](/playground/#/ui/data-table/column-filters), the [Graphics API](graphics-api.md) and [Graphics Studio](research/graphics-and-visualisation/laboratory.md). These examples use APIs under development for 0.1.10.

| Version | What it adds | Check before upgrading |
| --- | --- | --- |
| [0.1.9](https://github.com/Alien6-Studio/elea/releases/tag/v0.1.9) | Filter table columns from their headings, choose a sort key for a compound cell, and enter a number with a unit. Apply independent gradients, patterns, materials and photographic treatments. [Gradients API](gradients.md) · [Photographic API](photographic-api.md) | Upgrade the ELEA packages together. Replace any width override on a floating Select list with `listWidth="trigger"` when the list should match its field. |
| [0.1.8](https://github.com/Alien6-Studio/elea/releases/tag/v0.1.8) | Breadcrumbs that fit their column, visible choices in scrolling tables and an option to keep a pending tag when saving a form. ELEA grids can inherit spatial layout and content or full-width frames. The engine derives region layouts on the home page and in the Laboratory. [Study](research/computational-architecture.md) · [Engine API](spatial-engine.md) | Select lists use viewport space by default. Spatial layout, width-based breadcrumb folding and tag creation on blur are opt-in. |
| [0.1.7](https://github.com/Alien6-Studio/elea/releases/tag/v0.1.7) | `Banner`, `CodeBlock`, loading examples in every component guide, and typed design experiments with a server-side Code Signal adapter. The [Visual Hierarchy study](research/visual-hierarchy.md) includes an interactive lab. `ContentView` preserves whitespace in imported HTML. | Upgrade the ELEA packages you use together. Check imported list and code spacing and unclassed tables on narrow screens. |
| [0.1.6](https://github.com/Alien6-Studio/elea/releases/tag/v0.1.6) | `DataTable`, `LinkProvider`, `LabelsProvider` and `TimeField`, option groups and a filter presentation for `Select`, `Calendar` markers, and the kinematics of a movement with an Observe motion contract, from the study [Motion and time](research/motion-and-time.md). | The spring easing overshoots by 1.2% instead of 9.8%, and the accordion opens in 250 ms and closes in 150 ms. |
| [0.1.5](https://github.com/Alien6-Studio/elea/releases/tag/v0.1.5) | [Observe](observe.md), a new package for registered interaction events kept in memory. A [page layout](https://github.com/Alien6-Studio/elea/tree/main/packages/ui#page-layout) grid and [measurement displays](https://github.com/Alien6-Studio/elea/tree/main/packages/ui#measurement-displays) in the UI package. | Nothing: the additions are opt-in. |
| [0.1.4](https://github.com/Alien6-Studio/elea/releases/tag/v0.1.4) | One rule for nested corners, from [Geometry of Interfaces](research/geometry-of-interfaces.md). `blockTypes` and `marks` restrict the editor for a [form field](/playground/#/ui/field). [Content comparison](/playground/#/ui/content-comparison) and [Save status](/playground/#/ui/save-status). New options on [Menu](/playground/#/ui/menu), [Dialog](/playground/#/ui/dialog), [Stepper](/playground/#/ui/stepper) and [Alert](/playground/#/ui/alert). | Default rendering changes: compare screens with segmented tabs, cards, the classic editor or `buttonRadiusScale: "profile"`. If you pass `blockTypes`, check stored documents. |
| [0.1.3](https://github.com/Alien6-Studio/elea/releases/tag/v0.1.3) | `Hero`, `Navbar`, `Sidebar`, `SearchField`, `SearchAutocomplete` and `ResponsiveImage`. Regional density, interface type roles, theme qualification and DTCG 2025.10 documents. | Nothing: the additions are opt-in. |
| [0.1.2](https://github.com/Alien6-Studio/elea/releases/tag/v0.1.2) | `Stepper`, `Breadcrumb`, `MultiSelect`, `DateField`, `PhoneInput` and segmented identifiers for SIREN, SIRET, IBAN and card numbers. | In React Server Components, pass serializable props to `Input` and `Textarea`. |
| [0.1.1](https://github.com/Alien6-Studio/elea/releases/tag/v0.1.1) | A `tone` and router links on buttons. Crop presets, a saved framing and named export formats in the cropper. | Nothing: the options are opt-in. |
| [0.1.0](https://github.com/Alien6-Studio/elea/releases/tag/v0.1.0) | The initial release of the six packages. | |

The [changelog](https://github.com/Alien6-Studio/elea/blob/main/CHANGELOG.md)
gives the detail of each entry.
