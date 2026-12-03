import { expect, test, type Page } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import { compileSpatial, type SpatialModel } from "@alien6-studio/elea-ui/spatial";
import { families } from "../src/architecture/briefs.js";
import { tokens } from "@alien6-studio/elea-tokens";
import declaration from "../../docs/examples/spatial-proof.json" with { type: "json" };

const proof = compileSpatial(declaration, tokens).model;
const guide = "/spatial-engine/";

test("spatial scope converts existing spans and ordinary grids relative to the local width", async ({ page }) => {
  const sheets = await Promise.all(["layout", "layout-bare"].map(name =>
    readFile(new URL(import.meta.resolve(`@alien6-studio/elea-ui/css/${name}.css`)), "utf8")));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.setContent(`<style>${sheets.join("\n")}
    :root {--elea-layout-gutter:16px;--elea-layout-margin:20px;--elea-spatial-min:12rem}
    body {margin:0} </style><main data-elea-layout="spatial" data-elea-width="full">
    <div id="frame" class="elea-frame"><div id="ruled" class="grid">
      <input class="col-md-2" aria-label="Draft"><div id="copy" class="elea-start-md-3">Text</div>
    </div></div>
    <section id="section" data-elea-width="content"><div class="frame"><div class="elea-grid" id="flow"><b>A</b><b>B</b><b>C</b></div></div></section>
  </main>`);
  const root = page.locator("main"), ruled = page.locator("#ruled"), flow = page.locator("#flow");
  const columns = (grid: typeof ruled) => grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  const size = (grid: typeof ruled, width: number) => grid.evaluate((el, w) => { el.style.width = w + "px"; }, width);
  const field = page.getByRole("textbox", { name: "Draft" });
  await field.fill("Unfinished note");
  for (const [width, count] of [[320,4],[767,4],[768,8],[769,8],[1151,8],[1152,12],[1153,12]] as const) {
    await size(ruled, width);
    expect(await columns(ruled)).toBe(count);
    const input = (await field.boundingBox())!, copy = (await page.locator("#copy").boundingBox())!;
    expect(copy.y === input.y).toBe(count > 4);
    if (count > 4) expect(copy.x).toBeCloseTo(input.x + input.width + 16, 1);
    await expect(field).toBeFocused();
  }
  await size(ruled, 400);
  await size(flow, 400);
  expect(await columns(flow)).toBe(2);
  expect((await page.locator("#frame").boundingBox())!.width).toBe(1440);
  expect((await ruled.boundingBox())!.x).toBe(20);
  await page.locator("#frame").evaluate(el => el.style.setProperty("--elea-layout-margin", "0px"));
  expect((await ruled.boundingBox())!.x).toBe(0);
  await page.locator("#frame").evaluate(el => el.style.removeProperty("--elea-layout-margin"));
  expect((await page.locator("#section > .frame").boundingBox())!.width).toBe(1184);
  await page.locator("#section").evaluate(el => el.setAttribute("data-elea-layout","classic"));
  expect(await columns(flow)).toBe(12);
  await flow.evaluate(el => el.setAttribute("data-elea-layout","spatial"));
  expect(await columns(flow)).toBe(2);
  await ruled.evaluate(el => el.setAttribute("data-elea-layout","classic"));
  expect(await columns(ruled)).toBe(12);
  await ruled.evaluate(el => el.removeAttribute("data-elea-layout"));
  expect(await columns(ruled)).toBe(4);
  await root.evaluate(el => { el.setAttribute("data-elea-layout","classic"); el.setAttribute("data-elea-width","content"); });
  expect(await columns(ruled)).toBe(12);
  expect((await page.locator("#frame").boundingBox())!.width).toBe(1184);
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("Unfinished note");
});

