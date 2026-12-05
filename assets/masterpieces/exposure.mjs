// Expose each plate once, when enough of it is on screen to see the gesture.
export function exposePlates(onExpose) {
  const preference = globalThis.matchMedia("(prefers-reduced-motion: reduce)");
  const threshold = 0.18;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.intersectionRatio < threshold) continue;
      const plate = entry.target;
      observer.unobserve(plate);
      if (preference.matches) continue;
      plate.classList.add("is-exposed");
      onExpose?.(plate, preference);
    }
  }, { threshold });
  document.querySelectorAll("[data-expose]").forEach((plate) => observer.observe(plate));
}
