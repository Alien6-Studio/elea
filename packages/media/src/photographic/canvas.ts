import { isValidOutputSize } from "../crop.js";
import { renderPhoto, type PhotoRaster, type PhotoRecipe } from "./index.js";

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
