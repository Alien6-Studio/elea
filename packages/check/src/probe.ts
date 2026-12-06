// Measured in the page, after real frames. These functions run inside the browser: they are serialised with
// toString() together with the helpers of IN_PAGE, so they import nothing and use only the DOM. They return raw
// measures; the checker applies the rules.

export interface ProbeOptions {
  composition: boolean;
}

export interface TextSample {
  id: number;
  label: string;
  /** The ink as painted: its colour with the alpha of the colour and of every faded ancestor. */
  ink: [number, number, number, number];
  large: boolean;
}

export interface Measures {
  width: number;
  height: number;
  hscroll: boolean;
  broken: string[];
  small: { label: string; size: number }[];
  spacing: Record<"edge" | "picture" | "beside" | "band" | "block", string[]>;
  texts: TextSample[];
  composition?: {
    title: number;
    body: number;
    grounds: number;
    photoArea: number;
    scales: number[];
    sheet: number;
    voids: { section: string; area: number }[];
    signatures: string[];
    layered: number;
    flat: string[];
  };
}


type Ink = [number, number, number, number];

function style(e: Element) {
  return getComputedStyle(e);
}

function visible(e: Element) {
  const s = style(e);
  return s.display !== "none" && s.visibility !== "hidden";
}

function clear(c: string) {
  return /^(transparent|rgba\(0, 0, 0, 0\))$/.test(c);
}

function paint(e: Element) {
  return style(e).backgroundColor;
}

/** The first background painted from `e` up, white when none is. */
function groundOf(e: Element | null) {
  for (let p = e; p; p = p.parentElement) if (!clear(paint(p))) return paint(p);
  return "rgb(255, 255, 255)";
}

/** Whether a background is painted between `e` and `stop`, both left out. */
function paintedUnder(e: Element, stop: Element | null, skip = "") {
  for (let p = e.parentElement; p && p !== stop; p = p.parentElement) if (!clear(paint(p)) && !(skip && p.closest(skip))) return true;
  return false;
}

function area(r: DOMRect) {
  return r.width * r.height;
}

function cut(a: DOMRect, b: DOMRect) {
  return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
}

function nameOf(e: Element) {
  return (typeof e.className === "string" && e.className.split(" ")[0]) || e.tagName.toLowerCase();
}

function tag(e: Element, d: number) {
  return `${nameOf(e)} «${(e.textContent ?? "").trim().slice(0, 24)}» ${Math.round(d)}px`;
}

function label(e: Element) {
  return tag(e, 0).replace(/ 0px$/, "");
}

function box(e: Element) {
  const range = document.createRange();
  range.selectNodeContents(e);
  return range.getBoundingClientRect();
}

function ownText(e: Element, min = 0) {
  return [...e.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim().length > min);
}

// Copy kept for assistive technology only, whatever its class: a box of a pixel or less, or one clipped away whole.
function unseen(e: Element) {
  const r = e.getBoundingClientRect();
  const s = style(e);
  return (r.width <= 1 && r.height <= 1) || /^inset\(50%\)$/.test(s.clipPath) || /^rect\(0px,? 0px,? 0px,? 0px\)$/.test(String(Reflect.get(s, "clip") ?? ""));
}

/** Copy: every element holding a line of its own text, visible, not hidden from assistive technology or skipped. */
function copy() {
  return [...document.querySelectorAll("body *")].filter((e) =>
    !e.closest("script, style, noscript, template, [aria-hidden=true], [hidden], .elea-skip, .sr-only, .elea-visually-hidden") && ownText(e, 1) && visible(e)
    && !unseen(e) && !e.matches("input, select, textarea, option"));
}

function encode(v: number) {
  return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
}

