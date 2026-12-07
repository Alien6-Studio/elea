import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { defaultRegistry, en, type EleaBlock } from "@alien6-studio/elea-content";
import { MarkdownEditor } from "./MarkdownEditor.js";
import { TextLimitContext, type EditorTextLimit } from "./editorTextLimit.js";
import { createMarkdownSource, readMarkdownSource } from "./markdownSource.js";
import { ContentProvider } from "./provider.js";

afterEach(cleanup);

const paragraph = (id: string, text: string): EleaBlock => ({ id, type: "paragraph", data: { text } });
const noop = () => {};

function limitTo(max: number): EditorTextLimit {
  const text = (block: { data?: unknown }) => String((block.data as { text?: string } | undefined)?.text ?? "");
  const length = (blocks: EleaBlock[]) => blocks.reduce((sum, block) => sum + text(block).length, 0);
  return { count: 0, max, remaining: max, counterId: "counter", text, accepts: (blocks) => length(blocks) <= max };
}

function editor(props: Partial<Parameters<typeof MarkdownEditor>[0]> = {}, limit?: EditorTextLimit) {
  const all = { blocks: [paragraph("a", "Alpha")], draft: undefined, onDraftChange: noop, onBlocksChange: noop, onAddImage: noop, context: {}, ...props };
  return <TextLimitContext.Provider value={limit}><MarkdownEditor {...all} /></TextLimitContext.Provider>;
}

const source = () => screen.getByRole("textbox") as HTMLTextAreaElement;

test("a host bundle without source labels still gets the default ones", () => {
  render(<ContentProvider messages={{ ...en, source: undefined } as never}>{editor()}</ContentProvider>);
  assert.ok(screen.getByLabelText(en.source.label));
});

test("the line numbers follow the source when it scrolls", () => {
  const { container } = render(editor({ blocks: [paragraph("a", "one"), paragraph("b", "two")] }));
  const gutter = container.querySelector<HTMLElement>(".elea-markdown-editor__lines")!;
  assert.equal(gutter.textContent, "1\n2\n3");
  fireEvent.scroll(source(), { target: { scrollTop: 12 } });
  assert.equal(gutter.scrollTop, 12);
});

test("a draft stands for the blocks only while it describes them", () => {
  const blocks = [paragraph("a", "Alpha")];
  const projection = createMarkdownSource(blocks);
  const draft = readMarkdownSource("Alpha edited", projection, defaultRegistry);
  const { rerender } = render(editor({ blocks: draft.blocks, draft }));
  assert.equal(source().value, "Alpha edited");
  // Blocks the draft was not made of show their own source
  rerender(editor({ blocks, draft }));
  assert.equal(source().value, "Alpha");
  // An empty draft does not hide blocks that exist
  rerender(editor({ blocks, draft: { ...draft, blocks: [], text: "" } }));
  assert.equal(source().value, "Alpha");
  // Blocks the draft does not reach follow it
  const more = [...draft.blocks, paragraph("z", "Zulu")];
  rerender(editor({ blocks: more, draft }));
  assert.equal(source().value, "Alpha edited\n\nZulu");
});

test("typing reports the draft, and the blocks only when they changed", () => {
  const drafts: string[] = [];
  const changes: EleaBlock[][] = [];
  const blocks = [paragraph("a", "Alpha")];
  const padded = { text: "Alpha  ", blocks, references: new Map() };
  render(editor({ blocks, draft: padded, onDraftChange: (draft) => drafts.push(draft.text), onBlocksChange: (next) => changes.push(next) }));
  fireEvent.change(source(), { target: { value: "Alpha" } });
  assert.deepEqual(changes, []);
  fireEvent.change(source(), { target: { value: "Alpha beta" } });
  assert.deepEqual(drafts, ["Alpha", "Alpha beta"]);
  assert.equal(changes.length, 1);
});

test("typing beyond the text limit is ignored", () => {
  const drafts: string[] = [];
  render(editor({ blocks: [], onDraftChange: (draft) => drafts.push(draft.text) }, limitTo(3)));
  fireEvent.change(source(), { target: { value: "long" } });
  assert.deepEqual(drafts, []);
  fireEvent.change(source(), { target: { value: "ok" } });
  assert.deepEqual(drafts, ["ok"]);
});

function paste(value: string, limit: EditorTextLimit, text = "") {
  const typed: string[] = [];
  render(editor({ blocks: [], onDraftChange: (draft) => typed.push(draft.text) }, limit));
  const field = source();
  field.value = text;
  field.setSelectionRange(text.length, text.length);
  const event = new window.Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: { getData: () => value } });
  field.dispatchEvent(event);
  return { typed, prevented: event.defaultPrevented, field };
}

test("a paste that fits goes through untouched", () => {
  const { prevented, typed } = paste("abc", limitTo(10));
  assert.equal(prevented, false);
  assert.deepEqual(typed, []);
});

test("a paste that does not fit is clipped to what the limit allows", () => {
  const { prevented, typed, field } = paste("abcdef", limitTo(4));
  assert.equal(prevented, true);
  assert.equal(field.value, "abcd");
  assert.deepEqual(typed, ["abcd"]);
});

test("a paste with no room at all is refused whole", () => {
  const { prevented, typed } = paste("abcdef", limitTo(0));
  assert.equal(prevented, true);
  assert.deepEqual(typed, []);
});

test("an image can be added from the source when the host uploads", () => {
  const { container, rerender } = render(editor());
  assert.equal(container.querySelector(".elea-markdown-editor__media"), null);
  rerender(<ContentProvider uploadImage={async () => ({ url: "/i.png", id: "i" })}>{editor()}</ContentProvider>);
  const media = container.querySelector(".elea-markdown-editor__media")!;
  assert.equal(media.querySelector("summary")!.textContent, en.source.addImage);
});

test("a picture framed from the source can be clicked without leaving the editor", async () => {
  const { container } = render(<ContentProvider uploadImage={async () => ({ url: "/i.png", id: "i" })}>{editor()}</ContentProvider>);
  const media = container.querySelector(".elea-markdown-editor__media")!;
  const input = media.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [new File(["x"], "p.png", { type: "image/png" })] } });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  fireEvent.click(media.querySelector(".elea-media-block")!);
  assert.ok(media.querySelector(".elea-media-block"));
});
