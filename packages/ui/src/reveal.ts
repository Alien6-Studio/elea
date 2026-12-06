/**
 * Plays each `[data-elea-reveal]` entrance once: the element is marked `data-elea-seen` when it
 * first enters the viewport, and reveal.css moves it from its waiting state to its place. The
 * waiting state applies only under `data-elea-revealing`, which this sets on `root`, so without
 * script, or without an observer, every element shows in place. Returns a function that stops it.
 */
export function eleaReveal(root: Element = document.documentElement, margin = "0px 0px -15% 0px"): () => void {
  const targets = root.querySelectorAll("[data-elea-reveal]");
  if (typeof IntersectionObserver !== "function") return () => {};
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.setAttribute("data-elea-seen", "");
      observer.unobserve(entry.target);
    }
  }, { rootMargin: margin });
  targets.forEach((target) => observer.observe(target));
  root.setAttribute("data-elea-revealing", "");
  return () => {
    observer.disconnect();
    root.removeAttribute("data-elea-revealing");
  };
}
