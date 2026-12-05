/** Solid sRGB colours stored alongside a chart when its palette must be reproducible. */
export interface GraphicInks {
  paper: string;
  ink: string;
  rule: string;
  series: readonly string[];
  sequential?: readonly string[];
  diverging?: readonly string[];
}

type ReadToken = (role: string, fallback: string) => string;

/** Read the same semantic roles for an inline drawing or a portable snapshot. */
export function resolveGraphicInks(dark: boolean, read: ReadToken, construction = false): GraphicInks {
  const role = (name: string, light: string, night: string) => read(name, dark ? night : light);
  return {
    paper: role("surface-default", "#ffffff", "#151515"),
    ink: role("text-default", "#151515", "#ffffff"),
    rule: role("border-strong", "#606060", "#b4b4b4"),
    series: [
      role(dark ? "action-primary-ink" : "action-primary", "#edbb28", "#edbb28"),
      role(dark ? "action-secondary-ink" : "action-secondary", "#232321", "#a0a0a0"),
      role(dark ? "action-tertiary-ink" : "action-tertiary", "#739397", "#8ca6aa"),
      ...(construction ? [] : [
        role("action-danger-ink", "#a34a40", "#dfa49e"),
        role("action-info-ink", "#395c69", "#8ea7b0"),
        role("action-success-ink", "#53734d", "#a4b99e"),
      ]),
    ],
  };
}

function mixSolid(from: string, to: string, percent: number) {
  const channel = (offset: number) => {
    const a = Number.parseInt(from.slice(offset, offset + 2), 16);
    const b = Number.parseInt(to.slice(offset, offset + 2), 16);
    return Math.round(a + (b - a) * percent / 100).toString(16).padStart(2, "0");
  };
  return "#" + channel(1) + channel(3) + channel(5);
}

function ramps({ paper, ink, rule, series, sequential, diverging }: GraphicInks, mix: typeof mixSolid) {
  const [primary, secondary] = series as readonly [string, string, ...string[]];
  const tint = (end: string, amount: number) => mix(paper, end, amount);
  return {
    paper, ink, rule, categorical: series,
    sequential: sequential ?? [14, 28, 42, 56, 70, 85, 100].map(weight => tint(primary, weight)),
    diverging: diverging ?? [secondary, tint(secondary, 66), tint(secondary, 38), tint(ink, 9), tint(primary, 38), tint(primary, 66), primary],
  };
}

export function solidChartPalette(inks: GraphicInks) {
  const hex = (v: unknown) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
  function valid(stops: unknown) {
    return Array.isArray(stops) && stops.length >= 2 && stops.length <= 32 && Array.from(stops).every(hex);
  }
  if (!inks || !valid(inks.series) || ![inks.paper, inks.ink, inks.rule].every(hex))
    throw new TypeError("Chart inks require solid six-digit hex colours and 2–32 series inks");
  if (inks.sequential !== undefined && !valid(inks.sequential))
    throw new TypeError("A sequential ramp needs 2–32 solid sRGB stops");
  if (inks.diverging !== undefined && (!valid(inks.diverging) || inks.diverging.length % 2 !== 1))
    throw new TypeError("A diverging ramp needs an odd number of solid sRGB stops around its centre");
  return ramps(inks, mixSolid);
}

// A static publication can change appearance before React runs, including with scripting disabled.
const cssRole = (name: string, fallback: string) => `var(--elea-color-${name}, ${fallback})`;
const day = resolveGraphicInks(false, cssRole);
const night = resolveGraphicInks(true, cssRole);
const series = day.series.map((paint, i) => `light-dark(${paint}, ${night.series[i]})`);
function inline(inks: GraphicInks) {
  return ramps({ ...inks, series }, (from, to, percent) => `color-mix(in srgb, ${from}, ${to} ${percent}%)`);
}
export const inlineChartPalettes = { light: inline(day), dark: inline(night) };
export const inlineConstructionPalette = { ...inlineChartPalettes.light, categorical: series.slice(0, 3) };

const cssPaints = new Set(Object.values(inlineChartPalettes).flatMap(p =>
  [p.paper, p.ink, p.rule, ...p.categorical, ...p.sequential, ...p.diverging]));

// Only expressions assembled here can travel through the inline SVG serializer.
export const isChartToken = (value: string) => cssPaints.has(value);
