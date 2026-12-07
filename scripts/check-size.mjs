import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { gzipSync } from "node:zlib";

// Size budget of every package, gzip bytes of the compiled JavaScript and CSS.
// Raising a budget is a deliberate decision made in the same change as the growth.
// tokens: core styles include regional density and semantic motion durations, including the scoped shapes and opt-in profile Button radius scale, the ELEA Sans declarations, scoped colour roles, local feedback aliases and the optional brand generator with its named fixed grounds and their optional inks, three
// prebuilt CSS editions with paired palettes and control proportions and depth, motion tokens, the Tailwind v3 presets, the shadcn/ui aliases and the
// cascade layer every sheet states, with scoped appearance color pairs and portal-compatible brand classes.
// content includes HTML field conversion, the clipboard block parser, the comparison of two versions and both message catalogues. The Markdown parser,
// with its optional soft line breaks, and the
// serializer compress separately so the editor can load the serializer with its Markdown mode.
// content-viewer: 14.4 KB including checklists, the comparison view, the core entry, the viewer without a bundled sanitizer and the
// one-import bundle beside the layered sheet.
// content-editor includes the block and mark allow-lists with their fallbacks, link editing, the document character limit, original-image editing, the lazy crop format adapter, checklists that tick, the animated mode picker and add menu, direct toolbar insertion,
// inline media editing, upload status reported by the host and sanitized clipboard blocks trimmed
// without backtracking, in small modules that each compress alone, the one-import bundle and the
// theme its open body surfaces track from the editor. It also holds the parts loaded on demand and what
// loads them: the package is larger for it, what a host downloads first is smaller, and that first
// load has its own budget where a bundler measures it, in check-package.
// Layout includes scoped container placement and the shared decorative stack. The bare edition accepts both class spellings.
// ui is budgeted per component instead: each one answers for its own script and stylesheet, so
// the package can grow by components without any of them growing unnoticed. This includes scoped
// control tokens, independent feedback fills and foregrounds with local host fallbacks,
// the font on standalone controls and surfaces, and the optional Tabs presentations.
// observe holds the event contract, its validator, the local buffer and the browser collector, without a dependency.
// Its motion contract, log and collector are separate sub-paths, about 3.5 kB of the total, loaded only by a host that measures movement.
// Graphics includes the scene compiler, clipped and directly labelled uncertainty strips, SVG writer and optional React adapter.
// check is a command line run by Node, never loaded by a page: its static rules, the in-page probe, the Chrome
// driver and the PNG reader for contrast; the probe reads copy by its lines and the ground each block lays. Its vocabulary is JSON read from the sources, outside the budget.
const BUDGETS = { graphics: 18_250, tokens: 26_000, content: 37_200, "content-viewer": 14_450, media: 8_200, "content-editor": 83_600, observe: 8_750, check: 27_750 };
const referencePaletteFiles = new Set(["palette.js", "palette.css", "color-themes.js"]);
// The optional atlas includes nine sets of component shapes, thirteen colour schemes and five surface scales.
const referencePaletteBudget = 6_225;
// The interactive mask and format picker have their own budget. The base includes portable framing; adjustable presets, handles
// and guides load on demand, which the packed-consumer check verifies.
const cropAdjustmentFiles = new Set(["AdjustableCrop.js", "CropFormatControls.js", "CropMask.js", "createCropFormats.js", "crop-adjustments.css"]);

