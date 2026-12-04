import "../test/dom.js";
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { PhotographicImage } from "./image.js";
import { exportPhoto, readPhoto } from "./canvas.js";
import { treatments } from "./collection.js";

afterEach(cleanup);

test("a photo preview restores its source after bypass and never displays an older recipe on replacement", async (t) => {
  const proto = document.createElement("canvas").constructor.prototype;
  const bytes = Uint8ClampedArray.of(48, 96, 156, 255);
  const context = {
    drawImage() {},
    createImageData: () => ({ data: new Uint8ClampedArray(4) }),
    getImageData: () => ({ data: bytes, width: 1, height: 1 }),
    putImageData() {},
  };
  t.mock.method(proto, "getContext", () => context);
  t.mock.method(proto, "toBlob", (done: (b: Blob) => void) => done(new Blob(["pixels"], { type: "image/png" })));
  let number = 0;
  t.mock.method(URL, "createObjectURL", () => "blob:proof-" + ++number);
  const revoke = t.mock.method(URL, "revokeObjectURL", () => {});
  const first = treatments[2]!.recipe;
  const element = (src: string, recipe = first) => <PhotographicImage src={src} recipe={recipe} alt="Test print" />;
  const view = render(element("/original.png"));
  const load = () => {
    const img = view.getByRole("img", { name: "Test print" });
    Object.defineProperties(img, {
      naturalWidth: { value: 1, configurable: true },
      naturalHeight: { value: 1, configurable: true },
    });
    fireEvent.load(img);
  };
  const src = () => view.getByRole("img").getAttribute("src");
  load();
  await waitFor(() => assert.equal(src(), "blob:proof-1"));
  view.rerender(element("/original.png", { ...first, enabled: false }));
  assert.equal(src(), "/original.png");
  assert.equal(revoke.mock.callCount(), 1);
  view.rerender(element("/replacement.png"));
  assert.equal(src(), "/replacement.png");
  load();
  await waitFor(() => assert.equal(src(), "blob:proof-2"));
  view.rerender(
    element("/replacement.png", { ...first, dither: false, operations: [{ kind: "brightness", factor: 0.9 }] }),
  );
  assert.equal(src(), "/replacement.png");
  assert.equal((view.getByRole("img") as HTMLImageElement).style.filter, "brightness(0.9)");
});

test("browser export reports an unavailable canvas and rejects incomplete or excessive dimensions", async (t) => {
  const image = document.createElement("img");
  assert.throws(() => readPhoto(image), RangeError);
  Object.defineProperties(image, { naturalWidth: { value: 10000 }, naturalHeight: { value: 10000 } });
  assert.throws(() => readPhoto(image), RangeError);
  assert.throws(() => readPhoto(image, 0), RangeError);
  t.mock.method(document.createElement("canvas").constructor.prototype, "getContext", () => null);
  assert.throws(() => readPhoto(image, 10), /canvas unavailable/);
  await assert.rejects(
    exportPhoto({ width: 1, height: 1, data: new Uint8ClampedArray(4) }, treatments[0]!.recipe),
    /canvas unavailable/,
  );
});

test("the named photographic shortcut renders the catalogue recipe at the requested intensity", async (t) => {
  const rgba = Uint8ClampedArray.of(94, 37, 15, 255);
  const preset = treatments.find((item) => item.id === "silver-gelatin")!;
  const { renderPhoto } = await import("./index.js");
  const source = { width: 1, height: 1, data: rgba };
  const expected = renderPhoto(source, { ...preset.recipe, intensity: 0.65 });
  let rendered: Uint8ClampedArray | undefined;
  const proto = document.createElement("canvas").constructor.prototype;
  t.mock.method(proto, "getContext", () => ({
    drawImage() {},
    getImageData: () => source,
    createImageData: () => ({ data: new Uint8ClampedArray(4) }),
    putImageData: ({ data }: { data: Uint8ClampedArray }) => { rendered = data; },
  }));
  t.mock.method(proto, "toBlob", (done: (b: Blob) => void) => done(new Blob(["pixels"])));
  t.mock.method(URL, "createObjectURL", () => "blob:edition");
  t.mock.method(URL, "revokeObjectURL", () => {});
  const image = (intensity: number) => <PhotographicImage src="/source.jpg" alt="Balconies"
    className="mask-fade-bottom" treatment="silver-gelatin" intensity={intensity} />;
  const view = render(image(0.65));
  const img = view.getByRole("img", { name: "Balconies" });
  Object.defineProperties(img, { naturalWidth: { value: 1 }, naturalHeight: { value: 1 } });
  fireEvent.load(img);
  await waitFor(() => assert.equal(img.getAttribute("src"), "blob:edition"));
  assert.deepEqual(rendered, expected.data);
  assert.equal(img.className, "mask-fade-bottom");
  assert.equal(preset.recipe.intensity, 1);
  view.rerender(image(0));
  assert.equal(view.getByRole("img").getAttribute("src"), "/source.jpg");
});

test("unknown, incompatible and invalid photographic settings report errors", async () => {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const base = { src: "/sample.jpg", alt: "" };
  assert.throws(() => renderToStaticMarkup(<PhotographicImage {...base} treatment={"unknown" as never} />), RangeError);
  assert.throws(() => renderToStaticMarkup(<PhotographicImage {...base} treatment="soft-proof" recipe={treatments[0].recipe} />), TypeError);
  assert.throws(() => renderToStaticMarkup(<PhotographicImage {...base} treatment="soft-proof" intensity={NaN} />));
});
