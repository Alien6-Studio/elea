import assert from "node:assert/strict";
import { test } from "node:test";
import { createRegistry, type BlockRegistry } from "./blocks/registry.js";
import { compareBlocks, compareHtml } from "./compare.js";
import { defaultRegistry, legacyBlocks } from "./blocks/builtin.js";
import { annotateHierarchy } from "./hierarchy.js";
import { stripHtmlTags } from "./html/text.js";
import { markdownInlineToHtml, markdownToBlocks } from "./markdown.js";
import { blockToMarkdown, documentToMarkdown, inlineHtmlToMarkdown } from "./markdownExport.js";
import { fileKind } from "./media/file.js";
import { getVideoEmbedUrl, isVideoUrl } from "./media/video.js";
import { documentToHtml } from "./serialize.js";

const md = (type: string, data: unknown) => blockToMarkdown({ type, data } as never);
const blocks = (markdown: string) => markdownToBlocks(markdown, { preserveEmptyParagraphs: true }).map(({ type, data }) => [type, data]);
const html = (type: string, data: unknown, options = {}) => documentToHtml({ blocks: [{ id: "b", type, data } as never] }, options);

test("a file kind falls back to the file names, without their query, and to a plain file", () => {
  assert.equal(fileKind("", "report.pdf?x=1"), "pdf");
  assert.equal(fileKind(undefined, undefined, "notes", "a.unknown", "b.zip#top"), "archive");
  assert.equal(fileKind("application/x-thing", "data.bin"), "file");
});

test("video URLs refuse what does not parse, what is not http and a provider page without an id", () => {
  assert.equal(isVideoUrl("http://["), false);
  assert.equal(getVideoEmbedUrl("https://youtube.com/"), null);
  assert.equal(getVideoEmbedUrl("ftp://example.com/a.mp4"), null);
});

test("hierarchy reads only string text, a tag stripper keeps a final '<', and an unknown type has no defaults", () => {
  const [, second] = annotateHierarchy([
    { id: "a", type: "paragraph", data: { text: 3 } },
    { id: "b", type: "paragraph", data: { text: "- item" } },
  ]);
  assert.equal(second!.meta.isSubItem, false);
  assert.equal(stripHtmlTags("a <"), "a <");
  assert.deepEqual(createRegistry([]).defaults("nothing"), {});
});

test("markdown keeps intentional empty paragraphs between paragraphs and lists", () => {
  assert.deepEqual(blocks("a\n\n\n\n\nb"), [["paragraph", { text: "a" }], ["paragraph", { text: "" }], ["paragraph", { text: "b" }]]);
  assert.deepEqual(blocks("- a\n\n\n\n- b"), [["list", { style: "unordered", items: ["a"] }], ["paragraph", { text: "" }], ["list", { style: "unordered", items: ["b"] }]]);
  assert.deepEqual(blocks("a  \n\n\nb"), [["paragraph", { text: "a<br>" }], ["paragraph", { text: "b" }]]);
  assert.deepEqual(blocks("![](<>)"), [["image", { file: { url: "", id: "" }, caption: "", alt: "" }]]);
});

test("markdown headings, quotes and tables at their edges", () => {
  assert.deepEqual(blocks("# a #\n#\n# a#"), [["header", { text: "a", level: 1 }], ["paragraph", { text: "#" }], ["header", { text: "a#", level: 1 }]]);
  assert.deepEqual(blocks("- a\n# h"), [["list", { style: "unordered", items: ["a"] }], ["header", { text: "h", level: 1 }]]);
  assert.deepEqual(blocks("> — Ann"), [["quote", { text: "", caption: "Ann" }]]);
  assert.deepEqual(blocks("x|y\n---|---"), [["table", { content: [["x", "y"]] }]]);
});