/** Linear sRGB of an oklab colour, from its lightness and its a and b axes. */
function fromOklab(x: number, p: number, q: number) {
  const l = (x + 0.3963377774 * p + 0.2158037573 * q) ** 3;
  const m = (x - 0.1055613458 * p - 0.0638541728 * q) ** 3;
  const s = (x - 0.0894841775 * p - 1.291485548 * q) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

/** Channels of [x, y, z] in `space`, as sRGB in 0-255 before rounding. */
function toSrgb(space: string | undefined, x: number, y: number, z: number) {
  if (space === "oklch") return fromOklab(x, y * Math.cos((z * Math.PI) / 180), y * Math.sin((z * Math.PI) / 180)).map(encode);
  if (space === "oklab") return fromOklab(x, y, z).map(encode);
  if (space === "srgb-linear") return [x, y, z].map(encode);
  if (space === "srgb") return [x * 255, y * 255, z * 255];
  return [x, y, z];
}

// A computed colour as sRGB channels and alpha, in whichever space the browser serialises it: a colour mixed in oklab
// or oklch stays in that space, and reading its digits as rgb would take a sand ink for black.
function rgba(c: string): Ink {
  const open = c.indexOf("(");
  if (open < 0) return [0, 0, 0, 0];
  const parts = c.slice(open + 1, c.lastIndexOf(")")).split(/[\s,/]+/).filter(Boolean);
  const space = c.startsWith("color(") ? parts.shift() : c.slice(0, open);
  const [x = 0, y = 0, z = 0, a = 1] = parts.map((w) => Number.parseFloat(w) || 0);
  const [r = 0, g = 0, b = 0] = toSrgb(space, x, y, z).map((v) => Math.round(Math.min(255, Math.max(0, v))));
  return [r, g, b, a];
}

/** The ink of `e` as painted: its colour with the alpha of the colour and of every faded ancestor. */
function inkOf(e: Element): Ink {
  const [r, g, b, a] = rgba(style(e).color);
  let alpha = a;
  for (let p: Element | null = e; p; p = p.parentElement) alpha *= Number(style(p).opacity);
  return [r, g, b, alpha];
}

function size(e: Element) {
  return Number.parseFloat(style(e).fontSize);
}

/** The distance between two boxes apart: across the corner when they are apart on both axes. */
function gapBetween(b: DOMRect, r: DOMRect) {
  const gx = Math.max(r.left - b.right, b.left - r.right);
  const gy = Math.max(r.top - b.bottom, b.top - r.bottom);
  return gx > 0 && gy > 0 ? Math.hypot(gx, gy) : Math.max(gx, gy);
}

/** Copy too near a picture: grazing the edge of one it sits on, or touching one beside it. */
function nearPictures(e: Element, pictures: Element[], spacing: Measures["spacing"]) {
  const b = box(e);
  const own = e.closest("figcaption")?.closest("figure");
  for (const p of pictures) {
    const r = p.getBoundingClientRect();
    if (cut(b, r) > 0) {
      const inset = Math.min(b.left - r.left, r.right - b.right, b.top - r.top, r.bottom - b.bottom);
      if (Math.abs(inset) < 15.5 && inset > -b.width / 2) spacing.picture.push(tag(e, inset));
    } else if (!own?.contains(p)) {
      const gap = gapBetween(b, r);
      if (gap < (size(e) <= 14 ? 8 : 12) - 0.5) spacing.beside.push(tag(e, gap));
    }
  }
}

function onPicture(b: DOMRect, pictures: Element[]) {
  return pictures.some((p) => cut(b, p.getBoundingClientRect()) > 0);
}

/** Copy within the padding of its band: the band's own copy, off pictures, against the band's top and bottom. */
function bandSpacing(words: Element[], pictures: Element[], least: { band: number; top: number; end: number }) {
  const found: string[] = [];
  for (const band of [...document.querySelectorAll("body > header, main > section, main > header, main > footer, body > footer")].filter(visible)) {
    const r = band.getBoundingClientRect();
    const inner = words.filter((e) => band.contains(e) && !paintedUnder(e, band, "figure, .elea-button, button")).map(box).filter((b) => b.width && !onPicture(b, pictures));
    if (!inner.length) continue;
    const top = Math.min(...inner.map((b) => b.top)) - r.top;
    const bottom = r.bottom - Math.max(...inner.map((b) => b.bottom));
    let keep = least.band;
    if (band.matches("header")) keep = least.top;
    else if (band.matches("footer")) keep = least.end;
    if (top < keep - 0.5 || bottom < keep - 0.5) found.push(`${nameOf(band)} ${Math.round(top)}/${Math.round(bottom)}px`);
  }
  return found;
}

// A line that runs past a clipping box (a marquee, a rail) is measured across its run only.
function runOf(e: Element, stop: Element | null) {
  for (let p: Element | null = e; p && p !== stop; p = p.parentElement) {
    const cs = style(p);
    if (/hidden|clip/.test(cs.overflowX + cs.overflowY)) {
      if (p.scrollWidth > p.clientWidth + 1) return "x";
      if (p.scrollHeight > p.clientHeight + 1) return "y";
    }
  }
  return "";
}

/** A block of its own ground, large enough to hold copy: not a band, not a word, not inside a picture or a button. */
function isBlock(k: Element) {
  if (!visible(k) || k.matches("main > section, a, button, input, select, textarea, label, span, li, dt, dd, th, td, p, h1, h2, h3, h4, h5, h6, small, strong, em")
    || k.closest("figure, picture, [data-elea-stage], .elea-button, button")) return false;
  const c = paint(k);
  if (clear(c) || c === groundOf(k.parentElement)) return false;
  const r = k.getBoundingClientRect();
  return r.width >= 40 && r.height >= 20;
}

/** The least distance from the copy of block `k` to its edges, or undefined when it holds none. */
function blockInset(k: Element, words: Element[], pictures: Element[]) {
  const r = k.getBoundingClientRect();
  const inner = words.filter((e) => k.contains(e) && !e.closest(".elea-button, button") && !paintedUnder(e, k)).map((e) => [box(e), runOf(e, k.parentElement)] as const).filter(([b]) => b.width && !onPicture(b, pictures));
  if (!inner.length) return undefined;
  return Math.min(...inner.map(([b, axis]) => Math.min(...(axis === "y" ? [] : [b.top - r.top, r.bottom - b.bottom]), ...(axis === "x" ? [] : [b.left - r.left, r.right - b.right]))));
}

// Spacing: copy keeps its distance from the page edge, from the edge of a picture it sits on, from a picture beside
// it, from the edges of a block of its own ground and from the edges of its band.
function spacingOf(words: Element[], pictures: Element[], vw: number): Measures["spacing"] {
  const narrow = vw < 600;
  const edge = narrow ? 16 : 32;
  const spacing: Measures["spacing"] = { edge: [], picture: [], beside: [], band: [], block: [] };
  for (const e of words) {
    const b = box(e);
    if (!b.width) continue;
    const d = Math.min(b.left, vw - b.right);
    if (d < edge - 0.5) spacing.edge.push(tag(e, d));
    nearPictures(e, pictures, spacing);
  }
  spacing.band = bandSpacing(words, pictures, { band: narrow ? 24 : 40, top: 12, end: 24 });
  const inset = narrow ? 16 : 20;
  for (const k of [...document.querySelectorAll("body *")].filter(isBlock)) {
    const d = blockInset(k, words, pictures);
    if (d !== undefined && d < inset - 0.5) spacing.block.push(tag(k, d));
  }
  return spacing;
}

/** The largest empty rectangle of a section on a 16px grid, counting only voids both wide and tall, as a share of a screen. */
function largestVoid(sec: Element, content: DOMRect[], vw: number, vh: number) {
  const cell = 16;
  const sr = sec.getBoundingClientRect();
  const cols = Math.ceil(vw / cell);
  const rows = Math.ceil(sr.height / cell);
  const full = Array.from({ length: rows }, () => new Uint8Array(cols));
  for (const r of content.filter((r) => r.bottom > sr.top && r.top < sr.bottom && r.width && r.height)) {
    for (let i = Math.max(0, Math.floor((r.top - sr.top) / cell)); i < Math.min(rows, Math.ceil((r.bottom - sr.top) / cell)); i++) {
      full[i]!.fill(1, Math.max(0, Math.floor(r.left / cell)), Math.min(cols, Math.ceil(r.right / cell)));
    }
  }
  const h = new Array<number>(cols).fill(0);
  let best = 0;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) h[j] = full[i]![j] ? 0 : h[j]! + 1;
    best = Math.max(best, largestUnder(h, cell));
  }
  return best / (vw * vh);
}

