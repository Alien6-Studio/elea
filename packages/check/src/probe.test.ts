// The probe runs in a browser; here jsdom stands in, with each element's box given by its data-box attribute.
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { onScreen, probe } from "./probe.js";

const DEFAULTS: Record<string, string> = { opacity: "1", fontSize: "16px", fontWeight: "400", color: "rgb(0, 0, 0)", backgroundColor: "rgba(0, 0, 0, 0)", overflowX: "visible", overflowY: "visible" };

function page(body: string, width = 1000, height = 800) {
  const { window } = new JSDOM(`<!doctype html><html><body>${body}</body></html>`, { pretendToBeVisual: true });
  const rect = (e: Element | null) => {
    const [x = 0, y = 0, w = 0, h = 0] = (e?.getAttribute?.("data-box") ?? "").split(",").map(Number);
    return new window.DOMRect(x, y, w, h);
  };
  window.Element.prototype.getBoundingClientRect = function (this: Element) { return rect(this); };
  window.Range.prototype.getBoundingClientRect = function (this: Range) { return rect(this.startContainer as Element); };
  for (const key of ["offsetWidth", "offsetHeight"] as const) {
    Object.defineProperty(window.HTMLElement.prototype, key, { get(this: Element) { return key === "offsetWidth" ? rect(this).width : rect(this).height; } });
  }
  const doc = window.document.documentElement;
  Object.defineProperties(doc, { scrollWidth: { value: width + 200 }, clientWidth: { value: width }, scrollHeight: { value: 2400 } });
  for (const img of window.document.querySelectorAll("img")) Object.defineProperty(img, "complete", { value: true });
  const computed = window.getComputedStyle.bind(window);
  const style = (e: Element) => new Proxy(computed(e), { get: (s, key: string) => (typeof s[key as never] === "function" ? undefined : (s[key as never] as string) || DEFAULTS[key] || "") });
  window.document.elementFromPoint = (x: number, y: number) =>
    [...window.document.querySelectorAll("[data-box]")].reverse().find((e) => { const r = rect(e); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }) ?? null;
  Object.assign(globalThis, { window, document: window.document, getComputedStyle: style, innerWidth: width, innerHeight: height });
  return window;
}

const BODY = `
<header data-box="0,0,1000,60" style="background-color: rgb(250, 250, 250)"><p data-box="40,4,200,20">Header copy line</p></header>
<main>
  <section data-box="0,60,1000,700" style="background-color: rgb(10, 10, 10)">
    <h1 data-box="40,80,600,80" style="font-size: 64px">A title for the page</h1>
    <p data-box="0,200,300,20" style="font-size: 9px; color: rgba(255, 0, 0, 0.5)">Copy at the very edge</p>
    <img src="hero.png" data-box="500,100,500,500">
    <p data-box="505,300,200,20">Caption on the photograph</p>
    <p data-box="500,605,200,20" style="font-size: 12px">Credit under it</p>
  </section>
  <section data-box="0,760,1000,600" data-elea-depth>
    <div data-box="100,800,300,200" style="background-color: rgb(200, 0, 0)"><p data-box="105,805,100,20">Copy in a red block</p></div>
    <div data-box="500,800,400,300"><img src="a.png" data-box="500,800,150,150"><img src="b.png" data-box="660,800,150,150"></div><div data-box="820,800,80,80"><canvas data-box="820,800,80,80"></canvas></div>
  </section>
  <section data-box="0,1360,1000,600" data-elea-atmosphere></section>
</main>
<p hidden data-box="0,0,10,10">Hidden copy is not read</p>
<table><caption data-box="0,0,1,1">Hidden caption for screen readers</caption></table>
<table><caption data-box="0,0,21,9" style="clip-path: inset(50%)">Hidden caption, clipped</caption></table>
<p data-box="0,0,40,9" style="clip: rect(0 0 0 0)">Hidden copy, clipped the old way</p>
<footer class="elea-footer" data-box="0,1960,1000,100"><p data-box="40,1970,200,20">Footer copy line</p></footer>`;

