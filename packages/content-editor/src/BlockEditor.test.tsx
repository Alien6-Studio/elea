import { window, placeCaret, resetSelection } from "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { defaultRegistry, en, type BlockData, type BlockLike, type EleaBlock } from "@alien6-studio/elea-content";
import { BlockEditor, type BlockEditorProps } from "./BlockEditor.js";
import { ContentProvider } from "./provider.js";
import type { ActiveFormats, RichTextFieldHandle } from "./RichTextField.js";
import type { ListCommand } from "./listCommands.js";

afterEach(() => {
  cleanup();
  resetSelection();
  document.body.innerHTML = "";
});

interface Seen {
  updates: BlockData[];
  converted: [string, Record<string, unknown> | undefined][];
  added: [string, string | undefined][];
  navigated: string[];
  merged: string[];
}

function mount(block: EleaBlock, props: Partial<BlockEditorProps> = {}, provider: Record<string, unknown> = {}) {
  const seen: Seen = { updates: [], converted: [], added: [], navigated: [], merged: [] };
  const view = render(
    <ContentProvider {...provider}>
      <BlockEditor
        block={block}
        isFocused
        onFocus={() => {}}
        onBlur={() => {}}
        onUpdate={(data) => seen.updates.push(data)}
        onRemove={() => {}}
        onAddBlockAfter={(type, text) => seen.added.push([type, text])}
        onNavigate={(direction) => seen.navigated.push(direction)}
        onMergeBackward={(html) => seen.merged.push(html)}
        onConvert={(type, data) => seen.converted.push([type, data])}
        {...props}
      />
    </ContentProvider>,
  );
  return { seen, ...view };
}

const list = (items: unknown[], extra: Record<string, unknown> = {}): EleaBlock => ({ id: "l", type: "list", data: { style: "unordered", items, ...extra } });
const field = () => document.querySelector("[contenteditable='true']") as HTMLElement;
const items = () => [...field().querySelectorAll("li")] as HTMLLIElement[];
const textOf = (item: Element) => item.firstChild as Text;
const press = (key: string, init: Record<string, unknown> = {}, target: Element = field()) => fireEvent.keyDown(target, { key, ...init });
const lastItems = (seen: Seen) => (seen.updates.at(-1) as { items: unknown[] }).items;
const withSelection = (value: Selection | null, run: () => void) => {
  const scope = globalThis as { getSelection: () => Selection | null };
  const original = scope.getSelection;
  scope.getSelection = () => value;
  try { run(); } finally { scope.getSelection = original; }
};

test("a code block grows with its text, and the arrows leave it at its first and last line", () => {
  const { seen } = mount({ id: "c", type: "code", data: { code: "one\ntwo" } });
  const code = screen.getByRole("textbox", { name: en.editor.codePlaceholder }) as HTMLTextAreaElement;
  fireEvent.input(code);
  assert.equal(code.style.height, "0px");
  code.setSelectionRange(5, 5);
  assert.equal(fireEvent.keyDown(code, { key: "ArrowUp" }), true);
  code.setSelectionRange(1, 1);
  assert.equal(fireEvent.keyDown(code, { key: "ArrowDown" }), true);
  assert.equal(seen.navigated.length, 0);
  assert.equal(fireEvent.keyDown(code, { key: "ArrowUp", shiftKey: true }), true);
  assert.equal(fireEvent.keyDown(code, { key: "ArrowUp" }), false);
  code.setSelectionRange(6, 6);
  assert.equal(fireEvent.keyDown(code, { key: "ArrowDown" }), false);
  assert.deepEqual(seen.navigated, ["up", "down"]);
  assert.equal(fireEvent.keyDown(code, { key: "Backspace" }), true);
  assert.equal(seen.merged.length, 0);
});

test("an empty code block hands Backspace to the block before it, and one without handlers keeps its keys", () => {
  const first = mount({ id: "c", type: "code", data: { code: 4 } });
  const code = screen.getByRole("textbox", { name: en.editor.codePlaceholder }) as HTMLTextAreaElement;
  assert.equal(code.value, "");
  assert.equal(fireEvent.keyDown(code, { key: "Backspace" }), false);
  assert.deepEqual(first.seen.merged, [""]);
  cleanup();
  mount({ id: "c", type: "code", data: {} }, { onNavigate: undefined, onMergeBackward: undefined });
  const bare = screen.getByRole("textbox", { name: en.editor.codePlaceholder });
  assert.equal(fireEvent.keyDown(bare, { key: "ArrowUp" }), true);
  assert.equal(fireEvent.keyDown(bare, { key: "ArrowDown" }), true);
  assert.equal(fireEvent.keyDown(bare, { key: "Backspace" }), true);
});

