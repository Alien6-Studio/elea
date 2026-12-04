"use client";

import { Fragment, useId, useState, type ReactElement, type ReactNode } from "react";
import type { ButtonLinkRenderProps } from "./Button.js";
import { cx } from "./cx.js";
import { useLabels } from "./LabelsProvider.js";
import { useLinkRender } from "./LinkProvider.js";

export interface BreadcrumbItem {
  id: string;
  label: ReactNode;
  href?: string | undefined;
  /** Decorative icon before the label. */
  icon?: ReactNode;
  /** Visually hide the label when an icon is supplied. */
  iconOnly?: boolean | undefined;
}

export interface BreadcrumbProps {
  items: readonly BreadcrumbItem[];
  /** Accessible names. Each overrides its LabelsProvider translation. */
  label?: string | undefined;
  overflowLabel?: string | undefined;
  /** Visible entries including the disclosure. Defaults to five, with a minimum of three. */
  maxItems?: number | undefined;
  /** At 32rem or less, fold every entry before the parent. */
  collapse?: "auto" | undefined;
  /** Maximum visual lines of the current label at 32rem or less. */
  currentLines?: number | undefined;
  separator?: ReactNode;
  render?: ((props: ButtonLinkRenderProps) => ReactElement) | undefined;
  className?: string | undefined;
}

function Trail({
  items, label, overflowLabel, maxItems = 5, collapse, currentLines, separator = "/", render: given, className,
}: Readonly<BreadcrumbProps>) {
  const render = useLinkRender(given);
  const names = useLabels("breadcrumb", {});
  const navigationName = label ?? names.label;
  const disclosureName = overflowLabel ?? names.overflowLabel;
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  if (navigationName === undefined || disclosureName === undefined) {
    throw new Error("Breadcrumb needs label and overflowLabel as props or from LabelsProvider.");
  }
  const limit = Math.max(3, Math.floor(maxItems));
  const hiddenCount = items.length > limit ? items.length - limit + 1 : 0;
  const auto = collapse === "auto";
  const lines = currentLines !== undefined && Number.isFinite(currentLines) && currentLines >= 1
    ? Math.floor(currentLines) : undefined;
  const divider = <span aria-hidden="true" className="elea-breadcrumb__separator">{separator}</span>;

  function disclosure(hideAt?: "wide" | "narrow") {
    return <li data-hide-at={hideAt}>
      <button type="button" className="elea-breadcrumb__overflow" aria-label={disclosureName}
        aria-expanded={expanded} aria-controls={listId} onClick={() => setExpanded(open => !open)}>…</button>
      {divider}
    </li>;
  }

  function itemContent(item: BreadcrumbItem, last: boolean) {
    const hasIcon = item.icon != null && typeof item.icon !== "boolean";
    const iconOnly = hasIcon && item.iconOnly;
    const clamp = last && lines !== undefined && !iconOnly;
    const entry = cx("elea-breadcrumb__entry", hasIcon && "elea-breadcrumb__entry--icon");
    const children = hasIcon || clamp ? <>
      {hasIcon && <span className="elea-breadcrumb__icon" aria-hidden="true">{item.icon}</span>}
      <span className={cx(iconOnly && "elea-breadcrumb__name", clamp && "elea-breadcrumb__clamp")}
        style={clamp ? { WebkitLineClamp: lines } : undefined}>{item.label}</span>
    </> : item.label;
    if (last || item.href === undefined) {
      return <span className={entry} aria-current={last ? "page" : undefined}>{children}</span>;
    }
    const link = { href: item.href, className: cx(entry, "elea-breadcrumb__link"), children };
    return render ? render(link) : <a href={link.href} className={link.className}>{children}</a>;
  }

  const responsive = auto || lines !== undefined;
  return <nav aria-label={navigationName} className={cx("elea-breadcrumb", responsive && "elea-breadcrumb--responsive", className)}>
    <ol className="elea-breadcrumb__list" id={listId}>
      {auto && items.length > 2 && disclosure("wide")}
      {items.map((item, index) => {
        const last = index === items.length - 1;
        const foldWide = !expanded && index > 0 && index <= hiddenCount;
        const foldNarrow = !expanded && index < items.length - 2;
        // CSS handles entries whose visibility changes with the container width.
        const hideAt = foldWide ? "wide" : "narrow";
        return <Fragment key={item.id}>
          <li hidden={foldWide && (!auto || foldNarrow)}
            data-hide-at={auto && foldWide !== foldNarrow ? hideAt : undefined}>
            {itemContent(item, last)}
            {!last && divider}
          </li>
          {index === 0 && hiddenCount > 0 && disclosure(auto ? "narrow" : undefined)}
        </Fragment>;
      })}
    </ol>
  </nav>;
}

/** A hierarchical trail. The last entry names the current page. */
export function Breadcrumb(props: Readonly<BreadcrumbProps>) {
  if (props.items.length === 0) return null;
  return <Trail key={props.items.at(-1)?.id} {...props} />;
}
