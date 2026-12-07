import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { MAX_LIST_DEPTH } from "../blocks/builtin.js";
import { htmlToBlocks } from "./conversion.js";

const { document } = new JSDOM("").window;
const values = (html: string, options = {}) => htmlToBlocks(html, { document, ...options }).map(({ type, data }) => [type, data]);

test("inline links and images keep only safe targets, with their title and alt", () => {
  assert.deepEqual(values('<p><a>a</a> <a href="/x" title="T">b</a></p>'), [["paragraph", { text: 'a <a href="/x" title="T">b</a>' }]]);
  assert.deepEqual(values('<p>a<img>b<img src="/a.png" alt="A"><img src="/b.png"></p>'), [["paragraph", { text: 'ab<img src="/a.png" alt="A"><img src="/b.png" alt="">' }]]);
  assert.deepEqual(values("<p>&nbsp;a&nbsp;</p>"), [["paragraph", { text: "a" }]]);
});

test("lists read their markers, mark a sublist that breaks the alternation, and stop at the deepest level", () => {
  assert.deepEqual(values('<ol class="elea-list-marker-lower-alpha"><li>a<ol><li>b</li></ol></li></ol><ul></ul>'), [
    ["list", { style: "ordered", items: [{ content: "a", items: ["b"], childrenMarker: "decimal" }], marker: "lower-alpha" }],
  ]);
  assert.deepEqual(values("<ul><li>a<ol><li>b</li></ol></li></ul>"), [["list", { style: "unordered", items: [{ content: "a", items: ["b"] }] }]]);
  const deep = "<ul><li>x".repeat(MAX_LIST_DEPTH + 2) + "</li></ul>".repeat(MAX_LIST_DEPTH + 2);
  let item = (values(deep)[0]![1] as { items: unknown[] }).items[0] as { items?: unknown[] } | string;
  let depth = 0;
  while (typeof item !== "string") [item, depth] = [item.items![0] as typeof item, depth + 1];
  assert.equal(depth, MAX_LIST_DEPTH);
});

test("quotes, figures, headings, code and tables that hold nothing are dropped", () => {
  assert.deepEqual(values("<blockquote>q</blockquote><blockquote> </blockquote><h2> </h2><pre> </pre><table></table><figure></figure>"), [["quote", { text: "q", caption: "" }]]);
  assert.deepEqual(values('<figure><img src="/a.png"></figure><figure class="elea-figure--video"><a href="https://vimeo.com/1">v</a></figure><figure class="elea-figure--video"><a>v</a></figure>'), [
    ["image", { file: { url: "/a.png", id: "" }, caption: "", alt: "" }],
    ["video", { url: "https://vimeo.com/1", caption: "" }],
  ]);
});

test("imported text goes through the given sanitizer, from a string or a parsed container", () => {
  const container = document.createElement("div");
  container.innerHTML = "<p>b</p>";
  assert.deepEqual(htmlToBlocks(container).map(({ data }) => data), [{ text: "b" }]);
  assert.deepEqual(values("<p>a</p>", { sanitize: (html: string) => html.toUpperCase() }), [["paragraph", { text: "A" }]]);
});
