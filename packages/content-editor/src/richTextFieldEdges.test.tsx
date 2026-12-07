import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { createRef } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { en } from "@alien6-studio/elea-content";
import { createDefaultSanitizer } from "@alien6-studio/elea-content-viewer";
import { placeCaret, resetSelection, window } from "./test/dom.js";
import { TextLimitContext, type EditorTextLimit } from "./editorTextLimit.js";
import { ContentProvider } from "./provider.js";
import { createRestrictions, RestrictionsContext } from "./restrictions.js";
import { EMPTY_FORMATS, RichTextField, type ActiveFormats, type RichTextFieldHandle, type RichTextFieldProps, type SelectionInfo } from "./RichTextField.js";

afterEach(() => {
  cleanup();
  resetSelection();
});

function mount(value: string, extra: Partial<RichTextFieldProps> = {}) {
  const ref = createRef<RichTextFieldHandle>();
  const changes: string[] = [];
  const tree = (current: string) => (
    <ContentProvider sanitizer={createDefaultSanitizer({ links: { siteHostnames: [] } })}>
      <RichTextField ref={ref} value={current} onChange={(next) => changes.push(next)} {...extra} />
    </ContentProvider>
  );
  const view = render(tree(value));
  const editor = within(view.container).getByRole("textbox", { name: en.editor.startWriting });
  editor.focus = () => {};
  return { ref, editor, changes, last: () => changes.at(-1), update: (next: string) => view.rerender(tree(next)), ...view };
}

const select = (anchor: Node, anchorOffset: number, focus: Node, focusOffset: number) =>
  (window.getSelection() as Selection).setBaseAndExtent(anchor, anchorOffset, focus, focusOffset);
const style = (ref: { current: RichTextFieldHandle | null }, tag: "h2" | "h3" | "blockquote") => act(() => ref.current?.applyBlockFormat(tag, true));

test("styling a paragraph restyles only the bare run next to a list, and keeps the selection around it", () => {
  const { ref, editor } = mount("before<ul><li>item</li></ul>after<ul><li>more</li></ul>");
  const after = editor.childNodes[2] as Text;
  select(after, 1, editor, 4);
  style(ref, "h2");
  assert.equal(editor.innerHTML, "before<ul><li>item</li></ul><h2>after</h2><ul><li>more</li></ul>");
  const selection = window.getSelection() as Selection;
  assert.equal(selection.focusNode, editor);
  assert.equal(selection.focusOffset, 4);

  const inner = mount("lead<ul><li>x</li></ul>tail");
  select(inner.editor.childNodes[2] as Text, 0, inner.editor, 2);
  style(inner.ref, "h3");
  assert.equal(inner.editor.innerHTML, "lead<ul><li>x</li></ul><h3>tail</h3>");
  assert.equal((window.getSelection() as Selection).focusNode, inner.editor.querySelector("h3"));
});

test("styling a paragraph leaves a caret on a list, outside the field, or in an element of the field alone or restyled", () => {
  const onList = mount("<ul><li>a</li></ul>");
  select(onList.editor, 0, onList.editor, 0);
  style(onList.ref, "h2");
  assert.equal(onList.editor.innerHTML, "<ul><li>a</li></ul>");
  cleanup();

  const outside = mount("text");
  const elsewhere = document.body.appendChild(document.createElement("p"));
  elsewhere.textContent = "elsewhere";
  placeCaret(elsewhere.firstChild as Node, 1);
  outside.ref.current?.applyBlockFormat("h2", true);
  assert.equal(outside.editor.innerHTML, "text");
  elsewhere.remove();
  cleanup();

  const quote = mount("<blockquote>said <b>this</b></blockquote>");
  const bold = quote.editor.querySelector("b") as HTMLElement;
  select(bold, 0, bold, 1);
  style(quote.ref, "h2");
  assert.equal(quote.editor.innerHTML, "<blockquote><h2>said <b>this</b></h2></blockquote>");
  cleanup();

  const heading = mount("<h2>Head</h2>");
  const h2 = heading.editor.querySelector("h2") as HTMLElement;
  select(h2, 0, h2, 1);
  style(heading.ref, "h2");
  assert.equal(heading.editor.innerHTML, "Head");
  assert.equal((window.getSelection() as Selection).anchorNode, heading.editor);
  cleanup();

  const retitled = mount("<h2>Head</h2>");
  const again = retitled.editor.querySelector("h2") as HTMLElement;
  select(again, 0, again, 1);
  style(retitled.ref, "h3");
  assert.equal(retitled.editor.innerHTML, "<h3>Head</h3>");
});

