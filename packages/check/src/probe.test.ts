// The probe runs in a browser; here jsdom stands in, with each element's box given by its data-box attribute.
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { isTilted, laidFlat, onScreen, probe } from "./probe.js";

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
  assert.doesNotMatch(m.spacing.block.join(), /header/, "a painted band is held to the band rule, not to the block inset");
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

test("a line is read over its own text, not over a mark set inline beside it", () => {
  const window = page(`<p data-box="10,10,200,20" data-text="30,12,120,16"><i aria-hidden="true" data-box="10,14,10,10"></i>On recrute</p>`);
  const rect = window.Range.prototype.getBoundingClientRect;
  window.Range.prototype.getBoundingClientRect = function (this: Range) {
    const node = this.startContainer;
    if (node.nodeType !== 3) return rect.call(this);
    const [x = 0, y = 0, w = 0, h = 0] = (node.parentElement?.getAttribute("data-text") ?? "").split(",").map(Number);
    return new window.DOMRect(x, y, w, h);
  };
  probe({ composition: false });
  const [shown] = onScreen();
  assert.deepEqual([shown!.x, shown!.y, shown!.w, shown!.h], [30, 12, 120, 16]);
});

test("a line set with a tight leading is read inside its own box, not over the neighbour its content area spills onto", () => {
  const window = page(`<p data-box="10,10,200,100" data-text="10,-20,80,175">II</p><p data-box="10,130,100,24" style="background-color: rgb(42, 138, 143)">Chip</p>`);
  const rect = window.Range.prototype.getBoundingClientRect;
  window.Range.prototype.getBoundingClientRect = function (this: Range) {
    const node = this.startContainer;
    // A range over the paragraph or its text spans the font's content area, as a browser measures it.
    const at = (node.nodeType === 3 ? node.parentElement : (node as Element))?.getAttribute("data-text");
    if (!at) return rect.call(this);
    const [x = 0, y = 0, w = 0, h = 0] = at.split(",").map(Number);
    return new window.DOMRect(x, y, w, h);
  };
  probe({ composition: false });
  const [shown] = onScreen();
  assert.deepEqual([shown!.x, shown!.y, shown!.w, shown!.h], [10, 10, 80, 100]);
});

test("a picture is measured as far as its frame shows it, not over the margin a camera move keeps", () => {
  page(`<main><section data-box="0,0,1000,600">
    <figure data-box="0,0,1000,300" style="overflow: hidden"><canvas data-box="0,0,1000,330"></canvas></figure>
    <p data-box="40,316,300,20">Copy under the frame</p>
    <figure data-box="500,400,400,100" style="overflow: hidden"><canvas data-box="500,400,400,130"></canvas></figure>
    <p data-box="500,505,300,20">Copy touching the frame</p>
  </section></main>`);
  const m = probe({ composition: false });
  const near = [...m.spacing.picture, ...m.spacing.beside].join();
  assert.doesNotMatch(near, /under the frame/);
  assert.match(m.spacing.beside.join(), /«Copy touching the frame» 5px/);
});

test("copy on an opaque card pinned over a picture keeps its distance by the card's inset, not by the picture's edge", () => {
  page(`<main><section data-box="0,0,1000,600">
    <figure data-box="0,0,700,400"><img data-box="0,0,700,400"></figure>
    <div data-box="500,380,400,200" style="background: rgb(240, 230, 210)"><p data-box="520,390,300,20">Row on the card</p></div>
    <div data-box="500,100,180,60" style="background: rgba(0, 0, 0, 0.4)"><p data-box="560,110,130,20">Copy on a veil</p></div>
  </section></main>`);
  const m = probe({ composition: false });
  assert.doesNotMatch([...m.spacing.picture, ...m.spacing.beside].join(), /on the card/);
  assert.match(m.spacing.picture.join(), /«Copy on a veil» 10px/);
});

test("a button with a painted ground is measured by its ground against a picture beside it", () => {
  page(`<main><section data-box="0,0,1000,600">
    <a data-box="40,0,200,44" style="background: rgb(240, 230, 210)"><span data-box="60,14,160,16">Painted button</span></a>
    <a data-box="400,0,200,44"><span data-box="400,14,160,16">Bare link</span></a>
    <figure data-box="0,44,1000,400"><img data-box="0,44,1000,400"></figure>
  </section></main>`);
  const beside = probe({ composition: false }).spacing.beside.join();
  assert.match(beside, /«Painted button» 0px/);
  assert.doesNotMatch(beside, /Bare link/, "a bare link is measured by its copy, 14px off");
});

