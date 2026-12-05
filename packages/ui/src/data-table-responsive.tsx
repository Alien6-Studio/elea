import { useLayoutEffect, useRef, useState } from "react";
import type { DataTableColumn } from "./DataTable.js";

export interface DataTableResponsive {
  /** Container width in CSS pixels below which each row becomes a card. */
  cardsBelow: number;
  /** Reading space per visible data column before ranked columns fold. Defaults to 160 CSS pixels. */
  columnMinWidth?: number | undefined;
}

export function useContainerWidth(enabled: boolean) {
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>();
  useLayoutEffect(() => {
    const node = container.current;
    const Observer = node?.ownerDocument.defaultView?.ResizeObserver;
    if (!enabled || !node || !Observer) return;
    const observer = new Observer(([entry]) => setWidth(entry?.contentRect.width));
    observer.observe(node);
    return () => { observer.disconnect(); setWidth(undefined); };
  }, [enabled]);
  return { container, width };
}

export function responsiveColumns<Row>(columns: readonly DataTableColumn<Row>[], settings: DataTableResponsive | undefined,
  width: number | undefined, selectable: boolean, detail: boolean) {
  const none: readonly DataTableColumn<Row>[] = [];
  if (!settings || width === undefined || width <= 0) return { cards: false, main: columns, folded: none };
  if (width < settings.cardsBelow) return { cards: true, main: columns, folded: none };
  const perColumn = Math.max(1, settings.columnMinWidth ?? 160);
  const space = width - (Number(selectable) + Number(detail)) * 40;
  if (columns.length * perColumn <= space) return { cards: false, main: columns, folded: none };
  const room = Math.max(1, Math.floor((space - (detail ? 0 : 40)) / perColumn));
  const name = columns.find(column => column.rowHeader) ?? columns[0];
  const ranked = columns.filter(column => column !== name && (column.priority ?? 0) > 0)
    .sort((a, b) => b.priority! - a.priority!);
  const fold = new Set(ranked.slice(0, columns.length - room));
  return { cards: false, main: columns.filter(column => !fold.has(column)), folded: columns.filter(column => fold.has(column)) };
}

export function cellValue<Row>(column: DataTableColumn<Row>, row: Row) {
  return column.cell ? column.cell(row) : String(column.value(row) ?? "");
}

/** Keep custom cells (including actions) and their original column order in cards and details. */
export function RowValues<Row>({ columns, row }: Readonly<{ columns: readonly DataTableColumn<Row>[]; row: Row }>) {
  return <dl className="elea-data-table__values">{columns.map(column => (
    <div key={column.id}><dt>{column.header}</dt><dd data-numeric={column.numeric || undefined}>{cellValue(column, row)}</dd></div>
  ))}</dl>;
}