test("clearing the format of a field with several lines keeps them, and an emptied list leaves the caret at the end", () => {
  const lines = mount("");
  lines.editor.textContent = "one\ntwo";
  placeCaret(lines.editor.firstChild as Node, 1);
  act(() => lines.ref.current?.clearFormat());
  assert.equal(lines.editor.innerHTML, "one<br>two");
  cleanup();

  const empty = mount("<ul><li></li></ul>");
  const list = empty.editor.querySelector("ul") as HTMLElement;
  select(list, 0, list, 1);
  act(() => empty.ref.current?.clearFormat());
  assert.equal(empty.editor.innerHTML, "");
  assert.equal((window.getSelection() as Selection).anchorNode, empty.editor);
  cleanup();

  const bold = mount("a <b>bold</b> c");
  const inner = bold.editor.querySelector("b")?.firstChild as Text;
  select(inner, 1, inner, 3);
  act(() => bold.ref.current?.clearFormat());
  assert.equal(bold.editor.textContent, "a bold c");
});

test("a list takes the blocks of a selection as its lines, and drops the break that ends a block", () => {
  const { ref, editor } = mount("<div>one<br></div><p>two</p>");
  select(editor, 0, editor, 2);
  act(() => ref.current?.applyListFormat("ol"));
  assert.equal(editor.innerHTML, "<ol><li>one</li><li>two</li></ol>");
  cleanup();

  const blank = mount("<div><br></div>");
  select(blank.editor, 0, blank.editor, 1);
  act(() => blank.ref.current?.applyListFormat("ul"));
  assert.equal(blank.editor.querySelectorAll("li").length, 1);
});

test("a line break after bold or at the start does not split a paragraph, and one after a line splits it", () => {
  const splits: [string, string][] = [];
  const { editor } = mount("<strong>bold</strong>", { onEnter: (left, right) => splits.push([left, right]) });
  select(editor, 1, editor, 1);
  fireEvent.keyDown(editor, { key: "Enter" });
  assert.equal(splits.length, 0);
  cleanup();

  const start = mount("text", { onEnter: () => {} });
  placeCaret(start.editor.firstChild as Node, 0);
  fireEvent.keyDown(start.editor, { key: "Enter" });
  assert.match(start.last() ?? "", /^<br>text/);
  cleanup();

  const two = mount("a<br>b<br>", { onEnter: (left, right) => splits.push([left, right]) });
  select(two.editor, 2, two.editor, 2);
  fireEvent.keyDown(two.editor, { key: "Enter" });
  assert.equal(splits.length, 1);
});

const rangeProto = window.Range.prototype as unknown as { getBoundingClientRect?: () => unknown };
const rectOf = (values: Partial<DOMRect>) => ({ top: 0, left: 0, bottom: 0, right: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => ({}), ...values });
const withRangeRect = (measure: (() => unknown) | undefined, run: () => void) => {
  const original = rangeProto.getBoundingClientRect;
  try {
    if (measure) rangeProto.getBoundingClientRect = measure;
    else delete rangeProto.getBoundingClientRect;
    run();
  } finally {
    if (original) rangeProto.getBoundingClientRect = original;
  }
};
const announce = () => document.dispatchEvent(new window.Event("selectionchange"));

