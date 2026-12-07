import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { en } from "@alien6-studio/elea-content";
import { ContentProvider } from "./provider.js";
import { createRestrictions, RestrictionsContext } from "./restrictions.js";
import { EMPTY_FORMATS } from "./RichTextField.js";
import { SlashMenu, type SlashMenuHandle } from "./SlashMenu.js";
import { Toolbar } from "./Toolbar.js";

afterEach(cleanup);

function slash(query: string, props: { types?: readonly string[]; rect?: DOMRect | null } = {}) {
  const picked: string[] = [];
  const closed: boolean[] = [];
  const handle = createRef<SlashMenuHandle>();
  render(<SlashMenu ref={handle} query={query} rect={props.rect ?? null} {...(props.types && { types: props.types })} onPick={(type) => picked.push(type)} onClose={() => closed.push(true)} />);
  const menu = () => document.querySelector("[data-elea-slash-menu]") as HTMLElement;
  return { handle, picked, closed, menu };
}

test("the slash menu opens at the origin of the caret, or at the corner when it has none", () => {
  const { menu } = slash("");
  assert.equal(menu().style.top, "6px");
  assert.equal(menu().style.left, "0px");
  cleanup();
  const placed = slash("", { rect: { bottom: 40, left: 12 } as DOMRect });
  assert.equal(placed.menu().style.top, "46px");
  assert.equal(placed.menu().style.left, "12px");
});

test("the arrows stay put in an empty menu and cycle through a full one", () => {
  const empty = slash("zzzz-nothing");
  assert.equal(empty.menu().textContent, en.slash.empty);
  act(() => empty.handle.current?.handleKey("ArrowDown"));
  act(() => empty.handle.current?.handleKey("ArrowUp"));
  act(() => empty.handle.current?.handleKey("Enter"));
  assert.equal(empty.menu().getAttribute("data-active-index"), "0");
  assert.deepEqual(empty.picked, []);
  cleanup();
  const full = slash("", { types: ["paragraph", "header"] });
  act(() => full.handle.current?.handleKey("ArrowUp"));
  assert.equal(full.menu().getAttribute("data-active-index"), "1");
  act(() => full.handle.current?.handleKey("ArrowDown"));
  assert.equal(full.menu().getAttribute("data-active-index"), "0");
  act(() => full.handle.current?.handleKey("Enter"));
  act(() => full.handle.current?.handleKey("Escape"));
  assert.deepEqual(full.picked, ["paragraph"]);
  assert.deepEqual(full.closed, [true]);
  act(() => full.handle.current?.handleKey("Tab"));
  assert.deepEqual(full.closed, [true]);
});

test("a type without an icon is listed by its name alone, and the pointer picks and highlights", () => {
  const { picked, menu } = slash("", { types: ["custom", "paragraph"] });
  const options = menu().querySelectorAll("button");
  assert.equal(options[0]?.querySelector("svg"), null);
  assert.ok(options[1]?.querySelector("svg"));
  fireEvent.mouseEnter(options[1] as HTMLElement);
  assert.equal(menu().getAttribute("data-active-index"), "1");
  fireEvent.mouseDown(options[0] as HTMLElement);
  assert.deepEqual(picked, ["custom"]);
});

test("rendered on a server, where there is no document, the menu is empty", () => {
  const document = globalThis.document;
  Object.defineProperty(globalThis, "document", { value: undefined, configurable: true });
  try {
    assert.equal(renderToString(<SlashMenu query="" rect={null} onPick={() => {}} onClose={() => {}} />), "");
  } finally {
    Object.defineProperty(globalThis, "document", { value: document, configurable: true });
  }
});

test("the inline bar offers list markers and indentation only when it is given a list command", () => {
  const commands: string[] = [];
  const { rerender } = render(<Toolbar inline editorRef={{ current: null }} activeFormats={EMPTY_FORMATS} />);
  assert.equal(screen.queryByRole("button", { name: en.list.indent }), null);
  rerender(<Toolbar inline editorRef={{ current: null }} activeFormats={EMPTY_FORMATS} onListCommand={(command) => commands.push(command)} />);
  fireEvent.mouseDown(screen.getByRole("button", { name: en.list.indent }));
  fireEvent.mouseDown(screen.getByRole("button", { name: en.list.outdent }));
  fireEvent.mouseDown(screen.getByRole("button", { name: en.list.decimal }));
  assert.deepEqual(commands, ["indent", "outdent", "decimal"]);
});

test("a host bundle without list labels still gets the default ones", () => {
  const { list: _list, ...rest } = en;
  render(<ContentProvider messages={rest as typeof en}><Toolbar inline editorRef={{ current: null }} activeFormats={EMPTY_FORMATS} onListCommand={() => {}} /></ContentProvider>);
  assert.ok(screen.getByRole("button", { name: en.list.indent }));
});

test("the document bar leaves out the list buttons and the headings a host does not allow", () => {
  const restrictions = createRestrictions({ blockTypes: ["quote"] });
  render(<RestrictionsContext.Provider value={restrictions}><Toolbar editorRef={{ current: null }} activeFormats={EMPTY_FORMATS} /></RestrictionsContext.Provider>);
  assert.equal(screen.queryByRole("button", { name: en.toolbar.bulletList }), null);
  assert.equal(screen.queryByRole("button", { name: en.toolbar.h1 }), null);
  assert.ok(screen.getByRole("button", { name: en.toolbar.blockquote }));
});
