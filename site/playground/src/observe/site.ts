import type { ObserveCatalogV1, ObserveCollectorV1, ObserveContextV1, ObserveEventKindV1, ObserveTargetV1 } from "@alien6-studio/observe";
import { createBrowserCollector, type BrowserBinding } from "@alien6-studio/observe/browser";
import { eleaObserveContext } from "@alien6-studio/elea-ui/observe";
import { siteNavigation } from "../links.js";
import { featuredColourThemes } from "../pages/brandTheme.js";
import { siteScope } from "../siteProfile.js";
import { exposureKey, exposureRule, signals } from "./model.js";

export const purpose = "site-usage";

interface Zone {
  slot: string;
  label: string;
  role: ObserveTargetV1["role"];
  /** Every element the selector matches on the page reports as this zone. */
  selector: string;
  kinds: readonly ObserveEventKindV1[];
}

/** The pointer rested over a zone: the zone is named, the position of the pointer is not. */
const hoverKey = "pointer-rest-400ms";
const hoverRule = { minimumHoverMs: 400 };

export const kinds = [...signals, { kind: "hover.qualified", label: "Hover" }] as const satisfies readonly { kind: ObserveEventKindV1; label: string }[];

const used = ["interaction.activated", "focus.changed", "hover.qualified"] as const;
const field = ["focus.changed", "hover.qualified"] as const;
const rest = ["hover.qualified"] as const;

/** A menu link keeps its zone when the playground adds the displayed theme to its address. */
const menuLink = (href: string) => `#site-navigation a[href="${href}"], #site-navigation a[href^="${href}?"]`;

/**
 * Everything a visitor can use or read on the site, named by function. An element reports as the
 * first zone that matches it: the named controls of the chrome first, then any control by its kind.
 */
export const zones: readonly Zone[] = [
  { slot: "skip-link", label: "Skip to content", role: "link", selector: ".site__skip", kinds: used },
  { slot: "wordmark", label: "Elea wordmark", role: "link", selector: ".site__wordmark", kinds: used },
  { slot: "menu-button", label: "Menu button", role: "button", selector: ".site__masthead-links .elea-navbar__toggle", kinds: used },
  ...siteNavigation.map(item => ({
    slot: `menu-${item.id}`, label: `Menu · ${item.label}`, role: "link" as const, selector: menuLink(item.href), kinds: used,
  })),
  { slot: "menu-link", label: "Menu · other link", role: "link", selector: "#site-navigation a", kinds: used },
  { slot: "search", label: "Search", role: "combobox", selector: "#elea-site-query", kinds: field },
  { slot: "search-result", label: "Search result", role: "option", selector: "#site-search [role=option]", kinds: used },
  { slot: "repository", label: "Repository", role: "link", selector: ".site-repo", kinds: used },
  { slot: "site-theme", label: "Site theme", role: "combobox", selector: "#site-profile", kinds: used },
  { slot: "appearance", label: "Light or dark", role: "button", selector: "[data-site-theme-toggle]", kinds: used },
  { slot: "section-menu", label: "Section menu", role: "link", selector: ".docs-guidebar__links a", kinds: used },
  { slot: "breadcrumb", label: "Breadcrumb", role: "link", selector: ".docs-trail a", kinds: used },
  { slot: "contents", label: "On this page", role: "button", selector: "#docs-contents button", kinds: used },
  { slot: "contents-link", label: "On this page · link", role: "link", selector: ".docs-toc a", kinds: used },
  { slot: "code-copy", label: "Copy code", role: "button", selector: ".docs-code-copy button", kinds: used },
  { slot: "previous-guide", label: "Previous guide", role: "link", selector: ".docs-pager li:first-child a", kinds: used },
  { slot: "next-guide", label: "Next guide", role: "link", selector: ".docs-pager li:last-child a", kinds: used },
  { slot: "guide-number", label: "Guide number", role: "link", selector: ".docs-pager a", kinds: used },
  { slot: "footer-link", label: "Footer link", role: "link", selector: ".site-footer a", kinds: used },
  { slot: "footer", label: "Footer reached", role: "region", selector: ".site-footer", kinds: ["exposure.qualified"] },
  { slot: "page-tab", label: "Page · tab", role: "tab", selector: "[role=tab]", kinds: used },
  { slot: "page-switch", label: "Page · switch", role: "switch", selector: "[role=switch]", kinds: used },
  { slot: "page-option", label: "Page · option of a list", role: "option", selector: "[role=option]", kinds: used },
  { slot: "page-select", label: "Page · list of choices", role: "combobox", selector: "[role=combobox], select", kinds: used },
  { slot: "page-checkbox", label: "Page · checkbox", role: "checkbox", selector: "input[type=checkbox]", kinds: used },
  { slot: "page-radio", label: "Page · radio", role: "radio", selector: "input[type=radio]", kinds: used },
  // What a visitor types is never read: a field reports that it was reached, nothing more
  { slot: "page-field", label: "Page · field", role: "textbox", selector: "input, textarea, [role=textbox]", kinds: field },
  { slot: "page-link", label: "Page · link", role: "link", selector: "a[href]", kinds: used },
  { slot: "page-button", label: "Page · button", role: "button", selector: "button, summary, td[role=gridcell][tabindex]", kinds: used },
  { slot: "page-table", label: "Page · table", role: "region", selector: "table", kinds: rest },
  { slot: "page-figure", label: "Page · figure", role: "region", selector: "figure, svg[role=img]", kinds: rest },
  { slot: "page-code", label: "Page · code sample", role: "region", selector: "pre", kinds: rest },
];

