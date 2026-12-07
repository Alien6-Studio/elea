import "../test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { act, cleanup, renderHook } from "@testing-library/react";
import type { MouseEvent as ReactMouseEvent, KeyboardEvent as ReactKeyboardEvent } from "react";
import { defaultRegistry, type EleaBlock } from "@alien6-studio/elea-content";
import { FakeIntersectionObserver } from "../test/dom.js";
import { useBlockFocus } from "./useBlockFocus.js";
import { useBlockSelection } from "./useBlockSelection.js";
import { useDocumentHistory, type DocumentSnapshot } from "./useDocumentHistory.js";
import { useBlockManagement } from "./useBlockManagement.js";
import { useBlockVisibility } from "./useBlockVisibility.js";
import { useTextareaResize, resizeTextarea } from "./useTextareaResize.js";

afterEach(() => {
  cleanup();
  FakeIntersectionObserver.reset();
  document.body.innerHTML = "";
});

const paragraph = (id: string, text = ""): EleaBlock => ({ id, type: "paragraph", data: { text } });

function manage(initial: EleaBlock[]) {
  const changes: EleaBlock[][] = [];
  const hook = renderHook(() => useBlockManagement({ blocks: initial, onBlocksChange: (next) => changes.push(next), registry: defaultRegistry }));
  return { hook, changes, last: () => changes.at(-1) as EleaBlock[] };
}

test("addBlock appends, inserts after a block, carries initial text and returns the id", () => {
  const { hook, last } = manage([paragraph("a"), paragraph("b")]);
  let id = "";
  act(() => { id = hook.result.current.addBlock("header"); });
  assert.equal(last().length, 3);
  assert.deepEqual(last()[2], { id, type: "header", data: { text: "", level: 2 } });
  act(() => { id = hook.result.current.addBlock("paragraph", "a", "after a"); });
  assert.equal(last()[1]?.id, id);
  assert.equal(last()[1]?.data.text, "after a");
  assert.equal(last().length, 4);
  act(() => { hook.result.current.addBlock("image", "missing", "ignored"); });
  assert.equal(last().length, 5);
  assert.deepEqual(last()[4]?.data, { file: { url: "", id: "" }, caption: "" });
});

test("updateBlock changes one block, removeBlock keeps the last one", () => {
  const { hook, last } = manage([paragraph("a", "A"), paragraph("b", "B")]);
  act(() => hook.result.current.updateBlock("a", { text: "A2" }));
  assert.deepEqual(last().map((block) => block.data.text), ["A2", "B"]);
  act(() => hook.result.current.removeBlock("a"));
  assert.deepEqual(last().map((block) => block.id), ["b"]);
  act(() => hook.result.current.removeBlock("b"));
  assert.deepEqual(last().map((block) => block.id), ["b"]);
});

test("convertBlock carries text to text blocks and to a list", () => {
  const { hook, last } = manage([paragraph("a", "Words"), paragraph("b")]);
  act(() => hook.result.current.convertBlock("a", "quote"));
  assert.deepEqual(last()[0], { id: "a", type: "quote", data: { text: "Words", caption: "" } });
  act(() => hook.result.current.convertBlock("a", "list"));
  assert.deepEqual(last()[0]?.data, { style: "unordered", items: ["Words"] });
  act(() => hook.result.current.convertBlock("b", "image"));
  assert.equal(last()[1]?.type, "image");
});

test("useBlockFocus tracks state and focuses editable fields by block id", () => {
  document.body.innerHTML = `
    <div data-elea-block-id="rich"><div contenteditable="true">text</div></div>
    <div data-elea-block-id="field"><textarea></textarea></div>
    <div data-elea-block-id="empty"></div>`;
  const { result } = renderHook(() => useBlockFocus());
  assert.equal(result.current.focusedBlock, null);
  act(() => result.current.setFocusedBlock("rich"));
  assert.equal(result.current.focusedBlock, "rich");
  act(() => result.current.focusBlockElement("rich"));
  assert.ok(document.activeElement === document.querySelector("[contenteditable]"), "focus should be on the expected field");
  act(() => result.current.focusBlockElement("field"));
  assert.ok(document.activeElement === document.querySelector("textarea"), "focus should be on the expected field");
  act(() => result.current.focusBlockElement("empty"));
  act(() => result.current.focusBlockElement("nope"));
  assert.ok(document.activeElement === document.querySelector("textarea"), "focus should be on the expected field");
  const first = result.current.focusBlockElement;
  act(() => result.current.setFocusedBlock(null));
  assert.equal(result.current.focusBlockElement, first);
});