test("the public namespaced sheet lays out server-rendered grids with scripts disabled", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  try {
    const css = await readFile(new URL(import.meta.resolve("@alien6-studio/elea-ui/css/layout.css")), "utf8");
    await page.setContent(`<style>${css}
      :root {--elea-layout-margin:20px; --elea-layout-gutter:1rem}
      body {margin:0} </style><main data-elea-layout="spatial" class="elea-frame" data-elea-width="full">
      <section class="elea-frame" data-elea-width="content" style="--elea-layout-width:40rem">
        <div class="elea-grid" id="pair"><div class="elea-col-md-4">Proof</div><div class="elea-col-md-4">Notes</div></div>
        <div class="elea-grid" id="tiles"><div>A</div><div>B</div><div>C</div></div>
      </section></main>`);
    const starts = (selector: string) => page.locator(selector).evaluateAll(cells => cells.map(el => el.getBoundingClientRect().x));
    expect((await page.locator("section").boundingBox())!.width).toBe(640);
    expect(new Set(await starts("#pair > div")).size).toBe(1);
    expect(new Set(await starts("#tiles > div")).size).toBe(2);
    await page.locator("section").evaluate(el => el.setAttribute("data-elea-width", "full"));
    expect(new Set(await starts("#pair > div")).size).toBe(2);
    expect(new Set(await starts("#tiles > div")).size).toBe(3);
  } finally { await page.close(); }
});

test("layout and frame width carry between the documentation and gallery in a preview tab", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/spatial-engine/");
  const widthSwitch = page.getByRole("switch", { name: "Full-width frames" });
  const spatialSwitch = page.getByRole("switch", { name: "Use spatial layout" });
  await expect(spatialSwitch).toBeChecked();
  await expect(widthSwitch).not.toBeChecked();
  await spatialSwitch.press("Space");
  await expect(page.locator("html")).toHaveAttribute("data-elea-layout", "classic");
  await expect(spatialSwitch).toBeFocused();
  await spatialSwitch.press("Space");
  await widthSwitch.press("Space");
  await expect(widthSwitch).toBeFocused();
  await expect(page.locator("html")).toHaveAttribute("data-elea-width", "full");
  expect((await page.locator("main").boundingBox())!.width).toBe(1440);
  expect((await page.locator(".site-footer .elea-footer__main").boundingBox())!.width).toBe(1440);
  await page.goto("/playground/#/ui");
  await expect(page.getByRole("heading", { name: "Components", exact: true })).toBeVisible();
  expect((await page.locator("main").boundingBox())!.width).toBe(1440);
  await page.screenshot({path: info.outputPath("catalog-spatial-full.png")});
  await page.goto("/playground/?layout=classic&width=content#/ui");
  await expect(page.locator("html")).toHaveAttribute("data-elea-layout", "classic");
  await page.goto("/spatial-engine/");
  expect((await page.locator("main").boundingBox())!.width).toBe(1184);
  await expect(page.locator("html")).toHaveAttribute("data-elea-layout", "classic");
  await page.goto("/spatial-engine/?layout=spatial");
  await page.setViewportSize({ width: 800, height: 900 });
  await expect(page.locator(".docs-rail")).toBeHidden();
  await page.screenshot({path: info.outputPath("guide-spatial-800.png")});
});