test("inline markdown: titled images, unclosed links and lone markers stay literal", () => {
  assert.equal(markdownInlineToHtml('see ![a](/i.png "T") x'), 'see <img src="/i.png" alt="a"> x');
  for (const text of ["see ![a](/i.png T) x", 'see [a](/x "T") x', 'see ![a](/i.png "T"x) y', "[x](y", "\\q", "**a", "_a_b", "a_b_"])
    assert.equal(markdownInlineToHtml(text), text);
});

test("inline HTML to markdown drops empty marks, unnamed tags and links without a target", () => {
  assert.equal(inlineHtmlToMarkdown("a<code></code>b"), "ab");
  assert.equal(inlineHtmlToMarkdown("a<strong> </strong>b"), "a b");
  assert.equal(inlineHtmlToMarkdown("<a>x</a>"), "x");
  assert.equal(inlineHtmlToMarkdown("a<!-- c -->b"), "ab");
});

test("block markdown at the edges of each block type", () => {
  assert.equal(md("header", {}), null);
  assert.equal(md("header", { text: "T", level: "x" }), "## T");
  assert.equal(md("quote", {}), null);
  assert.equal(md("quote", { caption: "Ann" }), "> — Ann");
  assert.equal(md("table", { content: "x" }), null);
  assert.equal(md("table", { content: [["a", "b"], ["c"]] }), "| a | b |\n| --- | --- |\n| c |  |");
  assert.equal(md("video", { source: "https://vimeo.com/1" }), "[https://vimeo.com/1](https://vimeo.com/1)");
  assert.equal(md("embed", { embed: "https://vimeo.com/2", caption: "Clip" }), "[Clip](https://vimeo.com/2)");
  assert.equal(md("attaches", { file: { url: "https://x.test/a.pdf", name: "a.pdf" } }), "[a.pdf](https://x.test/a.pdf)");
  assert.equal(blockToMarkdown({ type: "attachment", data: { file: { id: "f1" }, title: "Doc" } }, { resolveAssetUrl: (file) => `/files/${file.id}` }), "[Doc](/files/f1)");
  assert.equal(md("raw", { html: "<b>x</b>" }), "**x**");
  assert.equal(md("raw", {}), null);
  assert.equal(documentToMarkdown({ blocks: [{ id: "1", type: "paragraph", data: {} }, { id: "2", type: "code", data: {} }, { id: "3", type: "delimiter", data: {} }] }), "\n\n---");
});

test("static HTML at the edges of each block type", () => {
  const keep = { sanitize: (text: string) => text };
  assert.equal(html("quote", {}), '<div class="elea-content"></div>');
  assert.match(html("quote", { caption: "Ann" }), /<p class="elea-quote__text"><\/p><cite class="elea-quote__caption">— Ann<\/cite>/);
  assert.equal(html("image", {}), '<div class="elea-content"></div>');
  assert.match(html("image", { file: { id: "f1" } }, { resolveAssetUrl: () => "/f1.png" }), /alt=""/);
  assert.match(html("video", { url: "https://vimeo.com/1", caption: "Clip" }), />Clip<\/a><figcaption/);
  assert.match(html("attachment", { resourceId: "r", title: "Doc", url: "https://x.test/a.pdf" }), /href="https:\/\/x.test\/a.pdf"/);
  assert.match(html("attachment", { resourceId: "r", title: "Doc", file: { id: "f" } }, { resolveAssetUrl: () => "/files/f" }), /href="\/files\/f"/);
  assert.match(html("attachment", { resourceId: "r", title: "Doc" }), /elea-attachment__link--static/);
  assert.equal(documentToHtml({ blocks: [{ id: "b", type: "header", data: null } as never] }), '<div class="elea-content"></div>');
  assert.match(html("header", { text: "T", level: "x" }, keep), /<h2/);
  assert.equal(html("list", { items: "x" }), '<div class="elea-content"></div>');
  assert.equal(html("raw", {}), '<div class="elea-content"></div>');
  assert.equal(html("custom", { text: "x" }), '<div class="elea-content"></div>');
  assert.match(html("custom", { text: "x" }, { registry: defaultRegistry }), /<div class="elea-content"><\/div>|elea-unknown/);
});

