import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { useState, type ComponentProps } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { defaultRegistry, en, type EleaBlock } from "@alien6-studio/elea-content";
import { ContentEditor } from "./ContentEditor.js";
import { loadEditorParts } from "./parts.js";
import { ContentProvider } from "./provider.js";
import { BLOCKS_CLIPBOARD_TYPE } from "./selection.js";
import { placeCaret, resetSelection, selectText } from "./test/dom.js";

await loadEditorParts();

afterEach(() => {
  cleanup();
  resetSelection();
  Reflect.deleteProperty(navigator, "clipboard");
  Reflect.deleteProperty(globalThis, "ClipboardItem");
});

const paragraph = (id: string, text: string): EleaBlock => ({ id, type: "paragraph", data: { text } });
const image = (id: string): EleaBlock => ({ id, type: "image", data: { file: { url: "/a.png", id: "a" }, caption: "" } });
const tick = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });

type EditorProps = Partial<ComponentProps<typeof ContentEditor>>;

function Editor({ initial, ...props }: { initial: EleaBlock[] } & EditorProps) {
  const [blocks, setBlocks] = useState(initial);
  return (
    <>
      <ContentEditor enableVirtualization={false} {...props} blocks={blocks} onBlocksChange={next => setBlocks([...next])} />
      <pre data-testid="blocks">{JSON.stringify(blocks)}</pre>
    </>
  );
}

const state = () => JSON.parse(screen.getByTestId("blocks").textContent ?? "[]") as EleaBlock[];
const texts = () => state().map(block => block.data.text);
const root = () => document.querySelector(".elea-content-editor") as HTMLElement;
const blockRoot = (id: string) => document.querySelector(`.elea-block-editor[data-elea-block-id="${id}"]`) as HTMLElement;
const fields = () => screen.getAllByRole("textbox", { name: en.editor.startWriting }) as HTMLElement[];
const select = (id: string) => fireEvent.mouseDown(blockRoot(id), { button: 0, ctrlKey: true });
const withClipboard = (data: Record<string, string>) => ({ getData: (type: string) => data[type] ?? "" });

test("Backspace at the start of the first block, or after a block with no text, joins nothing", async () => {
  render(<Editor initial={[image("i"), paragraph("p", "Beta")]} />);
  const field = fields()[0]!;
  placeCaret(field.firstChild as Node, 0);
  fireEvent.keyDown(field, { key: "Backspace" });
  await tick();
  assert.deepEqual(state().map(block => block.id), ["i", "p"]);
  assert.equal(texts()[1], "Beta");
});

test("Backspace joins a paragraph without any text value as an empty line, and an empty paragraph leaves the previous text as it was", async () => {
  render(<Editor initial={[{ id: "x", type: "paragraph", data: {} }, paragraph("p", "Beta"), paragraph("e", "")]} />);
  placeCaret(fields()[1]!.firstChild as Node, 0);
  fireEvent.keyDown(fields()[1]!, { key: "Backspace" });
  await tick();
  assert.deepEqual(texts(), ["Beta", ""]);
  placeCaret(fields()[1]!, 0);
  fireEvent.keyDown(fields()[1]!, { key: "Backspace" });
  await tick();
  assert.deepEqual(texts(), ["Beta"]);
});

test("Backspace at the start of the first paragraph does nothing", async () => {
  render(<Editor initial={[paragraph("a", "Alpha"), paragraph("b", "Beta")]} />);
  placeCaret(fields()[0]!.firstChild as Node, 0);
  fireEvent.keyDown(fields()[0]!, { key: "Backspace" });
  await tick();
  assert.deepEqual(texts(), ["Alpha", "Beta"]);
});

test("Delete at the end of the last paragraph, or before a block with no text, joins nothing", async () => {
  render(<Editor initial={[paragraph("a", "Alpha"), image("i"), paragraph("b", "Beta")]} />);
  placeCaret(fields()[0]!.firstChild as Node, 5);
  fireEvent.keyDown(fields()[0]!, { key: "Delete" });
  await tick();
  assert.deepEqual(state().map(block => block.id), ["a", "i", "b"]);
  placeCaret(fields()[1]!.firstChild as Node, 4);
  fireEvent.keyDown(fields()[1]!, { key: "Delete" });
  await tick();
  assert.deepEqual(state().map(block => block.id), ["a", "i", "b"]);
});

test("the arrows stop at the first and last block", async () => {
  render(<Editor initial={[paragraph("a", "Alpha"), paragraph("b", "Beta")]} />);
  placeCaret(fields()[0]!.firstChild as Node, 0);
  fireEvent.keyDown(fields()[0]!, { key: "ArrowUp" });
  placeCaret(fields()[1]!.firstChild as Node, 4);
  fireEvent.keyDown(fields()[1]!, { key: "ArrowDown" });
  await tick();
  assert.deepEqual(texts(), ["Alpha", "Beta"]);
});

