import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DropZone } from "./DropZone.js";
import { ImageCropper } from "./ImageCropper.js";
import { useCropFormat } from "./CropFormatControls.js";
import { createCropFormats } from "./createCropFormats.js";
import { MaterialSurface } from "./material-surface.js";
import type { CropRect } from "./crop.js";

const scope = globalThis as unknown as Record<string, unknown>;
afterEach(() => {
  cleanup();
  delete scope.ResizeObserver;
});

const png = (name: string) => new File([new Uint8Array([137, 80, 78, 71])], name, { type: "image/png" });
const labels = { zoom: "Zoom", rotation: "Rotation", confirm: "Use this image", cancel: "Cancel", image: "Picture to frame" };
const formatLabels = { format: "Format", original: "Original", free: "Free ratio", custom: "Custom", width: "Width", height: "Height", invalidSize: "Enter valid dimensions", move: "Move crop", resize: "Resize crop" };

test("a drop zone shows its icon, ignores a drop without files and delivers every file when multiple", () => {
  const received: File[][] = [];
  const { container } = render(<DropZone label="Add" icon={<svg data-icon />} multiple onFiles={(files) => received.push(files)} />);
  assert.ok(container.querySelector(".elea-dropzone__icon [data-icon]"));
  const zone = container.querySelector(".elea-dropzone") as HTMLElement;
  fireEvent.drop(zone);
  assert.equal(received.length, 0);
  fireEvent.drop(zone, { dataTransfer: { files: [png("a.png"), png("b.png")] } });
  assert.deepEqual(received[0]?.map((file) => file.name), ["a.png", "b.png"]);
});

test("the cropper refuses an unparsable source and follows its container size", () => {
  const observers: { disconnected: boolean }[] = [];
  scope.ResizeObserver = class {
    disconnected = false;
    constructor(readonly callback: () => void) {
      observers.push(this);
    }
    observe() {}
    disconnect() {
      this.disconnected = true;
    }
  };
  const view = render(<ImageCropper src="http://[" labels={labels} onConfirm={() => {}} />);
  assert.equal(view.container.querySelector("img")!.getAttribute("src"), null);
  view.unmount();
  assert.equal(observers.length, 1);
  assert.equal(observers[0]!.disconnected, true);
});

test("an image without intrinsic size takes the frame, and the frame captures the dragging pointer", async () => {
  const confirmed: CropRect[] = [];
  const view = render(<ImageCropper src="data:image/svg+xml,<svg/>" aspect={2} labels={labels} onConfirm={(_blob, rect) => confirmed.push(rect)} />);
  fireEvent.load(view.container.querySelector("img")!);
  const frame = screen.getByRole("img", { name: labels.image });
  const captured: number[] = [];
  frame.setPointerCapture = (id: number) => captured.push(id);
  fireEvent.pointerDown(frame, { clientX: 0, clientY: 0, pointerId: 7 });
  assert.deepEqual(captured, [7]);
  fireEvent.click(screen.getByRole("button", { name: labels.confirm }));
  await waitFor(() => assert.equal(confirmed.length, 1));
  // The frame is 640 × 320 and the image fills it exactly.
  assert.deepEqual(confirmed[0], { x: 0, y: 0, width: 640, height: 320 });
});

test("with formats, the frame leaves dragging to the mask and follows the original, presets and free crops", async () => {
  const formats = createCropFormats({ labels: formatLabels });
  const view = render(<ImageCropper src="original.jpg" formats={formats} labels={labels} onConfirm={() => {}} />);
  const select = await screen.findByRole<HTMLButtonElement>("combobox", { name: formatLabels.format });
  const image = view.container.querySelector("img")!;
  const before = image.style.transform;
  const frame = screen.getByRole("group", { name: labels.image });
  frame.setPointerCapture = () => assert.fail("the frame does not capture with formats");
  fireEvent.pointerDown(frame, { clientX: 0, clientY: 0, pointerId: 1 });
  fireEvent.pointerMove(frame, { clientX: 40, clientY: 0, pointerId: 1 });
  assert.equal(image.style.transform, before);
  const mask = () => screen.getByRole("button", { name: formatLabels.move }).parentElement!.getAttribute("style");
  const original = mask();
  for (const name of ["1:1 · 1080 × 1080", formatLabels.free]) {
    fireEvent.click(select);
    fireEvent.click(screen.getByRole("option", { name }));
  }
  assert.notEqual(mask(), original);
});

test("custom dimensions from an invalid initial size have no last valid frame", () => {
  function Picker() {
    const { controls, outputSize, invalid } = useCropFormat({ labels: formatLabels, defaultValue: "custom" }, { width: 0, height: 10 }, null, false);
    return <>{controls}<output data-invalid={invalid}>{outputSize ? "sized" : "none"}</output></>;
  }
  const { container } = render(<Picker />);
  const output = container.querySelector("output")!;
  assert.equal(output.textContent, "none");
  assert.equal(output.dataset.invalid, "true");
});

test("a surface refuses an unknown gradient, paints a colour-value ground and follows its size", async (t) => {
  t.mock.method(console, "error", () => {});
  assert.throws(() => render(<MaterialSurface gradient={"no-such" as never} />), /Unknown ELEA gradient/);
  cleanup();
  t.mock.method(document.createElement("canvas").constructor.prototype, "getContext", () => ({
    createImageData: (width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) }),
    putImageData() {},
  }));
  let callback: (entries: { contentRect: { width: number; height: number } }[]) => void = () => {};
  let disconnected = false;
  scope.ResizeObserver = class {
    constructor(observe: typeof callback) {
      callback = observe;
    }
    observe() {}
    disconnect() {
      disconnected = true;
    }
  };
  const ground = { colorSpace: "srgb", components: [1, 1, 1] } as const;
  const view = render(<MaterialSurface gradient={{ ground, layers: [] }} />);
  assert.equal((view.container.firstChild as HTMLElement).style.backgroundColor, "color(srgb 1 1 1)");
  const canvas = view.container.querySelector("canvas")!;
  const size = () => `${canvas.width}×${canvas.height}`;
  act(() => callback([]));
  act(() => callback([{ contentRect: { width: 0, height: 40 } }]));
  assert.equal(size(), "256×256");
  for (let i = 0; i < 2; i++) act(() => callback([{ contentRect: { width: 400, height: 200 } }]));
  assert.equal(size(), "400×200");
  view.unmount();
  assert.equal(disconnected, true);
});