/** The largest rectangle under a histogram of empty cells, kept only when both sides reach 200px. */
function largestUnder(h: number[], cell: number) {
  let best = 0;
  const stack: [number, number][] = [];
  for (let j = 0; j <= h.length; j++) {
    const current = j < h.length ? h[j]! : 0;
    let start = j;
    while (stack.length && stack.at(-1)![1] >= current) {
      const [s, height] = stack.pop()!;
      const w = (j - s) * cell;
      const hh = height * cell;
      if (Math.min(w, hh) >= 200) best = Math.max(best, w * hh);
      start = s;
    }
    stack.push([start, current]);
  }
  return best;
}

/** The signature of a band: the width shares, in twelfths, of the boxes side by side in its first row of content. */
function signatureOf(sec: Element, vw: number) {
  if (sec.matches(".elea-navbar, .elea-footer")) return "";
  const tall = (k: Element) => k.getBoundingClientRect().height > 40 && visible(k);
  let kids = [...sec.children].filter(tall);
  while (kids.length === 1 && kids[0]!.children.length) kids = [...kids[0]!.children].filter(tall);
  const first = kids.length ? Math.min(...kids.map((k) => k.getBoundingClientRect().top)) : 0;
  return kids.filter((k) => Math.abs(k.getBoundingClientRect().top - first) < 120).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
    .map((k) => Math.round(k.getBoundingClientRect().width / vw * 12)).join("|");
}

