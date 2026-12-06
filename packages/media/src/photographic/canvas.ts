import { isValidOutputSize } from "../crop.js";
import { printFrame, renderPhoto, type Operation, type PhotoRaster, type PhotoRecipe } from "./index.js";

/** Canvas provides the browser's oriented, colour-managed sRGB decode. */
export function readPhoto(image: HTMLImageElement, maxEdge = Infinity): PhotoRaster {
  if (Number.isNaN(maxEdge) || maxEdge < 1) throw new RangeError("Invalid preview size");
  const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
  const size = {
    width: Math.max(1, Math.round(image.naturalWidth * scale)),
    height: Math.max(1, Math.round(image.naturalHeight * scale)),
  };
  if (!image.naturalWidth || !isValidOutputSize(size)) throw new RangeError("Unsupported photographic dimensions");
  const canvas = document.createElement("canvas");
  Object.assign(canvas, size);
  const ctx = canvas.getContext("2d", { colorSpace: "srgb", willReadFrequently: true });
  if (!ctx) throw new Error("sRGB canvas unavailable");
  ctx.drawImage(image, 0, 0, size.width, size.height);
  return ctx.getImageData(0, 0, size.width, size.height);
}

export function paintPhoto(canvas: HTMLCanvasElement, raster: PhotoRaster) {
  canvas.width = raster.width;
  canvas.height = raster.height;
  const ctx = canvas.getContext("2d", { colorSpace: "srgb" });
  if (!ctx) throw new Error("sRGB canvas unavailable");
  const image = ctx.createImageData(raster.width, raster.height);
  image.data.set(raster.data);
  ctx.putImageData(image, 0, 0);
}

/** Writes a new PNG from the supplied frame. Source metadata and bytes stay with the asset. */
export async function exportPhoto(source: PhotoRaster, recipe: PhotoRecipe): Promise<Blob> {
  const canvas = document.createElement("canvas");
  paintPhoto(canvas, renderPhoto(source, recipe));
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG encoding failed"))), "image/png"),
  );
}

/**
 * Runs a graded photograph like a worn print through a projector: the canvas, already painted without its
 * `scratches`, is redrawn `fps` times a second under the next of `frames` layers of `printFrame`. It plays only
 * while the canvas is on screen and expressive motion is on (`--elea-motion: 1`) and the reader has not asked
 * for reduced motion; otherwise the first frame stays. Returns a stop function that leaves the current frame.
 */
export function projectPrint(
  canvas: HTMLCanvasElement,
  op: Extract<Operation, { kind: "scratches" }>,
  { frames = 8, fps = 12 }: { frames?: number; fps?: number } = {},
): () => void {
  if (!Number.isInteger(frames) || frames < 1 || frames > 48 || !(fps >= 1 && fps <= 24)) {
    throw new RangeError("Invalid projection");
  }
  const { width, height } = canvas;
  const ctx = canvas.getContext("2d", { colorSpace: "srgb" });
  const base = document.createElement("canvas");
  Object.assign(base, { width, height });
  if (!ctx) throw new Error("sRGB canvas unavailable");
  base.getContext("2d")?.drawImage(canvas, 0, 0);
  // Each layer is drawn the first time it is shown, so a print that never plays costs one frame.
  const layers: HTMLCanvasElement[] = [];
  const show = (i: number) => {
    if (!layers[i]) {
      layers[i] = document.createElement("canvas");
      paintPhoto(layers[i], printFrame(op, width, height, i));
    }
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(base, 0, 0);
    ctx.drawImage(layers[i], 0, 0);
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let visible = true;
  show(frame);
  const timer = setInterval(() => {
    if (frames < 2 || !visible || still.matches) return;
    if (getComputedStyle(canvas).getPropertyValue("--elea-motion").trim() !== "1") return;
    frame = (frame + 1) % frames;
    show(frame);
  }, 1000 / fps);
  const seen = new IntersectionObserver((entries) => (visible = entries.some((e) => e.isIntersecting)));
  seen.observe(canvas);
  return () => {
    clearInterval(timer);
    seen.disconnect();
  };
}
