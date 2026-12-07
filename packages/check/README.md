# ELEA Check

ELEA Check tells whether a site composes with ELEA or rebuilds it. It reads the pages and page sheets of a
directory, a file or a URL against the vocabulary of the ELEA version it ships with, and with `--browser` it
opens each page in headless Chrome and judges what only a rendered page shows. The
[guide](https://elea.alien6.com/check/) explains each rule.

```sh
npx @alien6-studio/elea-check site/
```

The package shares the version of the ELEA packages and does not depend on them: their vocabulary is read from
their sources when the checker is built and ships as `vocabulary.json`.

## Run it

```sh
elea-check                                  # the current directory
elea-check site/ landing.html               # several targets
elea-check https://example.com/             # a page on the web and its same-origin sheets
elea-check site/ --browser                  # also the rendered pages, at 1440 and 390px
elea-check site/ --composition --widths 1440,768,390
elea-check site/ --extend direction.css --ignore drafts/ --json
```

| Option | Effect |
|---|---|
| `--browser` | Checks the rendered pages in headless Chrome. A directory is served on a local port. |
| `--composition` | With `--browser`, also judges composition. Implies `--browser`. |
| `--widths <list>` | Viewport widths, comma separated. Default `1440,390`. |
| `--chrome <path>` | The Chrome to run. Default `CHROME_PATH`, then the usual install. |
| `--max-rules <n>` | The most rules a page sheet may hold. Default 24. |
| `--ignore <part>` | Leaves out paths containing `<part>`. Repeatable. |
| `--extend <part>` | Reads sheets whose path contains `<part>` as a theme built on ELEA: their classes, properties and values join the vocabulary, and they are not checked. Repeatable. |
| `--json` | Prints `{ findings, pages }` as JSON. |

The exit code is 0 when every page complies, 1 when there are findings, and 2 when the run could not happen
(an unknown option, a missing path, no Chrome).

Sheets inside an ELEA package of the target (a `package.json` named `@alien6-studio/*`) are the vocabulary and are
not checked; `node_modules`, `dist`, `coverage` and hidden directories are skipped.

## Rules

Each rule holds or is broken; a finding names the file, the line when there is one, and what breaks it.

Static, on every page and page sheet:

| Rule | Broken when |
|---|---|
| `vocabulary/attribute` | A `data-elea-*` attribute that ELEA does not define. |
| `vocabulary/value` | A value ELEA does not style, for an attribute whose values its sheets close. |
| `vocabulary/class` | An `elea-*` class that ELEA does not define. |
| `vocabulary/property` | An `--elea-*` property that ELEA neither defines nor reads. |
| `style/inline` | An inline style that sets anything but custom properties. |
| `style/reserved` | A page sheet that sets grid placement, `z-index`, `outline`, `font-size`, `letter-spacing`, `text-transform`, absolute or fixed position, or a negative margin: layout, type and depth belong to ELEA primitives. |
| `color/literal` | A literal colour outside the tokens, fallbacks included; a theme may set ELEA's own tokens. |
| `style/rules` | A page sheet with more rules than `--max-rules`. |

In the browser, at each width:

| Rule | Broken when |
|---|---|
| `page/scroll` | The page scrolls sideways. |
| `page/image` | An image does not load. |
| `text/small` | Text under 11px. |
| `text/contrast` | A line of copy under 4.5:1 on the pixels painted under its own text (3:1 for large text), read viewport by viewport; outlined type is read by its stroke, a line with a tight leading inside its own box. |
| `space/edge`, `space/block`, `space/band`, `space/picture`, `space/beside` | Copy closer than the page margin, its block's inset, its band's padding, the edge of the picture it sits on, or a picture beside it. Copy is measured by its lines, not by a child block stretched across a row; a tilted block is measured laid flat; copy on an opaque card or cell keeps that ground's inset; a note laid outside its block belongs to the ground around it. |

With `--composition`, on the widest and narrowest captures: `composition/grounds`, `/title`, `/photo`, `/void`,
`/scales`, `/sheet`, `/layered`, `/flat`, `/neighbours`, and across the pages of one run, `/deja-vu`. The
thresholds are exported as `COMPOSITION`.

## Use it from code

```ts
import { loadVocabulary, run, defaultRunOptions } from "@alien6-studio/elea-check";

const report = await run(["site/"], loadVocabulary(), { ...defaultRunOptions, browser: true });
for (const finding of report.findings) console.log(finding.rule, finding.file, finding.message);
```

`checkHtml` and `checkCss` check one source, `collectVocabulary` reads a vocabulary from sources and
`extendVocabulary` adds a theme to it.
