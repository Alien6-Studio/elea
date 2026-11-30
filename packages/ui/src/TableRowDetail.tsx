"use client";

import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type HTMLAttributes, type ReactNode } from "react";

interface Detail {
  expanded: boolean;
  id: string;
}

const RowDetail = createContext<Detail | null>(null);

export interface ExpandableRowProps extends Omit<HTMLAttributes<HTMLTableRowElement>, "className"> {
  selected?: boolean | undefined;
  expanded?: boolean | undefined;
  detail?: ReactNode;
  className?: string | undefined;
}

/** A row with a detail region under it; `TableRow` draws this one once it is given `expanded` or `detail`. */
export function ExpandableRow({ selected, expanded = false, detail, children, ...rest }: Readonly<ExpandableRowProps>) {
  const id = useId();
  const row = useRef<HTMLTableRowElement>(null);
  const wasExpanded = useRef(expanded);
  const [span, setSpan] = useState(1);
  const detailState = useMemo(() => ({ expanded, id }), [expanded, id]);

  useEffect(() => {
    if (expanded && row.current) setSpan(Array.from(row.current.cells).reduce((sum, cell) => sum + cell.colSpan, 0));
  });

  // Removing the detail drops the focus it held; the control that opened it takes it back.
  useEffect(() => {
    if (wasExpanded.current && !expanded) {
      const active = document.activeElement;
      if (!active || active === document.body) row.current?.querySelector<HTMLElement>("[data-elea-row-toggle]")?.focus();
    }
    wasExpanded.current = expanded;
  }, [expanded]);

  return (
    <RowDetail.Provider value={detailState}>
      <tr {...rest} ref={row} data-selected={selected || undefined} data-expanded={expanded || undefined}>{children}</tr>
      {expanded && <tr id={id} className="elea-table__detail"><td colSpan={span}>{detail}</td></tr>}
    </RowDetail.Provider>
  );
}

export interface TableRowToggleProps extends Omit<HTMLAttributes<HTMLButtonElement>, "className" | "children" | "onClick"> {
  /** Names the control, such as "Details of Acme". */
  label: string;
  onToggle: () => void;
}

/** The button that opens and closes the detail of its row; put it in a cell of a `TableRow` given `expanded`. */
export function TableRowToggle({ label, onToggle, ...rest }: Readonly<TableRowToggleProps>) {
  const detail = useContext(RowDetail);
  if (!detail) throw new Error("TableRowToggle belongs in a TableRow given `expanded` or `detail`.");
  return (
    <button {...rest} type="button" className="elea-table__toggle" aria-label={label} aria-expanded={detail.expanded} aria-controls={detail.id} data-elea-row-toggle="" onClick={onToggle}>
      <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
    </button>
  );
}