test("compare: a trailing '<' is text, empty texts are never alike, and lists merge items of every shape", () => {
  assert.equal(compareHtml("a <", "a <"), "a &lt;");
  const changes = compareBlocks([{ id: "a", type: "paragraph", data: { text: "" } }], [{ id: "b", type: "paragraph", data: { text: "<br>" } }]);
  assert.deepEqual(changes.map((change) => change.change), ["removed", "added"]);
  const list = (items: unknown[]) => ({ id: "l", type: "list", data: { style: "unordered", items } });
  const [changed] = compareBlocks([list([{ content: "a b c" }, { content: "d e f", items: ["x"] }])], [list(["a b z", "d e g", ""])]);
  assert.equal(changed!.change, "changed");
  const items = changed!.block.data.items as unknown[];
  assert.equal(items.length, 3);
  assert.equal(typeof items[0], "string");
  assert.deepEqual(Object.keys(items[1] as object).sort(), ["content", "items"]);
  assert.equal(items[2], "");
});

test("compare reads text and items through the registry, whatever the stored shapes", () => {
  const registry = { toText: () => "same words here" } as unknown as BlockRegistry;
  const [quote] = compareBlocks([{ id: "a", type: "quote", data: { text: 1 } }], [{ id: "b", type: "quote", data: { text: 2 } }], { registry });
  assert.equal(quote!.block.data.text, "");
  const [list] = compareBlocks([{ id: "a", type: "list", data: { items: "x" } }], [{ id: "b", type: "list", data: { items: "y" } }], { registry });
  assert.deepEqual(list!.block.data.items, []);
});

test("markdown: titled standalone images, lone backslashes, empty headings, comments and restarted lists", () => {
  assert.deepEqual(blocks('![a](/i.png "T")'), [["image", { file: { url: "/i.png", id: "" }, caption: "T", alt: "a" }]]);
  assert.equal(markdownInlineToHtml("a\\"), "a\\");
  assert.deepEqual(blocks("# #"), [["paragraph", { text: "# #" }]]);
  assert.deepEqual(blocks("- a\n  b|c"), [["list", { style: "unordered", items: ["a b|c"] }]]);
  assert.deepEqual(blocks("- a\n  b|c\n  d"), [["list", { style: "unordered", items: ["a b|c d"] }]]);
  assert.deepEqual(blocks("1. a\n\n2. b"), [["list", { style: "ordered", items: ["a", "b"] }]]);
  assert.deepEqual(blocks("a\n\nb"), [["paragraph", { text: "a" }], ["paragraph", { text: "b" }]]);
  assert.deepEqual(markdownToBlocks("<!-- x -->", { resolveComment: () => undefined }).map(({ type }) => type), ["paragraph"]);
});

test("static HTML: default asset URLs, uncaptioned quotes and videos; registries know their defaults and list text", () => {
  assert.match(html("image", { file: { id: "/f.png" } }), /src="\/f.png"/);
  assert.match(html("image", { file: { url: "/u.png", id: "x" } }), /src="\/u.png"/);
  assert.doesNotMatch(html("quote", { text: "q" }), /cite/);
  assert.match(html("video", { url: "https://vimeo.com/1" }), />https:\/\/vimeo.com\/1<\/a><\/figure>/);
  assert.deepEqual(defaultRegistry.defaults("paragraph"), { text: "" });
  assert.equal(defaultRegistry.toText({ type: "list", data: { style: "unordered", items: [{ content: "a" }] } }), "a");
});

test("legacy block types start empty", () => {
  const registry = createRegistry(legacyBlocks);
  for (const { type } of legacyBlocks) assert.deepEqual(registry.defaults(type), {});
});
