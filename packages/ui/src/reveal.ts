/**
 * Plays each `[data-elea-reveal]` entrance once: the element is marked `data-elea-seen` when it
 * first enters the viewport, and reveal.css moves it from its waiting state to its place. The
 * waiting state applies only under `data-elea-revealing`, which this sets on `root`, so without
 * script, or without an observer, every element shows in place. Returns a function that stops it.
 */
export function eleaReveal(root: HTMLElement = document.documentElement, margin = "0px 0px -15% 0px"): () => void {
  const targets = root.querySelectorAll("[data-elea-reveal]");
  if (typeof IntersectionObserver !== "function") return () => {};
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      (entry.target as HTMLElement).dataset.eleaSeen = "";
      observer.unobserve(entry.target);
    }
  }, { rootMargin: margin });
  targets.forEach((target) => observer.observe(target));
  root.dataset.eleaRevealing = "";
  return () => {
    observer.disconnect();
    delete root.dataset.eleaRevealing;
  };
}