test("Ctrl+Shift+arrows move nothing when no block is focused or selected", () => {
  render(<Editor initial={[paragraph("a", "Alpha"), paragraph("b", "Beta")]} />);
  fireEvent.keyDown(root(), { key: "ArrowDown", ctrlKey: true, shiftKey: true });
  assert.deepEqual(state().map(block => block.id), ["a", "b"]);
});

test("Ctrl+A inside the title leaves the blocks alone, and inside a field with a partial selection selects nothing yet", () => {
  render(<Editor initial={[paragraph("a", "Alpha"), paragraph("b", "Beta")]} onTitleChange={() => {}} title="Title" />);
  const title = screen.getByRole("textbox", { name: en.editor.titlePlaceholder });
  assert.equal(fireEvent.keyDown(title, { key: "a", ctrlKey: true }), true);
  placeCaret(fields()[0]!.firstChild as Node, 2);
  assert.equal(fireEvent.keyDown(fields()[0]!, { key: "a", ctrlKey: true }), true);
  assert.equal(document.querySelector("[aria-selected='true']"), null);
});

test("a plain arrow over selected blocks releases them and moves the caret to the matching edge", async () => {
  render(<Editor initial={[paragraph("a", "Alpha"), paragraph("b", "Beta"), paragraph("c", "Gamma")]} />);
  for (const [key, id] of [["ArrowUp", "a"], ["ArrowLeft", "a"], ["ArrowDown", "b"], ["ArrowRight", "b"]] as const) {
    select("a");
    fireEvent.mouseDown(blockRoot("b"), { button: 0, shiftKey: true });
    assert.ok(screen.getByRole("toolbar", { name: "2 blocks selected" }));
    fireEvent.keyDown(root(), { key });
    await tick();
    assert.equal(screen.queryByRole("toolbar"), null);
    assert.equal(document.activeElement?.closest("[data-elea-block-id]")?.getAttribute("data-elea-block-id"), id);
  }
});

test("blocks selected while the editor already has focus keep that focus", () => {
  render(<Editor initial={[paragraph("a", "Alpha"), paragraph("b", "Beta")]} />);
  root().focus();
  select("a");
  assert.equal(document.activeElement, root());
});

test("typing over selected blocks that would exceed the text limit keeps them, but an empty selection takes the key", () => {
  render(<Editor initial={[paragraph("a", ""), paragraph("b", "Beta")]} maxLength={4} />);
  select("a");
  fireEvent.keyDown(root(), { key: "x" });
  assert.deepEqual(texts(), ["", "Beta"]);
});

test("a drag that starts in text is cancelled, and one that starts at a grip is left to the grip", () => {
  render(<Editor initial={[paragraph("a", "Alpha")]} />);
  assert.equal(fireEvent.dragStart(fields()[0]!), false);
  const grip = document.querySelector(".elea-block-editor__grip") as HTMLElement;
  assert.equal(fireEvent.dragStart(grip), true);
});

test("the bar's copy and cut use the document's copy command when it works", async () => {
  render(<Editor initial={[paragraph("a", "Alpha"), paragraph("b", "Beta")]} />);
  let command: string | undefined;
  (document as unknown as { execCommand: (name: string) => boolean }).execCommand = name => {
    command = name;
    // the native copy event reaches the root as a browser would send it
    fireEvent.copy(root(), { clipboardData: { setData: () => {}, getData: () => "" } });
    return true;
  };
  select("a");
  fireEvent.click(screen.getByRole("button", { name: en.selection.copy }));
  await tick();
  assert.equal(command, "copy");
  assert.deepEqual(state().map(block => block.id), ["a", "b"]);
  Reflect.deleteProperty(document, "execCommand");
});

test("the bar's copy falls back to the clipboard API when the copy command throws, and does nothing without one", async () => {
  render(<Editor initial={[paragraph("a", "Alpha"), paragraph("b", "Beta")]} />);
  (document as unknown as { execCommand: () => boolean }).execCommand = () => { throw new Error("denied"); };
  select("a");
  fireEvent.click(screen.getByRole("button", { name: en.selection.copy }));
  await tick();
  assert.deepEqual(state().map(block => block.id), ["a", "b"]);
  Reflect.deleteProperty(document, "execCommand");
});

