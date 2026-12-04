import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { layered, LAYERS } from "../../../scripts/css.mjs";
import { encodeOpaquePNG } from "../../../scripts/opaque-png.mjs";
import { rasterize } from "../dist/src/fields/index.js";
import { compositions } from "../dist/src/fields/collection.js";

const directory = new URL("../dist/visuals/", import.meta.url);
mkdirSync(new URL("fields/", directory), { recursive: true });
const utilities = new Map();
// This is the studio's square reference frame. Only the displayed image is fetched by the browser.
const frame = { width: 256, height: 256 };
for (const { id, gradient } of compositions) {
  const path = "fields/" + id + ".png";
  writeFileSync(new URL(path, directory), encodeOpaquePNG(rasterize(gradient, frame), frame.width, frame.height));
  utilities.set("gradient-" + id, {
    "background-color": gradient.ground,
    "background-image": 'url("./' + path + '")',
    "background-repeat": "no-repeat",
    "background-size": "100% 100%",
  });
}
utilities.set("gradient-none", { "background-image": "none", "background-color": "transparent" });
const masks = new Map([
  ["mask-circle", "radial-gradient(circle closest-side, #000 calc(100% - 1px), transparent 100%)"],
  ["mask-none", "none"],
]);
for (const edge of ["top", "right", "bottom", "left"]) {
  masks.set("mask-fade-" + edge, "linear-gradient(to " + edge + ", #000 var(--elea-mask-start, 55%), transparent 100%)");
}
for (const [name, mask] of masks) utilities.set(name, { "-webkit-mask-image": mask, "mask-image": mask });
const css = Array.from(utilities, ([name, rule]) => {
  const declarations = Object.entries(rule).map(([property, value]) => "  " + property + ": " + value + ";");
  return ["." + name + " {", ...declarations, "}"].join("\n");
}).join("\n");
writeFileSync(new URL("visuals.css", directory), LAYERS + "\n" + layered("components", css));
writeFileSync(new URL("rules.json", directory), JSON.stringify(Object.fromEntries(utilities), null, 2));
copyFileSync(new URL("./visual-utilities.cjs", import.meta.url), new URL("plugin.cjs", directory));
writeFileSync(new URL("tailwind.css", directory), '@plugin "./plugin.cjs";\n');
