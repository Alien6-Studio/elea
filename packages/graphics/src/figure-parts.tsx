"use client";
import { useState, useEffect, useRef, useId, useImperativeHandle, type ForwardedRef, useSyncExternalStore } from "react";
import { scopeOf, type UiLabels } from "@alien6-studio/elea-ui/context";
import type { Scene } from "./scene.js";
export type GraphicLabels = NonNullable<UiLabels["graphics"]>;
// Native disclosures expose every value in server publications. Once hydrated, use the smaller paged table.
const subscribe = () => () => {};
const client = () => true;
const server = () => false;
export function Values({ scene, labels }: Readonly<{ scene: Scene; labels: GraphicLabels }>) {
  const interactive = useSyncExternalStore(subscribe, client, server);
  const [offset, setOffset] = useState(0);
  const size = 50,
    start = Math.min(offset, Math.max(0, Math.floor((scene.rows.length - 1) / size) * size));
  const used = new Map<string, number>();
  const columnKeys = scene.columns.map((label) => {
    const occurrence = used.get(label) ?? 0;
    used.set(label, occurrence + 1);
    return JSON.stringify([label, occurrence]);
  });
  return (
    <details className="elea-graphic-values">
      <summary>
        {labels.values} ({scene.rows.length})
      </summary>
      <div style={{ overflowX: "auto" }}>
        <table>
          <caption>{scene.title}</caption>
          <thead>
            <tr>
              {scene.columns.map((c, i) => (
                <th key={columnKeys[i]} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {scene.rows.slice(start, start + size).map((row, i) => (
              <tr key={start + i}>
                {row.map((v, j) => (
                  <td key={columnKeys[j]}>{v ?? labels.missing}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!interactive && scene.rows.length > size && (
        <details>
          <summary>
            {labels.remaining} ({scene.rows.length - size})
          </summary>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {[scene.columns, ...scene.rows.slice(size)]
              .map((row) => row.map((v) => v ?? labels.missing).join("  ·  "))
              .join("\n")}
          </pre>
        </details>
      )}
      {interactive && scene.rows.length > size && (
        <nav aria-label={labels.rows}>
          <button type="button" disabled={!start} onClick={() => setOffset(start - size)}>
            {labels.previous}
          </button>
          <output>
            {" "}
            {start + 1}–{Math.min(start + size, scene.rows.length)} {labels.of} {scene.rows.length}{" "}
          </output>
          <button
            type="button"
            disabled={start + size >= scene.rows.length}
            onClick={() => setOffset(start + size)}
          >
            {labels.next}
          </button>
        </nav>
      )}
    </details>
  );
}
export function useFigureFrame(responsive: boolean, forwardedRef: ForwardedRef<HTMLElement>) {
  const id = "g" + useId().replaceAll(/[^a-zA-Z0-9_-]/g, "_");
  const ref = useRef<HTMLElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current!, []);
  const [width, setWidth] = useState<number>();
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const media = globalThis.matchMedia?.("(prefers-color-scheme: dark)");
    const appearance = () => {
      const host = node.closest<HTMLElement>("[data-theme],[data-elea-mode],[data-color-scheme]");
      const mode =
        scopeOf(node)["data-elea-appearance"] ??
        host?.dataset.theme ??
        host?.dataset.eleaMode ??
        host?.dataset.colorScheme;
      setDark(mode === "dark" || (mode !== "light" && Boolean(media?.matches)));
    };
    appearance();
    media?.addEventListener("change", appearance);
    const observer = new node.ownerDocument.defaultView!.MutationObserver(appearance);
    for (let host: HTMLElement | null = node; host; host = host.parentElement)
      observer.observe(host, {
        attributes: true,
        attributeFilter: ["data-elea-appearance", "data-theme", "data-elea-mode", "data-color-scheme"],
      });
    const resize =
      responsive && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver((entries) => {
            const w = Math.round(entries[0]!.contentRect.width);
            if (w > 0) setWidth(Math.max(280, Math.min(4096, w)));
          })
        : null;
    resize?.observe(node);
    return () => {
      resize?.disconnect();
      observer.disconnect();
      media?.removeEventListener("change", appearance);
    };
  }, [responsive]);
  return { id, ref, width, dark };
}
