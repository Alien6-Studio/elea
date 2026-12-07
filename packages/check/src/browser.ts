// In-browser compliance: what only a rendered page shows. The probe measures, these rules judge; contrast is read from
// the pixels the browser painted under each line of copy.
import type { Browser } from "./chrome.js";
import { groundUnder, worstContrast } from "./contrast.js";
import { decodePng } from "./png.js";
import { IN_PAGE, onScreen, probe, type Measures } from "./probe.js";
import type { Finding } from "./static.js";

export interface BrowserOptions {
  widths: number[];
  height: number;
  composition: boolean;
  /** Milliseconds the page is left to paint after it loads. */
  settle: number;
}

export const defaultBrowserOptions: BrowserOptions = { widths: [1440, 390], height: 900, composition: false, settle: 800 };

/** Thresholds of the composition rules: a page reads as composed, not as a template of even boxes. */
export const COMPOSITION = { voidArea: 0.16, photoArea: 0.22, grounds: 4, titleRatio: 3, mobileTitle: 32 };

// The probe runs in the page from its source, with its helpers; a bundler that names functions (`__name`) gets a no-op
// helper there.
const HELPERS = IN_PAGE.map((f) => f.toString()).join("\n");
const inPage = (fn: (...args: never[]) => unknown, args = "") => `(() => { const __name = (f) => f; ${HELPERS}\nreturn (${fn.toString()})(${args}); })()`;

// Transitions are cut for the reading: the inks are read with this sheet lifted, and a colour would otherwise ease back.
const HIDE_TEXT = "*,*::before,*::after{transition:none!important;color:transparent!important;-webkit-text-fill-color:transparent!important;-webkit-text-stroke-color:transparent!important;text-shadow:none!important;caret-color:transparent!important;text-decoration-color:transparent!important}";

export interface PageResult {
  url: string;
  findings: Finding[];
  /** The layout signatures of the widest capture, for the comparison across pages. */
  signatures: string[];
}

const list = (items: string[], most = 6) => items.slice(0, most).join("; ") + (items.length > most ? `; +${items.length - most}` : "");

/** Judges the measures of one width; the composition rules that need both widths are judged by checkPage. */
export function judge(file: string, measures: Measures): Finding[] {
  const at = `${measures.width}px`;
  const findings: Finding[] = [];
  const add = (rule: string, message: string) => findings.push({ rule, file, line: 0, message: `${at}: ${message}` });
  if (measures.hscroll) add("page/scroll", "the page scrolls sideways");
  if (measures.broken.length) add("page/image", `images that do not load: ${list(measures.broken)}`);
  if (measures.small.length) add("text/small", `text under 11px: ${list(measures.small.map((s) => s.label + " " + s.size + "px"))}`);
  const spacing: [keyof Measures["spacing"], string][] = [
    ["edge", `copy within the page margin (${measures.width < 600 ? 16 : 32}px)`],
    ["picture", "copy grazing the edge of the picture it sits on (16px)"],
    ["beside", "copy touching a picture beside it (12px, 8px at 14px and under)"],
    ["block", `copy within the inset of its block (${measures.width < 600 ? 16 : 20}px)`],
    ["band", `copy within its band's padding (${measures.width < 600 ? 24 : 40}px, header 12, footer 24)`],
  ];
  for (const [key, message] of spacing) if (measures.spacing[key].length) add(`space/${key}`, `${message}: ${list(measures.spacing[key])}`);
  return findings;
}

