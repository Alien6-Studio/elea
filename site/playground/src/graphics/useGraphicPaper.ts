import { useEffect, useState } from "react";
import { resolveGraphicInks, type GraphicInks } from "@alien6-studio/elea-graphics";

type Appearance = "light" | "dark";

// The studio downloads concrete sRGB inks so a saved drawing also works outside the site.
export function useGraphicPaper(construction: boolean, override?: Appearance) {
  const [paper, setPaper] = useState<{ appearance: Appearance; inks: GraphicInks }>();
  useEffect(() => {
    const root = document.documentElement;
    const media = globalThis.matchMedia("(prefers-color-scheme: dark)");
    const read = () => {
      const mode = root.dataset.theme ?? (media.matches ? "dark" : "light");
      const appearance = override ?? (mode === "dark" ? "dark" : "light");
      const style = getComputedStyle(root);
      const inks = resolveGraphicInks(appearance === "dark", (role, fallback) => {
        const value = style.getPropertyValue(`--elea-brand-${appearance}-color-${role}`).trim();
        if (/^#[0-9a-f]{6}$/i.test(value)) return value;
        const shared = style.getPropertyValue(`--elea-color-${role}`).trim();
        return /^#[0-9a-f]{6}$/i.test(shared) ? shared : fallback;
      }, construction);
      setPaper({ appearance, inks });
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme", "data-elea-theme", "class", "style"] });
    media.addEventListener("change", read);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", read);
    };
  }, [construction, override]);
  return paper;
}