/** A band layered in depth: tagged so, or with copy or a figure overlapping one of its photographs. */
function isLayered(sec: Element, shown: Element[]) {
  if (sec.matches("[data-elea-depth]") || sec.querySelector("[data-elea-depth]")) return true;
  const items = [...sec.querySelectorAll("h1, h2, h3, p, dl, ol, ul, a, figure, canvas, img")].filter(visible);
  return shown.filter((i) => sec.contains(i)).some((ph) => {
    const r = ph.getBoundingClientRect();
    return items.some((e) => e !== ph && !e.contains(ph) && !ph.contains(e) && cut(e.getBoundingClientRect(), r) >= 400);
  });
}

/** A flat band: under 25% photograph, with no light or texture on it or around it. */
function isFlat(sec: Element, shown: Element[]) {
  const lit = "[data-elea-atmosphere], [data-elea-light-shift], [data-elea-texture]";
  if (sec.closest(lit)?.matches("main *") || sec.querySelector(lit)) return false;
  const r = sec.getBoundingClientRect();
  return shown.filter((i) => sec.contains(i)).reduce((a, i) => a + cut(i.getBoundingClientRect(), r), 0) / area(r) < 0.25;
}

// Composition: the grounds, the scale of the title, the share and the scales of photographs, dead voids, the layout
// signature of each band, and whether bands are layered in depth or lie flat.
function compositionOf(words: Element[], pictures: Element[], images: HTMLImageElement[], vw: number, vh: number): NonNullable<Measures["composition"]> {
  const height = document.documentElement.scrollHeight;
  const sections = [...document.querySelectorAll("body > header, main > *, body > footer")].filter((e) => e.getBoundingClientRect().height > 40);
  const grounds = new Set(sections.map(groundOf));
  document.querySelectorAll("main [data-elea-ground]").forEach((e) => grounds.add(groundOf(e)));
  const heads = [...document.querySelectorAll("h1, h2")].filter((e) => e.getBoundingClientRect().top < vh);
  const title = Math.max(0, ...heads.map(size));
  const body = size(document.querySelector("main p") ?? document.body);
  const shown: Element[] = [...document.querySelectorAll("canvas"), ...images.filter((i) => !i.parentElement?.querySelector("canvas") && visible(i))];
  const photoArea = shown.reduce((a, i) => { const r = i.getBoundingClientRect(); return a + Math.min(r.width, vw) * r.height; }, 0) / (vw * height);
  const scales = shown.map((i) => +(i.getBoundingClientRect().width / vw).toFixed(2)).filter((x) => x > 0);
  const sheet = Math.max(0, ...sections.map((sec) => [...sec.querySelectorAll("canvas, img")].filter((i) => shown.includes(i) && i.getBoundingClientRect().width > 0).length));
  const content = [...pictures.map((e) => e.getBoundingClientRect()), ...words.map(box)];
  for (const sec of sections) {
    const b = groundOf(sec);
    sec.querySelectorAll("*").forEach((e) => { if (visible(e) && !clear(paint(e)) && groundOf(e) !== b) content.push(e.getBoundingClientRect()); });
  }
  const voids = sections.map((sec) => ({ section: nameOf(sec), area: largestVoid(sec, content, vw, vh) }));
  const signatures = sections.map((sec) => signatureOf(sec, vw));
  const main = [...document.querySelectorAll("main > section")].filter((e) => e.getBoundingClientRect().height > 40);
  const layered = main.filter((sec) => isLayered(sec, shown)).length;
  const flat = main.filter((sec) => isFlat(sec, shown)).map(nameOf);
  return { title, body, grounds: grounds.size, photoArea: +photoArea.toFixed(3), scales, sheet, voids, signatures, layered, flat };
}