test("scheduleBlockFocus retries when the field mounts after the first frame", async () => {
  const { result } = renderHook(() => useBlockFocus());
  act(() => result.current.scheduleBlockFocus("late"));
  await new Promise((resolve) => requestAnimationFrame(resolve));
  document.body.insertAdjacentHTML("beforeend", `<div data-elea-block-id="late"><input></div>`);
  await new Promise((resolve) => setTimeout(resolve, 80));
  assert.ok(document.activeElement === document.querySelector("input"), "focus should be on the expected field");
});

test("scheduleBlockFocus leaves focus where it moved after the first frame", async () => {
  document.body.innerHTML = `<div data-elea-block-id="first"><input></div><button>Elsewhere</button>`;
  const { result } = renderHook(() => useBlockFocus());
  const field = document.querySelector("input");
  const button = document.querySelector("button");
  assert.ok(field && button);

  act(() => result.current.scheduleBlockFocus("first"));
  await new Promise((resolve) => requestAnimationFrame(resolve));
  assert.equal(document.activeElement, field);

  button.focus();
  await new Promise((resolve) => setTimeout(resolve, 80));
  assert.equal(document.activeElement, button);
});

test("useBlockVisibility observes registered elements and remembers seen blocks", () => {
  const { result, unmount } = renderHook(() => useBlockVisibility());
  const observer = FakeIntersectionObserver.instances[0] as FakeIntersectionObserver;
  assert.deepEqual(observer.options, { rootMargin: "200px", threshold: 0 });
  const element = document.createElement("div");
  element.setAttribute("data-elea-block-id", "one");
  act(() => result.current.registerBlock("one", element));
  assert.ok(observer.observed.has(element));
  assert.equal(result.current.isBlockVisible("one"), false);
  act(() => observer.enter(element));
  assert.equal(result.current.isBlockVisible("one"), true);
  const anonymous = document.createElement("div");
  act(() => observer.enter(anonymous));
  assert.equal(result.current.visibleBlocks.size, 1);
  act(() => result.current.registerBlock("one", null));
  assert.equal(observer.observed.has(element), false);
  act(() => result.current.registerBlock("two", null));
  unmount();
  assert.equal(observer.disconnected, true);
});

test("useTextareaResize fits the height to the content", () => {
  const { result, rerender } = renderHook(({ value }) => useTextareaResize<HTMLTextAreaElement>(value), { initialProps: { value: "a" } });
  const textarea = document.createElement("textarea");
  Object.defineProperty(textarea, "scrollHeight", { value: 42, configurable: true });
  (result.current as { current: HTMLTextAreaElement | null }).current = textarea;
  rerender({ value: "ab" });
  assert.equal(textarea.style.height, "42px");
  Object.defineProperty(textarea, "scrollHeight", { value: 60, configurable: true });
  resizeTextarea(textarea);
  assert.equal(textarea.style.height, "60px");
});

test("scheduled and direct focus place the caret by position, whatever the field accepts", () => {
  document.body.innerHTML = `
    <div data-elea-block-id="area"><textarea>abcdef</textarea></div>
    <div data-elea-block-id="mail"><input type="email" value="a@b.c"></div>
    <div data-elea-block-id="rich"><div contenteditable="true">one</div></div>`;
  const { result } = renderHook(() => useBlockFocus());
  const area = document.querySelector("textarea") as HTMLTextAreaElement;
  act(() => { result.current.focusBlockElement("area", "end"); });
  assert.equal(area.selectionStart, 6);
  area.blur();
  act(() => { result.current.focusBlockElement("area", 2); });
  assert.equal(area.selectionStart, 2);
  area.blur();
  act(() => { result.current.focusBlockElement("area", 40); });
  assert.equal(area.selectionStart, 6);
  // An input type without a text selection refuses the range: the field is focused all the same
  act(() => { result.current.focusBlockElement("mail"); });
  assert.equal(document.activeElement, document.querySelector("input"));
});

