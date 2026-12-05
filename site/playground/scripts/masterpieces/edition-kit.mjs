// Compile the actual rendered edition into a portable sheet for the composition Studio.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, basename, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { reliefPlates } from "../../../docs/assets/masterpieces/relief.mjs";

const site = resolve(process.argv[2]);
const docs = fileURLToPath(new URL("../../../docs/assets/masterpieces/", import.meta.url));
const dir = join(site, "assets/masterpieces");
const origin = "https://elea.alien6.com";
const mime = { ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2" };
const hex = (rgb) => "#" + rgb.map((c) => c.toString(16).padStart(2, "0")).join("");
const nameOf = (key) =>
  key
    .replace(/^(?:im|ap|re)-/, "")
    .replace(/\.webp$/, "")
    .replaceAll("-", " ")
    .replace(/^./, (c) => c.toUpperCase());
const text = (key, label, initial, kind = "text") => ({ key, label, kind, initial });
const number = (key, label, initial, min, max, step = 1) => ({
  key,
  label,
  kind: "number",
  initial,
  min,
  max,
  step,
});
const choice = (key, label, options) => ({ key, label, kind: "choice", initial: options[0], options });
const row = (key, label, options, labels) => ({
  key,
  label,
  kind: "order",
  initial: options,
  options,
  labels,
});
const editions = process.argv[3] ? [process.argv[3]] : ["impressions", "aperture", "resonance"];
const pairSelectors = {
  impressions: [
    [".im-record", "Heading and account", 50],
    [".im-proof", "Photograph and proof text", 57],
  ],
  aperture: [
    [".incidence", "Text and section", 49],
    [".ap-bench", "Bevel and screen", 58],
    [".print-note", "Receiver heading and note", 54],
  ],
  resonance: [
    [".score", "Text and crossing", 47],
    [".re-end", "Return and construction", 56],
  ],
};
const palettes = {
  impressions: {
    ground: "#f0eadc",
    text: "#222638",
    red: "#a53c27",
    indigo: "#292a4b",
    vermilion: "#d54d31",
  },
  aperture: { ground: "#0a1012", text: "#ecece0" },
  resonance: { ground: "#181523", text: "#f2ecf6", acid: "#d6ff82" },
};
const keyOf = (file) => "masterpieces/" + file;
const setName = (el) =>
  el.querySelector("h1,h2")?.textContent.trim() ||
  el.querySelector(".eyebrow")?.textContent.trim() ||
  "Credits";

function addRegions({ main, node, group, edition }) {
  const blocks = [...main.querySelector(".elea-content").children];
  group(
    "sequence",
    "Reading order",
    "Regions",
    main,
    [row("order", "Region order", blocks.map(node), blocks.map(setName))],
    "order",
    { parent: node(blocks[0].parentElement) },
  );
  for (const [selector, label, ratio] of pairSelectors[edition]) {
    const el = main.querySelector(selector);
    group(
      "relation-" + el.classList[0],
      label,
      "Regions",
      el,
      [
        choice("layout", "Relationship", ["Authored", "Side by side", "Stacked"]),
        number("share", "First region (%)", ratio, 15, 85),
        number("gap", "Additional gap (px)", 0, 0, 96),
      ],
      "layout",
    );
  }
  // These regions intentionally overlap on a twelve-column grid. A second
  // grid controls the reading order independently of the overlapping films.
  if (edition === "impressions") {
    const fold = main.querySelector(".im-fold");
    group(
      "flight-order",
      "Flight records",
      "Regions",
      fold,
      [row("order", "Record order", [...fold.children].map(node), [...fold.children].map(setName))],
      "order",
      { parent: node(fold) },
    );
    for (const [selector, label, start, span] of [
      [".bay-print", "Payload bay", 1, 6],
      [".free-print", "Free-flight window", 6, 4],
      [".flight.second .flight-copy", "Columbia text", 8, 5],
    ]) {
      const el = main.querySelector(selector);
      group(
        "region-" + node(el),
        label,
        "Grid placement",
        el,
        [number("start", "Starting column", start, 1, 12), number("span", "Column span", span, 1, 12)],
        "placement",
      );
    }
  }
}

function addText({ main, doc, node, group }) {
  for (const el of main.querySelectorAll("h1,h2,p,figcaption,summary,a,button,label")) {
    if (el.closest("[aria-hidden=true]") || el.matches("#play")) continue;
    const walker = doc.createTreeWalker(el, doc.defaultView.NodeFilter.SHOW_TEXT);
    const fields = [],
      nodes = [];
    while (walker.nextNode()) {
      const t = walker.currentNode;
      if (
        !t.textContent.trim() ||
        t.parentElement.closest("[aria-hidden=true]") ||
        t.parentElement.closest("h1,h2,p,figcaption,summary,a,button,label") !== el
      )
        continue;
      const parent = t.parentElement,
        index = [...parent.childNodes].indexOf(t);
      const key = "run" + fields.length;
      nodes.push([key, node(parent), index]);
      fields.push(text(key, fields.length ? "Text " + (fields.length + 1) : "Text", t.textContent));
    }
    if (fields.length)
      group("copy-" + node(el), el.textContent.trim().slice(0, 55), "Text", el, fields, "text", { nodes });
  }
}

async function indexImages({ main, page, asset, resources, group, node }) {
  const images = new Map();
  for (const el of main.querySelectorAll("img[src],source[srcset]")) {
    const prop = el.tagName === "IMG" ? "src" : "srcset";
    const key = await asset(new URL(el.getAttribute(prop), origin + page).pathname);
    el.setAttribute(prop, resources[key]);
    el.dataset.editionImage = key;
    if (!images.has(key)) images.set(key, el);
    if (el.tagName === "IMG" && el.alt)
      group(
        "alt-" + node(el),
        el.alt.slice(0, 55),
        "Image descriptions",
        el,
        [text("alt", "Alternative text", el.alt)],
        "alt",
      );
  }
  return images;
}

async function addPrintingPlates({ main, group, asset }, images) {
  const originalPortrait = await asset("/assets/photographs/portrait.png");
  for (const [id, label, el, key] of [
    ["portrait-source", "Portrait photograph", ".im-sitter", originalPortrait],
    ["deck-source", "Flight deck photograph", ".deck-base", keyOf("cockpit.webp")],
  ])
    group(
      id,
      label,
      "Photographs",
      main.querySelector(el),
      [text("image", "Replace photograph", "", "image")],
      "image",
      { resource: key },
    );
  for (const [name, plate] of Object.entries(reliefPlates)) {
    const key = keyOf(name + ".webp"),
      el = images.get(key);
    group(
      name,
      nameOf(name),
      "Printing plates",
      el,
      [
        text("ink", "Ink", hex(plate.pigment), "color"),
        text("paper", "Paper", hex(plate.paper), "color"),
        number("tone", "Continuous tone (%)", 62, 0, 100),
        number("frequency", "Line frequency", 1.47, 0.15, 3, 0.01),
        number("photoScale", "Photograph scale inside cut (%)", 100, 25, 250),
        number("photoX", "Photograph offset X (%)", 0, -100, 100),
        number("photoY", "Photograph offset Y (%)", 0, -100, 100),
        text("cut", "Cut contour (SVG path)", plate.outline, "path"),
      ],
      "relief",
      {
        resource: key,
        source: plate.source.startsWith("..") ? originalPortrait : keyOf(plate.source),
        plate,
      },
    );
  }
  group(
    "negative",
    "Negative screen",
    "Printing plates",
    main.querySelector(".im-backplate"),
    [
      text("ink", "Ink", "#252059", "color"),
      text("paper", "Paper", "#f9ceab", "color"),
      number("pitch", "Screen pitch (px)", 8.3, 2, 20, 0.1),
    ],
    "screen",
    { resource: keyOf("negative.webp"), source: originalPortrait },
  );
}

function addPhotographs({ bindings, group }, images) {
  for (const [key, el] of images) {
    if (bindings.some((b) => b.resource === key)) continue;
    group(
      "image-" + basename(key, extname(key)),
      nameOf(basename(key, extname(key))),
      "Photographs",
      el,
      [text("image", "Replace image", "", "image")],
      "image",
      { resource: key },
    );
  }
}

function addLayers({ main, node, group }) {
  const stacks = [...main.querySelectorAll("[data-elea-layers], .deck-sheet, .re-emulsion, .re-seam")];
  for (const stack of stacks) {
    const children = [...stack.children],
      names = children.map((el) => nameOf(el.classList[0] || basename(el.dataset.editionImage || "Image")));
    if (children.length > 1)
      group(
        "stack-" + node(stack),
        (stack.closest("figure")?.querySelector("figcaption")?.textContent ||
          setName(stack.closest("section") ?? stack.parentElement)) + " · layers",
        "Layers",
        stack.parentElement,
        [row("order", "Back to front", children.map(node), names)],
        "paint-order",
        { parent: node(stack) },
      );
  }
  const layers = new Set([...stacks.flatMap((s) => [...s.children]), ...main.querySelectorAll("figure img")]);
  for (const el of layers) {
    const label = nameOf(
      el.classList[0] || basename(el.dataset.editionImage || el.parentElement.classList[0] || "Image"),
    );
    group(
      "layer-" + node(el),
      label,
      "Layers",
      el,
      [
        number("opacity", "Opacity (%)", 100, 0, 100),
        choice("blend", "Blend mode", [
          "Authored",
          "normal",
          "multiply",
          "screen",
          "overlay",
          "darken",
          "lighten",
          "difference",
          "luminosity",
        ]),
        number("x", "Horizontal offset (%)", 0, -100, 100),
        number("y", "Vertical offset (%)", 0, -100, 100),
        number("scale", "Scale (%)", 100, 10, 250),
        number("angle", "Additional rotation (°)", 0, -180, 180),
        text("mask", "Clip polygon (x% y%, …)", "", "polygon"),
      ],
      "layer",
    );
  }
}

async function addInstrument({ edition, main, group, asset }) {
  if (edition === "aperture") {
    group(
      "light",
      "Incident light",
      "Instrument",
      main.querySelector(".ap-bench"),
      [
        number("angle", "Initial angle (°)", 0, -24, 24, 12),
        number("distance", "Receiver depth", 1.9, 1.4, 4, 0.1),
      ],
      "instrument",
      { target: "#incidence", event: "edition:light" },
    );
    for (const a of [-24, -12, 0, 12, 24])
      for (const f of ["exposure-" + a, "torsion-detail" + (a ? "-" + a : "")])
        await asset("/assets/masterpieces/" + f + ".webp");
  }
  if (edition === "resonance")
    group(
      "weave",
      "Coupled oscillators",
      "Instrument",
      main.querySelector(".phase-plane"),
      [
        number("phase", "Initial phase (°)", 90, 0, 360),
        number("count", "Filaments", 83, 2, 120),
        number("speed", "Cycle speed (degrees/s)", 22, 2, 90),
        choice("winding", "Winding ratio", ["2 : 3", "3 : 5", "1 : 4"]),
      ],
      "instrument",
      { target: ".phase-plane canvas", event: "edition:weave" },
    );
}

async function compile(edition) {
  const page = "/research/studio-editions/" + edition + "/";
  const dom = new JSDOM(await readFile(join(site, page, "index.html"), "utf8"), { url: origin + page });
  const doc = dom.window.document,
    main = doc.querySelector("main.edition");
  const groups = [],
    resources = {},
    bindings = [],
    backgrounds = new Set();
  function node(el) {
    if (el.dataset.editionNode) return el.dataset.editionNode;
    // Derive an address from the authored tree, independent of which inspector
    // visits first or which words the editor types.
    const address = [];
    for (let at = el; at && at !== main.parentElement; at = at.parentElement) {
      if (at.id) {
        address.unshift(at.id);
        break;
      }
      const siblings = [...at.parentElement.children].filter((other) => other.localName === at.localName);
      address.unshift(at.localName + "-" + (siblings.indexOf(at) + 1));
    }
    el.dataset.editionNode = address.join("/");
    return el.dataset.editionNode;
  }
  function group(id, label, category, el, fields, op, extra = {}) {
    groups.push({ id, label, category, node: node(el), fields });
    bindings.push({ id, op, ...extra });
  }
  async function asset(path) {
    const key = path.slice("/assets/".length);
    if (!resources[key])
      resources[key] =
        "data:" + mime[extname(path)] + ";base64," + (await readFile(join(site, path))).toString("base64");
    return key;
  }
  const model = { edition, page, doc, main, node, group, asset, resources, bindings };
  addRegions(model);
  group(
    "palette",
    "Page inks",
    "Print",
    main,
    Object.entries(palettes[edition]).map(([key, v]) => text(key, nameOf(key), v, "color")),
    "palette",
  );
  addText(model);
  const images = await indexImages(model);
  if (edition === "impressions") await addPrintingPlates(model, images);
  addPhotographs(model, images);
  addLayers(model);
  await addInstrument(model);
  for (const link of main.querySelectorAll("a[href]"))
    if (!link.getAttribute("href").startsWith("#")) link.setAttribute("href", link.href);
  async function stylesheet(path) {
    let css = await readFile(join(site, path), "utf8");
    for (const [token, file] of css.matchAll(/@import\s+["']([^"']+)["'];/g))
      css = css.replace(token, await stylesheet(new URL(file, origin + path).pathname));
    for (const [token, argument] of css.matchAll(/url\(([^()]*)\)/g)) {
      const value = argument.trim();
      const quoted = (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"));
      const file = quoted ? value.slice(1, -1) : value;
      if (/^(data:|#)/.test(file)) continue;
      const target = new URL(file, origin + path).pathname;
      const keyPath = target.slice("/assets/".length);
      // The collection and the editions share CSS. Embed plates used by this sheet.
      if (
        target.startsWith("/assets/masterpieces/") &&
        !images.has(keyPath) &&
        !bindings.some((b) => b.resource === keyPath)
      ) {
        css = css.replace(token, "none");
        continue;
      }
      if (target.startsWith("/assets/masterpieces/")) backgrounds.add(keyPath);
      const key = await asset(target);
      css = css.replace(
        token,
        target.startsWith("/assets/masterpieces/")
          ? "var(--plate-" + basename(key, extname(key)) + ")"
          : 'url("' + resources[key] + '")',
      );
    }
    return css;
  }
  const sheets = [];
  for (const el of doc.querySelectorAll("head link[rel=stylesheet]"))
    sheets.push(await stylesheet(new URL(el.href).pathname));
  const runtime = fileURLToPath(new URL("../../src/spatial-studio/editions/reader.mjs", import.meta.url));
  const bundle = await build({
    stdin: {
      contents:
        "import { mount } from " +
        JSON.stringify(runtime) +
        "; import " +
        JSON.stringify(join(docs, edition + ".mjs")) +
        "; mount();",
      resolveDir: docs,
    },
    bundle: true,
    format: "iife",
    write: false,
    minify: true,
    logLevel: "silent",
  });
  const json = (id, obj) =>
    '<script type="application/json" id="' +
    id +
    '">' +
    JSON.stringify(obj).replaceAll("<", String.raw`\u003c`) +
    "</script>";
  // Fonts are already embedded in CSS. The reader needs only artwork assets.
  for (const key of Object.keys(resources))
    if (!key.startsWith("masterpieces/") && !key.startsWith("photographs/")) delete resources[key];
  const html =
    '<!doctype html><html lang="en" class="elea-site" data-site-font="elea" data-theme="light" data-elea-theme="site" data-elea-layout="spatial" data-elea-width="content"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    nameOf(edition) +
    "</title><style>" +
    sheets.join("\n") +
    "</style></head><body>" +
    main.outerHTML +
    json("edition-values", {}) +
    json("edition-proofs", {}) +
    json("edition-model", { groups, bindings, resources, backgrounds: [...backgrounds] }) +
    "<script>" +
    bundle.outputFiles[0].text.replaceAll(/<\/script/gi, String.raw`<\/script`) +
    "</script></body></html>";
  await mkdir(join(dir, "sheets"), { recursive: true });
  const revision = createHash("sha256").update(JSON.stringify({ groups, bindings })).digest("hex");
  await writeFile(
    join(dir, "sheets", edition + ".json"),
    JSON.stringify({ edition, revision, groups, html }),
  );
}
for (const edition of editions) await compile(edition);
