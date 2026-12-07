# Check

ELEA Check tells whether a site composes with ELEA or rebuilds it. It reads
every page and page sheet of a directory, a file or a URL against the
vocabulary of the ELEA version it ships with. With `--browser` it opens each
page in headless Chrome and judges what only a rendered page shows: sideways
scroll, broken images, small text, the contrast of every line of copy and the
distance from copy to the edges around it.

```sh
npx @alien6-studio/elea-check site/ --browser
```

The [package](https://github.com/Alien6-Studio/elea/tree/main/packages/check)
reads the vocabulary from the sources of the ELEA packages when it is built,
so it knows exactly the attributes, values, classes and properties of its
version. It depends on none of them at run time.

## What a page may do

A page tags its elements and sets custom properties; ELEA lays it out, sets
its type and stacks its depth. Each rule holds or is broken.

| Rule | Broken when |
| --- | --- |
| `vocabulary/attribute`, `/value`, `/class`, `/property` | A `data-elea-*` attribute, a value, an `elea-*` class or an `--elea-*` property that ELEA does not define. |
| `style/inline` | An inline style sets anything but custom properties. |
| `style/reserved` | A page sheet sets grid placement, `z-index`, `outline`, `font-size`, `letter-spacing`, `text-transform`, absolute or fixed position, or a negative margin. |
| `color/literal` | A literal colour outside the tokens, fallbacks included. |
| `style/rules` | A page sheet holds more than 24 rules (`--max-rules`). |

A theme built on ELEA, such as a style direction's `direction.css`, may add
classes, properties and values: name it with `--extend direction.css` and it
joins the vocabulary instead of being checked.

## What a rendered page must show

| Rule | Broken when |
| --- | --- |
| `page/scroll` | The page scrolls sideways. |
| `page/image` | An image does not load. |
| `text/small` | Text is under 11px. |
| `text/contrast` | A line of copy reads under 4.5:1 (3:1 large) on the pixels painted under it. The text is hidden, the page is captured viewport by viewport, and the worst of the ground's light, dark and median tones is kept. The ink is read in the space the browser gives it (`oklab`, `oklch`, `color()` or rgb), outlined type by its stroke, the ground under the line's own text only (not a mark set inline beside it, nor the neighbour a tight leading spills onto), and copy kept for screen readers only (a 1px box or clipped away) is left out. |
| `space/edge`, `/block`, `/band`, `/picture`, `/beside` | Copy comes closer than the page margin (32px, 16px on a phone), its block's inset, its band's padding, the edge of the picture it sits on, or a picture beside it. Copy is measured by its lines, not by a child block stretched across a grid row. Copy in a tilted block is measured with the tilt laid flat. Copy on an opaque card or cell (a list item painted as a cell) keeps that ground's inset rather than the band's padding; a tint only marks a row. A note laid wholly outside its block belongs to the ground around it. |

`--composition` adds the judgments of a composed page: at least four grounds,
a first title three times the body and 32px on a phone, photographs over 22 %
of the page at three scales, a band carrying three of them, two bands layered
in depth, no dead void or flat band, no neighbouring bands with one layout,
and no page that mostly reuses the layouts of the others.

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | Every page complies. |
| 1 | There are findings. |
| 2 | The run could not happen: an unknown option, a missing path, no Chrome. |

`--json` prints the findings for a pipeline, and the same run is available
from code as `run(targets, loadVocabulary(), options)`.