test("inferred flow, equal row counts and native auto-fit in 77 collection frames", async ({ page }) => {
  let frames = 0, incompleteNative = 0, taller = 0, mostExtraRows = 0;
  for (let count = 2; count <= 12; count++) {
    const regions = Array.from({ length: count }, (_, i) => "tile-" + i);
    const declaration = { version: 1, id: "tiles", unit: "px", gap: 16,
      regions: regions.map(id => ({ id, minInline: 128 })) };
    const compiled = compileSpatial(declaration);
    const divisors = Array.from({ length: count }, (_, i) => count - i).filter(k => count % k === 0);
    const complete = compileSpatial({ ...declaration, id: "complete", alternatives: divisors.map(tracks =>
      ({ id: "cols-" + tracks, tracks, spans: regions.map(() => 1) })) });
    const tiles = regions.map(id => `<div data-elea-region="${id}">${id}</div>`).join("");
    const sheet = (id: string) => `<div data-elea-spatial="${id}"><div data-elea-spatial-grid>${tiles}</div></div>`;
    await page.setContent(`<style>${compiled.css}${complete.css}
      .native {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,128px),1fr));gap:16px}
      [data-elea-region] {height:48px}</style>
      <main>${sheet("tiles")}${sheet("complete")}<div class="native">${tiles}</div></main>`);
    const readings = await page.evaluate(n => {
      function rows(grid: Element) {
        const sizes = new Map<number, number>();
        for (const cell of grid.children) {
          const top = cell.getBoundingClientRect().top;
          sizes.set(top, (sizes.get(top) ?? 0) + 1);
        }
        return [...sizes.values()];
      }
      return Array.from({ length: n }, (_, i) => {
        document.querySelector("main")!.style.width = (128 * (i + 1) + 16 * i) + "px";
        return { native: rows(document.querySelector(".native")!), inferred: rows(document.querySelector('[data-elea-spatial="tiles"] > div')!),
          complete: rows(document.querySelector('[data-elea-spatial="complete"] > div')!) };
      });
    }, count);
    for (const [i, { native, inferred, complete }] of readings.entries()) {
      frames++;
      expect(native[0]).toBe(i + 1);
      expect(inferred.length).toBe(native.length);
      expect(Math.max(...inferred) - Math.min(...inferred)).toBeLessThanOrEqual(1);
      expect(inferred.reduce((sum, size) => sum + size, 0)).toBe(count);
      expect(new Set(complete).size).toBe(1);
      expect(complete.reduce((sum, size) => sum + size, 0)).toBe(count);
      const legal = Array.from({ length: i + 1 }, (_, j) => j + 1).filter(k => count % k === 0);
      expect(complete[0]).toBe(legal.at(-1));
      if (native.at(-1) !== native[0]) incompleteNative++;
      const extra = complete.length - native.length;
      if (extra > 0) taller++;
      mostExtraRows = Math.max(mostExtraRows, extra);
    }
  }
  expect({ frames, incompleteNative, taller, mostExtraRows }).toEqual({ frames: 77, incompleteNative: 43, taller: 26, mostExtraRows: 9 });
});

test("the home page width floor contains the controls in each site font", async ({ page }) => {
  await page.goto("/#home-components");
  const grid = page.locator(".home-specimens");
  for (const font of ["elea", "instrument", "roboto"]) {
    const widest = await grid.evaluate(async (el, family) => {
      document.documentElement.dataset.siteFont = family;
      const controls = [...el.querySelectorAll<HTMLElement>(".home-specimen__demo > :first-child")];
      for (const control of controls) control.style.inlineSize = "max-content";
      await Promise.all(controls.map(control => document.fonts.load("16px " + getComputedStyle(control).fontFamily)));
      const width = Math.max(...controls.map(control => control.getBoundingClientRect().width));
      for (const control of controls) control.style.removeProperty("inline-size");
      return width;
    }, font);
    expect(widest + 2, font).toBeLessThanOrEqual(9 * 16);
  }
});