test("the selection report carries a rectangle only when the DOM measures one", () => {
  const reports: SelectionInfo[] = [];
  const { editor } = mount("hello", { onSelectionChange: (_formats, info) => reports.push(info) });
  const text = editor.firstChild as Text;
  select(text, 1, text, 3);
  withRangeRect(() => rectOf({ width: 5 }), announce);
  withRangeRect(() => rectOf({ height: 4 }), announce);
  withRangeRect(() => rectOf({}), announce);
  withRangeRect(undefined, announce);
  const known = reports.slice(-4).map(info => info.rect !== null);
  assert.deepEqual(known, [true, true, false, false]);
});

test("a selection that starts outside the field reports no formatting", () => {
  const formats: ActiveFormats[] = [];
  const { editor } = mount("<strong>hello</strong>", { onSelectionChange: (next) => formats.push(next) });
  const outside = document.createElement("p");
  outside.textContent = "before";
  document.body.prepend(outside);
  try {
    select((editor.firstChild as Element).firstChild as Text, 2, outside.firstChild as Text, 1);
    announce();
  } finally {
    outside.remove();
  }
  assert.deepEqual(formats.at(-1), EMPTY_FORMATS);
});

test("the link popover opens with no selection at all, and closing it before focus lands is harmless", async () => {
  const { ref } = mount("text");
  resetSelection();
  act(() => ref.current?.openLinkInput());
  const input = screen.getByRole("textbox", { name: en.editor.linkUrlPrompt }) as HTMLInputElement;
  assert.equal(input.value, "");
  fireEvent.keyDown(input, { key: "Escape" });
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
  assert.equal(screen.queryByRole("dialog"), null);
});

test("the link popover sits under the selection when the DOM measures it", () => {
  const { ref, editor } = mount("hello");
  const text = editor.firstChild as Text;
  select(text, 0, text, 3);
  withRangeRect(() => rectOf({ height: 10, bottom: 30, left: 7 }), () => act(() => ref.current?.openLinkInput()));
  const dialog = screen.getByRole("dialog");
  assert.equal(dialog.style.top, "36px");
  assert.equal(dialog.style.left, "7px");
});

test("the address behind an edited link is previewed only on a web page", () => {
  const base = document.createElement("base");
  document.head.append(base);
  try {
    const { ref, editor } = mount('see <a href="https://example.org/">there</a>');
    const open = () => screen.getByLabelText(en.editor.linkOpen);
    placeCaret((editor.querySelector("a") as Element).firstChild as Node, 1);
    act(() => ref.current?.openLinkInput());
    const input = screen.getByRole("textbox", { name: en.editor.linkUrlPrompt });
    base.href = "http://example.test/dir/";
    fireEvent.change(input, { target: { value: "/docs" } });
    assert.equal(open().getAttribute("href"), "http://example.test/docs");
    base.href = "file:///srv/";
    fireEvent.change(input, { target: { value: "/other" } });
    assert.equal(open().hasAttribute("href"), false);
  } finally {
    base.remove();
  }
});

test("the link buttons keep their default wording when the host sets none", () => {
  const ref = createRef<RichTextFieldHandle>();
  const view = render(
    <ContentProvider sanitizer={createDefaultSanitizer({ links: { siteHostnames: [] } })} messages={{ ...en, editor: { ...en.editor, linkOpen: undefined, linkRemove: undefined } } as never}>
      <RichTextField ref={ref} value={'<a href="https://example.org/">there</a>'} onChange={() => {}} />
    </ContentProvider>,
  );
  const editor = within(view.container).getByRole("textbox", { name: en.editor.startWriting });
  editor.focus = () => {};
  placeCaret((editor.querySelector("a") as Element).firstChild as Node, 1);
  act(() => ref.current?.openLinkInput());
  assert.ok(screen.getByLabelText(en.editor.linkOpen));
  assert.ok(screen.getByLabelText(en.editor.linkRemove));
});

