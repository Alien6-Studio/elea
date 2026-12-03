# Contributing

Open an issue describing the use case before adding a component or a block
type. Keep design tokens, framework-free logic, styles and React rendering in
their own packages: logic that runs without a DOM belongs in a `core` package,
React packages only render and wire events.

Run `npm ci && npm run check`. Add a test next to every change, keep the
packaged consumer check green for packaging changes, and declare new source
files in `attest.yaml`.

Labels, placeholders and messages are passed by props or provider, never
hard-coded. Styles use the `--elea-*` tokens only.

## Component API conventions

Document which native element an integrator can focus, measure or label. Forward
its ref (including under React 18), native attributes, DOM events, `style` and
`className` to that element. Merge the class with ELEA's class. When a wrapper
provides layout, document any separate target: on `Table`, the class styles
the scrolling wrapper and the ref, inline style and attributes target the table.

Keep component-owned semantics such as `aria-current`, decorative visibility and
the names of internal controls with the component. Support host descriptions and
data attributes. Name domain callbacks for their intent and document their value
and when it fires. Use existing slots or exported parts for structured content.
Test the public targets and callbacks alongside keyboard and accessible names.

## Design research

Start with a design question that can be asked independently of ELEA. Compare existing methods
and test the question on material chosen independently of a proposed product feature. Report where
a simpler method suffices, where the findings change, and what the evidence can establish.
Use those findings to assess a concrete ELEA application and its limits.

## Gallery examples

Render the public ELEA API in the preview and show the same calls, slots and
callbacks under **View code**. Put fixtures and gallery layout outside the
snippet. Use the existing components and layout utilities before adding local
code for a behaviour. Record reusable behaviour that the API cannot express.

After building the site with `site/scripts/build.sh`, run
`npm --prefix site/playground run audit:gallery` to check the displayed code,
required files, copy action and narrow layout across the component guides.

## Contributions

Use synthetic content, identities and endpoints in examples and tests: reserved
example domains only, no real mailbox. Never commit customer data or secrets. Sign commits and include a `Signed-off-by`
line. Contributions are provided under Apache-2.0.