test("homepage specimens fit their local width at normal and enlarged type without JavaScript", async ({ browser, browserName, baseURL }, info) => {
  test.setTimeout(60_000);
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  try {
    await page.goto("/#home-components");
    const grid = page.locator(".home-specimens");
    const links = grid.getByRole("link");
    await expect(links).toHaveText(["Button", "Badge", "Tabs", "Toggle"]);
    await links.nth(1).focus();
    for (const root of [16, 24]) {
      await page.evaluate(size => { document.documentElement.style.fontSize = size + "px"; }, root);
      for (const [rem, below, above] of [[19, 1, 2], [39, 2, 4]] as const) {
        for (const delta of [-1, 0, 1]) {
          await grid.evaluate((el, width) => { el.parentElement!.style.inlineSize = width + "px"; }, rem * root + delta);
          const columns = await grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length);
          expect(columns).toBe(delta < 0 ? below : above);
          await expect(links.nth(1)).toBeFocused();
        }
      }
    }
    await page.keyboard.press(browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab");
    await expect(links.nth(2)).toBeFocused();
    await grid.evaluate(el => el.parentElement!.style.removeProperty("inline-size"));
    for (const width of [320, 375, 500, 680, 767, 768, 820, 1024, 1152, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const size of [16, 20, 24, 32]) {
        await page.evaluate(s => { document.documentElement.style.fontSize = s + "px"; }, size);
        const overflow = await grid.locator(".home-specimen__demo").evaluateAll(demos => Math.max(...demos.map(demo => {
          const box = demo.getBoundingClientRect(), control = demo.firstElementChild!.getBoundingClientRect();
          return Math.max(0, box.left - control.left, control.right - box.right, demo.scrollWidth - demo.clientWidth);
        })));
        expect(overflow, `viewport ${width}, root ${size}`).toBeLessThanOrEqual(1);
        if ((width === 320 && size === 24) || (width === 1440 && size === 16))
          await grid.screenshot({ path: info.outputPath(`home-specimens-${width}-${size}.png`) });
      }
    }
    await links.nth(2).press("Enter");
    await expect(page).toHaveURL(/playground\/#\/ui\/tabs$/);
  } finally { await page.close(); }
});
const referenceRules = [
  [{ at: 252, tracks: 2, spans: [1, 1] }],
  [{ at: 296, tracks: 3, spans: [3, 2, 1, 3] }, { at: 432, tracks: 2, spans: [1, 1, 1, 1] }, { at: 656, tracks: 6, spans: [2, 2, 1, 1] }],
  [{ at: 228, tracks: 2, spans: [2, 2, 2, 1, 1] }, { at: 420, tracks: 2, spans: [2, 1, 1, 1, 1] }, { at: 640, tracks: 3, spans: [3, 1, 1, 1, 3] }],
];

// Serve the installed ESM modules to browser-side qualification code.
async function enableInspection(page: Page) {
  const entry = import.meta.resolve("@alien6-studio/elea-ui/spatial");
  await page.route("**/__spatial__/*.js", async route => {
    const file = new URL(route.request().url()).pathname.split("/").at(-1)!;
    if (!["index.js", "model.js", "flow.js", "geometry.js", "browser.js"].includes(file)) throw new Error("Unregistered module");
    await route.fulfill({ contentType: "text/javascript", body: await readFile(new URL(file, entry)) });
  });
}

async function inspect(page: Page) {
  return page.evaluate(async input => {
    const base = "/__spatial__/";
    const { compileSpatial }: typeof import("@alien6-studio/elea-ui/spatial") = await import(base + "index.js");
    const { inspectSpatial }: typeof import("@alien6-studio/elea-ui/spatial/browser") = await import(base + "browser.js");
    const el = (id: string) => document.getElementById(id)!;
    return inspectSpatial(compileSpatial(input), el("proof-grid"), [el("proof-print"), el("proof-stock"), el("proof-edition")]);
  }, proof);
}

test("three conventional CSS grids agree with compiled geometry immediately around every bound", async ({ page }) => {
  for (const [i, family] of families.entries()) {
    const { gap, regions } = family.brief;
    const input: SpatialModel = { version: 1, id: "reference", unit: "px", gap, relations: [],
      regions: regions.map(r => ({ id: r.id, minInline: r.minWidth, minBlock: r.height })),
      alternatives: family.plans.map((p, index) => ({ id: "p" + index, tracks: p.tracks, spans: p.spans })).reverse() };
    const compiled = compileSpatial(input);
    const rules = referenceRules[i]!;
    expect(compiled.transitions.slice(1).map(t => t.at)).toEqual(rules.map(r => r.at));
    const baseline = rules.map(r => `@container baseline (min-width: ${r.at}px) {
      .baseline {grid-template-columns: repeat(${r.tracks},minmax(0,1fr))}
      ${r.spans.map((s, j) => `.baseline > :nth-child(${j + 1}) {grid-column:span ${s}}`).join("\n")} }`).join("\n");
    const items = regions.map(r => `<div data-elea-region="${r.id}" style="height:${r.height}px"></div>`).join("");
    await page.setContent(`<style>${compiled.css}
      .outer {container-type:inline-size} .control {container:baseline / inline-size}
      .baseline {display:grid;grid-template-columns:1fr;align-items:start;gap:${gap}px} ${baseline}</style>
      <main class="outer"><section data-elea-spatial="reference"><div data-elea-spatial-grid>${items}</div></section>
      <section class="control"><div class="baseline">${items}</div></section></main>`);
    for (const t of compiled.transitions) for (const width of [t.at - 1, t.at, t.at + 1]) {
      const boxes = await page.evaluate(w => {
        function read(grid: Element) {
          const frame = grid.getBoundingClientRect();
          return Array.from(grid.children, el => {
            const b = el.getBoundingClientRect();
            return [b.x - frame.x, b.y - frame.y, b.width, b.height];
          });
        }
        document.querySelectorAll<HTMLElement>("section").forEach(frame => { frame.style.width = w + "px"; });
        return { actual: read(document.querySelector("[data-elea-spatial-grid]")!), baseline: read(document.querySelector(".baseline")!) };
      }, width);
      expect(boxes.actual).toEqual(boxes.baseline);
      const chosen = compiled.solve(width).selected;
      if (chosen) regions.forEach((r, j) => {
        const b = chosen.boxes[r.id]!;
        [b.x, b.y, b.width, b.height].forEach((value, k) => expect(Math.abs(boxes.actual[j]![k]! - value)).toBeLessThan(0.05));
      });
    }
  }
});

test("registered boxes track RTL, font changes, long localized content, root text size and CSS zoom", async ({ page }, info) => {
  await enableInspection(page);
  await page.goto(guide);
  await page.evaluate(() => document.fonts.ready);
  const frame = page.locator("#proof-frame");
  // An enclosing wide named container must not determine the inner arrangement.
  await frame.evaluate(el => { el.parentElement!.style.container = "elea-spatial-proof-sheet / inline-size"; });
  for (const [lang, text, rtl] of [["de", "Druckfreigabe für die außergewöhnlich lange Bezeichnung ".repeat(6), false],
    ["ar", "إثبات الطباعة ومراجعة التباعد بين الكلمات ".repeat(8), true]] as const) {
    await frame.evaluate((el, settings) => {
      el.setAttribute("lang", settings.lang);
      el.setAttribute("dir", settings.rtl ? "rtl" : "ltr");
      el.style.width = "30rem";
      el.style.maxWidth = "none";
      el.querySelector("small")!.textContent = settings.text;
      el.style.fontFamily = settings.rtl ? "serif" : "monospace";
    }, { lang, text, rtl });
    for (const size of [16, 32]) {
      await page.evaluate(n => { document.documentElement.style.fontSize = n + "px"; }, size);
      await frame.evaluate(el => { el.style.zoom = "1.25"; });
      const r = await inspect(page);
      expect(r.solution.selected?.id).toBe("paired-notes");
      expect(r.unitInPixels).toBe(size);
      expect(r.surface.measured!.occupiedFraction).toBeGreaterThan(0);
      expect(r.spacing[0]!.measured).toBeCloseTo(0.75 * size, 1);
      expect(r.regions.every(b => b.meetsInline && b.meetsBlock && b.inlineOverflow <= 1)).toBe(true);
      expect(r.regions[1]!.blockGrowth).toBeGreaterThan(0);
      const areas = r.regions.map(({ box }) => box.width * box.height);
      expect(r.relations[0]!.satisfied).toBe(areas[0]! > areas[1]!);
      for (const box of r.regions) expect(Math.abs(box.offset!.x)).toBeLessThan(.05);
      expect(JSON.stringify(r)).not.toContain(text.trim());
    }
  }
  await page.evaluate(() => { document.documentElement.style.fontSize = "16px"; });
  await frame.evaluate(el => { el.style.zoom = "1"; el.style.width = "22rem"; });
  await frame.screenshot({ path: info.outputPath("rtl-sheet.png") });
});

test("the public proof reflows without remounting its editable field or moving focus", async ({ page }, info) => {
  await page.goto(guide);
  await page.evaluate(() => document.fonts.ready);
  const input = page.getByLabel("Edition note");
  await input.fill("Second impression");
  await input.focus();
  const original = await input.elementHandle();
  for (const width of [46, 40.5, 40.25, 16.75, 16.5, 11]) {
    const range = page.getByRole("slider", { name: "Maximum sheet width" });
    // Send a native range edit while the edition field retains focus.
    await range.evaluate((el, w) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, String(w));
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }, width);
    await expect(page.locator("#proof-frame")).toHaveCSS("max-inline-size", (width * 16) + "px");
    await expect(input).toBeFocused();
    expect(await original!.evaluate(el => el === document.activeElement)).toBe(true);
    await expect(input).toHaveValue("Second impression");
    expect(await page.locator("#proof-grid > *").evaluateAll(els => els.map(el => el.getAttribute("data-elea-region")))).toEqual(["proof", "stock", "edition"]);
  }
  await page.getByRole("button", { name: "Inspect boxes" }).click();
  await expect(page.locator("#proof-reading")).toContainText("proof needs 13rem");
  await page.getByRole("slider").fill("38");
  await page.getByRole("button", { name: "Inspect boxes" }).click();
  await expect(page.locator("#proof-reading")).toContainText("paired notes");
  await page.locator(".proof-sheet").screenshot({ path: info.outputPath("sheet.png") });
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.locator(".proof-sheet").screenshot({ path: info.outputPath("sheet-narrow.png") });
});

