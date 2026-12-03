import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { Breadcrumb } from "./Breadcrumb.js";
import { LabelsProvider } from "./LabelsProvider.js";
import { en, fr, type UiLabels } from "./labels.js";

afterEach(cleanup);
const items = ["Archive", "Arts", "Print", "Issues", "March", "Proof"].map(label => ({ id: label, label, href: "/" + label }));
const props = { items, label: "Page trail", overflowLabel: "Earlier pages" };

test("the trail exposes ordered ancestors and one current page, including in server output", () => {
  assert.equal(renderToStaticMarkup(<Breadcrumb {...props} items={[]} />), "");
  render(<Breadcrumb {...props} items={[{id: "library", label: "Library"}, ...items.slice(-2)]} separator="›" />);
  assert.equal(screen.getByRole("navigation", { name: "Page trail" }).querySelector("ol"), screen.getByRole("list"));
  assert.equal(screen.getAllByRole("listitem").length, 3);
  assert.equal(screen.getAllByRole("link").length, 1);
  assert.equal(screen.getByRole("link", { name: "March" }).getAttribute("href"), "/March");
  assert.ok(screen.getByText("Proof").closest('[aria-current="page"]'));
  assert.ok(screen.getAllByText("›").every(node => node.getAttribute("aria-hidden") === "true"));
  assert.equal(screen.queryByRole("button"), null);
});

test("the built-in locales name both controls and each override is independent", () => {
  const { rerender } = render(<LabelsProvider labels={fr}><Breadcrumb items={items} /></LabelsProvider>);
  assert.ok(screen.getByRole("navigation", { name: "Fil d’Ariane" }));
  assert.ok(screen.getByRole("button", { name: "Pages précédentes" }));
  rerender(<LabelsProvider labels={en}><Breadcrumb items={items} label="Archive" /></LabelsProvider>);
  assert.ok(screen.getByRole("navigation", { name: "Archive" }));
  assert.ok(screen.getByRole("button", { name: "Earlier pages" }));
  rerender(<LabelsProvider labels={en}><Breadcrumb items={items} overflowLabel="Show ancestors" /></LabelsProvider>);
  assert.ok(screen.getByRole("navigation", { name: "Breadcrumb" }));
  assert.ok(screen.getByRole("button", { name: "Show ancestors" }));
  const { breadcrumb, ...legacy }: UiLabels = en;
  assert.ok(breadcrumb);
  rerender(<LabelsProvider labels={legacy}><Breadcrumb {...props} /></LabelsProvider>);
  assert.ok(screen.getByRole("navigation", { name: "Page trail" }));
  assert.throws(() => renderToStaticMarkup(<Breadcrumb items={items} label="Archive" />), /overflowLabel/);
});

test("icons are decorative and the original labels survive icon-only rendering and line limits", () => {
  render(<Breadcrumb {...props} currentLines={2} items={[
    { ...items[0]!, iconOnly: true, icon: <span>Decorative mark</span>, label: <strong>Library</strong> },
    { ...items[1]!, iconOnly: true },
    { ...items[2]!, icon: <span>Another mark</span> },
  ]} />);
  const root = screen.getByRole("link", { name: "Library" });
  assert.ok(root.contains(screen.getByText("Decorative mark").closest('[aria-hidden="true"]')));
  assert.ok(root.querySelector(".elea-breadcrumb__name"));
  assert.equal(screen.getByRole("link", { name: "Arts" }).querySelector(".elea-breadcrumb__name"), null);
  assert.ok(screen.getByText("Another mark").closest('[aria-hidden="true"]'));
  assert.equal(screen.getByText("Print").style.webkitLineClamp, "2");
});

test("a long trail discloses intermediate ancestors in order and collapses on navigation", () => {
  const { rerender } = render(<Breadcrumb {...props} render={link => <a {...link} data-router="yes" />} />);
  const button = screen.getByRole("button", { name: "Earlier pages", expanded: false });
  assert.equal(screen.queryByRole("link", { name: "Arts" }), null);
  fireEvent.click(button);
  assert.equal(screen.getAllByRole("link").map(link => link.textContent).join("/"), "Archive/Arts/Print/Issues/March");
  assert.ok(screen.getAllByRole("link").every(link => link.dataset.router === "yes"));
  fireEvent.click(button);
  assert.equal(screen.queryByRole("link", { name: "Print" }), null);
  fireEvent.click(button);
  rerender(<Breadcrumb {...props} items={[...items, {id: "new", label: "New proof"}]} maxItems={1} />);
  assert.equal(screen.getAllByRole("link").length, 1);
  assert.ok(screen.getByRole("button", { expanded: false }));
});