test("blocks without the data of their type show their defaults", () => {
  const header = mount({ id: "h", type: "header", data: {} });
  assert.equal((document.querySelector(".elea-header-editor") as HTMLElement).className.includes("--2"), true);
  assert.equal(field().textContent, "");
  fireEvent.click(screen.getByRole("button", { name: en.actions.blockMenu }));
  assert.equal(screen.getByRole("menuitemradio", { name: en.toolbar.h2 }).getAttribute("aria-checked"), "true");
  fireEvent.click(screen.getByRole("menuitemradio", { name: en.toolbar.h3 }));
  assert.deepEqual(header.seen.updates, [{ level: 3 }]);
  cleanup();
  mount({ id: "h", type: "header", data: { text: "Title", level: 3 } });
  fireEvent.click(screen.getByRole("button", { name: en.actions.blockMenu }));
  assert.equal(screen.getByRole("menuitemradio", { name: en.toolbar.h3 }).getAttribute("aria-checked"), "true");
  assert.equal(screen.getByRole("menuitemradio", { name: en.toolbar.h2 }).getAttribute("aria-checked"), "false");
  cleanup();
  mount({ id: "q", type: "quote", data: {} });
  assert.equal((screen.getByRole("textbox", { name: en.editor.quoteAuthorPlaceholder }) as HTMLInputElement).value, "");
  assert.equal(field().textContent, "");
  cleanup();
  mount({ id: "p", type: "paragraph", data: {} });
  assert.equal(field().textContent, "");
  assert.ok(screen.getByRole("button", { name: en.actions.addBlock }));
  cleanup();
  mount({ id: "p", type: "paragraph", data: { text: "Words" } });
  assert.equal(screen.queryByRole("button", { name: en.actions.addBlock }), null);
});

test("a block the editor has no form for keeps its data and shows its text, shortened when long", () => {
  const registry = defaultRegistry.with({ type: "widget", defaults: () => ({}), normalize: (data) => data, toText: (data) => String(data.note ?? "") });
  mount({ id: "w", type: "widget", data: { note: "" } }, {}, { registry });
  assert.equal(screen.getByRole("group", { name: "widget" }).querySelector(".elea-kept-block__text"), null);
  cleanup();
  mount({ id: "w", type: "widget", data: { note: "x".repeat(300) } }, {}, { registry });
  assert.equal(document.querySelector(".elea-kept-block__text")!.textContent, `${"x".repeat(240)}…`);
  cleanup();
  mount({ id: "w", type: "widget", data: { note: "short" } }, {}, { registry });
  assert.equal(document.querySelector(".elea-kept-block__text")!.textContent, "short");
});

test("a list without items starts with one empty item, and a field emptied from outside is not reported", () => {
  const { seen } = mount(list([]));
  assert.equal(items().length, 1);
  assert.equal(items()[0]!.textContent, "");
  field().innerHTML = "";
  fireEvent.input(field());
  assert.equal(seen.updates.length, 0);
  cleanup();
  mount(list("none" as unknown as unknown[]));
  assert.equal(items().length, 1);
});

test("Tab nests the item under the caret and Shift+Tab brings it back", () => {
  const { seen } = mount(list(["a", "b"]));
  placeCaret(textOf(items()[1]!), 1);
  assert.equal(press("Tab"), false);
  assert.deepEqual(lastItems(seen), [{ content: "a", items: ["b"] }]);
  placeCaret(textOf(items()[1]!), 0);
  assert.equal(press("Tab", { shiftKey: true }), false);
  assert.equal(items().length, 2);
  assert.equal(field().querySelectorAll("ol, ul ul").length, 0);
});

test("keys typed outside the field, during a composition or with no caret in an item are left alone", () => {
  const { seen, container } = mount(list(["a", "b"]));
  const wrapper = container.querySelector(".elea-list-editor") as HTMLElement;
  placeCaret(textOf(items()[0]!), 0);
  fireEvent.keyDown(wrapper, { key: "Backspace" });
  fireEvent.keyDown(field(), { key: "Backspace", isComposing: true });
  fireEvent.keyDown(field(), { key: "Backspace", keyCode: 229 });
  assert.equal(items().length, 2);
  const outside = document.body.appendChild(document.createElement("ul"));
  outside.innerHTML = "<li>elsewhere</li>";
  placeCaret(textOf(outside.firstElementChild!), 0);
  assert.equal(press("Backspace"), true);
  outside.remove();
  field().insertAdjacentText("afterbegin", "loose");
  placeCaret(field().firstChild!, 2);
  assert.equal(press("Backspace"), true);
  const spanning = document.createRange();
  spanning.setStart(textOf(items()[0]!), 0);
  spanning.setEnd(textOf(items()[0]!), 1);
  window.getSelection()!.removeAllRanges();
  window.getSelection()!.addRange(spanning);
  press("Backspace");
  assert.equal(items().length, 2);
  withSelection(null, () => assert.equal(press("Backspace"), true));
  resetSelection();
  assert.equal(press("Backspace"), true);
  placeCaret(field(), 0);
  assert.equal(press("x"), true);
  assert.equal(seen.updates.length, 0);
});

