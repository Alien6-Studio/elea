import { window } from "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createDocument, en, type EleaBlock } from "@alien6-studio/elea-content";
import { ImageFrame } from "./blocks/cropper.js";
import type { ImageCropOptions, ImageCropSource, ImageUploadOptions } from "./provider.js";
import { HistoryButtons } from "./editorChrome.js";
import { EditorPreview } from "./EditorPreview.js";
import { ContentProvider } from "./provider.js";
import { loadEditorParts } from "./parts.js";
import type { DocumentHistory } from "./hooks/useDocumentHistory.js";

await loadEditorParts();

const canvas = window.HTMLCanvasElement.prototype as unknown as { getContext: unknown; toBlob: unknown };
const original = { getContext: canvas.getContext, toBlob: canvas.toBlob };
let release: (() => void) | null = null;

beforeEach(() => {
  // jsdom has no canvas: a context that accepts every drawing call, and a blob delivered when released
  canvas.getContext = () => new Proxy({}, { get: (target, key) => (key in target ? (target as never)[key] : () => {}) });
  canvas.toBlob = (done: (blob: Blob | null) => void) => {
    if (release === null) done(new Blob(["x"], { type: "image/png" }));
    else release = () => done(new Blob(["x"], { type: "image/png" }));
  };
});

afterEach(() => {
  cleanup();
  release = null;
  canvas.getContext = original.getContext;
  canvas.toBlob = original.toBlob;
});

interface Confirmed { file: File; crop: ImageUploadOptions["crop"] }

async function frame(input: ImageCropSource, options: ImageCropOptions = {}, allowSvg?: boolean) {
  const confirmed: Confirmed[] = [];
  const view = render(
    <ImageFrame input={input} options={options} messages={en} defaults={en} status={null} allowSvg={allowSvg}
      onCancel={() => {}} onFailure={() => {}} onConfirm={(file, crop) => confirmed.push({ file, crop })} />,
  );
  fireEvent.load(document.querySelector(".elea-cropper__image") as HTMLImageElement);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.image.cropConfirm })); await new Promise((resolve) => setTimeout(resolve, 0)); });
  return { confirmed, view };
}

const resolveOriginal = () => undefined;
const svg = () => new File(["<svg/>"], "logo.svg", { type: "image/svg+xml" });
const png = () => new File(["x"], "photo.png", { type: "image/png" });

test("a framed picture goes up under its own name, or under a default one", async () => {
  const named = await frame({ source: png(), name: "photo.png" });
  assert.equal(named.confirmed[0]?.file.name, "photo.png");
  assert.equal(named.confirmed[0]?.crop, undefined);
  cleanup();
  const anonymous = await frame({ source: "https://cdn.example/a.png" });
  assert.equal(anonymous.confirmed[0]?.file.name, "crop");
});

test("the framing is kept for re-editing when the host resolves originals, except for a vector file it did not allow", async () => {
  const kept = await frame({ source: "https://cdn.example/a.png", name: "a.png" }, { resolveOriginal });
  assert.ok(kept.confirmed[0]?.crop?.recipe);
  cleanup();
  const raster = await frame({ source: png(), name: "photo.png" }, { resolveOriginal });
  assert.ok(raster.confirmed[0]?.crop?.recipe);
  cleanup();
  const refused = await frame({ source: svg(), name: "logo.svg" }, { resolveOriginal });
  assert.equal(refused.confirmed[0]?.crop, undefined);
  cleanup();
  const allowed = await frame({ source: svg(), name: "logo.svg" }, { resolveOriginal }, true);
  assert.ok(allowed.confirmed[0]?.crop?.recipe);
});

test("a picture exported after the frame has gone is dropped", async () => {
  release = () => {};
  const confirmed: Confirmed[] = [];
  const view = render(
    <ImageFrame input={{ source: png() }} options={{}} messages={en} defaults={en} status={null}
      onCancel={() => {}} onFailure={() => {}} onConfirm={(file, crop) => confirmed.push({ file, crop })} />,
  );
  fireEvent.load(document.querySelector(".elea-cropper__image") as HTMLImageElement);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.image.cropConfirm })); });
  view.unmount();
  await act(async () => { release?.(); await new Promise((resolve) => setTimeout(resolve, 0)); });
  assert.deepEqual(confirmed, []);
});

const history = (canUndo: boolean, canRedo: boolean): DocumentHistory => ({ canUndo, canRedo, undo: () => {}, redo: () => {} } as unknown as DocumentHistory);

test("the history buttons explain why they are disabled, and give way to the host's own controls", () => {
  const { container, rerender } = render(<ContentProvider><HistoryButtons documentHistory={history(false, false)} history controls={null} /></ContentProvider>);
  assert.equal(screen.getByRole("button", { name: en.actions.undo }).getAttribute("title"), en.editor.undoUnavailable);
  assert.equal(screen.getByRole("button", { name: en.actions.redo }).getAttribute("title"), en.editor.redoUnavailable);
  rerender(<ContentProvider><HistoryButtons documentHistory={history(true, true)} history controls={null} /></ContentProvider>);
  assert.notEqual(screen.getByRole("button", { name: en.actions.undo }).getAttribute("title"), en.editor.undoUnavailable);
  assert.notEqual(screen.getByRole("button", { name: en.actions.redo }).getAttribute("title"), en.editor.redoUnavailable);
  rerender(<ContentProvider><HistoryButtons documentHistory={history(true, true)} history={false} controls={null} /></ContentProvider>);
  assert.equal(container.firstChild, null);
  rerender(<ContentProvider><HistoryButtons documentHistory={history(true, true)} history={false} controls={<b>mine</b>} /></ContentProvider>);
  assert.equal(screen.getByText("mine").tagName, "B");
});

test("a host bundle without the unavailability hints still gets the default ones", () => {
  const { undoUnavailable, redoUnavailable, ...editor } = en.editor;
  assert.ok(undoUnavailable && redoUnavailable);
  render(<ContentProvider messages={{ ...en, editor }}><HistoryButtons documentHistory={history(false, false)} history controls={null} /></ContentProvider>);
  assert.equal(screen.getByRole("button", { name: en.actions.undo }).getAttribute("title"), undoUnavailable);
  assert.equal(screen.getByRole("button", { name: en.actions.redo }).getAttribute("title"), redoUnavailable);
});

test("the preview shows the summary under a title, unless summaries are off", () => {
  const blocks: EleaBlock[] = createDocument([{ id: "a", type: "paragraph", data: { text: "Body" } }]).blocks as EleaBlock[];
  const { rerender } = render(<ContentProvider><EditorPreview className="x" blocks={blocks} title="Title" summary="" titled summaryDisabled={false} /></ContentProvider>);
  assert.equal(document.querySelector(".elea-content-editor__preview-summary"), null);
  rerender(<ContentProvider><EditorPreview className="x" blocks={blocks} title="Title" summary="Gist" titled summaryDisabled={false} /></ContentProvider>);
  assert.equal(document.querySelector(".elea-content-editor__preview-summary")?.textContent, "Gist");
  rerender(<ContentProvider><EditorPreview className="x" blocks={blocks} title="Title" summary="Gist" titled summaryDisabled /></ContentProvider>);
  assert.equal(document.querySelector(".elea-content-editor__preview-summary"), null);
});
