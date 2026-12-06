import { FakeIntersectionObserver } from "../test/dom.js";
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { PhotographicDirection, PhotographicImage } from "./image.js";
import { exportPhoto, projectPrint, readPhoto } from "./canvas.js";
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

test("photographs sharing a source and a recipe render once and stay transparent until their print is ready", async (t) => {
  const proto = document.createElement("canvas").constructor.prototype;
  t.mock.method(proto, "getContext", () => ({
    drawImage() {},
    createImageData: () => ({ data: new Uint8ClampedArray(4) }),
    getImageData: () => ({ data: Uint8ClampedArray.of(48, 96, 156, 255), width: 1, height: 1 }),
    putImageData() {},
  }));
  const exported = t.mock.method(proto, "toBlob", (done: (b: Blob) => void) => done(new Blob(["pixels"])));
  t.mock.method(URL, "createObjectURL", () => "blob:shared");
  const revoke = t.mock.method(URL, "revokeObjectURL", () => {});
  const recipe = treatments[2]!.recipe;
  const view = render(<>
    <PhotographicImage src="/shared.png" recipe={recipe} alt="First copy" style={{ display: "block" }} />
    <PhotographicImage src="/shared.png" recipe={recipe} alt="Second copy" />
  </>);
  const copies = view.getAllByRole("img") as HTMLImageElement[];
  assert.deepEqual(copies.map((img) => img.style.opacity), ["0", "0"]);
  assert.equal(copies[0]!.style.display, "block");
  for (const img of copies) {
    Object.defineProperties(img, { naturalWidth: { value: 1 }, naturalHeight: { value: 1 } });
    fireEvent.load(img);
  }
  await waitFor(() => assert.deepEqual(copies.map((img) => img.getAttribute("src")), ["blob:shared", "blob:shared"]));
  assert.deepEqual(copies.map((img) => img.style.opacity), ["", ""]);
  assert.equal(exported.mock.callCount(), 1);
  view.unmount();
  assert.equal(revoke.mock.callCount(), 1);
});

test("an unreadable photograph shows its source instead of staying transparent", async (t) => {
  t.mock.method(document.createElement("canvas").constructor.prototype, "getContext", () => null);
  const view = render(<PhotographicImage src="/remote.png" recipe={treatments[2]!.recipe} alt="Remote print" />);
  const img = view.getByRole("img") as HTMLImageElement;
  Object.defineProperties(img, { naturalWidth: { value: 1 }, naturalHeight: { value: 1 } });
  fireEvent.load(img);
  await waitFor(() => assert.equal(img.style.opacity, ""));
  assert.equal(img.getAttribute("src"), "/remote.png");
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

test("page direction reaches only opted-in photographs and accepts a local override", () => {
  const recipe = { ...treatments[0].recipe, dither: false, operations: [{ kind: "brightness" as const, factor: 0.6 }] };
  const page = render(<PhotographicDirection recipe={recipe} intensity={0.5}>
    <PhotographicImage src="/facade.png" alt="Inherited" />
    <PhotographicImage src="/wall.png" alt="Local intensity" intensity={1} />
    <PhotographicImage src="/sample.png" alt="Bypass" treatment="original" />
    <img src="/logo.png" alt="Logo" />
  </PhotographicDirection>);
  const filters = page.getAllByRole("img").map(image => (image as HTMLImageElement).style.filter);
  assert.deepEqual(filters, ["brightness(0.8)", "brightness(0.6)", "", ""]);
});

test("a projected print changes frame only on screen with motion on, and stops when asked", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const drawn: unknown[] = [];
  t.mock.method(document.createElement("canvas").constructor.prototype, "getContext", () => ({
    drawImage: (layer: unknown) => drawn.push(layer),
    clearRect() {},
    createImageData: (width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) }),
    putImageData() {},
  }));
  let reduced = false;
  Object.defineProperty(globalThis, "matchMedia", { value: () => ({ get matches() { return reduced; } }), configurable: true, writable: true });
  const canvas = Object.assign(document.createElement("canvas"), { width: 12, height: 12 });
  document.body.append(canvas);
  const op = { kind: "scratches", count: 2, dust: 0.3, amount: 0.5, seed: 4 } as const;
  assert.throws(() => projectPrint(canvas, op, { frames: 0 }), RangeError);
  assert.throws(() => projectPrint(canvas, op, { fps: 60 }), RangeError);
  FakeIntersectionObserver.reset();
  const stop = projectPrint(canvas, op, { frames: 3, fps: 10 });
  const shown = () => drawn.length;
  const first = shown();
  t.mock.timers.tick(100);
  assert.equal(shown(), first, "motion is opt-in");
  canvas.style.setProperty("--elea-motion", "1");
  t.mock.timers.tick(100);
  assert.equal(shown(), first + 2, "the base, then the next layer");
  reduced = true;
  t.mock.timers.tick(100);
  assert.equal(shown(), first + 2, "reduced motion keeps the frame");
  reduced = false;
  FakeIntersectionObserver.instances[0]!.callback([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver);
  t.mock.timers.tick(100);
  assert.equal(shown(), first + 2, "off screen it waits");
  stop();
  assert.ok(FakeIntersectionObserver.instances[0]!.disconnected);
  canvas.remove();
});