// Gzip bytes of dist/<Component>.js plus dist/css/<component>.css. A sheet without a script
// (motion, button-effects) or a script without a sheet (cx, index, scope) answers alone. A sheet
// holds alone: it states the layer order and carries the shared keyframes it names.
// The surface and control sheets include optional profile shapes and scalar fallbacks.
// Carousel also ships the standalone Button sheet, including its explicit corner scale and semantic tones.
// Stepper ships its navigation, footer and loading state with the Button and Skeleton sheets.
// Navbar positions its vertical lists at the logical start of each group. The standalone
// Navbar and Sidebar sheets include their shared link and disclosure-only group styles; the navbar can lie over the opening picture.
// DateField bundles the standalone calendar, field and popover styles. Field counters and digit masks are optional.
// Layout is a sheet without a script: a frame, a column ruling, a span and a start per column at each of its three widths, the band rhythm,
// stage rows with their takes, edge bleeds, the oval crop and the instant print mount.
// Camera is four scroll- or time-linked moves for photographs, each scaled by the motion factor.
// Scroll holds depth, stack, marquee (with the inset of its line), progress and the light shift with its registered progress property.
// Mosaic is a gutterless grid with its narrow break, solid patches and brushed strokes drawn from gradients, line patches and slices.
// Layout carries the cover, which sets copy inside a stage and lets it follow the picture under 48rem, the inset of a block of copy, and the print mount.
// Layout-bare is the same sheet without the class prefix.
// DataTable ships the standalone Table, Button, Checkbox, Field, Popover, Select, Pagination and SearchField sheets; its CSV reader and writer answer alone.
// Column sizing, responsive folding and the shared row renderer have separate budgets.
// Alert reads host colours per tone, Dialog adds two sizes and a scrolling body, Menu adds link items and a header, Stepper adds drawing options and badge tones.
// Breadcrumb includes container-based folding, current-label clamping and decorative icons.
const UI_BUDGETS = {
  editorial: 4_200, plates: 3_900,
  context: 175,
  breadcrumb: 2_300, labels: 1_475, "labels-provider": 500, "link-provider": 400, "date-field": 7_300, "time-field": 4_300, "multi-select": 6_150, "input-formats": 1_600, "input-mask": 1_500, "phone-format": 525, "text-controls": 1_700,
  "card-network": 325, "identifier-input": 5_000, layout: 5_200, "layout-bare": 5_500, phone: 175, "phone-input": 3_600,
  experiments: 2_500,
  "number-input": 2_500, fold: 200,
  "code-block": 3_575,
  banner: 4_750,
  // Layout sets the cover inset as a track of the frame, so a page reset of the copy's margins never erases it.
// Page resets a composed page at zero specificity, draws focus, holds the skip link and aligns the bar and the footer.
// Mosaic also lays out a cell of copy, as a column or a row, and the row of actions at its foot.
// Separator also draws the rule a page states at the start, the end or between the children of a block.
// Placement adds rows, row spans, the narrow order, the offset and the mat to the column ruling.
// Atmosphere carries the pool, the light of a source the picture shows, laid under the copy.
  atmosphere: 900, calendar: 3_900, camera: 1_375, scroll: 1_550, carousel: 5_650, "color-picker": 2_400, combobox: 4_500, csv: 1_500, "data-table": 11_775, "data-table-headings": 1_100,
  "data-table-responsive": 1_000, "data-table-row": 1_000, "data-table-widths": 1_350, "table-column-filter": 2_700, "data-table-controls": 2_000, "data-table-model": 1_000,
  accordion: 2_500, alert: 1_900, avatar: 1_500, badge: 1_125, button: 4_050, "button-effects": 1_500, card: 1_700, checkbox: 1_775, "confirm-field": 1_000, cx: 250,
  dialog: 4_250, field: 2_025, footer: 1_250, hero: 1_900, index: 875, measurement: 5_200, menu: 3_125, motion: 1_350, navbar: 4_000, mosaic: 1_900, observe: 600, reveal: 1_400, "navigation-list": 1_975,
  page: 1_025, "panel-position": 1_025, placement: 1_300, "responsive-image": 800, "search-autocomplete": 3_925,
  pagination: 2_375, popover: 4_300, progress: 1_500, "save-status": 1_550, "search-field": 2_750, sidebar: 2_000,
  "radio-group": 1_750, select: 7_650, separator: 1_000, sheet: 1_775, skeleton: 2_100, scope: 900, "skeleton-region": 750, slider: 2_000, stepper: 6_750, table: 2_850, "table-row-detail": 1_050, tabs: 3_200, texture: 900, toast: 3_425, tooltip: 2_300,
};

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(js|css)$/.test(name) && !name.endsWith(".map") ? [path] : [];
  });
}

