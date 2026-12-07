import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { applyListCommand, toggleTask } from "./listCommands.js";
import { window } from "./test/dom.js";

const fields: HTMLElement[] = [];
afterEach(() => {
  for (const field of fields.splice(0)) field.remove();
  window.getSelection()?.removeAllRanges();
});

function field(html: string, host: HTMLElement = document.body): HTMLElement {
  const element = document.createElement("div");
  element.innerHTML = html;
  host.append(element);
  fields.push(element);
  return element;
}

function select(anchor: Node, anchorOffset: number, focus: Node, focusOffset: number) {
  window.getSelection()!.setBaseAndExtent(anchor, anchorOffset, focus, focusOffset);
}

const item = (root: ParentNode, text: string) => [...root.querySelectorAll("li")].find((li) => li.firstChild?.textContent === text)!;
const inside = (node: Node) => node.firstChild!;

test("a list command does nothing without a selection, or when the selection lies outside the field", () => {
  const editor = field("<ul><li>one</li></ul>");
  window.getSelection()!.removeAllRanges();
  assert.equal(applyListCommand(editor, "indent"), false);
  const elsewhere = field("<p>elsewhere</p>");
  select(inside(elsewhere.firstElementChild!), 0, inside(elsewhere.firstElementChild!), 3);
  assert.equal(applyListCommand(editor, "indent"), false);
});

test("a list command does nothing when the caret is in text that is not a list item, or in an item of an outer list", () => {
  const plain = field("<p>text</p>");
  select(inside(plain.firstElementChild!), 1, inside(plain.firstElementChild!), 1);
  assert.equal(applyListCommand(plain, "indent"), false);
  const outer = field("<ul><li>host<div id=\"inner\">text</div></li></ul>");
  const inner = outer.querySelector("#inner")!;
  select(inside(inner), 1, inside(inner), 1);
  assert.equal(applyListCommand(inner as HTMLElement, "disc"), false);
});

test("a marker is set on the list of the caret, and refused when the list already has it", () => {
  const editor = field("<ul><li>one</li></ul>");
  const one = item(editor, "one");
  select(inside(one), 1, inside(one), 1);
  assert.equal(applyListCommand(editor, "disc"), true);
  assert.equal(editor.querySelector("ul")!.classList.contains("elea-list-marker-disc"), true);
  select(inside(item(editor, "one")), 1, inside(item(editor, "one")), 1);
  assert.equal(applyListCommand(editor, "disc"), false);
});

test("a marker given to a checklist turns it into a plain list and clears its ticks", () => {
  const editor = field('<ul class="elea-list-checklist"><li class="elea-list-checked">done</li><li>todo</li></ul>');
  const done = item(editor, "done");
  select(inside(done), 1, inside(done), 1);
  assert.equal(applyListCommand(editor, "disc"), true);
  const list = editor.querySelector("ul")!;
  assert.equal(list.classList.contains("elea-list-checklist"), false);
  assert.equal(editor.querySelector(".elea-list-checked"), null);
  assert.equal(item(editor, "done").hasAttribute("class"), false);
  // Even when the marker is the one the list already had, the list stops being a checklist
  const again = field('<ul class="elea-list-checklist elea-list-marker-disc"><li>x</li></ul>');
  select(inside(item(again, "x")), 0, inside(item(again, "x")), 0);
  assert.equal(applyListCommand(again, "disc"), true);
  assert.equal(again.querySelector(".elea-list-checklist"), null);
});

test("converting to an ordered marker replaces the list and keeps the selection on its items", () => {
  const editor = field("<ul><li>one</li><li>two</li></ul>");
  const list = editor.querySelector("ul")!;
  select(list, 0, list, 2);
  assert.equal(applyListCommand(editor, "decimal"), true);
  const ordered = editor.querySelector("ol")!;
  assert.equal(editor.querySelector("ul"), null);
  const selection = window.getSelection()!;
  assert.equal(selection.anchorNode, ordered.firstElementChild);
  assert.equal(selection.anchorOffset, 0);
  assert.equal(selection.focusNode, ordered.lastElementChild);
  assert.equal(selection.focusOffset, ordered.lastElementChild!.childNodes.length);
});

test("an item that is not in a list is left alone by a command", () => {
  const editor = field("<div><li>loose</li></div>");
  const loose = item(editor, "loose");
  select(inside(loose), 1, inside(loose), 2);
  assert.equal(applyListCommand(editor, "indent"), false);
});

test("indent nests an item, with what it holds, under the item before it, unless that would pass the maximum depth", () => {
  const editor = field("<ul><li>x</li><li>a<ul><li>b</li></ul></li></ul>");
  const a = item(editor, "a");
  select(inside(a), 1, inside(a), 1);
  assert.equal(applyListCommand(editor, "indent"), true);
  assert.equal(item(editor, "b").parentElement!.parentElement!.parentElement!.parentElement, item(editor, "x"));

  let markup = "<li>deep</li>";
  for (let level = 0; level < 8; level++) markup = `<li>l${level}<ul>${markup}</ul></li>`;
  const deep = field(`<ul><li>before</li>${markup}</ul>`);
  const top = item(deep, "l7");
  select(inside(top), 0, inside(top), 0);
  assert.equal(applyListCommand(deep, "indent"), false);
});

test("outdent moves an item out of its parent, taking the items after it, and refuses a top-level item", () => {
  const editor = field("<ul><li>a<ul><li>b</li><li>c</li></ul></li></ul>");
  const b = item(editor, "b");
  select(inside(b), 1, inside(b), 1);
  assert.equal(applyListCommand(editor, "outdent"), true);
  assert.equal(editor.querySelectorAll(":scope > ul > li").length, 2);
  assert.equal(item(editor, "c").parentElement!.parentElement, item(editor, "b"));
  select(inside(item(editor, "a")), 0, inside(item(editor, "a")), 0);
  assert.equal(applyListCommand(editor, "outdent"), false);
});

test("outdenting top-level items of a block turns them into paragraphs and lists of what remains", () => {
  const editor = field("<ul><li>one</li><li>two</li></ul>");
  const two = item(editor, "two");
  select(inside(two), 1, inside(two), 1);
  const result = applyListCommand(editor, "outdent", "list") as { blocks: unknown[]; focus: number };
  assert.equal(result.focus, 1);
  assert.equal(result.blocks.length, 2);
});

test("a task is ticked inside a checklist and refused anywhere else", () => {
  const editor = field('<ul class="elea-list-checklist"><li>task</li></ul><ul><li>plain</li></ul>');
  const task = item(editor, "task");
  assert.equal(toggleTask(editor, task), true);
  assert.equal(task.classList.contains("elea-list-checked"), true);
  assert.equal(toggleTask(editor, task), true);
  assert.equal(task.classList.contains("elea-list-checked"), false);
  assert.equal(toggleTask(editor, item(editor, "plain")), false);
  assert.equal(toggleTask(editor, null), false);
});
