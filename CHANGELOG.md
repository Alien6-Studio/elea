# Changelog

## Unreleased

- `@alien6-studio/elea-check` tells whether a site composes with ELEA or rebuilds it. `npx @alien6-studio/elea-check <directory | file | url>` reads every page and page sheet against the vocabulary of its ELEA version: unknown `data-elea-*` attributes, values, `elea-*` classes and `--elea-*` properties, inline styles that set more than custom properties, layout, type and depth declarations, literal colours and crowded page sheets. `--browser` opens each page in headless Chrome at 1440 and 390px and reports sideways scroll, broken images, text under 11px, copy under 4.5:1 on the pixels painted under its own text (with inks mixed in any colour space, outlined type read by its stroke, a tight leading read inside the line's own box, copy for screen readers only left out) and copy too close to its margins, measured by its lines (not by a child block stretched across a row), a tilted block laid flat, copy on an opaque card or cell held to that ground's inset, a note laid outside its block left to the ground around it; `--composition` adds the judgments of a composed page. [Check](https://elea.alien6.com/check/)
- `data-elea-wordmark` sets a mark on the line of its name: the `svg` or `img` it holds stands as tall as the letters, in their ink with `fill="currentColor"`, and the pair never breaks, in a navigation bar, a footer or anywhere on a composed page. [Visual utilities](https://elea.alien6.com/visual-utilities/#compose-a-page-without-page-css)
- Copy never sits tight on a composed page. On a `data-elea-page` the blocks a grid item stacks (a label, a title, its copy, its actions) stand `--elea-flow` apart, and an `.elea-button` without a size class takes the md padding and size, so its label never touches its edge. [Visual utilities](https://elea.alien6.com/visual-utilities/#compose-a-page-without-page-css)
- A block can stand on the axis of a symmetric page. `data-elea-align="center"` centres its lines, measured copy and actions on the middle of the page; `data-elea-align="end"` sets them against the end edge from 48rem, so the start half leans on the axis. [Visual utilities](https://elea.alien6.com/visual-utilities/)
- A stage can fill the cell its copy sets. `data-elea-stage="fill"` drops the ratio from 48rem and covers the height the row gives it, never under `--elea-stage-least`; on a phone it keeps its ratio. [Visual utilities](https://elea.alien6.com/visual-utilities/)
- A stage frames its own shot on a phone. Under 48rem it reads `--elea-stage-narrow` and `--elea-stage-focus-narrow` before the wide ratio and focus, so a wide vista can stand tall and keep its subject in the frame. [Visual utilities](https://elea.alien6.com/visual-utilities/)
- The opening picture can run to the top of the page and to its edges. `data-elea-over` lays the navigation bar over it from 48rem, clear, in `--elea-navbar-over-ink`, and gives it its own line on a phone; `data-elea-cover="bleed"` keeps the copy of a full-width cover one page margin from the sides when it follows the picture on a phone; a `data-elea-take` that bleeds keeps its caption inside the margin on the side its picture crosses. [Visual utilities](https://elea.alien6.com/visual-utilities/#compose-a-page-without-page-css)
- Blocks keep their copy off their edges by default. `--elea-inset` is the least distance from copy to the edge of a block painted with its own ground, and every block primitive takes it: `data-elea-cell` (now usable anywhere, with `="row"` for a strip of blocks side by side), the new `data-elea-mount="print"` (a picture and its caption on one paper with an even border), and the line of a `data-elea-marquee` (`--elea-marquee-padding`). On a `data-elea-page` the navigation bar and footer take the page margin. A `masthead` or `chapter-title` set tighter than its face keeps `--elea-edition-overhang` above and below, so its letters stay inside their box. [Visual utilities](https://elea.alien6.com/visual-utilities/#compose-a-page-without-page-css)
- A page can be composed without page CSS. `data-elea-page` resets a composed page at zero specificity (block margins, list markers in navigation, sideways scroll, focus) and `.elea-skip` is a skip link. On the column ruling, `elea-row-*` and `elea-rowspan-*` place a block on rows at 48rem and 72rem, and `elea-order-narrow-first` and `-last` reorder it on a phone. `data-elea-offset` steps a block over its neighbours, with narrow offsets only when stated, and `data-elea-mat` draws a mat of the band's ground around a picture. `data-elea-rule` draws a hairline at the start, the end or between children, and `data-elea-rows` sets facts as rows on one subgrid ruling. [Visual utilities](https://elea.alien6.com/visual-utilities/#compose-a-page-without-page-css)
- Every type role takes its size from `--elea-type-<role>`, the fluid `masthead` and `chapter-title` included, so a page sets a title size as a variable instead of declaring `font-size`. [Visual utilities](https://elea.alien6.com/visual-utilities/#compose-a-page-without-page-css)
- A button set as a link inside an edition keeps its own label colour. The edition's link rule (`color: inherit`) now leaves `.elea-button` out, where it gave a primary button the copy's ink on its fill. [Components](https://elea.alien6.com/components/#button)
- The `Footer`'s last row keeps the main row's distance (`--elea-space-8`) from the bottom of the page, where it ended 16px from the edge. [Components](https://elea.alien6.com/components/#footer)
- `data-elea-atmosphere="pool"` lights a band from a source its picture shows: an ellipse of `--elea-atmosphere-color` around `--elea-atmosphere-origin` dying off within `--elea-atmosphere-reach`, laid under the copy so it lights the ground without washing the type. The atmospheres are now documented. [Visual utilities](https://elea.alien6.com/visual-utilities/#light-a-band-from-its-source)
- `data-elea-cover` sets copy inside a stage, over the picture: each child after it shares the frame and sits where `--elea-cover-block` and `--elea-cover-inline` place it, inside `--elea-cover-inset` (a track of the frame, so a page reset of the copy's margins never pushes it against the edge), with no scrim, still while the camera moves the picture; under 48rem the copy follows the picture, which keeps its ratio. [Visual utilities](https://elea.alien6.com/visual-utilities/#set-copy-inside-a-frame)
- `ghosts` draws a spherical lens flare: the light above `threshold` returns as `count` hexagonal ghosts on the line from the source through the frame centre, as a spherical lens reflects it, where `flare` streaks it sideways like an anamorphic one. A frame with no light above the threshold is unchanged. [Photographic API](https://elea.alien6.com/photographic-api/)
- `split` grades a photograph in three luminance bands without making it monochrome: shadows, mids and highlights each take their own RGB gain, blended by luminance and applied in linear light, so black stays black and the colours of the source survive. Neutral shadows with green mids and gold highlights, for instance, are now one operation. [Photographic API](https://elea.alien6.com/photographic-api/)

- `data-elea-slices` cuts a frame into `--elea-slices` vertical strips (6, or `--elea-slices-narrow` 3 below 48rem) parted by `--elea-slices-gap` through which the ground shows, with whole outer edges
- `data-elea-light-shift` turns the light over a band from `--elea-light-from` to `--elea-light-to` while it crosses the viewport, a blended wash scaled by the motion factor that holds the first light under reduced motion. [Visual utilities](https://elea.alien6.com/visual-utilities/#move-the-page-with-the-scroll)
- `data-elea-mosaic` cuts photographs, solid blocks and copy into one sheet with no gutter, as a pasted-up print: cells span `--elea-cols` and `--elea-rows` of a 12-column grid, from an optional start, and take the full width below 48rem. `data-elea-patch` lays a solid accent block across a join, or with `"line"` an outline framing the subject, and `data-elea-stroke` brushes bands of the accent across a cell, both drawn without images. [Visual utilities](https://elea.alien6.com/visual-utilities/#cut-a-page-into-a-mosaic)

- `data-elea-reveal="bloom"` brings an element in from monochrome to its colour, in place and visible throughout, as a grey world turning to Technicolor. Still and in colour under reduced motion. [Visual utilities](https://elea.alien6.com/visual-utilities/#play-an-entrance-once)
- `data-elea-reveal="smear"` brings an element in sideways in stepped jerks, blurred until it lands, like a step-printed frame; `--elea-reveal-steps` sets the jerks (at least 2) and `--elea-reveal-smear` the blur. Still under reduced motion. [Visual utilities](https://elea.alien6.com/visual-utilities/#play-an-entrance-once)

- `grounds` in `makeBrandTheme` names the fixed colours a page is painted on, as `--elea-ground-<name>`. `data-elea-ground="<name>"` paints an element with one and sets text, muted, subtle and link colours of at least 4.5:1 on it, an accent as close to its seed as that ground allows at 4.5:1 and an accent border at 3:1. A ground written as `{ ground, ink }` keeps its own text colour, refused below 4.5:1. Where no shade of the accent reads on a ground, the accent takes the ground's text colour. [Components](https://elea.alien6.com/components/#theme)

- `data-elea-take` holds a stage and its caption: in a `data-elea-stage-row` it takes its stage's width, so each caption stays under its own shot, beside the others on a wide screen and right after its shot on a phone. [Visual utilities](https://elea.alien6.com/visual-utilities/#cut-a-wide-shot-to-a-close-up)

- `data-elea-plate="bleed"`, `"bleed-start"` and `"bleed-end"` run a plate in a full-width frame to one or both edges of the page. A stage no longer grows past its ratio when its picture is taller than the frame, so a `rise` camera keeps the stage ratio. [Visual utilities](https://elea.alien6.com/visual-utilities/)

- `.elea-measurement__columns` draws a count as columns over a shared floor, each bar its value from 0 to 1, an empty item as a dotted floor in the accent. `data-elea-section="intertitle"` sets a dark title card at the stage ratio that grows with its lines. A `data-elea-stage` without its own `--elea-stage` takes the ratio a style direction gives its chapter theme. [Visual utilities](https://elea.alien6.com/visual-utilities/#count-in-columns-and-title-a-chapter)

- Page effects tied to the scroll, in `scroll.css`: `data-elea-depth` (parallax layers), `data-elea-stack` (sections or cards that pile up), `data-elea-marquee` (a ticker that stops under the pointer or the focus) and `data-elea-progress` (a reading bar); depth and marquee stay still under reduced motion, the bar, which reports a position, keeps following the reading. `data-elea-stage-row` sets stages side by side at one height, each as wide as its ratio, so a wide shot cuts to a close-up edge to edge. [Visual utilities](https://elea.alien6.com/visual-utilities/#move-the-page-with-the-scroll)

- Camera moves for photographs: `data-elea-camera` gains `rise`, a slow crane upward that shows a photograph's foot first and reaches its top as the reader scrolls, beside `push`, `track`, `pan`, `drift`, `breathe` and `turn`, all still under reduced motion. [Visual utilities](https://elea.alien6.com/visual-utilities/#move-the-camera-over-a-photograph)

- Composition on a tilted axis: `data-elea-axis` sets one angle for a composition, `data-elea-tilt` rotates bars against it and `data-elea-cut` cuts bands along the same diagonal using container units. `data-elea-crop="arch"` rounds a plate into an arch and `data-elea-bleed` sizes a figure from its frame and lets the frame crop it. [Visual utilities](https://elea.alien6.com/visual-utilities/#compose-on-a-tilted-axis)

- Lens, shutter and process operations for photographs: `blur` and `motion` with an optional sharp band or spot (tilt-shift, shallow depth, panning), `diffuse` (soft focus), `fisheye` (full frame or circular), `echo` (a second exposure), `scanlines`, `mosaic` (a screen of colour filters, as an Autochrome), `leak` (light fogging the film), `flare` (an anamorphic streak drawn level from the brightest sources) and `scratches` (vertical scratches and dust of a worn print). `projectPrint` plays a worn print on screen, with scratches that shake and dust that changes from frame to frame, built on `printFrame`. The layout stylesheet adds `data-elea-crop="oval"` and an instant print mount, `data-elea-mount="instant"`. [Photographic API](https://elea.alien6.com/photographic-api/) · [Visual utilities](https://elea.alien6.com/visual-utilities/#compose-on-a-tilted-axis)

- Photographic techniques, kept apart from the authored treatments: `techniques` in `@alien6-studio/elea-media/photographic/collection` names 18 film processes, lenses and shutters (slide film, instant prints and light leaks, surveillance video, screen and silver plates, double exposure, false-colour infrared, pinhole, soft focus, tilt-shift, telephoto, macro, fisheye, panning, long exposure). `PhotographicImage treatment` accepts their ids. [Photographic API](https://elea.alien6.com/photographic-api/#techniques-and-aesthetics)

- Print operations for photographs: the photographic engine gains `posterize` (flat inks by tone), `halftone` (hard dots driven by tone, with angle and pitch) and `registration` (a key held while a colour plate painted beneath it slides, so the photograph's lines never double), and `key`, a colour matte read from the original photograph, so a backdrop shot on a uniform colour takes its own flat ink after a posterize; its `offset` and `under` slide that ink off its zone beneath a key that stays in register. [Photographic API](https://elea.alien6.com/photographic-api/)

- `PhotographicImage` keeps a photograph transparent, in its own box, until its treated print is ready, so the source and the treatment never alternate on screen; images that share a source and a recipe share one render and one object URL. [Photographic API](https://elea.alien6.com/photographic-api/#product-direction-and-per-image-overrides)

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