test("measures what the rules judge: scroll, broken images, small text, ink and spacing", () => {
  page(BODY);
  const m = probe({ composition: false });
  assert.equal(m.width, 1000);
  assert.equal(m.hscroll, true);
  assert.deepEqual(m.broken, ["hero.png", "a.png", "b.png"]);
  assert.deepEqual(m.small.map((s) => s.size), [9]);
  const edge = m.texts.find((t) => t.label.includes("very edge"))!;
  assert.deepEqual(edge.ink, [255, 0, 0, 0.5]);
  assert.equal(m.texts.find((t) => t.label.includes("title"))!.large, true);
  assert.ok(!m.texts.some((t) => t.label.includes("Hidden")));
  assert.ok(!m.spacing.edge.join().includes("Hidden"), "copy in a box of a pixel, or clipped away, is kept for assistive technology");
  assert.match(m.spacing.edge.join(), /very edge» 0px/);
  assert.match(m.spacing.picture.join(), /«Caption on the photograp» 5px/);
  assert.match(m.spacing.beside.join(), /«Credit under it» 5px/);
  assert.match(m.spacing.block.join(), /div «Copy in a red block» 5px/);
  assert.match(m.spacing.band.join(), /header 4\/36px/);
  assert.equal(m.composition, undefined);
});

test("measures the composition: grounds, title, photographs, voids, signatures, depth and flat bands", () => {
  page(BODY);
  const c = probe({ composition: true }).composition!;
  assert.equal(c.title, 64);
  assert.equal(c.body, 9);
  assert.ok(c.grounds >= 3);
  assert.ok(c.photoArea > 0);
  // A picture drawn on a canvas counts once, as its canvas.
  assert.deepEqual(c.scales, [0.08, 0.5, 0.15, 0.15]);
  assert.equal(c.sheet, 3);
  assert.equal(c.voids.length, 5);
  assert.ok(c.voids.some((v) => v.area > 0));
  assert.equal(c.signatures.at(-1), "");
  assert.equal(c.layered, 2);
  // The second band is 9 % photograph with no light or texture; the third carries an atmosphere.
  assert.deepEqual(c.flat, ["section"]);
});

test("onScreen keeps copy wholly in the viewport and not covered", () => {
  page(`${BODY}<div data-box="0,0,1000,30" style="background-color: rgb(0, 0, 0)">Sticky bar over the header</div>`);
  probe({ composition: false });
  const shown = onScreen();
  const texts = probe({ composition: false }).texts;
  const labels = shown.map((s) => texts[s.id]!.label);
  assert.ok(labels.some((l) => l.includes("A title")));
  assert.ok(!labels.some((l) => l.includes("Header copy")));
  assert.ok(!labels.some((l) => l.includes("Footer copy")));
  delete (globalThis as { __eleaCheck?: unknown }).__eleaCheck;
  assert.deepEqual(onScreen(), []);
});

test("onScreen reads each ink as it is now, under the sheet that hides the copy for the capture", () => {
  const window = page(`<p data-box="10,10,200,20" style="color: rgb(255, 0, 0)">A bar that turned red</p>`);
  probe({ composition: false });
  const hide = window.document.createElement("style");
  hide.id = "elea-check-hide";
  hide.textContent = "* { color: transparent !important }";
  window.document.head.append(hide);
  assert.deepEqual(onScreen()[0]!.ink, [255, 0, 0, 1]);
  assert.equal(hide.sheet!.disabled, false);
  window.document.querySelector("p")!.setAttribute("style", "color: rgba(0, 0, 255, 0.5)");
  assert.deepEqual(onScreen()[0]!.ink, [0, 0, 255, 0.5]);
});

test("an ink mixed in another space is read as the sRGB it paints", () => {
  page(`<p data-box="10,10,200,20" style="color: oklab(0.82303 -0.00111276 0.0226997)">Sand mixed in oklab</p>
    <p data-box="10,40,200,20" style="color: oklch(0.62796 0.25768 29.234)">Red in oklch</p>
    <p data-box="10,70,200,20" style="color: color(srgb 1 0.5 0 / 0.5)">Orange in srgb</p>
    <p data-box="10,100,200,20" style="color: color(srgb-linear 0.2158 0.2158 0.2158)">Grey in linear light</p>`);
  const [sand, red, orange, grey] = probe({ composition: false }).texts.map((t) => t.ink);
  assert.deepEqual(sand, [202, 197, 181, 1]);
  assert.deepEqual(red, [255, 0, 0, 1]);
  assert.deepEqual(orange, [255, 128, 0, 0.5]);
  assert.deepEqual(grey, [128, 128, 128, 1]);
  assert.deepEqual(onScreen().map((s) => s.ink), [sand, red, orange, grey]);
});