test("a value emptied from outside clears the field, and a focused one ending in a line break keeps its caret before it", () => {
  const { editor, update } = mount("text");
  update("");
  assert.equal(editor.innerHTML, "");
  Object.getPrototypeOf(editor).focus.call(editor);
  assert.equal(document.activeElement, editor);
  update("line<br>");
  const selection = window.getSelection() as Selection;
  assert.equal(selection.rangeCount, 1);
  assert.equal(selection.getRangeAt(0).startContainer, editor);
  assert.ok(selection.getRangeAt(0).startOffset <= 2);
});

test("a slash typed with no caret or no measurable selection is placed by the field itself", () => {
  const reports: [string | null, DOMRect | null][] = [];
  const { editor } = mount("", { onSlash: (query, rect) => reports.push([query, rect]) });
  editor.textContent = "/ab";
  resetSelection();
  fireEvent.input(editor);
  placeCaret(editor.firstChild as Node, 3);
  withRangeRect(undefined, () => fireEvent.input(editor));
  assert.deepEqual(reports.map(([query]) => query), ["ab", "ab"]);
  assert.ok(reports.every(([, rect]) => rect !== null));
});

test("an Enter in a one-line field without a split handler leaves the text alone", () => {
  const { editor, changes } = mount("text", { singleLine: true });
  placeCaret(editor.firstChild as Node, 2);
  fireEvent.keyDown(editor, { key: "Enter" });
  assert.equal(editor.innerHTML, "text");
  assert.equal(changes.length, 0);
});

const commands = (handle: RichTextFieldHandle) => [
  () => handle.applyInlineFormat("strong"),
  () => handle.applyListFormat("ul"),
  () => handle.applyBlockFormat("h2", true),
  () => handle.applyBlockFormat("blockquote"),
  () => handle.clearFormat(),
];

test("formatting commands do nothing when the page has no selection, or no ranges in it", () => {
  const { ref, editor, changes } = mount("text");
  const real = globalThis.getSelection;
  try {
    for (const missing of [() => null, () => (window.getSelection() as Selection)]) {
      resetSelection();
      globalThis.getSelection = missing as typeof real;
      for (const command of commands(ref.current as RichTextFieldHandle).slice(0, 2).concat(commands(ref.current as RichTextFieldHandle).slice(4))) act(command);
    }
    globalThis.getSelection = (() => null) as typeof real;
    act(() => ref.current?.applyBlockFormat("h2", true));
    act(() => ref.current?.applyBlockFormat("blockquote"));
    act(() => ref.current?.openLinkInput());
  } finally {
    globalThis.getSelection = real;
  }
  assert.equal(editor.innerHTML, "text");
  assert.equal(changes.length, 0);
  assert.ok(screen.getByRole("dialog"));
});

test("formatting commands from a handle outliving its field leave a selection elsewhere alone", () => {
  const { ref, unmount } = mount("text");
  const handle = ref.current as RichTextFieldHandle;
  const outside = document.createElement("p");
  outside.textContent = "elsewhere";
  document.body.append(outside);
  try {
    unmount();
    select(outside.firstChild as Text, 0, outside.firstChild as Text, 4);
    for (const command of commands(handle)) act(command);
    assert.equal(outside.innerHTML, "elsewhere");
  } finally {
    outside.remove();
  }
});

const outsideParagraph = (text: string) => {
  const outside = document.createElement("p");
  outside.textContent = text;
  document.body.prepend(outside);
  return outside;
};