let failed = false;
function checkBudget(name, paths, budget) {
  const size = paths.reduce((total, file) => total + gzipSync(readFileSync(file)).length, 0);
  if (size > budget) failed = true;
  console.log(`${size <= budget ? "ok  " : "OVER"} ${name.padEnd(7)} ${String(size).padStart(7)} B gzip (budget ${budget})`);
}
for (const [pkg, budget] of Object.entries(BUDGETS)) {
  const paths = files(join("packages", pkg, "dist"));
  if (pkg === "tokens") {
    const editorialType = join("packages", pkg, "dist/editorial.css");
    checkBudget("tokens/editorial type", [editorialType], 650);
    const visuals = files(join("packages", pkg, "dist/visuals"));
    for (const sheet of visuals) checkBudget("tokens/" + basename(sheet), [sheet], 2_000);
    const tiles = readdirSync(join("packages", pkg, "dist/visuals/fields"));
    checkBudget("tokens/visual tiles", tiles.map(name => join("packages", pkg, "dist/visuals/fields", name)), 1_800_000);
    const materials = files(join("packages", pkg, "dist/src/materials"));
    checkBudget("tokens/materials", materials, 3_000);
    const fields = files(join("packages", pkg, "dist/src/fields"));
    // The field API includes the two screen drawings and tabular numeral outlines. The optional collection contains 36 compositions.
    checkBudget("tokens/fields", fields.filter(file => basename(file) !== "collection.js"), 11_450);
    checkBudget("tokens/fields/collection", [join("packages", pkg, "dist/src/fields/collection.js")], 5_650);
    checkBudget(pkg, paths.filter(file => file !== editorialType && !visuals.includes(file) && !materials.includes(file) && !fields.includes(file) && basename(file) !== "qualification.js" && !referencePaletteFiles.has(basename(file))), budget);
    checkBudget("tokens/qualification", [join("packages", pkg, "dist/src/qualification.js")], 950);
    checkBudget("tokens/typography", [join("packages", pkg, "typography.css")], 560);
    checkBudget("tokens/palette", paths.filter(file => referencePaletteFiles.has(basename(file))), referencePaletteBudget);
  } else if (pkg === "graphics") {
    const product = new Set(["figure-root.js", "chart-interaction.js", "product-model.js", "charts.js", "fields.js", "hit-test.js", "chart-presentation.js"]);
    const radial = new Set(["circular.js","circular-charts.js"]);
    checkBudget("graphics/data-inks", paths.filter(file => basename(file) === "data-inks.js"), 680);
    checkBudget("graphics/circular", paths.filter(file => radial.has(basename(file))), 3_600);
    checkBudget("graphics/product", [...paths.filter(file => product.has(basename(file))), join("packages", pkg, "styles.css")], 6_750);
    checkBudget(pkg, paths.filter(file => !product.has(basename(file)) && !radial.has(basename(file)) && basename(file) !== "data-inks.js"), budget);
  } else if (pkg === "media") {
    const surface = paths.filter(file => basename(file) === "material-surface.js");
    checkBudget("media/material-surface", surface, 1_500);
    const photography = files(join("packages", pkg, "dist/photographic"));
    // Includes coverage-weighted lens and fisheye resampling, blur, streak, diffusion, exposure and screen
    // operations, the anamorphic flare and the spherical ghosts, worn-print scratches with the projected frames, posterize, halftone,
    // registration and the colour key, the three-band split tone, page directions, the 15 recipes and the 18 techniques.
    checkBudget("media/photographic", photography, 18_100);
    checkBudget(pkg, paths.filter(file => !surface.includes(file) && !photography.includes(file) && !cropAdjustmentFiles.has(basename(file))), budget);
    checkBudget("media/crop-adjustments", paths.filter(file => cropAdjustmentFiles.has(basename(file))), 5_900);
  } else {
    checkBudget(pkg, paths, budget);
  }
}
const gzip = (path) => (existsSync(path) ? gzipSync(readFileSync(path)).length : 0);
const kebab = (name) => name.replaceAll(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
const ui = join("packages", "ui", "dist");
const parts = new Map();
for (const name of readdirSync(ui)) if (name.endsWith(".js")) parts.set(kebab(name.slice(0, -3)), [join(ui, name)]);
parts.set("experiments", files(join(ui, "experiments")));
for (const name of readdirSync(join(ui, "css"))) parts.set(name.slice(0, -4), [...(parts.get(name.slice(0, -4)) ?? []), join(ui, "css", name)]);
parts.set("editorial", [...(parts.get("editorial") ?? []), ...files(join(ui, "editorial")), join("packages/ui/editorial-navigation.css")]);
const instruments = "packages/ui/instruments";
parts.set("plates", readdirSync(instruments).filter(file => file.endsWith(".mjs")).map(file => join(instruments, file)));
let total = 0;
for (const [part, paths] of [...parts].sort()) {
  const size = paths.reduce((sum, path) => sum + gzip(path), 0);
  const budget = UI_BUDGETS[part];
  total += size;
  const state = size <= budget ? "ok" : "OVER";
  const status = budget === undefined ? "NONE" : state;
  if (status !== "ok") failed = true;
  console.log(`${status.padEnd(4)} ui/${part.padEnd(14)} ${String(size).padStart(6)} B gzip (budget ${budget ?? "missing"})`);
}
console.log(`     ui with every component ${total} B gzip`);
if (failed) {
  console.error("A package or a component exceeds its size budget, or has none.");
  process.exit(1);
}