test("the server-rendered composition changes at its own container width with JavaScript disabled", async ({ browser, baseURL }) => {
  test.setTimeout(60_000);
  const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 } });
  // Keep the browser font and test APIs available while blocking all site scripts.
  await page.route("**/*", route => route.request().resourceType() === "script" ? route.abort() : route.continue());
  await page.addInitScript(() => {
    const policy = document.createElement("meta");
    policy.httpEquiv = "Content-Security-Policy";
    policy.content = "script-src 'none'";
    new MutationObserver((_, observer) => {
      if (document.head) { document.head.prepend(policy); observer.disconnect(); }
    }).observe(document, { subtree: true, childList: true });
  });
  try {
    await page.goto(guide);
    const note = page.getByLabel("Edition note");
    await note.fill("Local state");
    const tracks = () => page.locator("#proof-grid").evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length);
    expect(await tracks()).toBe(3);
    await page.setViewportSize({ width: 320, height: 800 });
    await expect(note).toHaveValue("Local state");
    expect(await tracks()).toBeLessThan(3);
    await expect(page.getByRole("button", { name: "Inspect boxes" })).toBeHidden();
  } finally { await page.close(); }
});

test("inspection reports host overrides and rejects partial or reordered registration", async ({ page }) => {
  await enableInspection(page);
  await page.goto(guide);
  await page.locator("#proof-stock").evaluate(el => {
    el.style.whiteSpace = "nowrap";
    el.querySelector("small")!.textContent = "W".repeat(256);
  });
  const unwrapped = await inspect(page);
  expect(unwrapped.regions[1]!.meetsInline).toBe(true);
  expect(unwrapped.regions[1]!.inlineOverflow).toBeGreaterThan(0);
  await page.locator("#proof-stock").evaluate(el => { el.style.width = "20px"; });
  const drift = await inspect(page);
  expect(drift.regions[1]!.meetsInline).toBe(false);
  expect(drift.regions[1]!.inlineDelta).toBeLessThan(0);
  await page.locator("#proof-stock").evaluate(el => { el.parentElement!.prepend(el); });
  await expect(inspect(page)).rejects.toThrow("source position");
  await page.locator("#proof-stock").evaluate(el => { el.parentElement!.append(document.createElement("aside")); });
  await expect(inspect(page)).rejects.toThrow("exactly once");
});