test("focusing a rich field puts the caret where it is asked and works without a selection API", () => {
  document.body.innerHTML = `<div data-elea-block-id="rich"><div contenteditable="true"></div></div>`;
  const field = document.querySelector("[contenteditable]") as HTMLElement;
  const { result } = renderHook(() => useBlockFocus());
  const select = globalThis.getSelection;
  globalThis.getSelection = () => null;
  try {
    act(() => { result.current.focusBlockElement("rich"); });
    assert.equal(document.activeElement, field);
  } finally {
    globalThis.getSelection = select;
  }
  field.blur();
  act(() => { result.current.focusBlockElement("rich"); });
  assert.equal(globalThis.getSelection()?.anchorNode, field);
});

test("useTextareaResize refits when the fonts arrive, unless the field has gone", async () => {
  const before = Object.getOwnPropertyDescriptor(document, "fonts");
  let ready!: () => void;
  Object.defineProperty(document, "fonts", { value: { ready: new Promise<void>((resolve) => { ready = resolve; }) }, configurable: true });
  try {
    const textarea = document.createElement("textarea");
    Object.defineProperty(textarea, "scrollHeight", { value: 30, configurable: true });
    const kept = renderHook(() => useTextareaResize<HTMLTextAreaElement>("a"));
    (kept.result.current as { current: HTMLTextAreaElement | null }).current = textarea;
    ready();
    await act(async () => { await Promise.resolve(); });
    assert.equal(textarea.style.height, "30px");

    let late!: () => void;
    Object.defineProperty(document, "fonts", { value: { ready: new Promise<void>((resolve) => { late = resolve; }) }, configurable: true });
    const gone = renderHook(() => useTextareaResize<HTMLTextAreaElement>("a"));
    const other = document.createElement("textarea");
    Object.defineProperty(other, "scrollHeight", { value: 50, configurable: true });
    (gone.result.current as { current: HTMLTextAreaElement | null }).current = other;
    gone.unmount();
    late();
    await act(async () => { await Promise.resolve(); });
    assert.equal(other.style.height, "");
  } finally {
    if (before) Object.defineProperty(document, "fonts", before);
    else delete (document as { fonts?: unknown }).fonts;
  }
});

const snapshot = (ids: string, title = "T", summary = "S", blocks = [...ids].map((id) => paragraph(id))): DocumentSnapshot => ({ blocks, title, summary });

function recorded(initial: DocumentSnapshot, options: { limit?: number; groupWithinMs?: number } = {}) {
  const calls: string[] = [];
  const hook = renderHook(({ current }) => useDocumentHistory(current, {
    onBlocksChange: (blocks) => calls.push(`blocks:${blocks.map((block) => block.id).join("")}`),
    onTitleChange: (title) => calls.push(`title:${title}`),
    onSummaryChange: (summary) => calls.push(`summary:${summary}`),
    ...options,
  }), { initialProps: { current: initial } });
  const edit = (current: DocumentSnapshot) => act(() => hook.rerender({ current }));
  return { hook, calls, edit };
}

test("history forgets its oldest entries beyond the limit", () => {
  const { hook, edit } = recorded(snapshot("a"), { limit: 2 });
  edit(snapshot("ab"));
  edit(snapshot("abc"));
  edit(snapshot("abcd"));
  for (let step = 0; step < 2; step += 1) act(() => hook.result.current.undo());
  assert.equal(hook.result.current.canUndo, false);
  assert.equal(hook.result.current.canRedo, true);
});

test("undo hands back the summary and the title the document had, and only those that differ", () => {
  const first = snapshot("a");
  const { hook, calls, edit } = recorded(first, { groupWithinMs: 0 });
  edit({ ...first, summary: "S2" });
  act(() => hook.result.current.undo());
  assert.deepEqual(calls, ["blocks:a", "summary:S"]);
  edit(first);
  edit({ ...first, title: "T2" });
  calls.length = 0;
  act(() => hook.result.current.undo());
  assert.deepEqual(calls, ["blocks:a", "title:T"]);
});

test("an undo that lands on what the document already holds settles without waiting for the host", () => {
  const first = snapshot("a");
  const { hook, calls, edit } = recorded(first);
  edit({ ...first, title: "Tx" });
  edit(first);
  act(() => hook.result.current.undo());
  assert.deepEqual(calls, ["blocks:a"]);
  assert.equal(hook.result.current.canUndo, false);
  assert.equal(hook.result.current.canRedo, true);
  edit({ ...first, title: "Ty" });
  assert.equal(hook.result.current.canUndo, true);
  assert.equal(hook.result.current.canRedo, false);
});

