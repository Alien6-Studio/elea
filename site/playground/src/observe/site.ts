import type { ObserveCatalogV1, ObserveCollectorV1, ObserveContextV1, ObserveEventKindV1, ObserveTargetV1 } from "@alien6-studio/observe";
import { createBrowserCollector, type BrowserBinding } from "@alien6-studio/observe/browser";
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

/** The controls of the site chrome and of an article that the site registers, named by function. */
export const zones: readonly Zone[] = [
  ...siteNavigation.map(item => ({
    slot: `menu-${item.id}`, label: `Menu · ${item.label}`, role: "link" as const,
    selector: `#site-navigation a[href="${item.href}"]`, kinds: used,
  })),
  { slot: "search", label: "Search", role: "combobox", selector: "#elea-site-query", kinds: ["focus.changed", "hover.qualified"] },
  { slot: "repository", label: "Repository", role: "link", selector: ".site-repo", kinds: used },
  { slot: "site-theme", label: "Site theme", role: "combobox", selector: "#site-profile", kinds: used },
  { slot: "appearance", label: "Light or dark", role: "button", selector: "[data-site-theme-toggle]", kinds: used },
  { slot: "contents", label: "On this page", role: "button", selector: "#docs-contents button", kinds: used },
  { slot: "code-copy", label: "Copy code", role: "button", selector: ".docs-code-copy button", kinds: used },
  { slot: "previous-guide", label: "Previous guide", role: "link", selector: ".docs-pager li:first-child a", kinds: used },
  { slot: "next-guide", label: "Next guide", role: "link", selector: ".docs-pager li:last-child a", kinds: used },
  { slot: "footer", label: "Footer reached", role: "region", selector: ".site-footer", kinds: ["exposure.qualified"] },
];

const target = ({ slot, role }: Zone): ObserveTargetV1 => ({
  surface: "site", component: role, slot, role, state: null, variant: null,
});

const presentation = (theme: string, appearance: "light" | "dark"): ObserveContextV1 => ({
  theme, appearance, density: "standard", experiment: null,
});

/** The theme and the appearance the page shows when an event occurs. */
export function context(): ObserveContextV1 {
  const { eleaTheme = "site", theme } = document.documentElement.dataset;
  return presentation(eleaTheme, theme === "dark" ? "dark" : "light");
}

export const catalog: ObserveCatalogV1 = {
  revision: "site-2",
  exposureRules: { [exposureKey]: exposureRule },
  hoverRules: { [hoverKey]: hoverRule },
  entries: featuredColourThemes.flatMap(profile => (["light", "dark"] as const).flatMap(appearance => zones.map(zone => ({
    target: target(zone), context: presentation(siteScope(profile), appearance), kinds: zone.kinds,
    ...(zone.kinds.includes("exposure.qualified") ? { exposureRules: [exposureKey] } : {}),
    ...(zone.kinds.includes("hover.qualified") ? { hoverRules: [hoverKey] } : {}),
  })))),
};

/** The registered zones this page displays now. */
function bindings(): BrowserBinding[] {
  return zones.flatMap(zone => [...document.querySelectorAll(zone.selector)].map(element => ({
    element, target: () => target(zone),
    activation: zone.kinds.includes("interaction.activated"),
    focus: zone.kinds.includes("focus.changed"),
    ...(zone.kinds.includes("exposure.qualified") ? { exposure: { key: exposureKey, rule: exposureRule } } : {}),
    ...(zone.kinds.includes("hover.qualified") ? { hover: { key: hoverKey, rule: hoverRule } } : {}),
  })));
}

/**
 * Collects from the registered zones of the page and follows them as the page changes: the menu,
 * the search and the tools of an article are rendered after the page loads, and may be rendered again.
 */
export function collector(): ObserveCollectorV1 {
  return {
    attach(kinds, record) {
      let bound: readonly Element[] = [];
      let stop: (() => void) | undefined;
      const bind = () => {
        const next = bindings();
        if (next.length === bound.length && next.every((binding, index) => binding.element === bound[index])) return;
        stop?.();
        bound = next.map(binding => binding.element);
        stop = createBrowserCollector(next, context).attach(kinds, record);
      };
      bind();
      const watcher = new MutationObserver(bind);
      watcher.observe(document.body, { childList: true, subtree: true });
      return () => {
        watcher.disconnect();
        stop?.();
      };
    },
  };
}