test("query bounds use the padded frame, while inspection can expose a narrower host grid", async ({ page }) => {
  await enableInspection(page);
  await page.goto(guide);
  await page.locator("#proof-frame").evaluate(el => {
    Object.assign(el.style, { boxSizing: "border-box", padding: "8px", border: "2px solid", maxWidth: "none" });
  });
  const layout = compileSpatial(proof);
  for (const transition of layout.transitions) for (const step of [-1, 0, 1]) {
    const width = transition.at * 16 + step;
    await page.locator("#proof-frame").evaluate((el, n) => { el.style.width = n + 20 + "px"; }, width);
    const r = await inspect(page);
    expect(r.frameWidth).toBe(width);
    expect(r.solution.selected?.id).toBe(layout.solve(width / 16).selected?.id);
    for (const region of r.regions) if (region.envelope) expect(Math.abs(region.inlineDelta!)).toBeLessThan(.05);
  }
  await page.locator("#proof-grid").evaluate(el => { el.style.width = "70%"; });
  const r = await inspect(page);
  expect(r.gridWidth).toBeLessThan(r.frameWidth);
  expect(r.solution.selected?.id).toBe("three-across");
  expect(r.regions[0]!.meetsInline).toBe(false);
});

test("design tokens change the region treatment independently of placement", async ({ page }) => {
  await page.goto(guide);
  const frame = page.locator("#proof-frame");
  const stock = page.locator("#proof-stock");
  const gap = () => stock.evaluate(el => getComputedStyle(el).rowGap);
  expect(await gap()).toBe("12px");
  await frame.evaluate(el => {
    el.setAttribute("data-elea-density", "compact");
    el.style.setProperty("--elea-shape-surface", "3px");
  });
  expect(await gap()).toBe("4px");
  await expect(page.locator("#proof-print")).toHaveCSS("border-top-left-radius", "3px");
  await expect(page.locator("#proof-grid")).toHaveCSS("column-gap", "12px");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("#proof-edition")).toHaveCSS("transition-duration", "0s");
});