const bare = (target: Element | Document, extra: Record<string, unknown> = {}) => ({ button: 0, target, clientX: 0, clientY: 0, metaKey: false, ctrlKey: false, shiftKey: false, preventDefault: () => {}, ...extra }) as unknown as ReactMouseEvent;
const keys = (target: Element, key: string, extra: Record<string, unknown> = {}) => ({ key, target, shiftKey: true, ctrlKey: false, metaKey: false, altKey: false, preventDefault: () => {}, ...extra }) as unknown as ReactKeyboardEvent;

function blockSelection(order: string[]) {
  const root = document.createElement("div");
  root.tabIndex = -1;
  root.innerHTML = order.map((id) => `<div data-elea-block-id="${id}"><button>b${id}</button><p>${id}</p></div>`).join("") + '<div class="elea-selection-bar"><button>bar</button></div>';
  document.body.append(root);
  const hook = renderHook(({ ids }) => useBlockSelection(ids, { current: root }), { initialProps: { ids: order } });
  const at = (id: string, tag = "p") => root.querySelector(`[data-elea-block-id="${id}"] ${tag}`) as HTMLElement;
  return { hook, root, at, ids: () => hook.result.current.selection.ids, anchor: () => hook.result.current.selection.anchor };
}

test("Ctrl+click toggles blocks, counting the focused block in, and leaves buttons alone", () => {
  const { hook, at, ids, anchor, root } = blockSelection(["a", "b", "c"]);
  act(() => hook.result.current.onMouseDown(bare(at("b"), { ctrlKey: true }), "a"));
  assert.deepEqual(ids(), ["a", "b"]);
  assert.equal(anchor(), "b");
  act(() => hook.result.current.onMouseDown(bare(at("b"), { metaKey: true }), "a"));
  assert.deepEqual(ids(), ["a"]);
  assert.equal(anchor(), "a");
  act(() => hook.result.current.onMouseDown(bare(at("a"), { ctrlKey: true }), "a"));
  assert.deepEqual(ids(), []);
  assert.equal(anchor(), null);
  // The focused block is the one clicked, or there is none: nothing else joins
  act(() => hook.result.current.onMouseDown(bare(at("c"), { ctrlKey: true }), "c"));
  assert.deepEqual(ids(), ["c"]);
  act(() => hook.result.current.clear());
  act(() => hook.result.current.onMouseDown(bare(at("c"), { ctrlKey: true }), null));
  assert.deepEqual(ids(), ["c"]);
  act(() => hook.result.current.onMouseDown(bare(at("a", "button"), { ctrlKey: true }), null));
  assert.deepEqual(ids(), ["c"]);
  root.remove();
});

test("only a primary press outside the selection bar and on a block starts a selection gesture", () => {
  const { hook, at, ids, root } = blockSelection(["a", "b"]);
  act(() => hook.result.current.setIds(["a", "b"]));
  act(() => hook.result.current.onMouseDown(bare(at("a"), { button: 2 }), null));
  assert.deepEqual(ids(), ["a", "b"]);
  act(() => hook.result.current.onMouseDown(bare(root.querySelector(".elea-selection-bar button") as HTMLElement), null));
  assert.deepEqual(ids(), ["a", "b"]);
  // A press that is not on an element, as one on the document, is outside every block
  act(() => hook.result.current.onMouseDown(bare(document), null));
  assert.deepEqual(ids(), []);
  root.remove();
});

test("the selection follows the blocks that stay, drops the anchor when none does, and extends from either end", () => {
  const { hook, ids, anchor, root } = blockSelection(["a", "b", "c", "d"]);
  act(() => hook.result.current.extend(1, null));
  assert.deepEqual(ids(), []);
  act(() => hook.result.current.select("c", "a"));
  assert.deepEqual(ids(), ["a", "b", "c"]);
  // The anchor is the last block: the moving end is the first
  act(() => hook.result.current.extend(-1, null));
  assert.deepEqual(ids(), ["a", "b", "c"]);
  hook.rerender({ ids: ["b", "c", "d"] });
  assert.deepEqual(ids(), ["b", "c"]);
  assert.equal(anchor(), "c");
  hook.rerender({ ids: ["d"] });
  assert.deepEqual(ids(), []);
  assert.equal(anchor(), null);
  hook.rerender({ ids: [] });
  act(() => hook.result.current.selectAll());
  assert.deepEqual(ids(), []);
  assert.equal(anchor(), null);
  act(() => hook.result.current.setIds([]));
  assert.equal(anchor(), null);
  root.remove();
});