test("Ctrl+Enter ticks the task under the caret and does nothing in an ordinary list", () => {
  const checklist = mount(list(["a", "b"], { style: "checklist" }));
  placeCaret(textOf(items()[0]!), 1);
  assert.equal(press("Enter", { ctrlKey: true }), false);
  assert.equal((lastItems(checklist.seen)[0] as { meta?: { checked: boolean } }).meta?.checked, true);
  cleanup();
  const plain = mount(list(["a"]));
  placeCaret(textOf(items()[0]!), 1);
  press("Enter", { metaKey: true });
  assert.equal(JSON.stringify(plain.seen.updates).includes("checked"), false);
});

test("a press on the box of a task ticks it, and a press elsewhere does not", () => {
  const { seen } = mount(list(["a", "b"], { style: "checklist" }));
  const item = items()[0]!;
  item.style.paddingLeft = "30px";
  const box = (clientX: number, init: Record<string, unknown> = {}) => fireEvent.mouseDown(item, { clientX, button: 0, ...init });
  assert.equal(box(10), false);
  assert.equal(seen.updates.length, 1);
  box(40);
  box(10, { button: 2 });
  fireEvent.mouseDown(field(), { clientX: 10, button: 0 });
  assert.equal(seen.updates.length, 1);
  assert.equal(fireEvent.mouseDown(items()[1]!, { clientX: 0, button: 0 }), true);
  cleanup();
  const plain = mount(list(["a"]));
  items()[0]!.style.paddingLeft = "30px";
  assert.equal(fireEvent.mouseDown(items()[0]!, { clientX: 0, button: 0 }), true);
  assert.equal(plain.seen.updates.length, 0);
});

test("Enter on an empty item leaves the list: a lone item becomes a paragraph, a last one is replaced by a new block", () => {
  const lone = mount(list([""]));
  placeCaret(items()[0]!, 0);
  press("Enter");
  assert.deepEqual(lone.seen.converted, [["paragraph", undefined]]);
  cleanup();
  const last = mount(list(["a", ""]));
  placeCaret(items()[1]!, 0);
  press("Enter");
  assert.deepEqual(lastItems(last.seen), ["a"]);
  assert.deepEqual(last.seen.added, [["paragraph", undefined]]);
  cleanup();
  const middle = mount(list(["a", "", "b"]));
  placeCaret(items()[1]!, 0);
  press("Enter");
  assert.equal(middle.seen.added.length, 0);
  assert.equal(middle.seen.converted.length, 0);
});

test("Enter on an empty item first collapses the selection, and unnests an item that is nested", () => {
  const { seen } = mount(list(["", "b"]));
  const range = document.createRange();
  range.setStart(items()[0]!, 0);
  range.setEnd(textOf(items()[1]!), 1);
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  press("Enter");
  assert.equal(seen.added.length, 0);
  cleanup();
  const nested = mount(list([{ content: "a", items: [""] }]));
  placeCaret(items()[1]!, 0);
  press("Enter");
  assert.deepEqual(lastItems(nested.seen), ["a", ""]);
});

test("Backspace at the start of an item goes up a level, joins the previous item, or leaves the list", () => {
  const joined = mount(list(["ab", "cd"]));
  placeCaret(textOf(items()[1]!), 0);
  assert.equal(press("Backspace"), false);
  assert.deepEqual(lastItems(joined.seen), ["abcd"]);
  cleanup();
  const nested = mount(list([{ content: "a", items: ["b"] }]));
  placeCaret(textOf(items()[1]!), 0);
  press("Backspace");
  assert.deepEqual(lastItems(nested.seen), ["a", "b"]);
  cleanup();
  const lone = mount(list(["a"]));
  placeCaret(textOf(items()[0]!), 0);
  press("Backspace");
  assert.deepEqual(lone.seen.converted, [["paragraph", undefined]]);
  cleanup();
  const first = mount(list(["a", "b"]));
  placeCaret(textOf(items()[0]!), 0);
  press("Backspace");
  assert.equal(first.seen.converted.length, 0);
  placeCaret(textOf(items()[1]!), 1);
  assert.equal(press("Backspace"), true);
  assert.equal(press("Backspace", { shiftKey: true }), true);
});

