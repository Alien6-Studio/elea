# @alien6-studio/elea-tokens

Design tokens for ELEA, available as CSS, JavaScript and DTCG 2025.10 interchange files.

Import `@alien6-studio/elea-tokens/editorial.css` for the fluid `masthead` and `chapter-title` type roles and self-hosted Source Serif 4. The upright and italic Latin variable fonts come from Fontsource 5.3.1. Their licence is included in `dist/fonts/SourceSerif4-LICENSE.txt`. [Source Serif project](https://github.com/adobe-fonts/source-serif)

The JavaScript entry points are ES modules. For Jest with `next/jest`, add `@alien6-studio/elea-tokens` to `transpilePackages` when testing a JavaScript import such as `@alien6-studio/elea-tokens/brand`.

## What you get

- `dtcg/2025.10/elea.tokens.json` and `dtcg/2025.10/elea.dark.tokens.json` each contain a complete theme for external design-token tools.
- `tokens/elea.tokens.json` and `tokens/elea.dark.tokens.json` expose ELEA's original CSS-oriented JSON. The second file contains only overrides and refers back to the first. Existing integrations can keep using these paths.
- `elea.css`: the runtime stylesheet. Every token is a custom property on `:root`
  (`--elea-color-text-default`, `--elea-space-4`, `--elea-radius-lg`,
  `--elea-motion-duration-base`, `--elea-motion-easing-standard`...); the dark overrides apply
  under `prefers-color-scheme: dark` unless the page sets `data-theme="light"`, and always under
  `data-theme="dark"`.
  Its rules sit in the cascade layer `elea.tokens`, as do those of `editions.css`.
- `theme.css`: a Tailwind v4 `@theme inline` block whose utilities read the runtime variables, so
  `text-elea-text-muted`, `bg-elea-surface-subtle`, `rounded-elea-lg` or `p-elea-4` follow the
  active theme, including overrides on a parent element.
- `tailwind`: the same utilities as a Tailwind v3 preset (`eleaPreset`, the default export), and
  `shadcnPreset`, which points the shadcn/ui names (`bg-primary`, `text-muted-foreground`,
  `border-input`, `rounded-md`) at Elea tokens. Colours keep opacity modifiers such as `/50`.
- `shadcn.css`: the shadcn/ui variables (`--background`, `--primary`, `--border`, `--ring`,
  `--radius`...) as aliases of Elea tokens, for Tailwind v4 projects.
- TypeScript: `tokens`, `darkTokens`, `cssVar("color.text.default")` and the functions that
  produce all of the above (`toStylesheet`, `toTailwindTheme`, `toTailwindPreset`,
  `toShadcnAliases`, `toShadcnPreset`) for custom themes.

## DTCG 2025.10 interchange

Choose one document as the input to your tool. Dimensions carry a number and a unit, colors carry sRGB components and alpha, and each shadow layer has its own offsets, blur, spread and color. Aliases retain their named targets so editing a primitive updates the roles that reference it. Both exports target the [DTCG Format](https://www.designtokens.org/tr/2025.10/format/) and [Color](https://www.designtokens.org/tr/2025.10/color/) modules for October 2025.

These export paths were added in 0.1.3. To reproduce the check, use Node.js 22 or later at the root of a checkout.

```sh
npm ci
npm run export:dtcg -w packages/tokens
npm run test:dtcg
```

`export:dtcg` writes both JSON files to `packages/tokens/dist/dtcg/2025.10/`. The test installs Style Dictionary 5.8.0 from the example's lockfile, reads the package exports and writes `light.css` and `dark.css` under `artifacts/examples/dtcg/`. It compares every token path, type, computed CSS value and alias target with the source. For example, the `100ms` duration becomes the equivalent `0.1s`, and both layers of `shadow.md` retain their negative spreads.

In the generated light CSS, two declarations show how a primary swatch reaches a button. The example changes that swatch and verifies that both roles take its new color. [Runnable example](../../docs/examples/dtcg/qualify.test.mjs)

```css
--color-info: var(--color-primary-600);
--color-action-info: var(--color-info);
```

The following command uses `uvx` to validate both files against the pinned JSON Schema.

```sh
uvx --from check-jsonschema==0.39.0 check-jsonschema \
  --schemafile https://www.designtokens.org/schemas/2025.10/format.json \
  packages/tokens/dist/dtcg/2025.10/*.tokens.json
```

## Use

```css
@import "@alien6-studio/elea-tokens/elea.css";
/* Tailwind v4 projects, after the tailwindcss import */
@import "@alien6-studio/elea-tokens/theme.css";
```

`elea.css` loads ELEA Sans from the package. Its upright and italic faces support
weights 100–900. To use your own typeface, override `--elea-font-family-sans`
for controls and `--elea-font-family-content` for reading. To load the faces
independently, import `@alien6-studio/elea-tokens/fonts/elea-sans.css`.

Vite emits the WOFF2 assets when it builds the stylesheet. With the standalone
Tailwind CLI, copy the two `.woff2` files from
`node_modules/@alien6-studio/elea-tokens/dist/fonts/` beside your compiled CSS.

Override tokens on `:root` or within a container, anywhere in your own styles: a rule outside
any cascade layer wins over the `elea.tokens` layer whatever the import order. Use the paired
`--elea-color-action-primary-text` and `--elea-color-action-secondary-text`
properties for labels on filled actions. Check contrast when overriding a pair.

Override `--elea-color-success`, `--elea-color-info`, `--elea-color-warning`, or
`--elea-color-danger` on a theme to recolor the corresponding buttons, badges,
alerts and toasts. Set the override on the theme selector so portaled surfaces
receive it too.

A custom theme joins the same layer with `toStylesheet(tokens, { layer: "elea.tokens" })`, or
with `inLayer("elea.tokens", css)` for a stylesheet you already hold. With Tailwind v4, declare
`@layer theme, base, elea, components, utilities;` before the imports; see
[`@alien6-studio/elea-ui`](../ui#with-tailwind).

## Tailwind v3

```ts
// tailwind.config.ts
import elea from "@alien6-studio/elea-tokens/tailwind";

export default { content: ["./src/**/*.{ts,tsx}"], presets: [elea] };
```

On Node.js versions that support loading ES modules with `require()`, a CommonJS config can use
`const { eleaPreset } = require("@alien6-studio/elea-tokens/tailwind")` and `presets: [eleaPreset]`.
Tailwind v3 utilities are in no cascade layer, so a utility on an Elea component wins wherever `elea.css` is
imported.

## Projects built on shadcn/ui

Existing components keep their class names and take Elea's colours, dark mode and corners.

- Tailwind v4: import `@alien6-studio/elea-tokens/shadcn.css` after `elea.css` and delete the
  `:root` and `.dark` blocks that declared the palette. Your `@theme inline` block stays.
- Tailwind v3: add `shadcnPreset` to `presets` and delete the `hsl(var(--primary))` colours and
  the `borderRadius` entries from the config, along with the palette in your global stylesheet.

```ts
import elea, { shadcnPreset } from "@alien6-studio/elea-tokens/tailwind";

export default { content: ["./src/**/*.{ts,tsx}"], presets: [elea, shadcnPreset] };
```

`secondary`, `muted` and `accent` map to Elea's muted surface and `primary` to the brand fill.
The chart and sidebar variables have no Elea counterpart and stay yours. An alias resolves
where it is declared: `shadcn.css` covers the root, `data-theme` containers and the three
editions; for your own brand class, emit `toShadcnAliases(".journal")` next to its theme.

## Interface density

The runtime stylesheet includes three regional spacing profiles. Set
`data-elea-density="compact"` on a workspace, `"comfortable"` on a roomy
form or `"standard"` to reset an inner region. Each profile defines
`--elea-density-control-offset`, `--elea-density-field-gap`,
`--elea-density-action-gap` and `--elea-density-table-padding`.
The brand generator's `rhythm` still controls reading text. See the
[UI density example](../ui#regional-density).

## Local appearance

Set `data-elea-appearance="light"`, `"dark"` or `"auto"` on an HTML container
or as a JSX attribute. `auto` uses the browser's preferred color scheme, even
when the host document forces the other mode. Omit the attribute to inherit
the nearest active local scope. An absent local scope follows the existing
document `data-theme` and system rules for Elea colors.

```tsx
<section data-elea-theme="journal">
  <aside data-elea-appearance="light"><Button>Light action</Button></aside>
  <aside data-elea-appearance="dark"><Button>Dark action</Button></aside>
</section>
```

Load `elea.css` and the stylesheet for the brand. Use one brand name for both
panels. Brand and appearance follow their respective nearest scopes. The
local appearance chooses the semantic color pairs and sets native
`color-scheme`. A generated brand adapts its link, focus and info hues using
its own palette. Brand typography, geometry and filled action palettes still
use the configured values. Host overrides on the local scope win outside
Elea's cascade layers. For custom color pairs, place your CSS under that scope,
including the attribute selector that a portaled surface will receive.

Local appearance uses CSS `light-dark()`. Browsers without support retain the
existing document appearance. Tailwind utilities resolve the active Elea
tokens, and the built-in shadcn bridge rebinds its aliases at each local scope.
When generating custom CSS with `toStylesheet`, enable `localAppearance` and
supply light and dark color tokens to emit the same mechanism.

## Publication themes

Import `@alien6-studio/elea-tokens/editions.css` after `elea.css` and set
`data-elea-theme="precision"`, `"editorial"` or `"obsidian"` on a section to use a preset. The classes
`elea-precision`, `elea-editorial` and `elea-obsidian` do the same; the attribute is also what a dialog or
a toast of `@alien6-studio/elea-ui` copies from its container when it is rendered outside it.

The theme studio uses the same generator available at `@alien6-studio/elea-tokens/brand`.
Start from Precision, Editorial or Obsidian and choose a six-digit brand colour, corner style,
reading typeface and density. Generate the CSS once at build time and load it with
Elea’s styles. The optional second argument names the theme: `"journal"` answers to
`data-elea-theme="journal"` and to `class="journal"`.

```ts
import { brandPalettes, editions, makeBrandTheme } from "@alien6-studio/elea-tokens/brand";

const { css, palettes } = makeBrandTheme({ ...editions.Editorial, ...brandPalettes.Plum }, "journal");
// Write css to a stylesheet and set data-elea-theme="journal" on the publication.
// palettes.primary and palettes.secondary contain { step, value } swatches.
```

The viewer reads the resulting font, line height and measure. Named editions
also supply light and dark surfaces, readable text and control treatments.
Spreading an edition keeps those choices while replacing its brand colour,
type or corners. Pass a brand configuration without an edition to use just
your own colour and type settings on the host’s surfaces.

`brandPalettes` offers Emerald, Cobalt, Copper, Plum and Lagoon. Each pair sets
only `seed` and `accent`. The generated `palettes.primary` spans 50–950 and
`palettes.secondary` spans 50–900. The exact seed and accent occupy step 500
and supply the default action fills. If a custom stylesheet used primary 600 or
secondary 700 to reference the entered brand colour, use the 500 step or the
corresponding `--elea-color-action-*` property. The ordered primary hex values
are also available in `colours`. Without an edition or accent,
`palettes.secondary` is empty and the CSS inherits that scale from the host.

Three optional fields open a theme to an existing identity: `font` takes the product's own
interface font as a CSS stack, `accent` a second six-digit colour that drives the secondary
ramp, and `radius` a free corner in `rem` or `px` that replaces the `corner` steps.

```ts
makeBrandTheme({ ...editions.Precision, seed: "#0f766e", accent: "#f2c94c", font: "var(--font-inter), system-ui", radius: "0.625rem" }, "product");
```

`grounds` names fixed colours a page is painted on, such as a gallery wall or a sheet of
paper. Each becomes `--elea-ground-<name>`, and `data-elea-ground="<name>"` paints an element
with it. On that element the theme picks a text, muted, subtle and link colour of at least 4.5:1,
an accent as close to its seed as the ground allows at 4.5:1, and an accent border at 3:1.
A ground written as `{ ground, ink }` keeps the design's own text colour instead; the theme
refuses an ink below 4.5:1 on its ground.

```ts
makeBrandTheme({ ...editions.Editorial, seed: "#55524d", accent: "#9e1b24", grounds: { wall: "#bdbdb9", paper: { ground: "#f6f5f1", ink: "#1a1917" } } }, "monograph");
```

## Reference colours and semantic roles

`makeBrandTheme(createThemeProfile("braise"))` from the brand entry point generates
scoped CSS for Braise. Each profile
combines a colour scheme with a reading typeface, density, corner shape and
control treatment. Inspect these choices on `colorThemes.braise.profile`.

Named profiles supply four CSS shapes for actions, fields, surfaces and selection
indicators. For example, Réserve pairs a curved ultramarine action with a quiet
rectangular field. Use `--elea-shape-action`, `--elea-shape-control`,
`--elea-shape-surface` and `--elea-shape-indicator` as complete CSS
`border-radius` values. For a custom surface, use
`border-radius: var(--elea-shape-surface, var(--elea-radius-xl))`.
The scalar radius tokens remain lengths for individual corners and calculations.
A custom `radius`, a different `corner` preset, or `shape: undefined` returns
the profile to its scalar radii. Changing only the colours preserves the shape.
See the [runnable nine-profile example](../../docs/examples/theme-shapes.mjs).

Button's explicit `sm`, `md` and `lg` radii are uniform by default. To preserve
the profile’s curves at each step, opt in when generating the theme:

```ts
makeBrandTheme({ ...createThemeProfile("reserve"), buttonRadiusScale: "profile" }, "product");
```

Small and medium scale each axis and cap to 50% and 75% of its original value.
Large uses the profile’s action shape. For a full capsule the smaller steps
scale from a maximum of 1.5em. A silhouette below 0.25rem would put these steps
less than a pixel apart, so it keeps the uniform scale. To supply your own shapes, set
`--elea-button-radius-sm`, `--elea-button-radius-md` and `--elea-button-radius-lg`
as complete CSS corner values on your scope or Button.

Set `controls` to `"flat"`, `"raised"` or `"inset"` to change the treatment
of buttons, fields and tabs independently of the palette.

`applyColorTheme(editions.Editorial, "rasance")` from the brand entry point applies
a colour theme while keeping the edition’s typography, spacing and corners.
Import `colorThemes` from the palette entry point to inspect each theme’s seven
key colours and its surface family.

| Profile ID | Primary, secondary and tertiary at 500 |
| --- | --- |
| `rasance` | Carbon, ivory, graphite |
| `reserve` | Ultramarine, chalk blue, ink violet |
| `braise` | Apricot, madder, dusty rose |
| `hors-champ` | Petrol, sky, vermilion |
| `hors-registre` | Tangerine, hot pink, turquoise |
| `echappee` | Signal red, stencil black, stone |
| `grand-bain` | Pool blue, stucco pink, diving-board yellow |
| `ponctuation` | Pumpkin yellow, jet black, sea grey |
| `lisiere` | Bay green, fabric pink, foliage |

These profiles use `Gray` for backgrounds, fields, menus, body text and borders.
Default surfaces run from white in light mode to `#151515` in dark mode.
Fjord, Cyanotype, Signal and Vellum retain their original surface families.

Import `colorFamilies` and `colorSteps` from `@alien6-studio/elea-tokens/palette`
to browse ELEA’s sixteen hue families. Each family contains eleven sRGB swatches
from 50 (lightest) to 950 (darkest). For surfaces, `surfaceFamilies` also
includes Gray, Ivory, Porcelain, Madder and Chalk. CSS-only consumers can import
`@alien6-studio/elea-tokens/palette.css` and use properties such as
`--elea-palette-amber-200`.

```ts
import { editions, makeBrandTheme } from "@alien6-studio/elea-tokens/brand";

const { css, roles } = makeBrandTheme({
  ...editions.Precision,
  palette: {
    primary: { family: "Amber", step: 200 },
    secondary: { family: "Cobalt", step: 700 },
    tertiary: { family: "Violet", step: 500 },
    success: { seed: "#176c50" },
    neutral: "Slate",
  },
}, "journal");
```

An explicit reference assignment replaces the step-500 fill with the exact
selected shade. `makeBrandTheme(brand).roleScales` exposes the full 50–950
scale of each seeded or reference role. An inherited role has no entry.
For both seeded and reference colours, the foreground maintains
4.5:1 contrast across the resting, hover and pressed fills. Each action also has
a tinted container, a foreground for that container, and a readable ink for use
on the theme’s surfaces. Inspect the resolved hex values in `roles.primary?.light`
and `roles.primary?.dark`. In CSS use `--elea-color-action-primary` and the
suffixes `-text`, `-hover`, `-pressed`, `-container`, `-on-container` and `-ink`.
The same properties exist for secondary, tertiary, success, info, warning and
danger. Iterate `brandColorRoles` from the brand entry point to inspect them.
Tertiary and feedback roles accept an independent `{ family, step }` or
`{ seed: "#rrggbb" }` assignment. Existing status properties such as
`--elea-color-warning` use the assigned role’s readable ink, so icons, badges,
alerts and toasts follow the same choice. A neutral assignment maps the selected
family to the surface, text and border properties in both appearances.

Each assignment is optional. Editions start with Violet 500 as tertiary. Their
default feedback follows the existing status colours, including the edition’s
primary-derived info tone. Status action properties are optional CSS overrides.
For example, `background: var(--elea-color-action-warning, var(--elea-color-warning))`
lets a nested host override its warning colour when the theme has no warning assignment. A brand with no edition inherits unassigned tertiary
and feedback roles from its host. It also inherits secondary if it has no accent. The generated CSS includes reference values for
standalone use. If you override reference swatches in CSS, check contrast for
the new values.

## Groups

`color` (neutral, primary, secondary scales; success, warning, danger, info; semantic text, surface,
border, focus), `font` (family, size, weight, leading), `space`, `radius`, `shadow`, `size`.

## Interface typography

Import `@alien6-studio/elea-tokens/elea.css` and `@alien6-studio/elea-tokens/typography.css`.
Set `data-elea-type` on the element that renders the text. Choose its HTML heading level separately.
The following are the defaults at a 16px root. A scoped reading theme supplies its own body family, size, leading and measure.

| Role | Use | Size / weight | Line height | Tracking | Maximum measure |
| --- | --- | --- | --- | --- | --- |
| `display` | Opening headline | 48px / 600 | 1.05 | −.045em | 18ch |
| `page` | Page title | 36px / 700 | 1.1 | −.035em | 28ch |
| `section` | Section heading | 24px / 600 | 1.25 | −.02em | 38ch |
| `reading` | Body copy | 18px / 400 | 1.625 | Normal | Reading measure token |
| `label` | Field or action label | 14px / 500 | 1.5 | Normal | Container |
| `data` | Dates and numeric values | 14px / 500 | 1.5 | Normal | Column |
| `annotation` | Source or figure note | 12px / 400 | 1.5 | .01em | 56ch |

The data role requests lining, tabular figures. Align comparable amounts to the end of their column and format units, dates and currencies for the reader’s locale. Keep identifiers as strings to preserve leading zeroes.

## Qualify a theme

Import `qualifyTheme` and `compareThemeReports` from `@alien6-studio/elea-tokens/qualification`.
The Studio’s **Download contrast report** exports the same JSON. Each record includes the resolved foreground, background, full-precision contrast ratio, threshold and outcome. A complete named profile has 56 checks across seven roles, two appearances and four states. Unassigned roles are listed separately because they inherit their colours from the host.

From a source checkout, generate two reports and inspect the changes:

```sh
npm ci
npm run build:packages
node docs/examples/qualify-theme.mjs --profile reserve > reserve.json
node docs/examples/qualify-theme.mjs --profile braise --previous reserve.json > braise.json
```

Pass `--theme path/to/brand.json` to use your own `BrandTheme`. A colour pair below 4.5:1 sets the command’s exit status to 1 and is included in the output. Diff entries are keyed by role, appearance and state, with the previous and current pair. The comparison lists changed theme settings, including typography and shape.

The colour report uses the [WCAG relative luminance calculation](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) on the generated sRGB values. Browser styles, host overrides, focus indicators, images and document accessibility require separate checks. The site’s Playwright `theme-proof.spec.ts` records actual button foregrounds and backgrounds at rest, on hover and on press, and field, button and row measurements at all three densities. Its declared matrix covers Réserve and Rasance in light and dark across Chromium, Firefox and WebKit. Each result identifies the engine, version, viewport and component states exercised. To deliver a combined report, supply matching Playwright files from that build. Repeat `--evidence` for additional configurations:

```sh
node docs/examples/qualify-theme.mjs --profile reserve --evidence path/to/theme-proof.json > qualified.json
```

The command checks the recorded profile configuration and tokens version, retains the original run metadata and returns a failing status for unsuccessful measurements. Use results from the same library and site revisions as your delivery.

## Sample a chromatic field

The optional fields entry has no React or DOM dependency. Import the atlas recipes separately from `@alien6-studio/elea-tokens/fields/collection`. Their order is the published colour sequence. Each composition exposes its published `field`, including its ink screen. Omit `material` to sample the underlying colour. A material can declare an opaque `ink`, a frequency measured across the shorter frame edge (`scale: "short-edge"`) and an end fade expressed as a fraction of the frame height.

```ts
import { compileField, cssBackground, qualifyRegion, rasterize, toDTCG, type Field } from "@alien6-studio/elea-tokens/fields";

const dusk: Field = {
  ground: "#183237",
  layers: [{
    kind: "linear", angle: 90, space: "srgb-linear",
    stops: [{ position: 0, color: "#183237" }, { position: 0.72, color: "#456257" },
            { position: 1, color: "#dcc194" }],
  }],
};
const frame = { width: 640, height: 360 };
const linearPixel = compileField(dusk, frame)(0.25, 0.5);
const region = qualifyRegion(dusk, frame, { x: 0, y: 0, width: 0.3, height: 1 }, "#ffffff");
const rgba = rasterize(dusk, frame, "clip", true);
const tokenGroup = toDTCG(dusk);
const background = cssBackground(dusk);
```

Paint the array of layers from ground to foreground. Frames are in pixels, sample points and stop positions are normalized. Equal adjacent stop positions form a cut. Angles increase clockwise from noon. Radial layers take a centre and two radii, each in units of its respective frame dimension. A mesh takes a rectangular array of at least two rows and two columns of colour vertices. Each cell blends bilinearly in premultiplied linear sRGB. Supported colour inputs are hex RGB or RGBA and numeric DTCG-style values in sRGB, linear sRGB, Display P3, Oklab and Oklch. Ramp interpolation uses the selected space, then source-over composes the layers in linear sRGB.

`qualifyRegion` reports a continuous lower bound for a solid or a single opaque in-gamut linear-sRGB linear ramp using clipping. Other cases report a sampled minimum, grid size and distinct verdict. Both concern the reference field before raster quantization. `rasterize` returns opaque RGBA8 pixels for a positive integer frame of up to 16,777,216 pixels. `cssBackground` returns a native background shorthand or `null` for meshes, active mosaics and print treatments. Browser alpha composition and gamut mapping can differ from the reference.

Set `field.mosaic` to e.g. `{ shape: "diamonds", cells: 6, mix: 0.9 }` to sample the field through a regular tiling. Shapes include squares, staggered bricks, paired triangles and diamonds. The shorter frame edge defines the pitch (2–80 grid units). At mix zero the field is continuous. At one each tile samples a single representative point. Active mosaics use the reference raster and sampled regional contrast. The DTCG group extension preserves these parameters.

`toDTCG` emits standard 2025.10 colour and gradient tokens. Its group extension `com.alien6.elea.chromatic-fields` contains a version and the complete field recipe. Standard consumers can read each ramp and each named mesh vertex colour independently. Reconstruct the drawing by passing the extension’s field to the sampler with the same frame and rendering options.

`getComposition("occultation")` from `@alien6-studio/elea-tokens/fields/collection` resolves the same identifier used in the Atlas, laboratory and token downloads. Each of the 36 entries exposes its smooth colour recipe as `gradient`, the screen and mosaic recipe as `pattern`, and the authored Atlas recipe as `field`. Use `withPattern(plate.gradient, "halftone")` to apply the same print screen to any field. [Gradient API guide](../../site/docs/gradients.md) · [Runnable consumer example](../../docs/examples/gradient-fields.mjs)

### Directional surfaces

`@alien6-studio/elea-tokens/materials` exports the nine surface descriptions, an identity surface, a versioned recipe parser and a CPU renderer. Supply unassociated sRGB bytes and retain the original buffer. The returned raster owns its bytes. Azimuth runs clockwise from up. Scale ranges from 1 to 32 cycles on the shorter edge. Relief, diffusion and intensity range from 0 to 1.

```ts
import { renderSurface } from "@alien6-studio/elea-tokens/materials";
import { rasterize } from "@alien6-studio/elea-tokens/fields";

const size = { width: 256, height: 256 };
const ground = { ...size, data: rasterize(field, size) };
const lit = renderSurface(ground, {
  version: 1, material: "alloy", relief: 0.8, scale: 12,
  light: { direction: 45, diffusion: 0.2, intensity: 1 },
});
```

The material renderer works in linear sRGB and clips at the output boundary. Neutral, zero intensity and zero relief each return an exact copy. Alpha and fully transparent colour bytes are preserved. The studio token document stores this recipe under the root extension `com.alien6.elea.surface`. The field group uses the [gradient API](../../site/docs/gradients.md) and its own geometry extension.

### Visual utilities

Import `@alien6-studio/elea-tokens/visuals.css` to use `gradient-west-window`, `gradient-pumice` and the other 34 catalogue fields directly in HTML. Combine a field with `mask-fade-bottom` on a foreground image. The four edge fades accept `--elea-mask-start` (default 55%). Use `mask-circle` for a centred disc or `mask-none` to remove a mask. Each gradient class contains only the colour layers. Its graphic is served from the stylesheet's sibling `fields/` directory and uses the studio's 256 × 256 reference raster. Preserve those relative paths when copying the sheet without a bundler.

For native Tailwind v4 variants import `@alien6-studio/elea-tokens/tailwind-visuals.css` after Tailwind. For example, `gradient-pumice md:gradient-west-window` changes the field at the medium breakpoint. Tailwind v3 also accepts `require("@alien6-studio/elea-tokens/tailwind-visuals")` in its plugins array. Both integrations embed the selected PNGs into the compiled CSS. The plain sheet serves separate images.
