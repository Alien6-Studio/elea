"use client";


import type { ReactElement, ReactNode } from "react";
import type { ButtonLinkRenderProps } from "./Button.js";
import { cx } from "./cx.js";
import { useLabels } from "./LabelsProvider.js";
import { useLinkRender } from "./LinkProvider.js";

export interface PaginationLabels {
  /** Accessible name of the navigation, e.g. "Pagination". */
  navigation: string;
  previous: string;
  next: string;
  /** Accessible name of the previous button when it needs more than its text, e.g. "Go to the previous page". */
  previousName?: string | undefined;
  /** Accessible name of the next button when it needs more than its text. */
  nextName?: string | undefined;
  /** Name of a page button, with `{page}`, e.g. "Page {page}". */
  page: string;
  /** Visible summary, with `{from}`, `{to}` and `{total}`; omitted when `totalItems` is unknown. */
  summary?: string | undefined;
}

interface PaginationBaseProps {
  page: number;
  pageCount: number;
  /** Defaults to the `LabelsProvider` set. */
  labels?: PaginationLabels | undefined;
  /** Number of page buttons shown around the current one; defaults to 5. */
  window?: number | undefined;
  totalItems?: number | undefined;
  pageSize?: number | undefined;
  /**
   * Shows `labels.previous` and `labels.next` as text beside their arrow. The navigation then measures itself, so
   * that the text gives way to the arrows alone where it is narrow: give it a container whose width it can take.
   */
  showLabels?: boolean | undefined;
  className?: string | undefined;
}

export type PaginationProps = PaginationBaseProps & ({
  onPageChange: (page: number) => void;
  href?: undefined;
  render?: undefined;
} | {
  /** The address of a page. The pages are then links, which work without a script; the current one included. */
  href: (page: number) => string;
  /** Hears of a followed link, for a router or a measurement; the link still navigates. */
  onPageChange?: ((page: number) => void) | undefined;
  /** Renders a router link. A step with no page to go to stays a native anchor without a destination, as a disabled Button link does. */
  render?: ((props: ButtonLinkRenderProps) => ReactElement) | undefined;
});

/** The pages to show: first and last always, a window around the current page, gaps as null. */
export function paginationRange(page: number, pageCount: number, window = 5): Array<number | null> {
  if (pageCount <= window + 2) return Array.from({ length: pageCount }, (_, index) => index + 1);
  const half = Math.floor(window / 2);
  let start = Math.max(2, page - half);
  let end = Math.min(pageCount - 1, start + window - 1);
  start = Math.max(2, end - window + 1);
  const pages: Array<number | null> = [1];
  if (start > 2) pages.push(null);
  for (let index = start; index <= end; index += 1) pages.push(index);
  if (end < pageCount - 1) pages.push(null);
  pages.push(pageCount);
  return pages;
}

const fill = (template: string, values: Record<string, number>) => template.replaceAll(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));

/** Page navigation with previous and next, as arrows or with their labels, numbered pages and an optional summary. */
export function Pagination({ page, pageCount, onPageChange, href, render: given, labels: own, window = 5, totalItems, pageSize, showLabels = false, className }: Readonly<PaginationProps>) {
  const render = useLinkRender(given);
  const labels = useLabels("pagination", own);
  if (pageCount <= 1 && totalItems === undefined) return null;
  const pages = paginationRange(page, pageCount, window);
  const from = totalItems !== undefined && pageSize ? Math.min(totalItems, (page - 1) * pageSize + 1) : 0;
  const to = totalItems !== undefined && pageSize ? Math.min(totalItems, page * pageSize) : 0;
  const arrow = (glyph: string) => <span className="elea-pagination__arrow" aria-hidden="true">{glyph}</span>;
  const label = (text: string) => <span className="elea-pagination__label">{text}</span>;
  const step = cx("elea-pagination__button", showLabels && "elea-pagination__button--step");
  /** A page as a button, or as a link where the pages have addresses. */
  const control = (target: number, name: string, className: string, children: ReactNode, current = false) => {
    const disabled = target < 1 || target > pageCount;
    const shared = { className, "aria-label": name, "aria-current": current ? "page" as const : undefined, onClick: () => onPageChange?.(target) };
    if (!href) return <button type="button" {...shared} disabled={disabled}>{children}</button>;
    const inert = { className, "aria-label": name, role: "link", "aria-disabled": true };
    if (disabled) return <a {...inert}>{children}</a>;
    const link = { ...shared, href: href(target) };
    return render ? render({ ...link, children }) : <a {...link}>{children}</a>;
  };
  return (
    <nav className={cx("elea-pagination", showLabels && "elea-pagination--labels", className)} aria-label={labels.navigation}>
      {labels.summary && totalItems !== undefined && <span className="elea-pagination__summary">{fill(labels.summary, { from, to, total: totalItems })}</span>}
      {pageCount > 1 && (
        <ul className="elea-pagination__list">
          <li>
            {control(page - 1, labels.previousName ?? labels.previous, step, showLabels ? <>{arrow("‹")}{label(labels.previous)}</> : "‹")}
          </li>
          {pages.map((candidate, index) =>
            candidate === null ? (
              <li key={index === 1 ? "gap-start" : "gap-end"} className="elea-pagination__gap" aria-hidden="true">…</li>
            ) : (
              <li key={candidate}>
                {control(candidate, fill(labels.page, { page: candidate }), cx("elea-pagination__button", candidate === page && "elea-pagination__button--current"), candidate, candidate === page)}
              </li>
            ),
          )}
          <li>
            {control(page + 1, labels.nextName ?? labels.next, step, showLabels ? <>{label(labels.next)}{arrow("›")}</> : "›")}
          </li>
        </ul>
      )}
    </nav>
  );
}