export function probe(options: ProbeOptions): Measures {
  const vw = innerWidth;
  const vh = innerHeight;
  const doc = document.documentElement;
  const words = copy();
  const pictures = [...document.querySelectorAll("img, canvas, video")].filter((e) => visible(e) && (e as HTMLElement).offsetWidth > 40 && (e as HTMLElement).offsetHeight > 40);
  const images = [...document.querySelectorAll("img")];
  const broken = images.filter((i) => i.complete && !i.naturalWidth && i.getAttribute("src")).map((i) => i.getAttribute("src")!);
  const small = words.map((e) => ({ label: label(e), size: size(e) })).filter((x) => x.size < 11);
  // Contrast: the ink of each copy element; its ground is read from the rendered pixels, outside the page.
  const texts: TextSample[] = words.map((e, id) => {
    const s = style(e);
    const px = size(e);
    return { id, label: label(e), ink: inkOf(e), large: px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700) };
  });
  (globalThis as unknown as { __eleaCheck: Element[] }).__eleaCheck = words;
  const hscroll = doc.scrollWidth > doc.clientWidth + 1 && ![doc, document.body].some((e) => /hidden|clip/.test(style(e).overflowX));
  const measures: Measures = { width: vw, height: doc.scrollHeight, hscroll, broken, small, spacing: spacingOf(words, pictures, vw), texts };
  if (options.composition) measures.composition = compositionOf(words, pictures, images, vw, vh);
  return measures;
}

/** The boxes, in CSS pixels of the viewport, of the copy elements that lie wholly on screen now, with their ink as it is
 * now: a sticky bar or a revealed block changes its colour or its fade with the scroll. */
export function onScreen(): { id: number; x: number; y: number; w: number; h: number; ink: Ink }[] {
  const { __eleaCheck: words = [] } = globalThis as unknown as { __eleaCheck?: Element[] };
  // The sheet that hides the copy for the capture is lifted while the inks are read, and nothing paints in between.
  const hide = document.getElementById("elea-check-hide") as HTMLStyleElement | null;
  // Transitions stay cut while it is lifted, so each colour is read at its value, not on its way back from transparent.
  const still = document.createElement("style");
  still.textContent = "*,*::before,*::after{transition:none!important}";
  if (hide?.sheet) {
    document.head.append(still);
    hide.sheet.disabled = true;
  }
  const boxes = words.flatMap((e, id) => {
    const r = box(e);
    if (!(r.width >= 1 && r.height >= 1 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth)) return [];
    // A line covered by a sticky bar or an overlay is read when it is uncovered, not through what covers it.
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!(top && (top === e || e.contains(top) || top.contains(e)))) return [];
    return [{ id, x: r.left, y: r.top, w: r.width, h: r.height, ink: inkOf(e) }];
  });
  if (hide?.sheet) {
    hide.sheet.disabled = false;
    still.remove();
  }
  return boxes;
}

/** The helpers the page functions call, sent into the page with them. */
export const IN_PAGE = [style, visible, clear, paint, groundOf, paintedUnder, area, cut, nameOf, tag, label, box, ownText, unseen, copy, encode, fromOklab, toSrgb, rgba, inkOf, size,
  gapBetween, nearPictures, onPicture, bandSpacing, runOf, isBlock, blockInset, spacingOf, largestVoid, largestUnder, signatureOf, isLayered, isFlat, compositionOf];