test("the bar writes rich items to the clipboard: copy keeps the blocks, cut removes them, and a changed document keeps both", async () => {
  class FakeItem { constructor(readonly items: Record<string, Blob>) {} }
  Object.defineProperty(globalThis, "ClipboardItem", { value: FakeItem, configurable: true });
  const written: FakeItem[] = [];
  let release: () => void = () => {};
  let hold = false;
  Object.defineProperty(navigator, "clipboard", {
    value: { write: async (items: FakeItem[]) => { written.push(...items); if (hold) await new Promise<void>(resolve => { release = resolve; }); } },
    configurable: true,
  });
  render(<Editor initial={[paragraph("a", "Alpha"), paragraph("b", "Beta")]} />);
  select("a");
  fireEvent.click(screen.getByRole("button", { name: en.selection.copy }));
  await tick();
  assert.equal(written.length, 1);
  assert.deepEqual(state().map(block => block.id), ["a", "b"]);
  fireEvent.click(screen.getByRole("button", { name: en.selection.cut }));
  await tick();
  assert.deepEqual(state().map(block => block.id), ["b"]);
  // A prompt that is answered after the document moved on must not cut from the newer one
  render(<Editor initial={[paragraph("c", "Gamma"), paragraph("d", "Delta")]} />);
  hold = true;
  const second = document.querySelectorAll<HTMLElement>(".elea-content-editor")[1]!;
  fireEvent.mouseDown(second.querySelector("[data-elea-block-id='c']")!, { button: 0, ctrlKey: true });
  fireEvent.click(screen.getAllByRole("button", { name: en.selection.cut })[0]!);
  await tick();
  fireEvent.mouseDown(second.querySelector("[data-elea-block-id='d']")!, { button: 0, ctrlKey: true, shiftKey: true });
  release();
  await tick();
  assert.equal(second.querySelectorAll(".elea-block-editor").length, 2);
});

test("a paste without clipboard data is ignored", () => {
  render(<Editor initial={[paragraph("a", "Alpha"), paragraph("b", "Beta")]} />);
  select("a");
  assert.equal(fireEvent.paste(root(), { clipboardData: null }), true);
  assert.deepEqual(state().map(block => block.id), ["a", "b"]);
});

test("a paste whose blocks the host leaves out adds nothing", () => {
  render(<Editor initial={[paragraph("a", "Alpha")]} blockTypes={["paragraph"]} />);
  select("a");
  fireEvent.paste(root(), { clipboardData: withClipboard({ [BLOCKS_CLIPBOARD_TYPE]: JSON.stringify([{ type: "delimiter", data: {} }]) }) });
  assert.deepEqual(state().map(block => block.id), ["a"]);
});

test("a source can be left without the count wording and the editor falls back to the English one", () => {
  const { characterCount: _count, ...editor } = en.editor;
  render(<ContentProvider messages={{ ...en, editor } as typeof en}><Editor initial={[paragraph("a", "Alpha")]} maxLength={20} /></ContentProvider>);
  assert.match(document.querySelector(".elea-field__counter")?.textContent ?? "", /5/);
});

test("a selection that outlives the focus takes it back when it changes", async () => {
  function Host() {
    const [blocks, setBlocks] = useState([paragraph("a", "Alpha"), paragraph("b", "Beta"), paragraph("c", "Gamma")]);
    return (
      <>
        <button type="button" onClick={() => setBlocks(current => current.filter(block => block.id !== "b"))}>drop</button>
        <ContentEditor enableVirtualization={false} blocks={blocks} onBlocksChange={setBlocks} />
      </>
    );
  }
  render(<Host />);
  select("a");
  fireEvent.mouseDown(blockRoot("b"), { button: 0, shiftKey: true });
  assert.ok(screen.getByRole("toolbar", { name: "2 blocks selected" }));
  const drop = screen.getByRole("button", { name: "drop" });
  act(() => drop.focus());
  assert.notEqual(document.activeElement, root());
  fireEvent.click(drop);
  await tick();
  assert.ok(screen.getByRole("toolbar", { name: "1 block selected" }));
  assert.equal(document.activeElement, root());
});

test("a paste that the limit leaves no room for adds nothing", () => {
  render(<Editor initial={[paragraph("a", "Alpha")]} maxLength={5} />);
  fireEvent.paste(root(), { clipboardData: withClipboard({ [BLOCKS_CLIPBOARD_TYPE]: JSON.stringify([{ type: "paragraph", data: { text: "more" } }]) }) });
  assert.deepEqual(texts(), ["Alpha"]);
});

