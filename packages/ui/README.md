# @alien6-studio/elea-ui

React primitives of the Elea design system, styled with Elea tokens only. Every label comes
through props, nothing is hard-coded, so any language and any product fits.

This package ships ES modules only. For Jest with `next/jest`, add `@alien6-studio/elea-ui` to `transpilePackages`.

## Use

```tsx
import { Button, Field, Input, Dialog } from "@alien6-studio/elea-ui";
import "@alien6-studio/elea-ui/bundle.css";
```

For an editorial site, import `EditorialPage`, `EditorialSection` and `EditorialFilm` from `@alien6-studio/elea-ui/editorial`. The [editorial guide](https://elea.alien6.com/visual-utilities/#compose-with-a-studio-edition) covers all six sections, edition tokens and motion cues. The [Research study](https://elea.alien6.com/research/studio-editions/#two-instants-with-one-shape) uses the same components.


> **Required with Tailwind v4.** State the order of the layers once, before every import, Elea's
> included:
>
> ```css
> @layer theme, base, elea, components, utilities;
> ```
>
> Without this line, a host that imports an Elea sheet before Tailwind gets `elea` below Tailwind's
> `base`: Preflight then wins over every component, and buttons lose their background and their
> border. See [With Tailwind](#with-tailwind).

Stylesheets are never imported by a component: the host chooses one of two ways.

- The bundle, one import: `bundle.css` loads the tokens of `@alien6-studio/elea-tokens`, then
  `styles.css`, which holds every component.
- The tokens and the sheets a page uses:

```ts
import "@alien6-studio/elea-tokens/elea.css";
import "@alien6-studio/elea-ui/css/button.css";
import "@alien6-studio/elea-ui/css/card.css";
// Optional: the expressive motion switch
import "@alien6-studio/elea-ui/css/motion.css";
// Optional: the gestures named by the `effect` prop of a button
import "@alien6-studio/elea-ui/css/button-effects.css";
```

A sheet is named after its component in kebab case (`radio-group.css`); `Toggle` lives in
`checkbox.css`, `Input`, `Textarea` and `Label` in `field.css`. Each sheet holds alone: it needs
the tokens and nothing else, in any order. Without `motion.css` a component stays still, which is
also what it does while motion is off.

`Input`, `Textarea`, `Checkbox`, `Toggle` and `IconButton` forward their `ref` to the native element.

### Overriding

Every Elea rule sits in a cascade layer: `elea.tokens`, `elea.base` or `elea.components`. A rule
of the host that is in no layer wins over them whatever its specificity and wherever it is
imported, so `.my-button { border-radius: 0 }` is enough: no `!important`, no doubled class.

The same holds for a reset. A host that sets `button { background: none }` or `a { color: … }`
outside any layer now overrides Elea's components too; keep such rules in a layer declared before
Elea's:

```css
@layer reset, elea;
@layer reset {
  button { background: none; }
}
```

### With Tailwind

Tailwind v4 keeps its own rules in layers. Declare the order once, before any import, with `elea`
between `base` and `components`; the imports can then come in any order.

```css
@layer theme, base, elea, components, utilities;
@import "tailwindcss";
@import "@alien6-studio/elea-ui/bundle.css";
```

Preflight then stays under Elea, and a utility in `className`, such as `rounded-none` or `w-full`,
wins over the component.

The line is not optional. Layers are ordered by their first mention: without it, an Elea sheet
imported before Tailwind puts `elea` under `base`, where Preflight resets every component, and one
imported after puts it above `utilities`, where no utility overrides a component any more.

Tailwind v3 writes its utilities outside any layer, so they already win. Its preflight does too:
put it in a layer declared before Elea's.

```css
@layer preflight, elea;
@layer preflight {
  @tailwind base;
}
@tailwind components;
@tailwind utilities;
```

### Themes and surfaces outside their container

A dialog, a sheet and the toasts are rendered at the end of the body, out of reach of the tokens a
container sets. Name the theme with `data-elea-theme` on the container: each of these surfaces
copies the value of the nearest one, with the nearest `data-elea-motion`, onto its own root.

```tsx
<section data-elea-theme="editorial">
  <Dialog open={open} onClose={close} title="Share" closeLabel="Close" />
</section>
```

```css
[data-elea-theme="editorial"] {
  --elea-color-action-primary: #1637a1;
  --elea-color-action-primary-text: #ffffff;
}
```

The editions and the brand themes of `@alien6-studio/elea-tokens` answer to this attribute. A
dialog or a sheet reads the place it is rendered at, marked by an empty `<template>`; the toasts
read the place of their `ToastProvider`, which also takes a `theme` when it sits above the themed
container. Tooltips, popovers and menus stay inside their container and inherit from it.
`scopeOf(element)` and `useSurfaceScope()` give the same to a surface of your own.

## Buttons

Use `variant` for emphasis and `tone` for the colour role. A solid surface fills with
the theme colour. Outline and ghost use the tone for text and interaction states.
A plain `Button` is solid primary. Existing colour variants are solid shorthands, so
`variant="danger"` and `variant="solid" tone="danger"` give the same result.

```tsx
import { Button } from "@alien6-studio/elea-ui";

const tones = ["primary", "secondary", "tertiary", "neutral", "danger", "warning", "success", "info"] as const;
const variants = ["solid", "outline", "ghost"] as const;

export function ActionPalette() {
  return variants.map(variant => (
    <fieldset key={variant}>
      <legend>{variant}</legend>
      {tones.map(tone => <Button key={tone} variant={variant} tone={tone}>{tone}</Button>)}
    </fieldset>
  ));
}
```

### Router links

Pass an `href` and a `render` callback to use the host router. Forward the button's
props, including its children and event handlers, and map `href` to the router's
destination. When disabled or loading, ELEA supplies an unfocusable anchor with
`aria-disabled="true"` and no destination. It skips the callback for that state.

```tsx
import { Button, type ButtonLinkRenderProps } from "@alien6-studio/elea-ui";
import { Link } from "react-router";

const routeLink = ({ href, ...props }: ButtonLinkRenderProps) => <Link {...props} to={href} />;

export function ArticleLinks() {
  return <>
    <Button href="/articles" render={routeLink}>Browse articles</Button>
    <Button href="/drafts" render={routeLink} disabled>Drafts unavailable</Button>
  </>;
}
```

To give the adapter once, wrap the application in `LinkProvider`. Button, `MenuItem`,
Breadcrumb, Pagination, NavigationList (so Navbar and Sidebar) and SearchAutocomplete then
render their links through it. A `render` passed to a component still wins, and without a
provider they render a native anchor. Button and Pagination are client components, as the
provider is a context.

```tsx
<LinkProvider render={routeLink}>{app}</LinkProvider>
```

### Asymmetric corners

Set `--elea-shape-action` for the theme's action silhouette. On a closer container,
`--elea-control-radius` takes precedence for an inherited or medium button radius.
Supply four CSS lengths in clockwise order, starting at the top left. The
`--elea-button-radius-sm`, `-md` and `-lg` tokens apply when the matching
`radius` prop is explicit. The `size` prop controls the button's dimensions independently.

```css
.publication {
  --elea-shape-action: 1.5rem 0.25rem 1rem 0.5rem;
}
.publication .elea-button--sm {
  --elea-button-radius-sm: 0.75rem 0.125rem 0.5rem 0.25rem;
}
.publication .toolbar {
  --elea-control-radius: 0.25rem 1rem 0.5rem 0;
}
```

```tsx
<section className="publication">
  <Button>Publish</Button>
  <Button size="sm" radius="sm">Save draft</Button>
  <div className="toolbar"><Button>Filter</Button></div>
</section>
```

## Decimal quantities

Use `NumberInput` inside a `Field`. The suffix names the unit for sighted and screen reader users. An empty field returns `null`. Incomplete or out-of-range text also returns `null` and stays editable. A nonempty invalid draft prevents native form submission. An ungrouped comma or dot is accepted, and a valid entry takes the locale’s display format on blur. The named form value uses a dot and omits the unit. Import `@alien6-studio/elea-ui/css/number-input.css` when loading component sheets individually.

```tsx
const [rate, setRate] = useState<number | null>(12.5);

<Field label="Discount">{control =>
  <NumberInput {...control} unit="%" name="discount" locale="fr-FR"
    value={rate} onChange={setRate} min={0} max={100} />
}</Field>
```

## Searchable selections and dates

A floating `Select` grows to its content by default. Use `listWidth="trigger"` to match the current field width and wrap long labels. On a multiple select, `selectAll` adds a keyboard-accessible first row that toggles the enabled options. Previously selected disabled values are preserved. Customize `select.selectAll` and `select.unselectAll` in the label set.

`Combobox` and `MultiSelect` fold case and accents for searching. Creating a tag checks both existing labels and values with that same comparison. Display labels and submitted option values retain their original spelling.

Use `MultiSelect` for several values from a searchable list. Store its `value` as a string array and update it from `onChange`. Supply `labels.empty` and `labels.remove(label)`. Set `creatable` to accept free tags and `max` to cap the selection. Give options a `group` and supply `labels.selectGroup(group)` to enable bulk selection. Customize a row through `renderOption(option, { selected, disabled })`.

With `commitOnBlur`, leaving the field adds the trimmed draft to the selection before a Save button submits the form. It must qualify as a new tag and fit within `max`. Moving focus between controls inside the field keeps the draft. Escape discards it.

For free tags without suggested choices, pass `presentation="tags"` and `options={[]}`. This renders a text input and removable tags. Enter adds a new tag, and `commitOnBlur` also works in this presentation.

```tsx
<Field label="Regions">
  {control => <MultiSelect {...control} label="Regions" options={regions} value={selected}
    onChange={setSelected} labels={{ empty: "No regions found", remove: label => "Remove " + label }} />}
</Field>
```

`DateField` accepts a controlled Gregorian date in `YYYY-MM-DD` form or `null`. The segments follow `locale`. The calendar and typed entry share inclusive ISO `min` and `max` bounds. Set `name` to submit the ISO value with a native form.

```tsx
<DateField label="Publication date" locale="en-GB" name="publishedOn" value={date} onChange={setDate}
  labels={{ day: "Day", month: "Month", year: "Year", openCalendar: "Choose date",
    previousMonth: "Previous month", nextMonth: "Next month" }} />
```

### Label sets

`Pagination`, `MultiSelect`, `DateField`, `Calendar` and `PhoneInput` name their own controls. Wrap the application in `LabelsProvider` with the `en` or `fr` set, or a set of your own typed as `UiLabels`, and leave their `labels` prop out. A `labels` prop still overrides the provider. `Breadcrumb` uses the set’s `breadcrumb.label` and `breadcrumb.overflowLabel`, with individual prop overrides. Functions such as `labels.remove(label)` belong to the set. A component with neither throws an error naming what is missing.

```tsx
import { LabelsProvider, fr } from "@alien6-studio/elea-ui";

<LabelsProvider labels={fr}>{app}</LabelsProvider>
```

## Text length and grouped identifiers

Use `<Textarea counter={{ max: 350 }} />` or the same prop on `Input` to display and announce a soft limit. Users can paste longer text and edit it down. Add native `maxLength` to enforce a hard limit. The count uses the same UTF-16 units as `maxLength`. Override the text with `counter.format(count, max)`.

Use `<Input mask="### ### ###" inputMode="numeric" />` for grouped identifiers. Each `#` consumes one digit. The native change event and submitted value include the separators. The host validates the identifier.

### Segmented identifiers

Import these controls from `@alien6-studio/elea-ui`. They support typing across blocks, correcting a single block and pasting a whole identifier. For standalone styles, import `@alien6-studio/elea-ui/css/identifier-input.css` alongside the tokens.

| Control | Editing blocks |
| --- | --- |
| `SirenInput` | Three groups of three digits. |
| `SiretInput` | Three groups of three SIREN digits followed by the five-digit establishment identifier. |
| `IbanInput` | Groups of four uppercase characters. The country prefix determines the length of the last block. An unknown prefix gains blocks as needed, up to 34 characters. |
| `CardNumberInput` | Groups of four digits, or 4–6–5 for American Express. The card illustration recognizes Visa, Mastercard and American Express and has a generic fallback. |

Supply the group’s `label` and localize `segmentLabel(index, total)`. The index starts at zero. The controlled `value`, `onValueChange(raw)` and the named form field all carry the compact string, including leading zeros. Use `defaultValue` for an uncontrolled field. The host validates completeness, checksums and business rules.

```tsx
"use client";

import { Field, IbanInput } from "@alien6-studio/elea-ui";

export function BankAccountField() {
  return <Field label="IBAN">
    {control => <IbanInput {...control} name="iban" label="IBAN"
      segmentLabel={(index, total) => `IBAN block ${index + 1} of ${total}`} />}
  </Field>;
}
```

For a single text box, pass `ibanFormat`, `paymentCardFormat`, `sirenFormat` or `siretFormat` from `@alien6-studio/elea-ui/formats` to `<Input format={…} />` in a Client Component. The native change event and form submission carry the displayed string with spaces. Call the preset’s `parse(display)` for the compact value or `segments(raw)` for its block sizes.

### Telephone numbers by country

Install the optional phone dependency in applications that use `@alien6-studio/elea-ui/phone`.

```sh
npm install libphonenumber-js@^1.13.17
```

```tsx
"use client";

import { useState } from "react";
import { Field } from "@alien6-studio/elea-ui";
import { PhoneInput, type CountryCode } from "@alien6-studio/elea-ui/phone";

export function ContactNumber() {
  const [country, setCountry] = useState<CountryCode>("FR");
  const [number, setNumber] = useState("");
  return <Field label="Phone number">
    {control => <PhoneInput {...control} name="phone" locale="en" country={country}
      onCountryChange={setCountry} value={number} onValueChange={setNumber}
      labels={{ country: "Country or region", empty: "No matching countries" }} />}
  </Field>;
}
```

`PhoneInput` includes a searchable country selector with localized names and calling codes. It formats national input for the selected country and recognizes a leading `+` for international input. `onValueChange` supplies editable digits, including a leading `+` when entered. A named control submits the normalized E.164 value when the number has a possible length. A partial number remains editable and prevents native form submission. Import `@alien6-studio/elea-ui/css/phone-input.css` for standalone styles.

The same entry exports `getCountries`, `getCountryCallingCode`, `phoneFormat(country)` and `phoneToE164(value, country)` for custom controls. `phoneToE164` returns `undefined` for an incomplete number. Reachability requires separate verification.

## Page introductions and navigation

Use `Hero` to introduce a page with a heading, supporting copy and optional actions and media.
The default layout stacks the content. A split hero places the media beside the text when the
container has room. Use `mediaPosition="start"` to place the image on the leading side of a split.
For a photographic cover, pass `layout="cover"` and `image`. The copy sits over a theme-aware
contrast layer. Use the `media` slot for a video, figure or interactive preview. Use `headingLevel`
when the page already has its main heading.

```tsx
import { Button, Hero, Navbar, Sidebar } from "@alien6-studio/elea-ui";
import "@alien6-studio/elea-ui/bundle.css";

const issues = [
  { id: "current", href: "/issues/current", label: "Current issue" },
  { id: "archive", href: "/issues", label: "Archive" },
];

export function IssuePage() {
  return <>
    <Navbar label="Primary" menuLabel="Menu" brand={<a href="/">Field notes</a>}
      items={issues} current="current" />
    <main>
      <Hero layout="split" eyebrow="Field notes" heading="At the ice edge"
        description="A field journal from the glacier."
        actions={<Button href="#dispatches">Read the dispatches</Button>}
        image={{ src: "/images/glacier-960.webp", alt: "A blue crevasse in the ice",
          width: 960, height: 540, srcSet: "/images/glacier-480.webp 480w, /images/glacier-960.webp 960w",
          sizes: "(min-width: 48rem) 40vw, 100vw" }} />
      <Sidebar label="In this issue" current="overview"
        groups={[{ id: "contents", label: "Contents", collapsible: true,
          items: [{ id: "overview", href: "/issues/current", label: "Overview" },
                  { id: "map", href: "/issues/current/map", label: "Survey map" }] }]} />
      <section id="dispatches"><h2>Dispatches</h2></section>
    </main>
  </>;
}
```

`ResponsiveImage` is also available on its own. Its ref targets the native image. Supply intrinsic
`width` and `height` to reserve space during loading. Set `srcSet` and `sizes` to describe
available widths. For a different crop on a phone, pass `sources={[{ media: "(max-width: 36rem)",
srcSet: "/images/portrait.webp", width: 480, height: 640 }]}`. Use `alt=""` for a decorative image.
For the initial page's principal image, the host can opt into `fetchPriority="high"`.

Give each navigation landmark a distinct label. When the host changes route, pass the active
link's ID as `current` so ELEA marks the corresponding link with `aria-current="page"`.
Supply `children` on a navigation item to create a branch. Omit its `href` to open the group by
clicking its label or pressing Enter or Space. Add an `href` when the parent is also a destination.
It then has a separate disclosure which you can name with `disclosureLabel`. Sidebar opens the
ancestors of the current page.
On wide bars, Navbar opens a vertical list under its group. Use `submenuLayout="columns"` for a
full-width panel of destinations. In narrow containers both layouts show subsections in one column.
Navbar keeps `persistentActions` visible when a narrow layout folds its links into a menu.
Use `collapse="never"` for a short list that should wrap even before JavaScript loads.
Both navigation components accept the same `render` link adapter as Button. A ref targets
the native `nav` for Navbar and Sidebar, and the `section` for Hero. For selective CSS imports,
load `css/hero.css`, `css/navbar.css` and `css/sidebar.css` from the UI package.

### Search

`SearchField` supplies a native search input, a leading icon and an optional clear button. To filter
as the user types, pass `value` and `onValueChange`. For a standard GET request, use a named input
in a form. Clearing an editable query returns focus to the input. The ref and native input attributes
target the searchbox. Use `className` or `style` to size the wrapper. Import `css/search-field.css`
when loading individual styles.

```tsx
import { SearchField } from "@alien6-studio/elea-ui";

<form role="search" action="/search">
  <SearchField name="q" label="Search the library" placeholder="Find an article" clearLabel="Clear query" />
</form>
```

For destination search, use `SearchAutocomplete` and import `css/search-autocomplete.css`.
The host filters or fetches results and supplies a localized `status` for the pending, empty and
populated states. The component anchors results at the field. Arrow keys highlight a destination,
Enter follows it and Escape dismisses the list while preserving the query. Tab leaves the search
in document order. Destinations are real links and accept Button’s `render` router adapter.
Set `autoSelectFirst` to highlight the first match as the user types.

```tsx
import { useState } from "react";
import { SearchAutocomplete, type SearchResult } from "@alien6-studio/elea-ui";

export function PublicationSearch({ editions }: { editions: SearchResult[] }) {
  const [query, setQuery] = useState("");
  const results = editions.filter(item => item.label.toLowerCase().includes(query.toLowerCase()));
  return <SearchAutocomplete label="Find an edition" clearLabel="Clear query"
    value={query} onValueChange={setQuery} results={results}
    status={results.length === 1 ? "1 edition" : results.length + " editions"}
    autoSelectFirst />;
}
```

## Breadcrumbs

Provide an ordered trail with stable IDs. The last item identifies the current page. By default, trails over `maxItems` (five) keep the first entry and the end of the trail. The disclosure opens the intervening links in order. Use the same `render` adapter as a Button link for client-side navigation.

Set `collapse="auto"` to show a leading disclosure followed by the parent and current page when the breadcrumb is 32rem wide or narrower. Trails of one or two entries stay fully visible. Give the navigation the width of its column. Independently, `currentLines` takes a positive integer and limits the current label at the same width. Its full text remains available to assistive technology.

An item can carry a decorative `icon`. With `iconOnly: true`, the icon represents the entry and the label supplies its accessible name. The `label` and `overflowLabel` props each override their translation from `LabelsProvider`.

```tsx
<Breadcrumb label="Location" overflowLabel="Earlier pages" collapse="auto" currentLines={2}
  items={[{ id: "library", label: "Library", href: "/library", icon: <LibraryIcon />, iconOnly: true },
    { id: "books", label: "Books", href: "/library/books" }, { id: "proof", label: "Proof" }]}
  render={({ href, ...props }) => <Link to={href} {...props} />} />
```

## Multi-step forms

`Stepper` renders a labelled navigation landmark with numbered steps. Set `current` to a step ID or a zero-based index. A selection calls `onSelect` with the step object. The host owns the current step and any form validation.

```tsx
import { useState } from "react";
import { Button, Stepper, StepperPanel } from "@alien6-studio/elea-ui";

const steps = [
  { id: "details", label: "Details" },
  { id: "images", label: "Images", description: "Choose a cover", badge: 2, badgeLabel: "2 images" },
  { id: "review", label: "Review" },
];

export function PublicationSteps({ onPublish }: { onPublish: () => void }) {
  const [current, setCurrent] = useState("details");
  const navigation = { steps, current, onSelect: (step: { id: string }) => setCurrent(step.id) };
  return (
    <>
      <Stepper {...navigation} label="Publication stages" orientation="vertical" linear />
      <StepperPanel {...navigation} previousLabel="Previous" nextLabel="Next"
        finish={<Button onClick={onPublish}>Publish</Button>} />
    </>
  );
}
```

The default layout is horizontal. Steps can be opened in any order unless `linear` is set.
In linear mode, users can revisit previous steps and use the footer to advance. Set
`disabled: true` to remove a step from navigation. Use a meaningful `badgeLabel` for
counts or artwork, such as `"2 errors"`. Arrow keys move focus between available steps
in the layout direction. Home and End reach the first and last available steps.
Enter or Space selects the focused step. The filled marker follows the current step,
and the underlined label follows keyboard focus.

Two props change the drawing and nothing else. `indicator="solid"` fills every marker:
completed and current steps in the active colour, upcoming steps in
`--elea-stepper-upcoming-surface`. `connector="dotted"` dots the line that leads to steps
not yet completed and `connector="dashed"` dashes it, both sized by the connector thickness. A step's `badgeTone` (`primary`, `success`, `info`, `warning`, `danger`)
colours its badge; keep the meaning in `badgeLabel`, since the colour is not announced.

Render `<StepperSkeleton steps={3} orientation="vertical" />` while the steps load.

A ref on `Stepper` points to its `<nav>`. Refs on `StepperPanel` and
`StepperSkeleton` point to their outer `<div>`. Each accepts `id`, `className`,
`style`, DOM events and native attributes on that same element. `onSelect` on
the navigation and footer receives the selected step. The skeleton owns
`aria-hidden` and the navigation owns the current-step indicator.
The standalone sheet is `@alien6-studio/elea-ui/css/stepper.css`.

Set `--elea-stepper-indicator-size` and `--elea-stepper-connector-thickness` on a
container to scale its markers and lines. The current marker and completed sections
of the line use `--elea-stepper-active`. The check uses `--elea-stepper-done`,
and future markers use `--elea-stepper-upcoming`. Set `--elea-stepper-on-active`
for text on the active fill and `--elea-stepper-track` for the upcoming line.

## Components

- `Button` supports links, loading states and leading or trailing icons, in five sizes from `xs` to `xl`,
  with a `radius` from square to pill and an optional resting `shadow`. `IconButton` takes an accessible
  `label` and offers a neutral circular `variant="disc"` for toolbar or overlay actions.
  Use `variant="tertiary"` for an action in the theme's third brand colour.
- Under expressive motion a button moves on a damped spring and plays the gesture named by `effect`:
  `lift` (default), `scale`, `push` and `shine`, plus four that follow the pointer: `ripple`,
  `spotlight`, `magnetic` and `tilt`. An effect does nothing while motion is off.
- Expressive motion is off by default: set `data-elea-motion="on"` on the page or any container,
  `"off"` to exclude a subtree. Each component then has its own gesture: buttons play their `effect`
  and spring back from a press, check marks and the current page pop, the toggle
  thumb stretches and overshoots, the selected tab draws its line, menus and listboxes grow from their
  trigger and cascade their items, tooltips and dialogs spring in, an invalid field shakes. `Button`, `IconButton`, `Dialog` and `Sheet` also take a `motion` prop; a dialog or a sheet
  is rendered in a portal and follows its own prop, or else the container it is rendered in. Nothing of it runs under `prefers-reduced-motion: reduce`.
- `Badge` with tones and solid, subtle or outline variants.
- `Carousel` shows one item at a time, or as many as fit when given a
  `minItemWidth` in CSS pixels. Give it `items`, a stable `itemKey`,
  `renderItem` and translated `label`, `previousLabel` and `nextLabel`.
  Start at `defaultIndex` or control the first visible item with `index`
  and `onIndexChange`. Arrow keys, Home, End and touch swipes navigate.
  Set `loop` to wrap at either end. In a collection of buttons or links,
  return each action directly from `renderItem` to support arrow-key focus.
  Only visible items are mounted. The server renders the initial specimen,
  and navigation appears after hydration.
  Set `itemsPerView` for a fixed count, or combine it with `minItemWidth`
  to cap a responsive row. Choose `gap` from `none`, `sm`, `md` (default)
  or `lg`. Navigation defaults to arrows with a counter at the top end.
  Set `navigation="dots"` or `"both"` for direct access to positions.
  `getDotLabel(index)` returns a localized label for each starting index.
  Long collections show a compact window of dots around the current position.
  `showCounter` controls the visible counter. Place controls below with
  `controlsPosition="bottom"` and align them with `controlsAlign="start"`,
  `"center"` or `"end"`.
- `Field` wiring a label, help text and error to any control through ARIA, with `Input`,
  `Textarea` and `Label`. `Input` and `Textarea` forward their `ref`, so `register` from a form
  library spreads onto them.
- `Checkbox` (indeterminate supported) and `Toggle` (a native checkbox exposed as a switch).
- `RadioGroup` for a single choice with a visible legend, optional descriptions and native form
  validation. Pass `name`, `label` and `options`. Use `defaultValue` for an uncontrolled form
  or `value` and `onChange` for a controlled selection.
- `Dialog` (focus trap, Escape, backdrop, focus return) and `ConfirmDialog`, which takes a `tone`
  (`danger`, `primary`, `success`, `info`) and an optional `icon`. For another header, body
  or footer, compose `DialogRoot` with `DialogHeader`, `DialogTitle`, `DialogClose`,
  `DialogDescription`, `DialogBody` and `DialogFooter`. `size` goes from `sm` to `xl` (72rem), and
  `full` takes the viewport less its margin. With `scroll="body"`, the header and the actions stay
  in place and only the body scrolls.
- `Sheet`, a dialog docked to an edge of the viewport (`side`, `size`) whose body scrolls between its
  header and its actions. `SheetRoot` takes the same parts as `DialogRoot`.
- `Popover`, a panel anchored to its trigger for a short form or details: not modal, closed by
  Escape, an outside click or focus moving away, controlled or not. The panel is rendered in the top
  layer, so a scrolling or clipping ancestor does not cut it; it flips and shifts to stay inside the
  viewport, follows its anchor on scroll and resize, and closes when the anchor leaves the view.
  Instead of `trigger`, pass `anchor` (an element, or any object with `getBoundingClientRect`) with a
  controlled `open`, so that one popover serves every row of a list. A click in the panel stops
  there: declared in a clickable row or card, the popover does not activate it.
- `ConfirmPopover`, a confirmation anchored the same way: an alert dialog with `title`,
  `description`, `confirmLabel`, `cancelLabel`, `onConfirm`, `onCancel`, `loading`, and the `tone`
  and `icon` of `ConfirmDialog`. Focus opens on the cancel button, Escape and an outside click
  cancel, and focus returns to the anchor.
- Both confirmations take an optional `field` to collect a value with the answer: a reason, a
  comment, a name typed to confirm. `field={{ label: "Reason", placeholder: "Optional" }}` shows a
  labelled input between the description and the actions, and `onConfirm` receives its trimmed
  value; without `field`, `onConfirm` is called with no argument. `multiline` makes it a textarea,
  `maxLength` and `defaultValue` are passed on, `required` keeps the confirm button disabled while
  the field is empty and `expected` until the trimmed value is exactly that string. Focus starts in
  the field, Enter confirms from a single line and Ctrl+Enter or Cmd+Enter from a textarea,
  `loading` disables the field with the buttons, and the value starts over each time the
  confirmation opens. While the confirm button is disabled it is described by the label of the
  field, so write the label as what is asked ("Type the name of the project to delete it"). The
  field uses the styles of `Field`: with per-component sheets, load `css/field.css` too.
- `Menu` dropdown with keyboard navigation and outside-click dismissal, from a list of items. For
  separators and groups, compose `MenuRoot`, `MenuTrigger`, `MenuContent`, `MenuItem`,
  `MenuSeparator` and `MenuGroup`. An item with `href` is a link; pass `render` to hand it to the
  host router, as with `Button`. `header` shows content above the items, such as a name and a
  company, and describes the menu.
- `Tooltip` on hover and focus around any children, text included. The pointer can move onto the hint and Escape
  dismisses it. The hint exists only while shown, above clipping
  containers and inside the viewport, and its wrapper generates no box, so a truncated trigger stays truncated.
- `Pagination` with a sliding window, previous and next, optional summary. `showLabels` writes
  `labels.previous` and `labels.next` beside the arrows, which are mirrored in right-to-left; the
  navigation then measures its own width, and in a narrow one the text gives way to the arrows
  alone, the accessible names staying. Give `href` the address of a page, as `page => string`, and
  the pages are links that work without a script; `onPageChange` is then optional and `render`
  hands the links to the host router, as with `Button`.
- `Select` for a single choice or a checklist. Give options a `group` to list them under headings. Its list follows the trigger when a table or page scrolls and uses the available window height to flip or shrink. The browser’s top layer lets it extend beyond a scrolling container while preserving its place in a modal dialog. Browsers without native popovers use fixed positioning, which a transformed ancestor can contain.
- `ColorPicker` pairs a native colour swatch with a hex input. Supply `value`, `onChange`,
  `label`, `hexLabel` and `invalidMessage`. The swatch applies immediately. Enter or blur applies
  a six-digit hex value (with or without `#`), and Escape cancels an edit. Both inputs support `disabled`.
- `Combobox` filters labelled options as the user types. Pass `options`, the controlled `value`,
  `onChange`, `label` and `emptyMessage`. The search hint defaults to `label`.
  Pass a localized `placeholder` to customize it or `""` to omit it. Its optional `name` submits the selected value.
- `Calendar` selects one Gregorian day as a `YYYY-MM-DD` string. Supply `value`, `onChange`,
  `locale`, `label` and translated `labels.previousMonth` and `labels.nextMonth`.
  Use `min` and `max` for inclusive bounds. Pass a value or a `YYYY-MM` `defaultMonth` to
  render the grid on the server. With neither supplied it opens to the user's local month on mount.
  `markers` takes a `YYYY-MM-DD` date and returns a `{ tone, label }` or nothing: the day gets a
  dot of that tone, and `label` follows the date in the day's accessible name. The day stays one
  focusable cell; the label, not the colour, carries the meaning.
- `Tabs` for keyboard-navigable panels. Supply labelled items and use `keepMounted` to retain
  form state when switching panels. When the list and the panels sit apart, or a tab holds more than
  a label, compose `TabsRoot`, `TabList`, `Tab` and `TabPanel`.
- `Card` in outline, elevated or subtle variants, with `CardImage`, `CardHeader`, `CardTitle`, `CardDescription`,
  `CardContent` and `CardFooter`. With `interactive`, the link in its title covers the whole card.
  `CardImage` accepts native image attributes, including `srcSet`, `sizes`, intrinsic dimensions and a required `alt`.
- `Separator`, horizontal or vertical, decorative by default, with an optional label as children.
- `Skeleton` placeholders (`text`, `rect`, `circle`, several `lines`, a `count` of stacked blocks),
  hidden from assistive technology. `className` names what holds the lines or the blocks, and
  `blockClassName` every placeholder, so that a class of the host theme reaches each of them. Around children, `<Skeleton loading={pending}>` keeps them in the
  layout, out of sight and out of reach, and paints them as the placeholder: the size comes from the
  real content, so nothing moves when it arrives.
- A companion skeleton next to each component with a stable shape, built from the component itself
  and so on the same size tokens: `CardSkeleton` (optional `media`, title, description, `lines`,
  `footer`), `AvatarSkeleton`, `ButtonSkeleton`, `BadgeSkeleton`, `FieldSkeleton` and `TableSkeleton`
  (`rows` × `columns`).
- `SkeletonRegion` around what loads: it sets `aria-busy`, announces one `label` for every placeholder
  inside, and takes a `delay` before they show, so a fast load never flashes them.
- `Avatar` showing a picture, or the initials of `name` when it is missing or fails to load, and
  `AvatarGroup` stacking them with a `+n` count past `max`.
- `Alert` in six tones, announced as an alert for `danger` and `warning` and as a status otherwise,
  with a title, an icon, actions and an optional dismiss button labelled by `dismissLabel`. Each
  tone reads `--elea-alert-<tone>-surface`, `--elea-alert-<tone>-border` and
  `--elea-alert-<tone>-text`; the host keeps the contrast between surface and text.
- `Progress` for a measured value or, without `value`, an indeterminate wait, with a visible label
- `SaveStatus` for where an automatic save stands: `state` is `idle`, `saving`, `saved` or `error`, the text is yours (`Saved at 12:12`), and `onRetry` with `retryLabel` adds a retry button after a failure. The text sits in a polite status region that stays mounted
  and value.
- `Table` wraps headings and cell text to fit its container by default, including long identifiers.
  Explicit minimum widths and indivisible content scroll within the table region. Compose it from
  `TableHead`, `TableBody`, `TableRow`, `TableHeaderCell` and `TableCell`. It supports densities,
  striped and hoverable rows, a sticky header, selected rows and sortable headings with `aria-sort`.
  A `TableRow` given `expanded` and `detail` draws the detail under it, in one cell spanning
  every column; `TableRowToggle`, in a cell of that row, is the button that opens it and states
  `aria-expanded` and `aria-controls`. The host keeps which rows are open; closing a detail that
  held the focus returns it to the toggle.
- `DataTable`, imported from `@alien6-studio/elea-ui/data-table`, draws a `Table` from columns and
  rows: it sorts, selects, opens a detail under a row and exports. See [Data tables](#data-tables).
- `Accordion` for sections that fold under their heading, one at a time or `multiple`, with a
  heading level that fits the page outline.
- `Slider`, a native range input with a filled track, a visible label and a worded value.
- `ToastProvider` and `useToast` show brief messages with themed tones, an optional icon and an
  action. Toasts pause while hovered or focused and can be replaced under a shared `id`.
- `Footer` with a brand slot, labelled link groups and a row for a signature or legal links.

Components ship their skeleton and pages compose them: a component with a stable shape exports its
companion, built from its own markup so the two cannot drift apart, and a page lays those companions
out the way it lays out the loaded components. The library holds no page-level skeleton, since the
shape of a page belongs to the application.

`Accordion`, `Avatar`, `Breadcrumb`, `Calendar`, `Carousel`, `ColorPicker`, `Combobox`, `DateField`, `Dialog`, `Input`, `Menu`, `MultiSelect`, `Navbar`, `Popover`, `SearchAutocomplete`, `SearchField`, `Select`, `Sheet`, `Sidebar`, `SkeletonRegion`, `Slider`, `Stepper`, `Tabs`, `Textarea`, `ToastProvider` and `Tooltip` carry a `"use client"` boundary. With
React Server Components, keep components with interaction callbacks in a client
component. Display-only elements like `Badge` can render on the server.


### Motion by intent

| Intent | Duration override | Used by | Interruption |
| --- | --- | --- | --- |
| Open | `--elea-motion-intent-open` | Dialog and Sheet entry | Closing reverses the transition from its current position. |
| Close | `--elea-motion-intent-close` | Dialog and Sheet exit | Focus returns to the opener immediately. Reopening cancels removal and focuses the surface again. |
| Select | `--elea-motion-intent-select` | Tab indicator | The selected tab changes immediately, including under repeated arrow keys. |
| Confirm | `--elea-motion-intent-confirm` | Toast entrance | The live region announces new messages as they arrive. |
| Progress | `--elea-motion-intent-progress` | Determinate progress and step connectors | New values retarget the indicator. |
| Reorder | `--elea-motion-intent-reorder` | Dragged editor block | The insertion marker follows the pointer immediately. Dropping or cancelling restores opacity. |

Duration overrides accept CSS times. An element resolves its intent against its
local duration scale, for example `var(--elea-motion-intent-open, var(--elea-motion-duration-slow))`.
Open, select, confirm and progress use the slow duration by default. Close uses
the base duration and reorder uses the fast duration.

An exiting modal is inert and disappears when its backdrop fade finishes. Closing
the last modal releases the scroll lock. Motion disabled or a reduced-motion
preference makes closing immediate. Keep the controlled root mounted and change
its `open` prop to play the exit.

## Page layout

Set `data-elea-layout="spatial"` on the root to make every ELEA grid respond to its own width, including grids with existing column or start classes. Plain grids fit items with a shared width floor (`--elea-spatial-min`, default 16rem). Set `data-elea-layout="classic"` on a site or section to restore the viewport ruling. Set `data-elea-width="content"` or `"full"` independently to center and cap frames or fill the available width with an inner gutter. Set `--elea-layout-margin: 0px` on a full frame for edge-to-edge content. Both settings inherit through regular HTML and React markup. [Site example and migration switch](../../site/docs/spatial-engine.md#set-the-layout-once-for-a-site)

The optional `css/layout.css` sheet composes pages with classes, in HTML or JSX. `elea-frame` sets
the outer edges that every view shares and `elea-grid` rules it into equal columns: four, eight
from 48rem of viewport (`md`) and twelve from 72rem (`lg`). A block takes the whole line until it
states the columns it spans. A grid placed directly in a grid inherits the lines it spans, so
blocks at any depth start and end on the same edges.

```html
<main class="elea-frame elea-grid">
  <nav class="elea-grid__rail elea-col-md-2" aria-label="Guides">…</nav>
  <article class="elea-grid__prose elea-start-md-3">
    <h1>Button</h1>
    <p>Text keeps eight columns.</p>
    <figure class="elea-grid__plate">A plate takes all ten.</figure>
  </article>
  <section class="elea-grid">
    <article class="elea-col-md-4">…</article>
    <article class="elea-col-md-4">…</article>
    <article class="elea-col-md-4">…</article>
  </section>
</main>
```

| Class | Applies | Effect |
| --- | --- | --- |
| `elea-col-1` to `elea-col-4` | At every width | Spans that many columns |
| `elea-col-md-1` to `elea-col-md-8` | From 48rem | Spans that many columns |
| `elea-col-lg-1` to `elea-col-lg-12` | From 72rem | Spans that many columns |
| `elea-start-1` to `elea-start-4` | At every width | Starts on that column line |
| `elea-start-md-1` to `elea-start-md-8` | From 48rem | Starts on that column line |
| `elea-start-lg-1` to `elea-start-lg-12` | From 72rem | Starts on that column line |

A class holds at every wider ruling until another replaces it: `elea-col-md-4` is half of eight
columns and a third of twelve. A start without a span runs to the last line, so two pages that
start their text with `elea-start-md-3` put their titles on the same edge, with or
without a rail. A span stated for a wider ruling resets a start stated for a narrower one.

`css/layout-bare.css` is the same sheet with class names that drop the prefix: `frame`, `grid`,
`col-md-4`, `start-lg-4`, `grid__rail`. Load one of the two. The bare names suit a page that owns
its class names; beside Bootstrap, Tailwind or another sheet that defines `grid` or `col-*`, keep
the prefixed sheet. The names resemble Bootstrap's and the ruling differs: `md` has eight columns,
so `col-md-4` is a half there, where Bootstrap's `col-md-6` is.

Two roles add what a number cannot say. `elea-grid__rail` states the measure a line of navigation
needs in `--elea-layout-measure`, nine rem, which two columns give from 48rem, so a page can be
checked against it: a rail narrower than its measure is an error. `elea-grid__prose` spans ten
columns from 72rem, keeps its text on eight and lets an `elea-grid__plate` take all ten. The thresholds are
in `rem` and follow the reader's text size. A grid nested through an element that is not itself a
grid rules its own width.

The configuration is declared on `:root`. Set a property there to change it and read it with
`var()` where a rule has to follow the ruling, such as a separator in the middle of a gutter.

| Property | Default | Role |
| --- | --- | --- |
| `--elea-layout-width` | `74rem` | Widest frame |
| `--elea-layout-margin` | `1.25rem` to `3rem` | Space outside the frame |
| `--elea-layout-gutter` | `1rem` to `2rem` | Space between columns and between rows |

## Spatial engine

Import `compileSpatial` and `parseSpatialModel` from `@alien6-studio/elea-ui/spatial` to validate a version 1 JSON brief, find feasible equal-track layouts and generate container-query CSS at build time. The entry point runs in Node without React or a browser. Supply region width minima in reading order to infer responsive arrangements. Explicit alternatives override inference when an editorial design requires a particular grouping. Both paths return the same inspectable model and static stylesheet. [Responsive layout and site examples](../../site/docs/spatial-engine.md#responsive-layout-from-region-widths)

```ts
import { compileSpatial } from "@alien6-studio/elea-ui/spatial";
const layout = compileSpatial({
  version: 1, id: "opening-hours", unit: "px", gap: 12,
  regions: [{ id: "day", minInline: 96, minBlock: 32 }, { id: "hours", minInline: 120, minBlock: 32 }],
  relations: [],
  alternatives: [{ id: "pair", tracks: 2, spans: [1, 1] }, { id: "stack", tracks: 1, spans: [1, 1] }],
});
const { selected, candidates } = layout.solve(251); // stack, with the pair's width deficit
```

Serve `layout.css` with a `data-elea-spatial="opening-hours"` frame containing one `data-elea-spatial-grid` and its direct `data-elea-region="day"` and `data-elea-region="hours"` children. Import `inspectSpatial` separately from `@alien6-studio/elea-ui/spatial/browser`. Pass the compiled layout, grid element and ordered region refs for a single geometry reading. [Format, HTML and React integration](../../site/docs/spatial-engine.md) · [Qualification](../../site/docs/research/spatial-engine-qualification.md).

## Portals and local appearance

Apply `data-elea-appearance` on a DOM or JSX container. Dialog, Sheet and
Toast carry the nearest valid appearance into their portal, along with the
independently resolved theme and motion attributes. Changes to those
attributes on the origin's ancestors update an open portal without reopening
it. The document remains the fallback when no local appearance is set.
Popover, Tooltip, Menu and Select remain in their DOM scope, including when
the browser places a surface in the top layer.

When portaling a custom surface, spread the second value from
`useSurfaceScope()` and attach the first value as a ref to a stable element
at the origin. `scopeOf(element)` reads a snapshot for rendering code that
already manages updates. A brand class alone can style the local tree. Use
the corresponding `data-elea-theme` attribute where a portal must retain
that brand.


## Regional density

Set `data-elea-density="compact"`, `"standard"` or `"comfortable"` on a section
to coordinate its controls, field label and help spacing, menu items, action bars
and table rows. A nested section can select its own density. Dialogs, sheets
and notifications inherit the nearest setting at their origin, including changes
while they are open. The reading rhythm and the brand's shape are independent.

```tsx
<section data-elea-density="compact">
  <Field label="Title">{control => <Input {...control} />}</Field>
  <Table label="Articles">{/* headings and rows */}</Table>
  <Button>Save</Button>
</section>
```

An explicit table `density="sm"` or `density="md"` sets the row padding for
that table. Control sizes still describe the hierarchy inside the region.
A host's explicit `--elea-control-height` takes precedence. Omit the regional
attribute for the original spacing of each component and treatment.

## Scoped control styling

The released control styles accept optional CSS custom properties on the
control or a surrounding region. Apply a treatment without changing the
brand tokens that supply colors and type. Omitting the optional properties
keeps the built-in size and interaction styles. Keep the host's box-sizing
rules in force. Use border-box on controls to align their outer heights.

| Properties | Controls |
| --- | --- |
| `--elea-shape-action`, `--elea-shape-control`, `--elea-shape-surface`, `--elea-shape-indicator` | Optional theme profiles for buttons, fields, panels and compact selections. Accept CSS `border-radius` shorthands, including elliptical corners. |
| `--elea-control-height`, `--elea-control-padding-inline`, `--elea-control-font-size` | Button, IconButton, Input, Select trigger, and tab button. Textarea takes inline padding and font size, with `--elea-textarea-min-height` for its block size. |
| `--elea-control-radius`, `--elea-control-border` | Radius for actions, fields, the Select trigger and segmented tabs. Border color for outline actions, fields and the Select trigger. A host radius overrides the theme shape and the medium Button radius. |
| `--elea-button-radius-sm`, `--elea-button-radius-md`, `--elea-button-radius-lg` | Corners for explicit Button radii. By default, Square shape profiles use 0.25, 0.375 and 0.75 rem. Other themes use their scalar sm, md and xl radii. With `buttonRadiusScale: "profile"` in the brand, each step follows the active action shape. Omitting the Button's `radius` uses the full action shape. |
| `--elea-control-surface`, `--elea-control-outline-surface`, `--elea-control-hover-surface` | Field and alternate tab track fill, outline action fill, and hover color for enabled fields, outline actions and tabs. Filled action colors still follow their semantic variant. |
| `--elea-field-border-width` | Border width on Input, Textarea and the Select trigger. Accepts the CSS border-width shorthand. |
| `--elea-control-edge`, `--elea-control-press-shadow` | A resting box shadow on actions and fields and a selected segment. The press shadow applies to primary, secondary, tertiary and outline buttons. An explicit Button shadow takes precedence at rest. |
| `--elea-control-focus-outline`, `--elea-control-focus-shadow` | Full CSS outline shorthand for controls, navigation and interactive cards, and box-shadow for field focus. Retain a visible focus indicator. |
| `--elea-tabs-font-family`, `--elea-tabs-selected-surface`, `--elea-tabs-panel-padding` | Tabs font, selected surface and block-axis panel padding. |

Precision uses segmented tabs, Editorial uses an underline, and Obsidian uses a rail.
Set `presentation` on Tabs or TabList to choose a treatment explicitly. Standalone
Tabs and browsers without CSS style queries use an underline when the prop is omitted.
Each presentation uses the same selection, keyboard, disabled and ARIA behavior.

```css
.review-controls {
  --elea-control-height: 2.625rem;
  --elea-control-padding-inline: .875rem;
  --elea-control-radius: .5rem;
  --elea-control-surface: var(--elea-color-surface-subtle);
  --elea-control-focus-outline: 2px solid var(--elea-color-focus);
}
```

To change the height or font of a single size, scope the override to those controls.
The built-in editions retain each component’s size scale. The medium disc has a
44px target by default for touch controls.

For portal controls, declare those variables on the theme attribute that
the portal copies. A class or inline variable on a source ancestor only
affects that DOM subtree.

## Measurement displays

Import `MeasurementPlot`, `MeasurementMap`, `MeasurementLog` and
`MeasurementRecord` from `@alien6-studio/elea-ui/measurement`. The normal
UI stylesheet includes their styles. A partial CSS integration can import
`@alien6-studio/elea-ui/css/measurement.css`.

The plot draws intervals and points on a shared horizontal scale. Supply
the unit formatter and an accessible label, and provide exact values in a
caption or a companion table. The map prints values in a two-column grid
and normalises shading against the supplied or displayed maximum. The log
renders host-selected records, and the record surface wraps preformatted
text. Each forwards its ref and native attributes to its figure, list or
preformatted element. Applications own the dataset, selection and consent.

## Banners

`Banner` presents a page announcement with an optional title, image and action.
Pass `dismissLabel` for a close action. Set `restoreLabel` when readers should be
able to bring the message back. `onDismiss` is called when it is hidden. Native
attributes, `className`, styles and the forwarded ref target the outer `div`.

```tsx
import { Banner } from "@alien6-studio/elea-ui";

<Banner tone="warning" title="Publishing pauses on Sunday"
  dismissLabel="Hide maintenance notice">
  Publishing resumes at 06:30 UTC.
</Banner>;
```

The full UI stylesheet includes the component. For a partial integration,
import `@alien6-studio/elea-ui/css/banner.css` with the tokens stylesheet.

## Code blocks

`CodeBlock` renders a string as literal, selectable source inside `pre` and
`code`. Native attributes, `className`, styles and the forwarded ref target the
focusable `pre`. Pass `language` for a language class, and `copyLabels` for a
copy icon in the header with localised feedback. If the clipboard cannot be
written, the icon selects the source for manual copying.

```tsx
import { CodeBlock } from "@alien6-studio/elea-ui";

<CodeBlock code={source} language="tsx" aria-label="Example source" />;
```

The full UI stylesheet includes the component. You can also import
`@alien6-studio/elea-ui/css/code-block.css` with the tokens stylesheet.

## Design experiments

Declare the design values and the fallback in application code. A resolver
chooses the arm by key. Each variant can contain component props, layout
choices or values for a local theme.

```tsx
import { defineExperiment, resolveExperiment } from "@alien6-studio/elea-ui/experiments";
import { createCodeSignalResolver } from "@alien6-studio/elea-ui/experiments/code-signal";

const notice = defineExperiment({
  key: "notice-density",
  revision: "1",
  fallback: "standard",
  variants: { standard: { density: "standard" }, compact: { density: "compact" } },
});

// In the server entry point, using host configuration and a stable subject ID.
const resolve = createCodeSignalResolver({ origin: config.origin, apiKey: config.apiKey });
const snapshot = await resolveExperiment(notice, subject, resolve);
```

Pass the plain JSON snapshot to `<ExperimentProvider initial={snapshot}>` for
both the server render and hydration. A child calls `useExperiment(notice)`
and uses `value.density`, for example on `data-elea-density`. Use
`readExperiment(notice, snapshot)` when reading outside React. Nested providers
can scope multiple experiments. Set a new React `key` on the provider when the
application intentionally starts a new assignment, such as a new session.

Other providers implement `ExperimentResolver`, a function that receives
`{ key, revision, subject }` and returns a declared arm key or `null`.
Without a subject or usable assignment, ELEA uses the fallback. Change the
revision when the local design changes. The host keeps the provider's arm keys,
allocation and experiment lifecycle aligned with that revision.

`useExperiment` and `readExperiment` return an `experiment` field compatible
with Observe's event context. A host that has granted collection can add the
field to the design context for registered interactions. Fallbacks carry
`experiment: null`. The public snapshot contains the key, revision, arm and
origin. The subject ID and provider credentials stay on the server.

## Data tables

Import `DataTable` from `@alien6-studio/elea-ui/data-table`. The normal UI
stylesheet includes its styles. A partial CSS integration can import
`@alien6-studio/elea-ui/css/data-table.css`, which brings the Table, Button
and Checkbox rules with it. `Table` stays the choice for a layout of your
own.

```tsx
import { DataTable, csvFormat } from "@alien6-studio/elea-ui/data-table";

<DataTable
  label="Print runs"
  columns={[
    { id: "title", header: "Edition", value: (run) => run.title, rowHeader: true, sortable: true },
    { id: "copies", header: "Copies", value: (run) => run.copies, numeric: true, sortable: true },
  ]}
  rows={runs}
  rowId={(run) => run.id}
  selectable
  detail={(run) => run.notes}
  formats={[csvFormat()]}
  fileName="print-runs"
  labels={labels}
/>
```

A column gives a plain `value`, which sorts and exports, and an optional
`cell` that draws it. Rows without a value come last in both directions.
Sorting and selection are held by the table from `defaultSort` and
`defaultSelection`, or by the host through `sort` and `selection`. The
host supplies every text through `labels`.

Set `columns[i].width` to a number of pixels, a CSS length such as `"14rem"`,
a percentage, or a proportional share such as `"2fr"`. The first declared
width among the visible columns enables fixed layout. Columns without a
width split the remaining space equally (one share each). Selection and
detail controls each reserve 2.5rem. Set `tableMinWidth="48rem"` to choose
when the region scrolls horizontally. The automatic minimum reserves the
declared lengths and 8rem per flexible column. With automatic layout, opening
a heading checklist holds the measured widths until the checklist closes.

`showSortIndicators` on either `Table` or `DataTable` gives every sortable
heading a muted arrow. The active arrow stays solid. Style the whole heading
band with `.elea-table > table > thead > tr > *`, including control cells.
Checklist options keep their casing, normal letter spacing and body weight.

Enable `responsive={{ cardsBelow: 420, columnMinWidth: 160 }}` to adapt to the
table’s **container width in CSS pixels**. Set positive `priority` values
on columns that can fold. Larger numbers fold first. Leave action columns
unranked to keep them beside the row name. The width budget reserves room
for selection and disclosure controls. The full table uses `tableMinWidth`.
After folding, the remaining columns determine the minimum width. Expanded rows show the folded
fields followed by any custom `detail`. Below `cardsBelow`, cards show values
under their labels, including custom cell controls. Sort buttons and checklists
for folded columns appear above the table and all column controls appear above
the cards. Selection, paging and server callbacks work across presentations.
The server renders a native table until the browser measures its container.

Use `statusVisibility="sr-only"` to announce row and selection counts without
reserving a toolbar row. Export buttons and export errors remain visible.
Set `labels.footerSummary` to a formatter such as `total => total + " entries"` to show a footer
at any page size. It receives the filtered count or the server’s `rowCount`.
When paging is enabled, this label replaces the standard pagination summary.

Each group of `labels` beyond the basics switches a tool on: `search` adds a
quick search (case and accent insensitive, over the shown columns), `filters`
a panel of conditions per column (`contains`, `equals`, comparisons for
`numeric` columns, `empty`), `columns` a list that hides columns, `density` a
compact switch, and `pagination` page controls once `pageSize` is set
(`pageSizes` lets the reader choose). Each has a held and a default form
(`search`/`defaultSearch`, `filters`, `hidden`, `page`, `pageSize`). Any change
of search, filters or sort returns to page 1. With `serverSide` the table
shows the `rows` it is given, counts `rowCount` and leaves sorting, filtering
and slicing to the host, which listens to the change callbacks.

Add `columnFilter: { options: [{ value: "paid", label: "Paid" }] }` to a
column for a checklist beside its heading. Option keys are strings. By
default the checklist matches the column's plain value. Set
`columnFilter.value: row => row.tags` to match any checked tag. Active
checklists combine with each other, the search and the filter panel.
Selecting all enabled options restricts the field to those values.
Clearing a checklist removes the restriction, including for missing values.

For a cell containing two dates, supply a `facts` array on the column.
Each fact takes `{ id, header, value, sortable, columnFilter }`. Give every
column and fact a unique id. A fact can sort by a full date and filter by
year through a separate `columnFilter.value` accessor. The parent column's
value still supplies the export. One sort key is active at a time.

`columnFilters` and `onColumnFiltersChange` control a record of checked
string keys, indexed by column or fact id. Use `defaultColumnFilters` for an
initial selection. With `serverSide`, send that record, `sort.column` and
`sort.direction` with the page request, and supply options from the full
dataset. In a composed table, use
`<TableHeaderCell onSort={sort} actions={<TableColumnFilter label="Status" options={options} value={keys} onChange={setKeys} />}>Status</TableHeaderCell>`.
The UI entry exports both parts. When importing individual sheets, load
`css/table.css` and `css/table-column-filter.css`.

Each entry of `formats` adds an export button. A file holds the selected
rows, or every filtered row when none is selected, in the order shown and
without the hidden columns.
`csvFormat({ delimiter, bom, escapeFormulas })` writes RFC 4180 CSV with a
byte order mark. Text that starts with `=`, `+`, `-`, `@`, a tab or a
carriage return gets a leading apostrophe, so a spreadsheet shows it
instead of running it; pass `escapeFormulas: false` when another program
reads the file. A format is an object with `label`, `extension`,
`mimeType` and `write(sheet)`, so an application can add its own.
`serializeCsv` and `parseCsv` are exported for use on their own.

## Reader controls and rendering

The `@alien6-studio/elea-ui/editorial/reader` entry binds a labelled native control to a drawing. Each binding paints the initial value and returns a function that removes its listeners. The reader can select every position with reduced motion enabled.

| Binding | Effect |
| --- | --- |
| `bindReaderRange(input, axis, paint)` | Scrub a quantity with the pointer or arrow keys. An axis has `min`, `max`, `step` and `initial`. Aperture turns its light from −24° to +24° in 12° stops. |
| `bindReaderToggle(button, initial, paint)` | Switch between two registered layers and expose the state through `aria-pressed`. Impressions lifts the violet printing pass. |
| `bindReaderSteps(previous, next, axis, paint)` | Move one stop in either direction and disable the button at each boundary. Supply an initial stop on the grid or its last endpoint. |

The `@alien6-studio/elea-ui/editorial/plates` entry renders `lightPlate(angle, distance)` and `weavePlate({ winding, threads, phase })` as standalone SVGs. Light takes −24° to +24° and a receiver distance of 1.4–4 model units. Weave takes 2–120 threads, phase 0–360° and a winding of 2:3, 3:5 or 1:4. With 1:4 the phase compensation vanishes and the drawing stays still. For pixel-based print treatments, `reliefCoverage(luminance, x, y, toneWeight, frequency)` and `screenCoverage(luminance, x, y, pitch, negative)` return ink coverage between zero and one for normalised source luminance.

```js
import { bindReaderRange, studioOperations } from "@alien6-studio/elea-ui/editorial/reader";
import { lightPlate } from "@alien6-studio/elea-ui/editorial/plates";

const disconnect = bindReaderRange(slider, studioOperations.aperture, degrees => {
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(lightPlate(degrees, 1.9));
  output.value = degrees + "°";
});
```