test("painted cells across a band keep their copy by their own inset, the block rule, not by the band's padding", () => {
  const window = page(`<main><section data-box="0,0,1000,400" style="background-color: rgb(10, 10, 10)">
    <ol data-box="0,0,1000,100"><li data-box="0,0,500,100" style="background-color: rgb(163, 18, 63)">Wide cell set 24px in</li><li data-box="500,0,500,100" style="background-color: rgb(42, 138, 143)">Narrow cell 10px in</li></ol>
    <ul data-box="40,240,400,40"><li data-box="40,240,400,40" style="background-color: rgba(205, 146, 80, 0.14)">Row marked by a tint</li></ul>
    <p data-box="40,200,400,20">Copy on the band</p>
  </section></main>`);
  const rect = window.Range.prototype.getBoundingClientRect;
  window.Range.prototype.getBoundingClientRect = function (this: Range) {
    const e = this.startContainer as Element;
    if (e.textContent === "Wide cell set 24px in") return new window.DOMRect(24, 24, 300, 20);
    if (e.textContent === "Narrow cell 10px in") return new window.DOMRect(510, 10, 300, 20);
    return rect.call(this);
  };
  const { band, block } = probe({ composition: false }).spacing;
  assert.deepEqual(band, []);
  assert.match(block.join(), /li «Narrow cell 10px in» 10px/);
  assert.doesNotMatch(block.join(), /Wide cell|Row marked/, "a tint marks a row, it makes no cell");
});

test("copy cut by the frame that clips it, as in a marquee, leaves the margin to that frame", () => {
  page(`<main><div data-box="0,0,1000,40" style="overflow-x: clip"><ul data-box="-300,0,2000,40">
    <li data-box="-300,0,280,40">A call slid out of view</li><li data-box="-10,0,200,40">A call under the frame edge</li><li data-box="10,0,200,40">A call wholly shown</li>
  </ul></div></main>`);
  const edge = probe({ composition: false }).spacing.edge.join();
  assert.doesNotMatch(edge, /out of view|under the frame/);
  assert.match(edge, /«A call wholly shown» 10px/);
});

