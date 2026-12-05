# Changelog

## Unreleased

- Composition on a tilted axis: `data-elea-axis` sets one angle for a composition, `data-elea-tilt` rotates bars against it and `data-elea-cut` cuts bands along the same diagonal using container units. `data-elea-crop="arch"` rounds a plate into an arch and `data-elea-bleed` sizes a figure from its frame and lets the frame crop it. The tokens fields add `paperAge` for an aged paper surface. [Visual utilities](https://elea.alien6.com/visual-utilities/#compose-on-a-tilted-axis)

- Serial, silkscreen-style work: the photographic engine gains `posterize` (flat inks by tone), `halftone` (hard dots driven by tone, with angle and pitch) and `registration` (a key held while the colour layer slides). Print screens take an `angle` and an exact halftone `coverage`. The tokens fields add `flatField` for two or three flat blocks and `series` for N variants whose neighbours never share a ground and whose registration offsets differ. The editorial UI adds a variant grid, `[data-elea-series]`, with `copyStyle` and `toggleCopy` in `@alien6-studio/elea-ui/editorial/series`. [Photographic API](https://elea.alien6.com/photographic-api/)

- The editorial API exposes the light projection, filament weave and ink functions, plus range, toggle and step bindings for reader input. The design kit includes the clean source images and photographic API. Numeric table cells keep each figure together in narrow containers.

- Compose with Aperture, Impressions and Resonance through the public editorial UI API. Six semantic sections share fluid display type, a self-hosted serif, framed media and reduced-motion-aware cues. The Research study uses the same API for its four-second phase film. [Editorial API](https://elea.alien6.com/visual-utilities/#compose-with-a-studio-edition)

- The default field border, secondary help text and disc button keyboard focus meet their contrast thresholds on the default, subtle and muted surfaces in both appearances. The design kit includes the Dialog, Select and Table examples used for interactive previews.

- Table headings and long cell values wrap to their container by default. Documentation tables follow the reading column. On narrow screens, multi-column records show each value with its column heading.

- A semantic region can carry a stack of decorative layers with `data-elea-composition` and `data-elea-layers` in the UI layout stylesheet. The editorial example combines a lit paper surface, a treated photograph and a switchable vector overprint. [Creative foundations](https://elea.alien6.com/visual-utilities/#compose-an-editorial-spread)

- An opt-in `DataTable.responsive` layout folds columns by priority into row details and turns rows into labelled cards below a container breakpoint. Sorts, checklists, selection and custom cells are available at narrow widths.
- `DataTable` accepts column widths and `tableMinWidth`, and holds automatic widths while a heading checklist is open. Use `showSortIndicators` on either table component, `statusVisibility="sr-only"` for the live count and `labels.footerSummary` for a total without pagination. Heading checklists preserve option casing and spacing. Style the full heading band with `.elea-table > table > thead > tr > *`.

- Compose data graphics and parametric constructions in the optional `@alien6-studio/elea-graphics` package. The Graphics Atlas and Studio use the same recipes as the SVG export and the React `GraphicFigure` component.

- Render interactive business records with typed React charts, optional R06 fills, localised keyboard controls, host-controlled selection and series visibility. [Graphics API](https://elea.alien6.com/graphics-api/)

- Chart circular distributions with PieChart, DonutChart and equal-angle PolarAreaChart. Compare multiple profiles with RadarChart on a shared zero-based scale.

## 0.1.9 - 2026-12-04

Upgrade the ELEA packages used by your application together.

- Build chromatic fields with 36 named compositions, independent gradient and pattern controls, and optional material finishes. The Light Atlas and Materials & Light Studio expose these settings in working examples. [Gradients API](https://elea.alien6.com/gradients/)
- Apply 15 photographic treatments with adjustable intensity, masks and saved recipes. A page can set a photographic direction and each image can override it. The original photograph stays available. [Photographic API](https://elea.alien6.com/photographic-api/)

- A `DataTable` column can offer a checklist through `columnFilter`. The funnel shows the selected count. Use `facts` for several independently sortable and filterable values in one heading. Hosts can control the selection with `columnFilters` and `onColumnFiltersChange`, including with `serverSide`. Composed tables can place `TableColumnFilter` in the `actions` slot of `TableHeaderCell`.
- Set `listWidth="trigger"` on `Select` to wrap long options at the field width. Since 0.1.8 the list floats in a fixed position, so a host rule of `width: 100%` on the floating list refers to its viewport-sized containing block. Replace that override with the prop. The default `"content"` lets the list grow to fit its options.
- A multiple `Select` accepts `selectAll`. Its first row toggles all enabled options, including across groups. English and French labels ship in `LabelsProvider`.
- `Combobox` and `MultiSelect` match text regardless of case and accents. Creating a tag uses the same comparison and preserves the spelling entered.
- `NumberInput` edits a controlled `number | null` with a visible unit, locale-aware decimals and optional inclusive bounds. With `unit="%"`, 12.5 means 12.5 percent.

## 0.1.8 - 2026-12-03

In host applications, a long navigation trail could push a page heading below the fold, and a scrolling table could hide an option in its last row. In a tag field, moving straight to Save could drop the final entry.

- `Breadcrumb` can show the parent and current page up to 32rem with `collapse="auto"`. The disclosure reveals the full trail. `currentLines` limits the visible lines of the current label at that width. Entries support decorative icons and icon-only labels, separators follow their entries across line breaks, and the English and French label sets supply both navigation labels.
- `Select` opens above clipping containers by default. In a scrolling table or dialog the list stays anchored, fits to the window and wraps long option labels.
- A creatable `MultiSelect` with `commitOnBlur` commits the pending tag when focus leaves the field, using the same trimming, duplicate and limit rules as explicit creation. Escape discards the draft. Use `presentation="tags"` for free entry without suggestions.
- A `Navbar` submenu link accepts a pointer click in WebKit when the navigation sits inside a focusable ancestor.

A site can enable container-responsive ELEA grids with `data-elea-layout="spatial"`, including existing column spans, and restore classic placement on any subtree. Frames support inherited content and full-width settings. [Layout API](https://elea.alien6.com/spatial-engine/#set-the-layout-once-for-a-site)

The composition study asks which regions should stay together as a container narrows. Across three synthetic cases, ordinary wrapping used the least height on average. At 592 px it put two comparison charts on separate rows. Keeping the charts together saved 28 px in that case. The spatial engine compiles permitted groupings to native CSS. The same API can infer responsive arrangements directly from region minima. It sizes the component samples on the home page and the drawing and inspector in the Laboratory. [Study](https://elea.alien6.com/research/computational-architecture/) · [Engine API and example](https://elea.alien6.com/spatial-engine/)

## 0.1.7 - 2026-12-01

Upgrade the ELEA packages your application uses together. Review screens that render imported rich HTML so you can check list and code spacing and the scrolling treatment of unclassed tables.

- `ContentView` preserves whitespace in imported HTML lists and code blocks. Unclassed top-level tables in HTML and raw blocks use the viewer's table styles and scroll on narrow screens.
- The UI package adds `Banner` for announcements with optional media, actions and dismissal. `CodeBlock` renders literal, scrollable source and can copy it with host-provided labels.
- Every component guide includes a loading example. The gallery previews all of them and checks that the code examples can be copied.
- The UI package adds `/experiments` for typed design variants, stable server-to-client assignments and optional Observe context. Create the `/experiments/code-signal` resolver on the server and pass its assignment snapshot to `ExperimentProvider` for rendering and hydration. Other providers can use the same resolver contract.
- The [Visual Hierarchy study](https://elea.alien6.com/research/visual-hierarchy/), atlas and laboratory compare type scale, alignment, occupied space and local contrast on synthetic compositions. The laboratory uses the UI package's experiment API.
- The [Motion and time laboratory](https://elea.alien6.com/research/motion-and-time/laboratory/) can record the reorder and save examples with Observe Motion in a bounded in-memory log.

## 0.1.6 - 2026-11-30

The additions are opt-in. Two defaults change: the spring easing and the accordion durations. Upgrade the packages your application uses together.

- `DataTable` is a new optional entry of the UI package: search, filters, column visibility, pagination, server-side data and CSV export over the standalone `Table` sheets.
- `LinkProvider` sets the router link of `Button`, the menus, the navigation and `Pagination` once. `LabelsProvider` supplies the `en` and `fr` label sets to the components that carry text.
- `Select` accepts option groups and `presentation="filter"`, a quiet trigger that reads its label and what is chosen. `TimeField` edits the hour and minute on the clock of the locale, with `joinDateTime` and `splitDateTime` to hold a date and a time as one value.
- `Calendar` accepts `markers`, a dot per day whose label extends the accessible name of the day. `TableRow` accepts `expanded` and `detail`, with a `TableRowToggle` that states and controls the detail.
- `Stepper` accepts `connector="dashed"`. `Pagination` accepts `previousName` and `nextName`. Accordion items accept `actions`.
- The UI package adds the `/motion` entry: the kinematics of a movement without React, from a cubic-bezier or a spring to its velocity, acceleration, overshoot and settling time, and `toLinear` to draw it as a CSS `linear()` curve. The research study [Motion and time](https://elea.alien6.com/research/motion-and-time/) states the method and its limits.
- Observe adds a motion contract apart from the interaction events, through `@alien6-studio/observe/motion` and `@alien6-studio/observe/motion/browser`: the start, completion, interruption and cancellation of CSS transitions and animations, off unless registered. The UI package adds `eleaObserveContext`, and the browser collector takes an element argument. The Observe time stays on one axis across the pages of a tab.
- The `motion.easing.spring` token is `cubic-bezier(0.34, 1.2, 0.64, 1)`, where it was `cubic-bezier(0.34, 1.56, 0.64, 1)`: the overshoot falls from 9.8% to 1.2% and the start from 4.6 to 3.5 times the mean speed. It applies where `data-elea-motion="on"` is set. Override `--elea-motion-easing-spring` to keep the previous curve.
- The accordion panel opens over the `open` motion intent and closes over the `close` intent, 250 ms and 150 ms by default, where both directions took 250 ms.
- The editor sanitizes rich text before removing restricted marks or clipping a paste to the character limit. The link preview opens a browser-validated HTTP or HTTPS address.
- `markdownToBlocks` accepts `softLineBreaks`: a line end inside a paragraph or a quote reads as a space, as in CommonMark, and two trailing spaces or a backslash still break the line. Without the option a line end stays a line break.
- The component guides add a collapsible index, horizontal and vertical card examples, and separate French date and paginated region-filter examples. The Motion and time laboratory compares instant updates and transitions for opening details, reordering a list and confirming a save.

## 0.1.5 - 2026-11-28

The additions are opt-in and existing screens need no change. Upgrade the packages your application uses together.

- `@alien6-studio/observe` is a new package for registered, semantic interface events: activation, focus, exposure, state transition and task outcome. It has no dependency, does not require ELEA and works with native HTML. The host declares a catalog and grants collection; records stay in a bounded memory buffer and nothing is sent. It shares the version of the ELEA packages. See [Alien6 Observe](packages/observe).
- The UI package adds the optional `css/layout.css` sheet: `elea-frame` for the outer edges of a page and `elea-grid` for its columns, four that become eight from 48rem (`md`) and twelve from 72rem (`lg`). `elea-col-N`, `elea-col-md-N` and `elea-col-lg-N` state the columns a block spans, `elea-start-N` and its `md` and `lg` forms the line it starts on, and `--elea-layout-*` properties on `:root` hold the width, margin and gutter. `css/layout-bare.css` is the same sheet with class names that drop the prefix, such as `grid` and `col-md-4`. See [Page layout](packages/ui#page-layout).
- The UI package adds the `/measurement` entry with `MeasurementPlot`, `MeasurementMap`, `MeasurementLog` and `MeasurementRecord`, which draw intervals, values and records the host supplies. See [Measurement displays](packages/ui#measurement-displays).
- The editor keeps all four mode controls inside the menu on narrow screens.

## 0.1.4 - 2026-11-27

These changes correct default rendering. Compare screens that use segmented tabs, cards, the classic editor or `buttonRadiusScale: "profile"` before upgrading.

- Segmented tabs share the centres of their list’s corners: a tab’s radius is the list’s radius minus the 0.25rem inset, where it was the same radius. A host `--elea-control-radius` still applies to both.
- A card pads its content clear of its corners. The padding grows to the corner length in themes whose surface corners are longer than the padding, such as Ponctuation and Lisière at the default padding and round themes at `padding="sm"`.
- The document toolbar and the classic editor frame limit their corners to the toolbar padding, 0.5rem, in themes with longer corners. A host `--elea-control-radius` still applies to the classic editor.
- With `buttonRadiusScale: "profile"`, a silhouette below 0.25rem, such as Hors champ, keeps the uniform `sm`, `md` and `lg` radii: its profile steps were less than a pixel apart.
- `brandTokens` emits two derived shape tokens for the stylesheets, `--elea-_shape-control-nested` and `--elea-_shape-surface-clearance`. They are private and may change.
- `ContentEditor` `blockTypes` now governs the toolbar, the block-type switcher, the slash menu, typing shortcuts and pasting as well as the add menus, and the new `marks` prop does the same for bold, italic, underline and links. A host that already passes `blockTypes` should check stored documents: a disallowed block that carries text is shown as paragraphs, one without text is left out and passed to `onBlocksLeftOut`, and `onBlocksChange` receives the accepted form with the first edit.
- With the caret in a link, the link control opens the link field with its address, to change it, remove the link or open it. It used to remove the link.
- The fixed toolbar stays usable while no field has focus: a format returns to the last edited field, or to the end of the document, and then applies. Disabled undo and redo say why in their tooltip.
- A `Menu` item with `href` is a link, rendered by the host router through `render` as with `Button`. `header` on `Menu` and `MenuContent` shows content above the items and describes the menu. `MenuItemProps` and `MenuItemData` become unions of an action and a link.
- `Dialog` adds the `xl` and `full` sizes, and `scroll="body"` keeps the header and the actions in place while the body scrolls.
- `Stepper` adds `indicator="solid"` for filled markers, `connector="dotted"` for the line towards steps not yet completed, and `badgeTone` on a step.
- `ContentComparison` in the viewer shows two versions of a document as one: words and blocks that came are `<ins>`, those that went are `<del>`, and rich text keeps its formatting. `compareBlocks` and `compareHtml` in the content package give the same result as data. `ins` joins the tags of `RICH_HTML_POLICY`; a host sanitizer used with the viewer's `/core` entry must allow it for comparisons.
- `SaveStatus` in the UI package shows where an automatic save stands (`saving`, `saved`, `error`) in a polite status region, with an optional retry button after a failure.
- The viewer stylesheet styles its table block as `table.elea-table`. Loaded beside the UI package, it no longer changes the cell padding and borders of `Table`.
- `Alert` reads `--elea-alert-<tone>-surface`, `--elea-alert-<tone>-border` and `--elea-alert-<tone>-text` for each tone.

## 0.1.3 - 2026-11-26

- Add `Hero`, `Navbar` and `Sidebar` to the UI package, with photographic covers, nested links, disclosure-only groups and host router adapters. Navbar submenus open as vertical lists or optional full-width columns.
- Add `SearchField` for live filtering and native search forms, with an optional localized clear button, and `SearchAutocomplete` for inline destination suggestions.
- Add `ResponsiveImage` for responsive sources and art direction, usable directly or through Hero and CardImage.

- Set `data-elea-density` on a region to coordinate controls, field spacing, menus and table rows. The optional `@alien6-studio/elea-tokens/typography.css` stylesheet adds seven interface type roles.
- Stepper, StepperPanel and StepperSkeleton forward native root attributes and refs. With motion on, Dialog and Sheet animate their exit. Focus and page scroll return immediately, and reopening interrupts the exit. Six motion intentions can be tuned independently.
- Popovers reposition when their content grows. This keeps the last week of an opened DateField in view on small screens. MultiSelect skips the popup scroll container during Tab navigation.
- The optional tokens `/qualification` entry reports resolved foreground/background contrast by role, state and appearance and compares two reports.
- The tokens package adds standalone light and dark DTCG 2025.10 documents under `dtcg/2025.10/`. The [Style Dictionary example](docs/examples/dtcg/qualify.test.mjs) builds CSS from both and checks alias resolution.
- The classic editor draws its focus ring around the complete frame. Set `--elea-color-focus` and `--elea-color-selection` to brand focus and text selection. Use `width="full"` and `--elea-editor-canvas-height` to fit a form field.
- `ContentEditor` accepts a plain-text `maxLength` and shows a character counter. Use `htmlToBlocks` when opening an HTML field and `blocksToHtml` when saving it.

## 0.1.2 - 2026-11-26

- The UI package adds `SirenInput`, `SiretInput`, `IbanInput` and `CardNumberInput` with individually editable blocks, whole-value paste and compact form values. IBAN block sizes follow the country prefix and the card number field recognizes Visa, Mastercard and American Express. The `/formats` entry also provides the four presets for single-field entry with `Input`.
- `@alien6-studio/elea-ui/phone` adds `PhoneInput` with country search, national formatting and E.164 form submission. Applications using this entry install the optional `libphonenumber-js` peer.
- The UI package adds `MultiSelect` for searchable tags, `DateField` for localized date entry and calendar selection, and `Breadcrumb` for collapsible trails with router links.
- `Input` and `Textarea` accept an optional soft character counter. `Input` also accepts a digit mask for fixed-format identifiers.
- The UI package adds `Stepper` for sectioned forms and wizards. It supports free or linear navigation, keyboard controls and labelled badges. `StepperSkeleton` covers loading and `StepperPanel` provides previous, next and final actions.

Upgrade the ELEA packages your application uses together. Existing forms can adopt the new controls individually. In React Server Components, pass serializable props to `Input` and `Textarea` and define custom formatters or callbacks in a Client Component.

## 0.1.1 - 2026-11-26

- The content editor’s image block now accepts `imageCrop.formats` for an on-demand format picker and movable crop area. Set `imageCrop.outputSize` for exact export dimensions. English and French labels are included.
- The media cropper accepts named ratio and pixel-size presets. Provide corner labels for four resize handles and a rule-of-thirds guide. Save the recipe returned by `onConfirm` and pass it as `initialCrop` to reopen the original image. The editor exposes this through `imageCrop.resolveOriginal` and the upload callback.
- Button and IconButton accept a `tone` for solid, outline and ghost treatments, including a neutral solid. Existing colour variants remain available as shorthands. Button links accept a `render` callback for client-side routing and use an inactive anchor when disabled or loading.
- The package guides include Jest setup for Next.js applications consuming ELEA’s ES modules. The UI guide shows how to retain asymmetric corners at different button sizes.

Upgrade the ELEA packages your application uses together. The new button and cropper options are opt-in and existing image blocks need no migration.

## 0.1.0 - 2026-11-26

Initial public release of the six ELEA packages under one version.

- `@alien6-studio/elea-tokens` provides the design tokens, runtime CSS custom properties, Tailwind v4 theme, colour palettes, theme profiles with component shapes, and the optional `makeBrandTheme()` generator. A generated brand keeps uniform corners unless you opt in with `shape`; set `buttonRadiusScale: "profile"` to scale explicit Button radii from the profile.
- `@alien6-studio/elea-ui` provides the React primitives and layouts, including form controls, Combobox, Calendar, Carousel, colour picker, overlays and pagination.
- `@alien6-studio/elea-content` provides the EditorJS-compatible block model, registry, sanitization and text extraction.
- `@alien6-studio/elea-content-viewer` renders block documents on the server or the client.
- `@alien6-studio/elea-content-editor` provides the block editor. The host supplies uploads and attachment picking.
- `@alien6-studio/elea-media` provides the file drop zone, image cropper and crop geometry, with the interactive mask and format picker loaded on demand.
- Install the packages you use at the same version. React components support React 18 from 18.3.1 and React 19.

For applications moving from a development build, recheck the silhouettes produced by `createThemeProfile()`, especially Réserve’s asymmetric buttons. Omit `shape` when generating a brand to retain the previous corner treatment. The Combobox now exposes its highlighted option to assistive technology while browsing. Enter or a click commits the choice. The cropper’s move and resize controls expose the current position and dimensions as accessible descriptions.