test("arrow, delete and backspace keys leave a field alone unless the caret is collapsed at the matching edge", () => {
  const calls: string[] = [];
  const { editor } = mount("<strong>one</strong> two", { onNavigate: (direction) => calls.push(direction), onMergeBackward: () => calls.push("back"), onMergeForward: () => calls.push("forward") });
  const press = () => { for (const key of ["ArrowUp", "ArrowDown", "Delete", "Backspace"]) fireEvent.keyDown(editor, { key }); };
  const real = globalThis.getSelection;
  try {
    globalThis.getSelection = (() => null) as typeof real;
    press();
  } finally {
    globalThis.getSelection = real;
  }
  resetSelection();
  press();
  const tail = editor.lastChild as Text;
  select(tail, 0, tail, 3);
  press();
  const outside = outsideParagraph("elsewhere");
  try {
    placeCaret(outside.firstChild as Node, 0);
    press();
  } finally {
    outside.remove();
  }
  placeCaret(tail, 2);
  press();
  placeCaret(tail, 0);
  press();
  placeCaret((editor.firstChild as Element).firstChild as Node, 3);
  press();
  assert.deepEqual(calls, []);
});

test("arrow down reaches the end of a field at an element boundary or before the line break that ends an item", () => {
  const calls: string[] = [];
  const first = mount("text", { onNavigate: (direction) => calls.push(direction) });
  placeCaret(first.editor, 1);
  fireEvent.keyDown(first.editor, { key: "ArrowDown" });
  cleanup();
  const second = mount("<ul><li>text<br></li></ul>", { onNavigate: (direction) => calls.push(direction) });
  placeCaret((second.editor.querySelector("li") as Element).firstChild as Node, 4);
  fireEvent.keyDown(second.editor, { key: "ArrowDown" });
  assert.deepEqual(calls, ["down", "down"]);
});

test("a shortcut for a mark the host leaves out is swallowed without formatting", () => {
  const restrictions = createRestrictions({ blockTypes: ["paragraph"], marks: ["bold"] });
  const view = render(
    <RestrictionsContext.Provider value={restrictions}>
      <RichTextField value="text" onChange={() => {}} />
    </RestrictionsContext.Provider>,
  );
  const editor = within(view.container).getByRole("textbox", { name: en.editor.startWriting });
  select(editor.firstChild as Text, 0, editor.firstChild as Text, 3);
  assert.equal(fireEvent.keyDown(editor, { key: "u", ctrlKey: true }), false);
  assert.equal(editor.innerHTML, "text");
});

test("backspace at the start of an empty list item leaves the list for a blank line", () => {
  const { editor } = mount("<ul><li></li></ul>");
  placeCaret(editor.querySelector("li") as Node, 0);
  fireEvent.keyDown(editor, { key: "Backspace" });
  assert.equal(editor.querySelector("ul"), null);
  assert.equal(editor.querySelectorAll("br").length >= 1, true);
});

test("a line break after another line splits the field, but not after styled text that merely precedes the caret", () => {
  const splits: [string, string][] = [];
  const onEnter = (left: string, right: string) => splits.push([left, right]);
  const one = mount("a<br>b", { onEnter });
  placeCaret(one.editor.lastChild as Node, 0);
  fireEvent.keyDown(one.editor, { key: "Enter" });
  assert.equal(splits.length, 1);
  cleanup();
  const two = mount("foo<strong>bold</strong>bar", { onEnter });
  placeCaret(two.editor.lastChild as Node, 0);
  fireEvent.keyDown(two.editor, { key: "Enter" });
  assert.equal(splits.length, 1);
  assert.match(two.editor.innerHTML, /<br>/);
  cleanup();
  const three = mount("a<br><blockquote>quote</blockquote>", { onEnter });
  select(three.editor, 2, three.editor, 2);
  fireEvent.keyDown(three.editor, { key: "Enter" });
  assert.equal(splits.length, 2);
  assert.equal(splits[1]?.[1], "quote");
});

test("a mark over several text nodes of one line wraps them once", () => {
  const { ref, editor } = mount("one <em>two</em> three");
  select(editor.firstChild as Text, 0, editor.lastChild as Text, 6);
  act(() => ref.current?.applyInlineFormat("strong"));
  assert.equal(editor.querySelectorAll("strong").length, 1);
});

