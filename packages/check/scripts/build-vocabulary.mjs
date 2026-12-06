// Writes dist/vocabulary.json: the ELEA vocabulary read from the sources of the packages this checker ships with.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { collectVocabulary } from "../dist/vocabulary.js";

const packages = new URL("../../", import.meta.url).pathname;
const roots = ["tokens", "ui/src", "media/src", "graphics/src", "content-viewer/src"].map((dir) => join(packages, dir));

function walk(dir, found = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!["node_modules", "scripts", "test"].includes(entry.name) && !entry.name.startsWith(".")) walk(path, found);
    } else if (/\.(?:css|ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$|\.d\.ts$/.test(entry.name)) found.push(path);
  }
  return found;
}

const sources = roots.flatMap((root) => walk(root)).map((path) => ({ path, text: readFileSync(path, "utf8") }));
const vocabulary = collectVocabulary(sources);
writeFileSync(new URL("../dist/vocabulary.json", import.meta.url), `${JSON.stringify(vocabulary)}\n`);
console.log(`vocabulary: ${Object.keys(vocabulary.attributes).length} attributes, ${vocabulary.classes.length} classes, ${vocabulary.properties.length} properties from ${sources.length} sources`);
