import { isChartToken } from "./inks.js";
import { coordinate, type Mark, type Scene } from "./scene.js";

const xml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
function paint(value: string) {
  if (!isChartToken(value) && !/^(?:#[a-f\d]{3,8}|[a-z]+|(?:rgb|hsl)a?\([+\-.,% \d/]+\))$/i.test(value))
    throw new TypeError("Expected a portable solid paint");
  return value;
}
function element(mark: Mark): string {
  const n = coordinate;
  if (mark.kind === "viewport") {
    const { x, y, width, height } = mark.frame;
    return `<svg x="${n(x)}" y="${n(y)}" width="${n(width)}" height="${n(height)}" viewBox="${n(x)} ${n(y)} ${n(width)} ${n(height)}" overflow="hidden" aria-hidden="true">${mark.marks.map(element).join("")}</svg>`;
  }
  if (mark.kind === "text")
    return `<text x="${n(mark.x)}" y="${n(mark.y)}" fill="${paint(mark.ink)}" font-size="${n(mark.size)}" text-anchor="${xml(mark.align ?? "start")}">${xml(mark.text)}</text>`;
  const attributes =
    `fill="${paint(mark.fill ?? "none")}" stroke="${paint(mark.stroke ?? "none")}" stroke-width="${n(mark.weight ?? 1)}"` +
    (mark.fieldFill ? ' data-elea-field-fill=""' : "") +
    (mark.opacity === undefined ? "" : ` opacity="${n(mark.opacity)}"`) +
    (mark.dash ? ` stroke-dasharray="${xml(mark.dash)}"` : "");
  if (mark.kind === "point")
    return `<circle cx="${n(mark.x)}" cy="${n(mark.y)}" r="${n(mark.radius)}" ${attributes}/>`;
  if (mark.kind === "rect")
    return `<rect x="${n(mark.x)}" y="${n(mark.y)}" width="${n(mark.width)}" height="${n(mark.height)}" ${attributes}/>`;
  return `<path d="${xml(mark.d)}" ${attributes}/>`;
}
function legendRows(scene: Scene) {
  let x = 16,
    y = coordinate(scene.height) + 6;
  const rows: string[] = [];
  for (const entry of scene.legend) {
    const chars = Math.max(8, Math.floor((scene.width - 66) / 7.6));
    const label = entry.label.length > chars ? entry.label.slice(0, chars - 1) + "…" : entry.label;
    const width = 42 + Array.from(label).length * 7.6;
    if (x > 16 && x + width > scene.width - 8) {
      x = 16;
      y += 21;
    }
    const key = legendKey(scene, entry, x, y);
    rows.push(
      `<g><title>${xml(entry.label)}</title>${key}<text x="${coordinate(x + 22)}" y="${y}" font-size="12" fill="${paint(scene.ink)}">${xml(label)}</text></g>`,
    );
    x += width;
  }
  return { svg: rows.join(""), end: rows.length ? y + 16 : scene.height };
}
export function drawScene(scene: Scene, id = "elea-graphic", compact = false) {
  if (!/^[a-zA-Z][\w-]*$/.test(id)) throw new TypeError("Invalid SVG id");
  const { clip } = scene,
    width = coordinate(scene.width),
    legend = legendRows(scene);
  const height = coordinate(legend.end + 10),
    font = '"ELEA Sans", system-ui, sans-serif';
  const paper = scene.paper === "none" ? "" : `<rect width="100%" height="100%" fill="${paint(scene.paper)}"/>`;
  const box = compact ? [clip.x, clip.y, clip.width, clip.height] : [0, 0, width, height];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${coordinate(box[2]!)}" height="${coordinate(box[3]!)}" viewBox="${box.map(coordinate).join(" ")}" role="img" aria-labelledby="${id}-title ${id}-desc" style="max-width:100%;height:auto;font-family:${xml(font)};font-variant-numeric:tabular-nums"><title id="${id}-title">${xml(scene.title)}</title><desc id="${id}-desc">${xml(scene.source)}. ${xml(scene.legend.map((e) => e.label).join(", "))}</desc><defs><clipPath id="${id}-plot"><rect x="${coordinate(clip.x)}" y="${coordinate(clip.y)}" width="${coordinate(clip.width)}" height="${coordinate(clip.height)}"/></clipPath></defs>${compact ? "" : paper + scene.background.map(element).join("")}<g clip-path="url(#${id}-plot)">${scene.marks.map(element).join("")}</g>${compact ? "" : scene.foreground.map(element).join("") + legend.svg}</svg>`;
  return { svg, box: box.map(coordinate).join(" ") };
}
export function sceneSVG(scene: Scene, id = "elea-graphic", compact = false) {
  return drawScene(scene, id, compact).svg;
}

function legendKey(scene: Scene, entry: Scene["legend"][number], x: number, y: number) {
  const cx = coordinate(x + 8),
    cy = y - 4;
  let glyph = "";
  if (entry.symbol === "circle") glyph = `<circle cx="${cx}" cy="${cy}" r="2.7" fill="${paint(entry.ink)}"/>`;
  if (entry.symbol === "square")
    glyph = `<rect x="${cx - 2.7}" y="${cy - 2.7}" width="5.4" height="5.4" fill="${paint(entry.ink)}"/>`;
  if (entry.symbol === "diamond") glyph = `<path d="M${cx} ${cy - 3}l3 3-3 3-3-3z" fill="${paint(entry.ink)}"/>`;
  const line = `<path d="M${coordinate(x)} ${cy}h16" stroke="${paint(entry.ink)}" stroke-width="2" stroke-dasharray="${xml(entry.dash || "none")}"/>`;
  let key = line + glyph;
  if (entry.sample === "point") key = glyph;
  if (entry.sample === "fill")
    key = `<rect x="${coordinate(x)}" y="${cy - 4}" width="16" height="8" fill="${paint(entry.ink)}" stroke="${paint(scene.rule)}" stroke-width="0.6"/>`;
  if (entry.sample === "interval")
    key = `<path d="M${cx} ${cy - 6}v12m-3 0h6m-6 -12h6" fill="none" stroke="${paint(entry.ink)}"/>` + glyph;
  if (entry.sample === "band")
    key =
      `<rect x="${coordinate(x)}" y="${cy - 4}" width="16" height="8" fill="${paint(entry.ink)}" opacity="0.22"/>` +
      glyph;
  return key;
}
