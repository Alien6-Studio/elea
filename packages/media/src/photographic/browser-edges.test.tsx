import "../test/dom.js";
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { cleanup, render, waitFor } from "@testing-library/react";
import { PhotographicImage } from "./image.js";
import { exportPhoto, projectPrint } from "./canvas.js";
import { treatments } from "./collection.js";

afterEach(cleanup);

const canvasPrototype = () => document.createElement("canvas").constructor.prototype;
const context = () => ({
  drawImage() {},
  createImageData: (width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) }),
  getImageData: () => ({ data: Uint8ClampedArray.of(48, 96, 156, 255), width: 1, height: 1 }),
  putImageData() {},
});

test("an export the browser cannot encode rejects", async (t) => {
  t.mock.method(canvasPrototype(), "getContext", context);
  t.mock.method(canvasPrototype(), "toBlob", (done: (b: Blob | null) => void) => done(null));
  await assert.rejects(
    exportPhoto({ width: 1, height: 1, data: new Uint8ClampedArray(4) }, treatments[0]!.recipe),
    /PNG encoding failed/,
  );
});

test("a projected print needs a canvas context", (t) => {
  t.mock.method(canvasPrototype(), "getContext", () => null);
  const canvas = Object.assign(document.createElement("canvas"), { width: 4, height: 4 });
  assert.throws(() => projectPrint(canvas, { kind: "scratches", count: 1, dust: 0, amount: 1, seed: 1 }), /canvas unavailable/);
});

test("a photograph already decoded when mounted is printed without a load event", async (t) => {
  t.mock.method(canvasPrototype(), "getContext", context);
  t.mock.method(canvasPrototype(), "toBlob", (done: (b: Blob) => void) => done(new Blob(["pixels"])));
  t.mock.method(URL, "createObjectURL", () => "blob:cached");
  t.mock.method(URL, "revokeObjectURL", () => {});
  const image = window.HTMLImageElement.prototype;
  t.mock.getter(image, "complete", () => true);
  t.mock.getter(image, "naturalWidth", () => 1);
  t.mock.getter(image, "naturalHeight", () => 1);
  const view = render(<PhotographicImage src="/cached.png" recipe={treatments[2]!.recipe} alt="Cached print" />);
  await waitFor(() => assert.equal(view.getByRole("img").getAttribute("src"), "blob:cached"));
});

test("a photograph without a treatment or a direction is a plain image", () => {
  const view = render(<PhotographicImage src="/plain.png" alt="Plain" style={{ width: 10 }} />);
  const img = view.getByRole("img") as HTMLImageElement;
  assert.equal(img.style.filter, "");
  assert.equal(img.style.width, "10px");
});
