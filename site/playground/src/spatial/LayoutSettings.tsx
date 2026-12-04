import { useSyncExternalStore } from "react";
import { Toggle } from "@alien6-studio/elea-ui";

declare global {
  var eleaSiteLayout: {
    subscribe(listener: () => void): () => void;
    set(option: "layout", value: "spatial" | "classic"): void;
    set(option: "width", value: "content" | "full"): void;
  };
}

export function LayoutSettings() {
  const settings = globalThis.eleaSiteLayout;
  const root = document.documentElement;
  const spatial = useSyncExternalStore(settings.subscribe, () => root.dataset.eleaLayout === "spatial");
  const full = useSyncExternalStore(settings.subscribe, () => root.dataset.eleaWidth === "full");
  return <fieldset className="elea-grid" style={{ border: 0, padding: 0, margin: 0, minInlineSize: 0 }} aria-label="Site layout preview">
    <Toggle label="Use spatial layout" checked={spatial} onCheckedChange={on => settings.set("layout", on ? "spatial" : "classic")} />
    <Toggle label="Full-width frames" checked={full} onCheckedChange={on => settings.set("width", on ? "full" : "content")} />
  </fieldset>;
}