test("a list turned into a paragraph that the limit cannot hold stays a list", () => {
  const registry = defaultRegistry.with({
    type: "paragraph",
    defaults: () => ({ text: "" }),
    normalize: data => ({ ...data, text: `${String(data.text ?? "")}!!!` }),
    toText: data => String(data.text ?? ""),
  });
  render(<ContentProvider registry={registry}><Editor initial={[{ id: "l", type: "list", data: { style: "unordered", items: ["One"] } }]} maxLength={3} /></ContentProvider>);
  const field = screen.getByRole("textbox", { name: en.editor.listItemPlaceholder }) as HTMLElement;
  placeCaret(field.querySelector("li")!.firstChild as Node, 0);
  fireEvent.keyDown(field, { key: "Backspace" });
  assert.deepEqual(state().map(block => block.type), ["list"]);
});

test("the toolbar finds the field a format control left, or the end of the document when there was none", async () => {
  render(<Editor initial={[paragraph("a", "Alpha"), paragraph("b", "Beta")]} mode="toolbar" />);
  const bar = within(document.querySelector(".elea-doc-toolbar") as HTMLElement);
  fireEvent.mouseDown(bar.getByRole("button", { name: en.toolbar.bold }));
  await tick();
  assert.equal(document.activeElement, fields()[1]);
  const alpha = fields()[0]!;
  act(() => alpha.focus());
  selectText(alpha, 0, 5);
  act(() => { document.dispatchEvent(new window.Event("selectionchange")); });
  act(() => alpha.blur());
  fireEvent.mouseDown(bar.getByRole("button", { name: en.toolbar.bold }));
  await tick();
  assert.equal(document.activeElement, alpha);
});

test("blocks pasted inside a field of an unrestricted editor land after it with the text that followed", async () => {
  render(<Editor initial={[paragraph("a", "Alpha beta")]} />);
  const field = fields()[0]!;
  // Unlike browsers, jsdom collapses the selection when a contentEditable is focused
  field.focus = () => {};
  fireEvent.focus(field);
  placeCaret(field.firstChild as Node, 5);
  fireEvent.paste(field, { clipboardData: withClipboard({ "text/html": "<h2>One</h2><p>Two</p>" }) });
  await tick();
  assert.deepEqual(state().map(block => block.data.text), ["Alpha", "One", "Two", " beta"]);
});

test("with the source open, adding a block returns to the writing mode and appends it", () => {
  const modes: string[] = [];
  render(<Editor initial={[paragraph("a", "Alpha")]} mode="markdown" onModeChange={mode => modes.push(mode)} />);
  fireEvent.click(screen.getByRole("button", { name: en.actions.addBlock }));
  fireEvent.click(screen.getByRole("menuitem", { name: en.blockTypes.paragraph }));
  assert.deepEqual(modes, ["default"]);
  assert.equal(state().length, 2);
});

test("an image added from the source is appended to the document", async () => {
  render(<ContentProvider imageCrop={false} uploadImage={async () => ({ url: "https://cdn.example/new.png", id: "" })}>
    <Editor initial={[paragraph("a", "Alpha")]} mode="markdown" onModeChange={() => {}} />
  </ContentProvider>);
  const input = document.querySelector(".elea-markdown-editor__media input[type='file']") as HTMLInputElement;
  fireEvent.change(input, { target: { files: [new File(["x"], "new.png", { type: "image/png" })] } });
  await tick();
  assert.deepEqual(state().map(block => block.type), ["paragraph", "image"]);
});

test("blocks pasted inside a field of a restricted editor are admitted by the host's list", async () => {
  render(<Editor initial={[paragraph("a", "Alpha beta")]} blockTypes={["paragraph"]} />);
  const field = fields()[0]!;
  // Unlike browsers, jsdom collapses the selection when a contentEditable is focused
  field.focus = () => {};
  fireEvent.focus(field);
  placeCaret(field.firstChild as Node, 5);
  fireEvent.paste(field, { clipboardData: withClipboard({ "text/html": "<h2>One</h2><p>Two</p>" }) });
  await tick();
  assert.deepEqual(state().map(block => [block.type, block.data.text]), [["paragraph", "Alpha"], ["paragraph", "One"], ["paragraph", "Two"], ["paragraph", " beta"]]);
});

test("typing in the summary resizes it as the title does", () => {
  render(<Editor initial={[paragraph("a", "Alpha")]} summary="" onSummaryChange={() => {}} />);
  const summary = screen.getByRole("textbox", { name: en.editor.summaryPlaceholder }) as HTMLTextAreaElement;
  assert.equal(fireEvent.input(summary, { target: { value: "More" } }), true);
  cleanup();
  render(<Editor initial={[paragraph("a", "Alpha")]} title="" onTitleChange={() => {}} />);
  assert.equal(fireEvent.input(screen.getByRole("textbox", { name: en.editor.titlePlaceholder }), { target: { value: "Name" } }), true);
});
