// Shared loader: finds ELEA, reads every direction and resolves the themes ELEA builds from it.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// skills/tools/lib.mjs: the skills live in elea/skills, ELEA is the repository around them.
export const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const elea = resolve(process.env.ELEA_ROOT ?? join(repo, ".."));

export async function loadElea() {
  const at = (path) => {
    const file = join(elea, path);
    if (!existsSync(file)) throw new Error(`ELEA build missing: ${file} (run npm run build in ${elea})`);
    return import(pathToFileURL(file).href);
  };
  const [brand, contrast, photo] = await Promise.all([
    at("packages/tokens/dist/src/brand.js"),
    at("packages/tokens/dist/src/contrast.js"),
    at("packages/media/dist/photographic/index.js"),
  ]);
  return { ...brand, ...contrast, ...photo };
}

export function directions(only) {
  const root = repo;
  return readdirSync(root)
    .filter((id) => existsSync(join(root, id, "direction.json")) && (!only?.length || only.includes(id)))
    .map((id) => ({ id, dir: join(root, id), direction: JSON.parse(readFileSync(join(root, id, "direction.json"), "utf8")) }));
}

/** Every theme a direction asks ELEA for: the page root, then one per chapter (chapter fields win). */
export function themes(direction, E) {
  const { edition, ...rest } = direction.theme;
  const base = { ...(edition ? E.editions[edition] : {}), ...rest };
  const merge = (over = {}) => ({ ...base, ...over, palette: { ...base.palette, ...over.palette } });
  return [
    { name: direction.id, chapter: null, input: base },
    ...direction.chapters.map((c) => ({ name: `${direction.id}-${c.id}`, chapter: c, input: merge(c.theme) })),
  ];
}

export const recipe = (operations) => ({ version: 1, space: "srgb", enabled: true, intensity: 1, dither: true, operations });
