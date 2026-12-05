import { reliefCoverage, screenCoverage } from "../../../../docs/assets/masterpieces/relief.mjs";
const { groups, bindings, resources, backgrounds } = JSON.parse(
  document.getElementById("edition-model").textContent,
);
const assets = new Map(Object.entries(resources));
globalThis.editionAsset = (key) => assets.get(key);
const main = document.querySelector("main.edition");
const nodes = new Map(
  [...document.querySelectorAll("[data-edition-node]")].map((el) => [el.dataset.editionNode, el]),
);
const groupById = new Map(groups.map((g) => [g.id, g]));
const defaults = (group) => Object.fromEntries(group.fields.map((f) => [f.key, f.initial]));
const inkRGB = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
function setImage(key, url) {
  assets.set(key, url);
  for (const el of main.querySelectorAll("[data-edition-image]")) {
    if (el.dataset.editionImage !== key) continue;
    el.setAttribute(el.tagName === "SOURCE" ? "srcset" : "src", url);
  }
  if (backgrounds.includes(key))
    main.style.setProperty("--plate-" + key.split("/").pop().split(".")[0], 'url("' + url + '")');
}
async function print(binding, settings, source) {
  const image = new Image();
  image.src = source;
  await image.decode();
  const plate = binding.plate;
  const canvas = document.createElement("canvas");
  canvas.width = plate?.width ?? 1152;
  canvas.height = plate?.height ?? 1152;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const scale = (settings.photoScale ?? 100) / 100;
  const x = canvas.width * ((1 - scale) / 2 + (settings.photoX ?? 0) / 100);
  const y = canvas.height * ((1 - scale) / 2 + (settings.photoY ?? 0) / 100);
  ctx.drawImage(image, x, y, canvas.width * scale, canvas.height * scale);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height),
    data = pixels.data;
  const ink = inkRGB(settings.ink),
    paper = inkRGB(settings.paper);
  for (let y = 0; y < canvas.height; y++)
    for (let x = 0; x < canvas.width; x++) {
      const k = 4 * (y * canvas.width + x);
      const light = (0.2126 * data[k] + 0.7152 * data[k + 1] + 0.0722 * data[k + 2]) / 255;
      const density = plate
        ? reliefCoverage(light, x, y, settings.tone / 100, settings.frequency)
        : screenCoverage(light, x, y, settings.pitch, true);
      for (let c = 0; c < 3; c++) data[k + c] = paper[c] + (ink[c] - paper[c]) * density;
    }
  ctx.putImageData(pixels, 0, 0);
  if (!plate) return canvas.toDataURL("image/png");
  const [vx, vy, vw, vh] = plate.viewBox.split(" ").map(Number);
  const mask = document.createElement("canvas");
  mask.width = canvas.width;
  mask.height = canvas.height;
  const m = mask.getContext("2d");
  m.scale(canvas.width / vw, canvas.height / vh);
  m.translate(-vx, -vy);
  m.fill(new Path2D(settings.cut));
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(mask, 0, 0);
  const { left, top, width, height } = plate.crop;
  const cut = document.createElement("canvas");
  cut.width = width;
  cut.height = height;
  cut.getContext("2d").drawImage(canvas, left, top, width, height, 0, 0, width, height);
  return cut.toDataURL("image/png");
}
function orderLayers(g, b, s, values) {
  const changed = Object.hasOwn(values, g.id + ".order");
  const parent = nodes.get(b.parent);
  parent.style.isolation = changed ? "isolate" : "";
  s.order.forEach((id, i) => {
    const layer = nodes.get(id);
    layer.style.removeProperty("position");
    if (changed && getComputedStyle(layer).position === "static") layer.style.position = "relative";
    layer.style.zIndex = changed ? String(i) : "";
  });
}
function transformLayer(el, s) {
  el.style.opacity = s.opacity === 100 ? "" : String(s.opacity / 100);
  el.style.mixBlendMode = s.blend === "Authored" ? "" : s.blend;
  el.style.transform =
    s.x || s.y || s.angle || s.scale !== 100
      ? "translate(" + s.x + "%," + s.y + "%) rotate(" + s.angle + "deg) scale(" + s.scale / 100 + ")"
      : "";
  el.style.clipPath = s.mask ? "polygon(" + s.mask + ")" : "";
}

