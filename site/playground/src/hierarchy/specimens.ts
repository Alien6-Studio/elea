import { alignment, colourDifference, contrast, measureSpace, roleContrast, sampleContrast, separation, targetDimensions, type ColourRegion } from "./analysis.js";

export interface Design {
  readonly titleSize: number;
  readonly inset: number;
  readonly layout: "ledger" | "folio";
  readonly palette: "paper" | "night";
  readonly corners: "square" | "soft";
  readonly density: "compact" | "reading";
  readonly motion: "instant" | "transition";
}

export const designs = {
  ledger: { titleSize: 50, inset: 28, layout: "ledger", palette: "paper", corners: "square", density: "reading", motion: "instant" },
  folio: { titleSize: 44, inset: 36, layout: "folio", palette: "night", corners: "soft", density: "compact", motion: "transition" },
} as const satisfies Record<string, Design>;

const palettes = {
  paper: { surface: "#f8f6ef", ink: "#191c1e", muted: "#4e5353", image: "#dddcd5", line: "#54534f", action: "#252c29", onAction: "#ffffff" },
  night: { surface: "#1a2021", ink: "#fbf7ea", muted: "#b3b9b6", image: "#373e3b", line: "#b8bdb4", action: "#e0c164", onAction: "#1a2021" },
} as const;

export const frame = { x: 0, y: 0, width: 480, height: 360 } as const;
export const surroundRadii = [1, 3] as const;

/** The specimen is composed in one declared coordinate system before browser scaling. */
export function compose(design: Design) {
  const { titleSize, inset, density, layout } = design;
  const palette = palettes[design.palette];
  const folio = layout === "folio";
  const titleY = folio ? 65 : 97;
  const rail = 276;
  const innerWidth = frame.width - 2 * inset;
  const title = { x: inset, y: titleY, width: titleSize * (folio ? 6.2 : 3.4), height: titleSize * (folio ? 1 : 2) };
  const kicker = { x: inset, y: 35, width: 183, height: 12 };
  const image = folio
    ? { x: inset, y: 141, width: innerWidth, height: 122 }
    : { x: rail, y: 75, width: frame.width - rail - inset, height: 221 };
  const bodyLine = density === "reading" ? 20 : 16;
  const notes = { x: inset, y: folio ? 273 : 229, width: 214, height: 2 * bodyLine };
  const action = { x: inset, y: 317, width: 128, height: density === "reading" ? 32 : 22 };
  const regions: ColourRegion[] = [
    { rect: image, ink: palette.image }, { rect: kicker, ink: palette.muted }, { rect: title, ink: palette.ink },
    { rect: notes, ink: palette.ink }, { rect: action, ink: palette.action },
  ];
  return {
    design, palette, title, kicker, image, notes, action, regions, bodyLine,
    guides: { x: folio ? [inset, frame.width - inset] : [inset, rail, frame.width - inset], y: [35, 75, 141, 273, 317] },
    radius: design.corners === "soft" ? 16 : 0,
  };
}

export type Specimen = ReturnType<typeof compose>;

export function inspect(specimen: Specimen) {
  const { title, kicker, palette, regions, design, action, image, guides } = specimen;
  const space = measureSpace(frame, regions.map(region => region.rect));
  const field = sampleContrast(frame, palette.surface, regions);
  const surrounds = surroundRadii.map(radius => {
    const cells = field.map(radius);
    const primary = roleContrast(cells, title);
    const secondary = roleContrast(cells, kicker);
    return { radius, cells, primary, secondary, difference: primary === null || secondary === null ? null : primary - secondary };
  });
  return {
    space, surrounds, cell: { width: field.width, height: field.height },
    titleContrast: contrast(palette.ink, palette.surface),
    secondaryContrast: contrast(palette.muted, palette.surface),
    actionContrast: contrast(palette.onAction, palette.action),
    colourDifference: colourDifference(palette.ink, palette.muted),
    typeRatio: design.titleSize / 12,
    align: alignment(title, { x: guides.x[0]!, y: guides.y[1]! }),
    separation: separation(title, image),
    target: targetDimensions(action),
  };
}

export type Reading = ReturnType<typeof inspect>;
