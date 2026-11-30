import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CodeBlock } from "./CodeBlock.js";

const code = "  <section>\n\n    Example\n  </section>\n";
const labels = { copy: "Copy", copied: "Copied", selected: "Selected", failed: "Copy manually" };

afterEach(cleanup);

function clipboard(writeText: (value: string) => Promise<void>) {
  const descriptor = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  return () => {
    if (descriptor) Object.defineProperty(navigator, "clipboard", descriptor);
    else Reflect.deleteProperty(navigator, "clipboard");
  };
}

test("forwards the ref and native attributes to a focusable pre and preserves literal source", () => {
  const ref = createRef<HTMLPreElement>();
  const { container } = render(<CodeBlock ref={ref} aria-label="Source" className="example" code={code} language="html" />);
  const pre = container.querySelector("pre")!;
  assert.equal(ref.current, pre);
  assert.equal(pre.tabIndex, 0);
  assert.equal(pre.getAttribute("aria-label"), "Source");
  assert.ok(pre.classList.contains("example"));
  assert.equal(pre.querySelector("code.language-html")?.textContent, code);
  assert.equal(pre.querySelector("section"), null);
  assert.equal(screen.queryByRole("button"), null);
  assert.match(renderToStaticMarkup(<CodeBlock code={code} />), /&lt;section&gt;/);
});

test("copies the exact source and clears the feedback when the source changes", async () => {
  const writes: string[] = [];
  const restore = clipboard(async value => { writes.push(value); });
  try {
    const { rerender } = render(<CodeBlock code={code} copyLabels={labels} />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await waitFor(() => assert.equal(screen.getByRole("status").textContent, "Copied"));
    assert.deepEqual(writes, [code]);
    rerender(<CodeBlock code="Another example" copyLabels={labels} />);
    assert.equal(screen.getByRole("status").textContent, "");
  } finally {
    restore();
  }
});

test("selects the code for manual copying when clipboard writing fails", async () => {
  const restore = clipboard(async () => { throw new Error("Unavailable"); });
  try {
    render(<CodeBlock code={code} copyLabels={labels} />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await waitFor(() => assert.equal(screen.getByRole("status").textContent, "Selected"));
    assert.equal(document.getSelection()?.toString(), code);
  } finally {
    document.getSelection()?.removeAllRanges();
    restore();
  }
});