/** The panel that shows the records is not part of what it observes. */
const unobserved = "#site-observe, .site-observe";

const target = ({ slot, role }: Zone): ObserveTargetV1 => ({
  surface: "site", component: role, slot, role, state: null, variant: null,
});

const presentation = (theme: string, appearance: "light" | "dark"): ObserveContextV1 => ({
  theme, appearance, density: "standard", experiment: null,
});

/** The theme and the appearance the page shows when an event occurs, from the page where the element sets none. */
export function context(element: Element): ObserveContextV1 {
  const { eleaTheme = "site", theme } = document.documentElement.dataset;
  const local = eleaObserveContext(element);
  return {
    ...presentation(local.theme ?? eleaTheme, local.appearance ?? (theme === "dark" ? "dark" : "light")),
    density: local.density ?? "standard",
  };
}

export const catalog: ObserveCatalogV1 = {
  revision: "site-3",
  exposureRules: { [exposureKey]: exposureRule },
  hoverRules: { [hoverKey]: hoverRule },
  entries: featuredColourThemes.flatMap(profile => (["light", "dark"] as const).flatMap(appearance => zones.map(zone => ({
    target: target(zone), context: presentation(siteScope(profile), appearance), kinds: zone.kinds,
    ...(zone.kinds.includes("exposure.qualified") ? { exposureRules: [exposureKey] } : {}),
    ...(zone.kinds.includes("hover.qualified") ? { hoverRules: [hoverKey] } : {}),
  })))),
};

/** The registered zones this page displays now, with or without a rule of exposure. */
function bindings(exposed: boolean): BrowserBinding[] {
  const taken = new Set<Element>();
  return zones.flatMap(zone => [...document.querySelectorAll(zone.selector)].flatMap(element => {
    if (taken.has(element) || element.closest(unobserved)) return [];
    taken.add(element);
    if (zone.kinds.includes("exposure.qualified") !== exposed) return [];
    return [{
      element, target: () => target(zone),
      activation: zone.kinds.includes("interaction.activated"),
      focus: zone.kinds.includes("focus.changed"),
      ...(exposed ? { exposure: { key: exposureKey, rule: exposureRule } } : {}),
      ...(zone.kinds.includes("hover.qualified") ? { hover: { key: hoverKey, rule: hoverRule } } : {}),
    }];
  }));
}

/**
 * Collects from the registered zones of the page and follows them as the page changes: the menu,
 * the search and the tools of an article are rendered after the page loads, and a page of the
 * playground replaces its controls as it is used. The zones that qualify an exposure are followed
 * apart, so a control that appears elsewhere does not report them a second time.
 */
export function collector(): ObserveCollectorV1 {
  return {
    attach(kinds, record) {
      const groups = [true, false].map(exposed => ({ exposed, bound: [] as readonly Element[], stop: undefined as (() => void) | undefined }));
      const bind = () => {
        for (const group of groups) {
          const next = bindings(group.exposed);
          if (next.length === group.bound.length && next.every((binding, index) => binding.element === group.bound[index])) continue;
          group.stop?.();
          group.bound = next.map(binding => binding.element);
          group.stop = createBrowserCollector(next, context).attach(kinds, record);
        }
      };
      bind();
      const watcher = new MutationObserver(bind);
      watcher.observe(document.body, { childList: true, subtree: true });
      return () => {
        watcher.disconnect();
        for (const group of groups) group.stop?.();
      };
    },
  };
}
