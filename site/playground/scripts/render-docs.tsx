// Renders each Markdown page of the site with the ELEA content model and viewer.
// MkDocs keeps the routes, the search index and the link checks, and takes these fragments as page content.
import { Atlas as GraphicsAtlas, Cover as GraphicsCover } from "../src/graphics/Atlas.js";
import { Studio as GraphicsStudio } from "../src/graphics/Studio.js";
import { createInlineGraphic, exportSceneSVG } from "@alien6-studio/elea-graphics";
import { plates as graphicsPlates } from "../src/graphics/specimens.js";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { posix } from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { htmlToText, markdownToBlocks, type BlockLike } from "@alien6-studio/elea-content";
import { ContentView, type BlockRendererProps } from "@alien6-studio/elea-content-viewer";
import { Breadcrumb, Pagination, Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@alien6-studio/elea-ui";
import { sitePath } from "../src/links.js";
import { tokens } from "@alien6-studio/elea-tokens";
import { compileSpatial } from "@alien6-studio/elea-ui/spatial";
import proof from "../../docs/examples/spatial-proof.json" with { type: "json" };
import { PhaseFilm } from "../src/components/PhaseReading.js";
import { Gathering } from "../src/components/Gathering.js";
import { EditorialPage, EditorialSection } from "@alien6-studio/elea-ui/editorial";
import { BetweenWindows } from "../src/components/BetweenWindows.js";
import { VisualUtilities } from "../src/components/VisualUtilities.js";
import { ProofSheet } from "../src/spatial/ProofSheet.js";
import { LayoutComparison } from "../src/architecture/LayoutComparison.js";
import { MosaicFigure } from "../src/pages/light/MosaicFigure.js";
import { InterpolationFigure } from "../src/pages/light/InterpolationFigure.js";
import { Comparison, PhotoAtlas } from "../src/pages/photography/Atlas.js";
import { Plates, PresetBoard, SampleBook } from "../src/pages/materials/Plates.js";
import { makePlanes } from "./material-planes.js";
import { makeProofs } from "./photographic-proofs.js";
import { LightAtlas } from "../src/pages/light/LightAtlas.js";
import { GapStudyFigure } from "../src/pages/hierarchy/HierarchyAtlas.js";
import { ContrastFigure, DwellFigure, ExposureFigure, OutcomeFigure, SlotFigure, TimestampFigure } from "./observatory-figures.js";

const docs = new URL("../../docs/", import.meta.url);
const fragments = new URL("../../.build/elea-docs/", import.meta.url);

const figures: Record<string, () => ReactElement> = {
  exposure: ExposureFigure, outcomes: OutcomeFigure, slot: SlotFigure,
  timestamp: TimestampFigure, dwell: DwellFigure, contrast: ContrastFigure,
};
const studyFigures = new Map<string, Record<string, () => ReactElement>>([
  ["elea-observatory", figures],
  ["elea-graphics", { cover: GraphicsCover }],
  ["elea-material", { samples: SampleBook, fold: () => <PresetBoard id="register" /> }],
  ["elea-photo", { comparison: Comparison }],
  ["elea-light", { mosaic: MosaicFigure, interpolation: InterpolationFigure }],
]);

function pages(directory = ""): string[] {
  return readdirSync(new URL(directory, docs), { withFileTypes: true }).flatMap(entry => {
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : pages(`${directory}${entry.name}/`);
    return entry.name.endsWith(".md") ? [`${directory}${entry.name}`] : [];
  });
}

const BLOCK_HTML = /^<(address|article|aside|blockquote|details|div|dl|figure|footer|form|h[1-6]|header|main|nav|ol|p|pre|section|table|ul)\b/;
const FENCE = /^\s*```/;

/** The last line of the HTML element that opens on a line. */
function elementEnd(lines: string[], start: number, tag: string): number {
  const edge = new RegExp(String.raw`<(/?)${tag}\b`, "g");
  let depth = 0;
  for (let end = start; end < lines.length; end++) {
    for (const match of lines[end]!.matchAll(edge)) depth += match[1] ? -1 : 1;
    if (depth <= 0) return end;
  }
  throw new Error(`Unclosed <${tag}> at line ${start + 1}`);
}

/** Sets the author's HTML aside as comments the parser hands back, so Markdown never rewrites it. */
function liftHtml(markdown: string) {
  const html: string[] = [];
  const lines = markdown.split("\n");
  const kept: string[] = [];
  let fenced = false;
  let index = 0;
  while (index < lines.length) {
    const line = lines[index]!;
    if (FENCE.test(line)) fenced = !fenced;
    const tag = fenced ? undefined : BLOCK_HTML.exec(line)?.[1];
    const end = tag ? elementEnd(lines, index, tag) : index;
    if (tag) kept.push("", `<!-- site-html:${html.push(lines.slice(index, end + 1).join("\n")) - 1} -->`, "");
    else kept.push(line);
    index = end + 1;
  }
  return { markdown: kept.join("\n"), html };
}

/** The identifier MkDocs gives a heading, so its table of contents and stored links keep their targets. */
function slug(text: string, taken: Set<string>): string {
  const base = text.normalize("NFKD").replaceAll(/\P{ASCII}/gu, "").replaceAll(/[^\w\s-]/g, "").trim().toLowerCase().replaceAll(/[-\s]+/g, "-");
  let id = base;
  let count = 0;
  while (taken.has(id) || !id) id = `${base}_${++count}`;
  taken.add(id);
  return id;
}

const plainText = (html: string) => html.replaceAll(/<[^<>]+>/g, "")
  .replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&amp;", "&");

/** Where a page or a file of the documentation is served, from the root of the site. */
const served = (source: string) => source.replace(/(^|\/)index\.md$/, "$1").replace(/\.md$/, "/");

/** Points the relative links of a page at the served location of their target. */
function relink(html: string, page: string): string {
  return html.replaceAll(/\b(href|src)="([^"]*)"/g, (attribute, name: string, target: string) => {
    if (/^(?:[a-z][a-z\d+.-]*:|\/|#)/i.test(target) || !target) return attribute;
    const [path = "", suffix = ""] = target.split(/(?=[?#])/, 2);
    const to = served(posix.join(posix.dirname(page), path));
    const relative = posix.relative(`/${served(page)}`, `/${to}`);
    // The link policy of the viewer takes a relative path that says so
    const link = `${relative.startsWith(".") ? "" : "./"}${relative}${to.endsWith("/") && relative ? "/" : ""}`;
    return `${name}="${link}${suffix}"`;
  });
}

/** Applies a rewrite to the rich text of a block, leaving its other values as they are. */
function mapText(value: unknown, rewrite: (html: string) => string): unknown {
  if (typeof value === "string") return rewrite(value);
  if (Array.isArray(value)) return value.map(item => mapText(item, rewrite));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapText(item, rewrite)]));
  return value;
}

/** The trail of a study or of one of its parts, from the research index. */
function trail(page: string): string | undefined {
  const [, study, part] = /^research\/([^/]+?)(?:\/([^/]+))?\.md$/.exec(page) ?? [];
  if (!study || study === "index") return undefined;
  const title = /^title: (.+)$/m.exec(readFileSync(new URL(`research/${study}.md`, docs), "utf8"))?.[1] ?? study;
  const root = `${sitePath}research/`;
  const items = [{ id: "research", label: "Research", href: root }, { id: study, label: title, href: `${root}${study}/` }];
  if (part) items.push({ id: part, label: `${part.charAt(0).toUpperCase()}${part.slice(1)}`, href: `${root}${study}/${part}/` });
  return renderToStaticMarkup(<Breadcrumb className="docs-trail" label="Breadcrumb" overflowLabel="Earlier pages" items={items} />);
}

/** The guides in the order of the navigation, the overview aside. */
const guides = [...readFileSync(new URL("../../mkdocs.yml", import.meta.url), "utf8").split(/^nav:\n/m)[1]!.split(/^\S/m)[0]!
  .matchAll(/^ {2}- (.+): (.+\.md)$/gm)].map(([, title, file]) => ({ title: title!, file: file! })).filter(guide => guide.file !== "index.md");

/** The place of a guide among the others, with the names of its neighbours on the steps. */
function pager(page: string): string | undefined {
  const index = guides.findIndex(guide => guide.file === page);
  if (index < 0) return undefined;
  const labels = {
    navigation: "Guides in order", page: "Guide {page}",
    previous: guides[index - 1]?.title ?? "Previous guide", next: guides[index + 1]?.title ?? "Next guide",
  };
  return renderToStaticMarkup(<Pagination className="docs-pager" page={index + 1} pageCount={guides.length} showLabels labels={labels}
    href={number => `${sitePath}${served(guides[number - 1]!.file)}`} />);
}

mkdirSync(fragments, { recursive: true });
writeFileSync(new URL("graphics-preview.svg", fragments), exportSceneSVG(createInlineGraphic({ ...graphicsPlates.orbital!, width: 520, height: 240 }), "research-orbital"));
await makePlanes();
const photographicProofs = await makeProofs();

// Markdown tables can contain identical headings or rows. Count repeated values
// within their own list so independent insertions preserve the other keys.
function keyed<T>(items: T[]) {
  const repeats = new Map<string, number>();
  return items.map(value => {
    const id = JSON.stringify(value);
    const count = repeats.get(id) ?? 0;
    repeats.set(id, count + 1);
    return { key: JSON.stringify([id, count]), value };
  });
}

function render(page: string): string {
  if (page === "research/studio-editions/gathering.md") return renderToString(<div id="gathering"><Gathering /></div>);
  if (page === "research/graphics-and-visualisation/atlas.md") return renderToStaticMarkup(<GraphicsAtlas />);
  if (page === "research/graphics-and-visualisation/laboratory.md") return renderToStaticMarkup(<GraphicsStudio />);
  if (page === "research/materials-and-light/plates.md") return renderToStaticMarkup(<Plates />);
  if (page === "research/photographic-rendering/atlas.md") return renderToStaticMarkup(<PhotoAtlas editions={photographicProofs} />);
  if (page === "research/light-and-chromatic-fields/atlas.md") return renderToStaticMarkup(<LightAtlas />);
  if (page === "research/computational-architecture/laboratory.md") return renderToStaticMarkup(<div id="spatial-studio"><div className="elea-frame ss-edition"><h1 id="lab">Laboratory</h1><p>Enable JavaScript to edit the sheet and measure its regions.</p></div></div>);
  const source = readFileSync(new URL(page, docs), "utf8").replace(/^---\n[\s\S]*?\n---\n/, "");
  const lifted = liftHtml(source);
  const resolveComment = (comment: string): BlockLike => {
    const [kind = "", name = ""] = comment.split(":");
    if (kind === "site-html") return { type: "site-html", data: { html: lifted.html[Number(name)]! } };
    if (comment === "elea-edition:phase") {
      const film = renderToStaticMarkup(<EditorialPage edition="resonance" aria-label="One cycle on film"><EditorialSection kind="case-study">
        <PhaseFilm assets={sitePath + "assets/masterpieces"} />
        <div data-elea-cue="pin"><p data-elea-type="annotation">One cycle · four seconds</p><h3 data-elea-type="chapter-title">Which way?</h3>
          <p>Watch the gap between the two outer threads. At a quarter turn it is opening. At three quarters it is closing.</p></div>
      </EditorialSection></EditorialPage>);
      return { type: "site-html", data: { html: film + `<script type="module">import { observeAmbientFilm } from "${sitePath}assets/ambient-film.js"; for (const film of document.querySelectorAll("video[data-elea-ambient]")) observeAmbientFilm(film);</script>` } };
    }
    if (comment === "elea-visual:spread") {
      return { type: "site-html", data: { html: renderToString(<BetweenWindows />) } };
    }
    if (comment === "elea-visual:utilities") {
      const html = `<div id="visual-utilities-example">${renderToString(<VisualUtilities />)}</div>`
        + `<script type="module" src="${sitePath}playground/visual-utilities.js"></script>`;
      return { type: "site-html", data: { html } };
    }
    if (comment === "elea-spatial:proof") {
      const { css, model } = compileSpatial(proof, tokens);
      const html = `<style>${css}</style><div id="spatial-example">${renderToString(<ProofSheet model={model} />)}</div>`
        + `<script id="proof-model" type="application/json">${JSON.stringify(model)}</script>`
        + `<script type="module" src="${sitePath}playground/spatial-example.js"></script>`;
      return { type: "site-html", data: { html } };
    }
    if (kind === "elea-architecture") {
      if (name !== "hours" && name !== "form" && name !== "charts") throw new Error(`Unknown architecture plate ${name} in ${page}`);
      return { type: "site-html", data: { html: renderToStaticMarkup(<LayoutComparison plate={name} />) } };
    }
    if (comment === "elea-hierarchy:gaps") {
      return { type: "site-html", data: { html: renderToStaticMarkup(<GapStudyFigure />) } };
    }
    const family = studyFigures.get(kind);
    const Figure = family?.[name];
    if (family && !Figure) throw new Error(`Unknown ${kind} figure ${name} in ${page}`);
    // Other comments are markers for the scripts that maintain the page
    return { type: "site-html", data: { html: Figure ? renderToStaticMarkup(<Figure />) : `<!-- ${comment} -->` } };
  };
  const blocks = markdownToBlocks(lifted.markdown, { resolveComment, softLineBreaks: true }).map(block =>
    block.type === "code" || block.type === "site-html" ? block : { ...block, data: mapText(block.data, html => relink(html, page)) });

  const taken = new Set<string>();
  const renderers = {
    header: ({ block, context }: Readonly<BlockRendererProps>) => {
      const Heading = `h${block.data.level}` as "h2";
      const html = String(block.data.text);
      return <Heading id={slug(plainText(html), taken)} className={`elea-heading elea-heading--${block.data.level}`} dangerouslySetInnerHTML={{ __html: context.sanitizer.sanitize(html) }} />;
    },
    // A document table is the Table of the UI package, named after its column headings
    table: ({ block, context }: Readonly<BlockRendererProps>) => {
      const [headings = [], ...rows] = block.data.content as string[][];
      const cell = (html: string) => ({ dangerouslySetInnerHTML: { __html: context.sanitizer.sanitize(html) } });
      const labels = headings.map(heading => htmlToText(heading));
      const labelledRows = labels.length >= 3 && labels.every(Boolean) && rows.every(row => row.length === labels.length);
      return (
        <Table label={labels.filter(Boolean).join(", ")} className={labelledRows ? "docs-records" : undefined} role="table">
          <TableHead role="rowgroup">
            <TableRow role="row">{keyed(headings).map(({ key, value: html }) =>
              <TableHeaderCell key={key} role="columnheader" {...cell(html)} />)}</TableRow>
          </TableHead>
          <TableBody role="rowgroup">{keyed(rows).map(({ key: rowKey, value: row }) =>
            <TableRow key={rowKey} role="row">{keyed(row).map(({ key, value: html }, col) =>
              <TableCell key={key} role="cell" data-column={labelledRows ? labels[col] : undefined} {...cell(html)} />)}
            </TableRow>)}</TableBody>
        </Table>
      );
    },
    "site-html": ({ block }: Readonly<BlockRendererProps>) => <div className="site-html" dangerouslySetInnerHTML={{ __html: String(block.data.html) }} />,
  };
  return renderToStaticMarkup(<ContentView data={{ blocks }} renderers={renderers} typography="inherit" siteHostnames={["elea.alien6.com"]} />);
}

for (const page of pages()) {
  const target = new URL(`${page}.html`, fragments);
  mkdirSync(new URL(".", target), { recursive: true });
  writeFileSync(target, render(page));
  for (const [name, markup] of Object.entries({ trail: trail(page), pager: pager(page) })) {
    if (markup) writeFileSync(new URL(`${page}.${name}.html`, fragments), markup);
  }
}
