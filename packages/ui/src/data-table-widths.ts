import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";

type Width = CSSProperties["width"];
const controlWidth = "2.5rem";

function cssLength(width: Width) {
  return typeof width === "number" ? `${width}px` : width;
}

/** Table layout handles native column widths. CSS Grid resolves fractional shares and calculated lengths. */
export function columnLayout(columns: readonly { width?: Width }[], controls: number) {
  if (!columns.some(column => column.width !== undefined)) return undefined;
  const widths = [...new Array<string>(controls).fill(controlWidth), ...columns.map(column => cssLength(column.width) ?? "auto")];
  const flexible = (width: string) => width === "auto" || width.endsWith("fr");
  const minimum = widths.map(width => flexible(width) || width.includes("%") ? "8rem" : width);
  const measure = widths.some(width => width.endsWith("fr") || width.includes("("));
  return {
    minWidth: `calc(${minimum.join(" + ")})`,
    widths: widths.map(width => width.endsWith("fr") ? "auto" : width),
    tracks: measure ? widths.map(width => width === "auto" ? "1fr" : width).join(" ") : undefined,
  };
}

/** A zero-height grid resolves sizes in the host's CSS context, including percentages inside custom properties. */
export function useTrackWidths(tracks: string | undefined, minWidth: CSSProperties["minWidth"]) {
  const grid = useRef<HTMLDivElement>(null);
  const [widths, setWidths] = useState<number[]>();
  useLayoutEffect(() => {
    const node = grid.current;
    if (!node || !tracks) return;
    const items = Array.from(node.children);
    const measure = () => {
      const next = items.map(item => item.getBoundingClientRect().width);
      if (next.some(width => width > 0)) setWidths(next);
    };
    measure();
    const Observer = node.ownerDocument.defaultView?.ResizeObserver;
    const observer = Observer && new Observer(measure);
    items.forEach(item => observer?.observe(item));
    return () => { observer?.disconnect(); setWidths(undefined); };
  }, [tracks, minWidth]);
  return { grid, widths };
}

/** Hold auto-sized columns from opening a heading checklist through its dismissal, including asynchronous row updates. */
export function useFilterWidths(enabled: boolean, structure: string) {
  const table = useRef<HTMLTableElement>(null);
  const [locked, setLocked] = useState<{ width: number; columns: number[] }>();
  useLayoutEffect(() => {
    const element = table.current;
    const head = element?.tHead;
    const Observer = element?.ownerDocument.defaultView?.MutationObserver;
    if (!enabled || !head || !Observer) return;
    let pinned = false;
    const sync = () => {
      const open = Boolean(head.querySelector('.elea-table-column-filter [aria-expanded="true"]'));
      if (open === pinned) return;
      pinned = open;
      const row = head.rows[0];
      setLocked(open && row ? {
        width: element.getBoundingClientRect().width,
        columns: Array.from(row.cells, cell => cell.getBoundingClientRect().width),
      } : undefined);
    };
    sync();
    const observer = new Observer(sync);
    observer.observe(head, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-expanded"] });
    return () => { observer.disconnect(); setLocked(undefined); };
  }, [enabled, structure]);
  return { table, locked };
}
