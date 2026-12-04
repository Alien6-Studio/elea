import { rasterize } from "@alien6-studio/elea-tokens/fields";
import { getComposition } from "@alien6-studio/elea-tokens/fields/collection";

const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting || !(target instanceof HTMLCanvasElement)) continue;
    observer.unobserve(target);
    const plate = getComposition(target.dataset.field!)?.field;
    if (!plate) continue;
    const { material: _screen, ...drawing } = plate;
    const field = target.dataset.unprinted ? drawing : plate;
    const context = target.getContext("2d");
    if (context) {
      const { width, height } = target;
      const image = context.createImageData(width, height);
      image.data.set(rasterize(field, { width, height }, "clip", true));
      context.putImageData(image, 0, 0);
      target.style.visibility = "visible";
      const fallback = target.previousElementSibling;
      if (fallback instanceof HTMLImageElement) fallback.alt = "";
    }
  }
}, { rootMargin: "150px" });

for (const canvas of document.querySelectorAll<HTMLCanvasElement>("canvas[data-field]")) observer.observe(canvas);
