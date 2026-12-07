import { window } from "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { en, type EleaBlock } from "@alien6-studio/elea-content";
import { ImageBlock } from "./blocks/ImageBlock.js";
import { ContentProvider } from "./provider.js";
import { loadEditorParts } from "./parts.js";

await loadEditorParts();

const canvas = window.HTMLCanvasElement.prototype as unknown as { getContext: unknown; toBlob: unknown };
const url = URL as unknown as { createObjectURL?: unknown };
const saved = { getContext: canvas.getContext, toBlob: canvas.toBlob, createObjectURL: url.createObjectURL };

beforeEach(() => {
  canvas.getContext = () => new Proxy({}, { get: (target, key) => (key in target ? (target as never)[key] : () => {}) });
  canvas.toBlob = (done: (blob: Blob | null) => void) => done(null);
  url.createObjectURL = () => "blob:picked";
});

afterEach(() => {
  cleanup();
  canvas.getContext = saved.getContext;
  canvas.toBlob = saved.toBlob;
  url.createObjectURL = saved.createObjectURL;
});

const noop = () => {};
const placed: EleaBlock = { id: "i", type: "image", data: { file: { url: "https://cdn.example/a.png", id: "" }, caption: "" } };
const empty: EleaBlock = { id: "i", type: "image", data: { file: { url: "", id: "" }, caption: "" } };
const fileInput = (container: HTMLElement) => container.querySelector('input[type="file"]') as HTMLInputElement;
const pause = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
const withoutLabels = { ...en, image: { ...en.image, errorSvg: undefined, adjustCrop: undefined } } as never;

test("a replacement input that picks nothing changes nothing, and a file that is no picture is refused", () => {
  const { container } = render(<ContentProvider imageCrop={false} uploadImage={async () => ({ url: "/x.png", id: "" })}><ImageBlock block={placed} onUpdate={noop} onFocus={noop} context={{}} /></ContentProvider>);
  fireEvent.change(fileInput(container), { target: { files: [] } });
  assert.equal(screen.queryByRole("alert"), null);
  fireEvent.change(fileInput(container), { target: { files: [new File(["x"], "notes.txt", { type: "text/plain" })] } });
  assert.equal(screen.getByRole("alert").textContent, en.image.errorInvalidType);
});

test("a second picture picked while one is going up is ignored", async () => {
  const names: string[] = [];
  let finish: ((file: { url: string; id: string }) => void) | undefined;
  const uploadImage = (file: File) => { names.push(file.name); return new Promise<{ url: string; id: string }>((resolve) => { finish = resolve; }); };
  const updates: unknown[] = [];
  const { container } = render(<ContentProvider imageCrop={false} uploadImage={uploadImage}><ImageBlock block={placed} onUpdate={(data) => updates.push(data)} onFocus={noop} context={{}} /></ContentProvider>);
  const picture = (name: string) => new File(["x"], name, { type: "image/png" });
  fireEvent.change(fileInput(container), { target: { files: [picture("one.png")] } });
  fireEvent.change(fileInput(container), { target: { files: [picture("two.png")] } });
  assert.deepEqual(names, ["one.png"]);
  await act(async () => { finish?.({ url: "https://cdn.example/one.png", id: "" }); });
  assert.equal(updates.length, 1);
});

test("a vector picture is refused with the invalid type reason when the host gave no vector wording", () => {
  const { container } = render(<ContentProvider messages={withoutLabels} imageCrop={false} uploadImage={async () => ({ url: "/x.png", id: "" })}><ImageBlock block={placed} onUpdate={noop} onFocus={noop} context={{}} /></ContentProvider>);
  fireEvent.change(fileInput(container), { target: { files: [new File(["<svg/>"], "logo.svg", { type: "image/svg+xml" })] } });
  assert.equal(screen.getByRole("alert").textContent, en.image.errorInvalidType);
});

test("a framing the cropper cannot export is closed with the upload error, and the default adjust label is used", async () => {
  const original = () => ({ source: "https://cdn.example/a.png", name: "a.png" });
  render(<ContentProvider messages={withoutLabels} imageCrop={{ resolveOriginal: original }} uploadImage={async () => ({ url: "/x.png", id: "" })}><ImageBlock block={placed} onUpdate={noop} onFocus={noop} context={{}} /></ContentProvider>);
  fireEvent.click(screen.getByRole("button", { name: en.image.adjustCrop }));
  await pause();
  fireEvent.load(document.querySelector(".elea-cropper__image") as HTMLImageElement);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.image.cropConfirm })); await new Promise((resolve) => setTimeout(resolve, 0)); });
  assert.equal(screen.getByRole("alert").textContent, en.image.errorUpload);
  assert.equal(document.querySelector(".elea-cropper__image"), null);
});

test("a framed picture confirmed after the host removed its upload is refused with the upload error", async () => {
  const { container, rerender } = render(<ContentProvider uploadImage={async () => ({ url: "/x.png", id: "" })}><ImageBlock block={empty} onUpdate={noop} onFocus={noop} context={{}} /></ContentProvider>);
  fireEvent.change(fileInput(container), { target: { files: [new File(["x"], "p.png", { type: "image/png" })] } });
  await pause();
  rerender(<ContentProvider><ImageBlock block={empty} onUpdate={noop} onFocus={noop} context={{}} /></ContentProvider>);
  fireEvent.load(document.querySelector(".elea-cropper__image") as HTMLImageElement);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.image.cropConfirm })); await new Promise((resolve) => setTimeout(resolve, 0)); });
  assert.equal(screen.getByRole("alert").textContent, en.image.errorUpload);
});