test("a joined item brings its children, and a line break left after the previous item's sub-list is dropped", () => {
  const plain = mount(list(["a", { content: "b", items: ["c"] }]));
  placeCaret(textOf(items()[1]!), 0);
  press("Backspace");
  assert.deepEqual(lastItems(plain.seen), [{ content: "ab", items: ["c"] }]);
  cleanup();
  const both = mount(list([{ content: "a", items: ["x"] }, { content: "b", items: ["c"] }]));
  placeCaret(textOf(items()[2]!), 0);
  press("Backspace");
  assert.deepEqual(lastItems(both.seen), [{ content: "ab", items: ["x", "c"] }]);
  cleanup();
  const stray = mount(list([{ content: "a", items: ["x"] }, "b"]));
  items()[0]!.appendChild(document.createElement("br"));
  placeCaret(textOf(items()[2]!), 0);
  press("Backspace");
  assert.deepEqual(lastItems(stray.seen), [{ content: "ab", items: ["x"] }]);
});

test("the list commands of the toolbar reach the field, and an outdent at the top level hands the block its replacement", () => {
  let command: ((command: ListCommand) => void) | undefined;
  const onActiveField = (next: RichTextFieldHandle | null, _formats: ActiveFormats, run?: (command: ListCommand) => void) => {
    if (next) command = run;
  };
  const replacing = { onActiveField, onReplaceWith: (blocks: BlockLike[], focus: number, position?: string) => replaced.push([blocks, focus, position]) };
  const replaced: [BlockLike[], number, string | undefined][] = [];
  const lead = mount(list(["a", "b"]), { ...replacing, mode: "toolbar" });
  placeCaret(textOf(items()[1]!), 0);
  act(() => command?.("decimal"));
  assert.equal((lead.seen.updates.at(-1) as { style: string }).style, "ordered");
  act(() => command?.("outdent"));
  assert.equal(replaced.length, 1);
  assert.equal(replaced[0]![2], "end");
  cleanup();
  const bare = mount(list(["a", "b"]), { onActiveField, mode: "toolbar" });
  placeCaret(textOf(items()[0]!), 0);
  act(() => command?.("outdent"));
  assert.equal(bare.seen.updates.length, 0);
});

test("the bubble sits at the selection when it is measured, and at the corner of the page when it is not", () => {
  const rangeProto = window.Range.prototype as { getBoundingClientRect?: () => DOMRect };
  const original = rangeProto.getBoundingClientRect;
  const bubble = () => document.querySelector("[data-elea-bubble]") as HTMLElement | null;
  const select = () => {
    const text = field().firstChild as Text;
    const range = document.createRange();
    range.setStart(text, 0);
    range.setEnd(text, 3);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    act(() => { document.dispatchEvent(new window.Event("selectionchange")); });
  };
  const rectAt = (top: number, left: number, size: number) => () => ({ top, left, width: size, height: size, bottom: top + size, right: left + size, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
  try {
    rangeProto.getBoundingClientRect = rectAt(100, 60, 10);
    mount({ id: "p", type: "paragraph", data: { text: "Hello" } });
    select();
    assert.equal(bubble()?.style.top, "52px");
    assert.equal(bubble()?.style.left, "60px");
    cleanup();
    rangeProto.getBoundingClientRect = rectAt(0, 0, 0);
    mount({ id: "p", type: "paragraph", data: { text: "Hello" } });
    select();
    assert.equal(bubble()?.style.top, "8px");
    assert.equal(bubble()?.style.left, "8px");
  } finally {
    if (original) rangeProto.getBoundingClientRect = original;
  }
});

test("focusing the author of a quote selects its block, and Escape closes the block menu from its list", () => {
  mount({ id: "q", type: "quote", data: { text: "Words", caption: "" } });
  fireEvent.focus(screen.getByRole("textbox", { name: en.editor.quoteAuthorPlaceholder }));
  fireEvent.click(screen.getByRole("button", { name: en.actions.blockMenu }));
  const menu = screen.getByRole("menu");
  fireEvent.keyDown(menu, { key: "Enter" });
  assert.ok(screen.getByRole("menu"));
  fireEvent.keyDown(menu, { key: "Escape" });
  assert.equal(screen.queryByRole("menu"), null);
  const trigger = screen.getByRole("button", { name: en.actions.blockMenu });
  fireEvent.click(trigger);
  assert.ok(screen.getByRole("menu"));
  fireEvent.keyDown(trigger, { key: "Escape" });
  assert.equal(screen.queryByRole("menu"), null);
});