test("a list drops the blank text and breaks that end a line, and a selection of only a break still makes one item", () => {
  const first = mount("one <strong>x</strong> ");
  select(first.editor, 0, first.editor, first.editor.childNodes.length);
  act(() => first.ref.current?.applyListFormat("ul"));
  assert.equal(first.editor.querySelectorAll("li").length, 1);
  assert.equal(first.editor.textContent?.trim(), "one x");
  cleanup();
  const second = mount("a<br>b");
  select(second.editor, 1, second.editor, 2);
  act(() => second.ref.current?.applyListFormat("ul"));
  assert.equal(second.editor.querySelectorAll("li").length, 1);
});

test("styling an empty field creates the heading, and styling next to a list takes the whole inline run", () => {
  const empty = mount("");
  select(empty.editor, 0, empty.editor, 0);
  style(empty.ref, "h2");
  assert.ok(empty.editor.querySelector("h2"));
  cleanup();
  const run = mount("<strong>x</strong> tail<ul><li>i</li></ul>");
  placeCaret((run.editor.firstChild as Element).firstChild as Node, 1);
  style(run.ref, "h2");
  assert.equal(run.editor.innerHTML, "<h2><strong>x</strong> tail</h2><ul><li>i</li></ul>");
});

test("the link field receives focus once the popover is shown", async () => {
  const { ref } = mount("text");
  act(() => ref.current?.openLinkInput());
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
  assert.equal(document.activeElement, screen.getByRole("textbox", { name: en.editor.linkUrlPrompt }));
});

test("a typed character beyond the allowance is refused whether or not a caret is known", () => {
  const limit: EditorTextLimit = { count: 0, max: 5, remaining: 5, counterId: "limit", text: () => "", accepts: () => true };
  const view = render(
    <TextLimitContext.Provider value={limit}>
      <RichTextField value="" onChange={() => {}} />
    </TextLimitContext.Provider>,
  );
  const editor = within(view.container).getByRole("textbox", { name: en.editor.startWriting });
  const add = (data: string) => fireEvent(editor, new window.InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "insertText", data }));
  resetSelection();
  assert.equal(add("abcdefg"), false);
  assert.equal(add("abc"), true);
});

test("a paste of headings stays inside a field that takes no blocks, and an empty first paragraph is not inserted", () => {
  const paste = (target: HTMLElement, data: Record<string, string>) => fireEvent.paste(target, { clipboardData: { getData: (type: string) => data[type] ?? "" } });
  const plain = mount("");
  select(plain.editor, 0, plain.editor, 0);
  paste(plain.editor, { "text/html": "<h2>Title</h2><p>body</p>" });
  assert.match(plain.editor.innerHTML, /Title/);
  assert.match(plain.editor.innerHTML, /body/);
  cleanup();
  const received: unknown[][] = [];
  const blocks = mount("", { onInsertBlocks: (pasted) => received.push(pasted) });
  select(blocks.editor, 0, blocks.editor, 0);
  const carried = JSON.stringify([{ type: "paragraph", data: { text: "" } }, { type: "header", data: { text: "T", level: 2 } }]);
  paste(blocks.editor, { "application/x-elea-blocks": carried });
  assert.equal(received.length, 1);
  assert.equal(received[0]?.length, 1);
});

test("the underline shortcut underlines a selection, and an empty paste into a field taking blocks changes nothing", () => {
  const received: unknown[][] = [];
  const { editor, changes } = mount("text", { onInsertBlocks: (pasted) => received.push(pasted) });
  select(editor.firstChild as Text, 0, editor.firstChild as Text, 2);
  fireEvent.keyDown(editor, { key: "u", ctrlKey: true });
  assert.equal(editor.innerHTML, "<u>te</u>xt");
  const before = changes.length;
  fireEvent.paste(editor, { clipboardData: { getData: (type: string) => (type === "text/html" ? "<p><br></p>" : "") } });
  assert.equal(changes.length, before);
  assert.equal(received.length, 0);
});