test("Shift with the arrows selects blocks only from a focused block whose caret has no line left", () => {
  const { hook, root, at, ids } = blockSelection(["a", "b"]);
  const area = document.createElement("textarea");
  area.value = "one\ntwo";
  at("a").append(area);
  area.setSelectionRange(0, 0);
  let handled = true;
  act(() => { handled = hook.result.current.onKeyDown(keys(area, "ArrowDown"), null); });
  assert.equal(handled, false);
  act(() => { handled = hook.result.current.onKeyDown(keys(area, "ArrowDown"), "a"); });
  assert.equal(handled, false);
  assert.deepEqual(ids(), []);
  act(() => { handled = hook.result.current.onKeyDown(keys(area, "ArrowUp"), "a"); });
  assert.equal(handled, true);
  assert.deepEqual(ids(), ["a"]);
  root.remove();
});

test("converting a list reads its items whatever shape they have, and skips the empty ones", () => {
  const items = ["Plain", { content: "Rich" }, { content: 4 }, { other: "x" }, null, "  "];
  const { hook, last } = manage([{ id: "l", type: "list", data: { style: "unordered", items } }]);
  act(() => hook.result.current.convertBlock("l", "paragraph"));
  assert.equal(last()[0]?.data.text, "<p>Plain</p><p>Rich</p>");
});

test("insertBlocks normalizes what it is given and places it after a block or at the end", () => {
  const { hook, last } = manage([paragraph("a"), paragraph("b")]);
  let ids: string[] = [];
  act(() => { ids = hook.result.current.insertBlocks([]); });
  assert.deepEqual(ids, []);
  act(() => { ids = hook.result.current.insertBlocks([{ type: "paragraph", data: { text: "x" } }, { type: "paragraph", data: null as never }], "a"); });
  assert.deepEqual(last().map((block) => block.id), ["a", ...ids, "b"]);
  assert.equal(last()[1]?.data.text, "x");
  assert.equal(last()[2]?.data.text, "");
  act(() => { ids = hook.result.current.insertBlocks([{ type: "paragraph", data: { text: "z" } }], "missing"); });
  assert.equal(last().at(-1)?.id, ids[0]);
});

test("insertBlocks returns nothing when the host refuses the change", () => {
  const changes: EleaBlock[][] = [];
  const hook = renderHook(() => useBlockManagement({ blocks: [paragraph("a")], onBlocksChange: (next) => changes.push(next), registry: defaultRegistry, acceptChange: () => false }));
  let ids: string[] = ["x"];
  act(() => { ids = hook.result.current.insertBlocks([{ type: "paragraph", data: {} }]); });
  assert.deepEqual(ids, []);
  assert.equal(changes.length, 0);
});

test("moveBlocks and shiftBlocks refuse what would move nothing", () => {
  const { hook, last } = manage([paragraph("a"), paragraph("b"), paragraph("c")]);
  const api = () => hook.result.current;
  let moved = true;
  act(() => { moved = api().moveBlocks(["missing"], "a", "before"); });
  assert.equal(moved, false);
  act(() => { moved = api().moveBlocks(["a"], "a", "before"); });
  assert.equal(moved, false);
  act(() => { moved = api().moveBlocks(["a"], "missing", "before"); });
  assert.equal(moved, false);
  act(() => { moved = api().moveBlocks(["a"], "b", "before"); });
  assert.equal(moved, false);
  act(() => { moved = api().moveBlocks(["c"], "a", "before"); });
  assert.equal(moved, true);
  assert.deepEqual(last().map((block) => block.id), ["c", "a", "b"]);
  act(() => { moved = api().shiftBlocks(["missing"], 1); });
  assert.equal(moved, false);
  act(() => { moved = api().shiftBlocks(["c"], -1); });
  assert.equal(moved, false);
  act(() => { moved = api().shiftBlocks(["b"], 1); });
  assert.equal(moved, false);
  act(() => { moved = api().shiftBlocks(["c"], 1); });
  assert.equal(moved, true);
  assert.deepEqual(last().map((block) => block.id), ["a", "c", "b"]);
});