test("visual viewport zoom keeps the same composition and editable field", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "CDP exposes visual viewport scaling in Chromium");
  await enableInspection(page);
  await page.goto(guide);
  const field = page.getByLabel("Edition note");
  await field.fill("Zoom proof");
  const before = await inspect(page);
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
  expect(await page.evaluate(() => visualViewport!.scale)).toBe(2);
  const after = await inspect(page);
  expect(after.regions.map(r => r.box)).toEqual(before.regions.map(r => r.box));
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("Zoom proof");
});

test("time an explicit inspection on a settled proof without reading its text or field value", async ({ page }, info) => {
  await enableInspection(page);
  await page.goto(guide);
  await page.getByRole("button", { name: "Inspect boxes" }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  const timing = await page.evaluate(async model => {
    const base = "/__spatial__/";
    const { compileSpatial }: typeof import("@alien6-studio/elea-ui/spatial") = await import(base + "index.js");
    const { inspectSpatial }: typeof import("@alien6-studio/elea-ui/spatial/browser") = await import(base + "browser.js");
    const el = (id: string) => document.getElementById(id)!;
    const c = compileSpatial(model);
    const grid = el("proof-grid"), regions = [el("proof-print"), el("proof-stock"), el("proof-edition")];
    const forbidden = () => { throw new Error("Inspection tried to read content"); };
    Object.defineProperty(el("proof-note"), "value", { get: forbidden, configurable: true });
    for (const region of regions) {
      for (const key of ["innerText", "textContent", "innerHTML"]) Object.defineProperty(region, key, { get: forbidden, configurable: true });
    }
    const sample = () => inspectSpatial(c, grid, regions);
    for (let i = 0; i < 50; i++) sample();
    const batches = Array.from({ length: 31 }, () => {
      const start = performance.now();
      for (let i = 0; i < 100; i++) sample();
      return (performance.now() - start) * 10;
    }).sort((a, b) => a - b);
    return { medianUs: batches[15], p95Us: batches[29], count: sample().regions.length };
  }, proof);
  expect(timing.count).toBe(3);
  await writeFile(info.outputPath("settled-inspection.json"), JSON.stringify(timing));
});