test("outlined type is read by its stroke, a fill colour other than the text colour by its fill", () => {
  page(`<p data-box="10,10,200,20" style="color: rgb(0, 0, 0); -webkit-text-fill-color: transparent; -webkit-text-stroke: 1px rgb(255, 0, 0)">01</p>
    <p data-box="10,40,200,20" style="color: rgb(0, 0, 0); -webkit-text-fill-color: rgb(0, 0, 255)">Filled blue</p>`);
  assert.deepEqual(probe({ composition: false }).texts.map((t) => t.ink), [[255, 0, 0, 1], [0, 0, 255, 1]]);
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

test("a tilt is laid flat for the spacing and put back as it was; a move or a scale is no tilt", () => {
  const window = page(`<div id="tilt" style="transform: matrix(0.99, -0.12, 0.12, 0.99, 0, 0)"></div>
    <div id="turn" style="rotate: 3deg"></div>
    <div id="depth" style="transform: matrix3d(0.98, 0, 0.16, 0, 0, 1, 0, 0, -0.16, 0, 0.98, 0, 0, 0, 0, 1)"></div>
    <div id="move" style="transform: matrix(1.03, 0, 0, 1.03, 12, 0)"></div>`);
  const [tilt, turn, depth, move] = ["tilt", "turn", "depth", "move"].map((id) => window.document.getElementById(id)!);
  assert.deepEqual([tilt, turn, depth, move].map((e) => isTilted(getComputedStyle(e!))), [true, true, true, false]);
  const restore = laidFlat();
  assert.equal(tilt!.style.getPropertyValue("transform"), "none");
  assert.equal(turn!.style.getPropertyPriority("rotate"), "important");
  restore();
  assert.equal(tilt!.style.getPropertyValue("transform"), "matrix(0.99, -0.12, 0.12, 0.99, 0, 0)");
  assert.equal(turn!.style.getPropertyValue("rotate"), "3deg");
  assert.equal(move!.style.getPropertyPriority("transform"), "");
});

test("copy laid outside its block, on the ground around it, is not held to the block's inset", () => {
  page(`<main><section data-box="0,0,1000,800">
    <div data-box="100,40,800,700" style="background-color: rgb(240, 230, 220)">
      <p data-box="70,120,19,400" style="position: absolute">Margin note beside the sheet</p>
      <p data-box="104,60,200,20">Copy close to the sheet edge</p>
    </div></section></main>`);
  const block = probe({ composition: false }).spacing.block.join();
  assert.match(block, /4px/, "copy inside the sheet is still held to its inset");
  assert.doesNotMatch(block, /0px/, "the note outside the sheet is not read as copy at its edge");
});

test("copy is measured by its lines, not by a child block stretched across its row", () => {
  const window = page(`<main><section data-box="0,0,1000,800">
    <p data-box="0,100,1000,44" style="display: grid; text-align: center"><span data-box="0,100,1000,20" data-text="450,100,100,20" style="display: block">Chapter three</span>The rooms</p>
  </section></main>`);
  const rect = window.Range.prototype.getBoundingClientRect;
  window.Range.prototype.getBoundingClientRect = function (this: Range) {
    const node = this.startContainer;
    // A range over a text node spans its glyphs; over an element, every box inside it, the stretched child's too.
    if (node.nodeType !== 3) return rect.call(this);
    const at = node.parentElement?.getAttribute("data-text") ?? "440,122,120,20";
    const [x = 0, y = 0, w = 0, h = 0] = at.split(",").map(Number);
    return new window.DOMRect(x, y, w, h);
  };
  assert.doesNotMatch(probe({ composition: false }).spacing.edge.join(), /Chapter three/);
});

test("on a phone copy keeps the phone's margin and inset, which a wide screen would break", () => {
  page(`<main><section data-box="0,0,390,400">
    <p data-box="20,30,300,20">Copy kept from the phone edge</p>
    <p data-box="10,100,300,20">Copy at the phone edge</p>
    <div data-box="20,200,350,100" style="background-color: rgb(200, 200, 200)"><p data-box="38,218,200,20">Copy in a phone card</p></div>
  </section></main>`, 390, 844);
  const { spacing } = probe({ composition: false });
  assert.deepEqual(spacing.edge, ["p «Copy at the phone edge» 10px"]);
  assert.deepEqual([spacing.block, spacing.band], [[], []]);
});

test("copy inks its text and what sits inline in it, not a comment or a blank, and bold copy from 18.66px is large", () => {
  page(`<p data-box="40,10,200,20">Line<!-- a note --><span> </span><b data-box="5,10,40,20" style="display: inline-block">chip</b></p>
    <p data-box="40,40,200,30" style="font-size: 19px; font-weight: 700">Bold at nineteen</p>
    <p data-box="40,80,200,30" style="font-size: 19px">Regular at nineteen</p>`);
  const m = probe({ composition: false });
  assert.ok(m.spacing.edge.includes("p «Line chip» 5px"), "the chip set inline widens the line it sits in");
  assert.deepEqual(m.texts.slice(-2).map((t) => t.large), [true, false]);
});

test("a line painted wholly outside its own box is read where it paints", () => {
  const window = page(`<div data-box="0,0,1000,800"><p data-box="10,10,200,20" data-text="300,300,80,20">Pushed away</p></div>`);
  const rect = window.Range.prototype.getBoundingClientRect;
  window.Range.prototype.getBoundingClientRect = function (this: Range) {
    const node = this.startContainer;
    if (node.nodeType !== 3) return rect.call(this);
    const [x = 0, y = 0, w = 0, h = 0] = node.parentElement!.getAttribute("data-text")!.split(",").map(Number);
    return new window.DOMRect(x, y, w, h);
  };
  probe({ composition: false });
  const [shown] = onScreen();
  assert.deepEqual([shown!.x, shown!.y, shown!.w, shown!.h], [300, 300, 80, 20]);
});

test("a caption keeps no distance from its own picture, copy beside a picture does", () => {
  page(`<main><section data-box="0,0,1000,800">
    <figure data-box="100,100,400,330"><img src="p.png" data-box="100,100,400,300"><figcaption data-box="100,405,300,20">Caption of its own picture</figcaption></figure>
    <p data-box="505,100,200,20">Copy beside the picture</p>
  </section></main>`);
  assert.deepEqual(probe({ composition: false }).spacing.beside, ["p «Copy beside the picture» 5px"]);
});

test("copy running along a rail or down a column is held to the block's inset across its run only", () => {
  const window = page(`<main><section data-box="0,0,1000,800">
    <div id="rail" data-box="100,100,400,200" style="background-color: rgb(200, 200, 200); overflow: hidden"><p data-box="102,140,600,20">A line running along the rail</p></div>
    <div id="column" data-box="600,100,300,200" style="background-color: rgb(200, 200, 200); overflow: hidden"><p data-box="630,102,200,400">A column running down</p></div>
    <div data-box="100,400,400,200" style="background-color: rgb(200, 200, 200); overflow: hidden"><p data-box="102,440,200,20">A line in a still frame</p></div>
  </section></main>`);
  Object.defineProperties(window.document.getElementById("rail")!, { scrollWidth: { value: 600 }, clientWidth: { value: 400 } });
  Object.defineProperties(window.document.getElementById("column")!, { scrollHeight: { value: 400 }, clientHeight: { value: 200 } });
  assert.deepEqual(probe({ composition: false }).spacing.block, ["div «A line in a still frame» 2px"]);
});

test("a band's signature reads through a lone wrapper to its row, and the body sets the size when no paragraph does", () => {
  page(`<main>
    <section data-box="0,0,1000,600"><div data-box="0,0,1000,500"><div data-box="0,0,500,500"></div><div data-box="500,0,500,500"></div></div></section>
    <section data-box="0,600,1000,600"><div data-box="0,600,1000,500"></div></section>
  </main>`);
  const c = probe({ composition: true }).composition!;
  assert.deepEqual(c.signatures, ["6|6", "12"]);
  assert.equal(c.body, 16);
});
