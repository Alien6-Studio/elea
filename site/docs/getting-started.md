# Getting started

The [editorial workspace](/playground/#/playground) shows how Elea renders and edits the glacier notebook. To build a read-only view of your own document, start with the tokens and content viewer.

## Install the reader

Use a published release to install the reader.

```sh
npm install @alien6-studio/elea-tokens @alien6-studio/elea-content-viewer
```

## Render a document

```tsx
import { ContentView } from "@alien6-studio/elea-content-viewer";
import "@alien6-studio/elea-content-viewer/bundle.css";

<ContentView data={storedDocument} siteHostnames={["members.example.org"]} />;
```

## Fit the host page

The reader bundle loads ELEA Sans by default. Inside a page that already has its own typography, `typography="inherit"` takes that page's family, size, leading and colour, and sizes the headings in proportion to its text.

```tsx
<ContentView data={storedDocument} typography="inherit" />;
```

The heading scale is a set of custom properties, `--elea-content-heading-1` to `--elea-content-heading-6`, with `--elea-content-heading-family` for the family. Set them on a container to keep Elea's typography and change only the scale.

```css
.article {
  --elea-content-heading-1: 2.5rem;
  --elea-content-heading-2: 2rem;
}
```

## Render on a server without a DOM

The default entry sanitizes stored HTML with DOMPurify, which loads jsdom on a server. The `core` entry is the same reader without a sanitizer of its own: it loads neither, and `sanitizer` becomes required.

```tsx
import { createSanitizer } from "@alien6-studio/elea-content";
import { ContentView } from "@alien6-studio/elea-content-viewer/core";

// `purifier` is a DOMPurify instance bound to the DOM your server already has
const sanitizer = createSanitizer(purifier, { links: { siteHostnames: ["members.example.org"] } });

<ContentView data={storedDocument} sanitizer={sanitizer} />;
```

What the sanitizer returns is written to the page as HTML: it is the only thing between stored content and your readers.

For an unpublished checkout, see the [repository instructions](https://github.com/Alien6-Studio/elea#develop) for building and qualifying the npm archives.

## Graphics

[Install the Graphics API and draw an interactive chart from business records](graphics-api.md).

## Design with Claude or Codex

[Download the ELEA design kit](assets/design-system/elea-design-system.zip). It includes the installable skill, public packages, light and dark tokens, fonts, the operations notebook, clean source images and working reader controls. [Make a plate](research/studio-editions/make-a-plate.md) walks through the instruments in the archive.

- **Claude Design.** Start a new design system with Claude, attach the ZIP and ask it to build ELEA from `SKILL.md`, the tokens and the component examples. In a new design, select **+ → Design system → ELEA**. To update it, attach the next kit to the same design system. [Claude setup guide](https://support.claude.com/en/articles/14604397-set-up-your-design-system-in-claude-design)
- **Claude Code or Codex.** Extract the same ZIP into your project's `.claude/skills/` or `.agents/skills/`, respectively. Invoke `/elea-design-system` in Claude Code or `$elea-design-system` in Codex. To update, replace the extracted `elea-design-system` folder. Try asking for a tide chart with one missing reading and a keyboard-accessible button that reveals the measurements.

The [manifest](assets/design-system/manifest.json) identifies the commit, package versions and ZIP checksum. For a development build, sign in to GitHub and download `elea-design-system-<commit>` from the [CI run](https://github.com/Alien6-Studio/elea/actions/workflows/ci.yml) within 30 days. Extract the GitHub download to get the kit and manifest. For a published version that includes the kit, both files are assets of its [GitHub Release](https://github.com/Alien6-Studio/elea/releases).