export function mount() {
  const style = document.createElement("style");
  document.head.append(style);
  const layoutRules = new Map(),
    generations = new Map(),
    jobs = new Map();
  let previous = {};
  for (const [key, url] of assets)
    if (backgrounds.includes(key))
      main.style.setProperty("--plate-" + key.split("/").pop().split(".")[0], 'url("' + url + '")');
  function placeRegion(g, s) {
    const rule =
      '@container studio (min-width:45.01rem){#main [data-edition-node="' +
      g.node +
      '"]{grid-column:' +
      s.start +
      " / span " +
      Math.min(s.span, 13 - s.start) +
      "}}";
    layoutRules.set(
      g.id,
      s.start !== g.fields[0].initial || s.span !== g.fields[1].initial ? rule : "",
    );
    style.textContent = [...layoutRules.values()].join("\n");
  }
  function layoutRegions(g, el, s, values) {
    const selector = '.edition [data-edition-node="' + g.node + '"]';
    const changed = s.layout !== "Authored" || Object.hasOwn(values, g.id + ".share");
    const grid =
      s.layout === "Stacked"
        ? "minmax(0,1fr)"
        : "minmax(0," + s.share + "fr) minmax(0," + (100 - s.share) + "fr)";
    let rule = selector + "{display:grid;grid-template-columns:" + grid + "}";
    if (s.layout !== "Stacked") rule = "@container studio (min-width:45.01rem){" + rule + "}";
    layoutRules.set(g.id, changed ? rule : "");
    style.textContent = [...layoutRules.values()].join("\n");
    el.style.removeProperty("gap");
    // Measure the authored gap after layout, preserving its original units.
    if (s.gap) {
      const css = getComputedStyle(el);
      const extra = (value) =>
        value === "normal" ? s.gap + "px" : "calc(" + value + " + " + s.gap + "px)";
      el.style.gap = extra(css.rowGap) + " " + extra(css.columnGap);
    }
  }
  function updatePrint(b, g, s, printed, pending) {
    const revision = (generations.get(b.id) ?? 0) + 1;
    generations.set(b.id, revision);
    const changed =
      g.fields.some((f) => s[f.key] !== f.initial) || assets.get(b.source) !== resources[b.source];
    jobs.delete(b.id);
    if (!changed) setImage(b.resource, resources[b.resource]);
    else if (printed[b.resource]) setImage(b.resource, printed[b.resource]);
    else {
      const job = print(b, s, assets.get(b.source)).then((image) => {
        if (generations.get(b.id) === revision) setImage(b.resource, image);
      });
      jobs.set(b.id, job);
      pending.push(job);
    }
  }
  function applyBinding(b, values, printed, pending) {
    const g = groupById.get(b.id),
      el = nodes.get(g.node),
      s = defaults(g);
    for (const f of g.fields) s[f.key] = values[g.id + "." + f.key] ?? f.initial;
    switch (b.op) {
      case "text":
        for (const [key, n, i] of b.nodes) nodes.get(n).childNodes[i].textContent = s[key];
        break;
      case "alt":
        el.alt = s.alt;
        break;
      case "palette":
        for (const f of g.fields) el.style.setProperty("--" + f.key, s[f.key]);
        break;
      case "order":
        for (const id of s.order) nodes.get(b.parent).append(nodes.get(id));
        break;
      case "paint-order":
        orderLayers(g, b, s, values);
        break;
      case "layer":
        transformLayer(el, s);
        break;
      case "placement":
        placeRegion(g, s);
        break;
      case "layout":
        layoutRegions(g, el, s, values);
        break;
      case "screen":
      case "relief":
        updatePrint(b, g, s, printed, pending);
        break;
      case "instrument":
        document.querySelector(b.target).dispatchEvent(new CustomEvent(b.event, { detail: s }));
        break;
    }
  }
  async function apply(values, printed = {}) {
    const last = previous;
    previous = values;
    const dirty = new Set(),
      sourceChanges = new Set(),
      pending = [];
    for (const g of groups)
      if (g.fields.some((f) => values[g.id + "." + f.key] !== last[g.id + "." + f.key])) dirty.add(g.id);
    for (const b of bindings)
      if (b.op === "image" && dirty.has(b.id)) {
        setImage(b.resource, values[b.id + ".image"] || resources[b.resource]);
        sourceChanges.add(b.resource);
      }
    for (const b of bindings) {
      if (!dirty.has(b.id) && !sourceChanges.has(b.source)) continue;
      applyBinding(b, values, printed, pending);
    }
    await Promise.all(pending);
  }
  globalThis.editionReader = {
    apply,
    async proofs(values) {
      await apply(values);
      await Promise.all(jobs.values());
      if (previous !== values)
        throw new Error("Composition changed during export. Export the current version again.");
      const result = {};
      for (const b of bindings)
        if ((b.op === "screen" || b.op === "relief") && assets.get(b.resource) !== resources[b.resource])
          result[b.resource] = assets.get(b.resource);
      return result;
    },
    focus(id) {
      const g = groupById.get(id);
      if (g) {
        const box = nodes.get(g.node).getBoundingClientRect();
        globalThis.scrollTo({
          top: globalThis.scrollY + box.top - Math.max(0, (innerHeight - box.height) / 2),
          behavior: "instant",
        });
      }
    },
  };
  globalThis.editionReady = apply(
    JSON.parse(document.getElementById("edition-values").textContent),
    JSON.parse(document.getElementById("edition-proofs").textContent),
  );
}