/** The composition rules, judged on the widest and the narrowest captures. */
export function judgeComposition(file: string, wide: Measures, narrow?: Measures): Finding[] {
  const c = wide.composition;
  if (!c) return [];
  const findings: Finding[] = [];
  const add = (rule: string, message: string) => findings.push({ rule, file, line: 0, message });
  if (c.grounds < COMPOSITION.grounds) add("composition/grounds", `${c.grounds} grounds, fewer than ${COMPOSITION.grounds}`);
  if (c.title / (c.body || 16) < COMPOSITION.titleRatio) add("composition/title", `the first title is ${(c.title / (c.body || 16)).toFixed(1)}× the body at ${wide.width}px, under ${COMPOSITION.titleRatio}×`);
  const small = narrow?.composition;
  if (small && narrow.width < 600 && small.title < COMPOSITION.mobileTitle) add("composition/title", `the first title is ${Math.round(small.title)}px at ${narrow.width}px, under ${COMPOSITION.mobileTitle}px`);
  if (c.photoArea < COMPOSITION.photoArea) add("composition/photo", `photographs cover ${Math.round(c.photoArea * 100)}% of the page, under ${COMPOSITION.photoArea * 100}%`);
  const dead = c.voids.filter((v) => v.area > COMPOSITION.voidArea);
  if (dead.length) add("composition/void", `dead voids over ${COMPOSITION.voidArea * 100}% of a screen: ${list(dead.map((v) => v.section + " " + Math.round(v.area * 100) + "%"))}`);
  if (!(c.scales.some((x) => x >= 0.9) && c.scales.some((x) => x >= 0.45 && x < 0.9) && c.scales.some((x) => x < 0.45))) add("composition/scales", "photographs are not shown at three scales (full, large, small)");
  if (c.sheet < 3) add("composition/sheet", "no band carries three photographs");
  if (c.layered < 2) add("composition/layered", `${c.layered} bands layered in depth, fewer than 2`);
  if (c.flat.length) add("composition/flat", `flat bands, under 25% photograph and no light or texture: ${list(c.flat)}`);
  const repeated = c.signatures.filter((s, i) => i > 0 && s && s !== "12" && s === c.signatures[i - 1]);
  if (repeated.length) add("composition/neighbours", `neighbouring bands share a layout: ${list(repeated)}`);
  return findings;
}

/** The pages of one run that mostly reuse the layouts of the others. */
export function judgeDejaVu(pages: readonly PageResult[]): Finding[] {
  return pages.flatMap((page) => {
    const own = page.signatures.filter((s) => s && s !== "12");
    const seen = new Set(pages.filter((other) => other !== page).flatMap((other) => other.signatures));
    const reused = own.filter((s) => seen.has(s));
    return own.length && reused.length > own.length / 2
      ? [{ rule: "composition/deja-vu", file: page.url, line: 0, message: `${reused.length} of ${own.length} bands reuse a layout of another page: ${list(reused)}` }]
      : [];
  });
}

/** Contrast of every line of copy on screen, read viewport by viewport with the ink it has there; the worst reading of each
 * line is kept. */
async function contrast(browser: Browser, file: string, measures: Measures): Promise<Finding[]> {
  await browser.evaluate(`(() => { const s = document.createElement("style"); s.id = "elea-check-hide"; s.textContent = ${JSON.stringify(HIDE_TEXT)}; document.head.append(s); })()`);
  const worst = new Map<number, number>();
  const viewport = await browser.evaluate<number>("innerHeight");
  for (let y = 0; y < measures.height; y += viewport) {
    await browser.evaluate(`(scrollTo(0, ${y}), new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))`);
    const boxes = await browser.evaluate<ReturnType<typeof onScreen>>(inPage(onScreen));
    const bitmap = decodePng(await browser.screenshot());
    for (const box of boxes) {
      const text = measures.texts[box.id];
      const ground = text && groundUnder(bitmap, box);
      if (!text || !ground) continue;
      const value = worstContrast(box.ink, ground);
      worst.set(box.id, Math.min(worst.get(box.id) ?? Infinity, value));
    }
  }
  const low = [...worst].flatMap(([id, value]) => {
    const text = measures.texts[id]!;
    const least = text.large ? 3 : 4.5;
    return value < least ? [`${text.label} ${value.toFixed(2)}:1`] : [];
  });
  return low.length ? [{ rule: "text/contrast", file, line: 0, message: `${measures.width}px: copy under 4.5:1 (3:1 large): ${list(low, 10)}` }] : [];
}

/** Opens a page at each width and returns what the rendered page breaks. */
export async function checkPage(browser: Browser, url: string, options: BrowserOptions = defaultBrowserOptions): Promise<PageResult> {
  const findings: Finding[] = [];
  const captures: Measures[] = [];
  for (const width of options.widths) {
    await browser.open(url, width, options.height, options.settle);
    const measures = await browser.evaluate<Measures>(inPage(probe, JSON.stringify({ composition: options.composition })));
    captures.push(measures);
    findings.push(...judge(url, measures), ...await contrast(browser, url, measures));
  }
  const sorted = [...captures].sort((a, b) => b.width - a.width);
  if (options.composition && sorted[0]) findings.push(...judgeComposition(url, sorted[0], sorted.at(-1) === sorted[0] ? undefined : sorted.at(-1)));
  return { url, findings, signatures: sorted[0]?.composition?.signatures ?? [] };
}
