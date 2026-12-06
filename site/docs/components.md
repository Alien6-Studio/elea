# UI integration

<div id="components"></div>

Add ELEA's React components to your app. [Browse the component gallery](/playground/#/ui).

## Add a button

```tsx
import { Button } from "@alien6-studio/elea-ui";
import "@alien6-studio/elea-ui/bundle.css";

export function DraftActions({ saveDraft }: { saveDraft: () => void }) {
  return <Button onClick={saveDraft}>Save draft</Button>;
}
```

This button inherits its outline from the active theme and uses its primary colour. Set `variant="secondary"` to give it a secondary role, or `effect="ripple"` to change its press gesture. Compare the same button across themes with **Site theme** in the header. [Try Button states](/playground/#/ui/button). A button written in HTML as `class="elea-button"` without a size class is md, so its label keeps its padding from the edge.

Use the UI and tokens packages at the same version. The UI bundle loads both stylesheets.

For a checkout, [build the npm archives](https://github.com/Alien6-Studio/elea/blob/main/docs/release.md) with `npm run check -- --pack-destination artifacts`. Run `npm install` in your app with the paths to both the UI and tokens `.tgz` files.

## Banners and source code

The [Banner guide](/playground/#/ui/banner) shows how to use `Banner` for announcements, service notices and editorial invitations. Use [`CodeBlock`](/playground/#/ui/code-block) for literal source code with a focusable scroll area and optional copy controls.

## Theme

Browse the [colour atlas](/colours/) to explore each theme’s photography and colour scales. The themes set the palette, typography, spacing and control shapes. Reading surfaces are white and light grey, with neutral greys in dark mode. Adjust the theme and download its CSS in [Theme Studio](/playground/#/theme).

Load the downloaded stylesheet after the UI bundle, then set `data-elea-theme="brand"` on your app container. See [how themes reach dialogs, sheets and toasts](https://github.com/Alien6-Studio/elea/tree/main/packages/ui#themes-and-surfaces-outside-their-container).

A theme can name the fixed colours a page is painted on, such as a wall, a paper or a night, with `grounds` in `makeBrandTheme`. Set `data-elea-ground="paper"` on a section: it takes that colour, and its text, links and accent are chosen to stay readable on it, the accent as close to its own colour as the ground allows. To keep a text colour of your own on a ground, write it as `{ ground: "#f7f5f4", ink: "#885047" }`: the theme refuses an ink that does not reach 4.5:1 there. When no shade of the accent reads on a ground, the accent takes that ground's text colour, never a colour from outside the section.

## Tailwind and shadcn/ui

With Tailwind v4, import the bundle in your main stylesheet and declare the layer order. This keeps Preflight below the components and lets utilities override them.

```css
@layer theme, base, elea, components, utilities;
@import "tailwindcss";
@import "@alien6-studio/elea-ui/bundle.css";
```

Add `@alien6-studio/elea-tokens/theme.css` to use ELEA's tokens in Tailwind utilities. See the [Tailwind v3 setup](https://github.com/Alien6-Studio/elea/tree/main/packages/ui#with-tailwind) and [shadcn/ui integration](https://github.com/Alien6-Studio/elea/tree/main/packages/tokens#projects-built-on-shadcnui).

## One sheet per component

For smaller stylesheets, load the tokens once and import the styles for each component you use.

```css
@import "@alien6-studio/elea-tokens/elea.css";
@import "@alien6-studio/elea-ui/css/button.css";
```

See the [stylesheet reference](https://github.com/Alien6-Studio/elea/tree/main/packages/ui#use) for shared sheets and form control refs.

## Motion

Set `data-elea-motion="on"` on a container to enable expressive motion. It respects the visitor's reduced-motion setting. If you import individual sheets, add `@alien6-studio/elea-ui/css/motion.css`. Try the Expressive motion switch in the [gallery](/playground/#/ui).

## Loading states

Use **Show loading states** in the [component gallery](/playground/#/ui) to compare placeholders. Each guide includes the source for its loading example. Wrap the part that fetches data in [`SkeletonRegion`](/playground/#/ui/skeleton/a-region-that-loads) so assistive technology announces a single loading message.

## Footer

The site uses ELEA's `Footer` component. See the [Footer example](/playground/#/ui/footer) for passing your own brand, link groups and signature.
