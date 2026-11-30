import { measureSpace, roleContrast, sampleContrast, separation, type Rect } from "./analysis.js";
import { compose, designs, frame } from "./specimens.js";

const field = { x: 0, y: 0, width: 180, height: 120 };
const title = { x: 18, y: 16, width: 120, height: 15 };
const action = { x: 18, y: 94, width: 108, height: 18 };

function messageAt(y: number) {
  const message: Rect = { x: 18, y, width: 120, height: 18 };
  const space = measureSpace(field, [title, message, action]);
  return { field, title, message, action, space, before: separation(title, message), after: separation(message, action) };
}

/** Equal material and area, with the position of one field changed. */
export const gapCases = [messageAt(36), messageAt(72)] as const;
export const equalGapY = (title.y + title.height + action.y - gapCases[0].message.height) / 2;

/** Flat three-by-three square at the centre of a seven-by-seven sample grid. */
export const squareField = { x: 0, y: 0, width: 7, height: 7 };
export const square = { x: 2, y: 2, width: 3, height: 3 };
export const centreContrast = [1, 3].map(radius => {
  const cells = sampleContrast(squareField, "#ffffff", [{ rect: square, ink: "#000000" }], 7, 7).map(radius);
  return cells[24]!.value;
});

export function contrastSweep() {
  return [designs.ledger, designs.folio].map(design => {
    const specimen = compose(design);
    const field = sampleContrast(frame, specimen.palette.surface, specimen.regions);
    return Array.from({ length: 8 }, (_, index) => {
      const radius = index + 1;
      const cells = field.map(radius);
      const title = roleContrast(cells, specimen.title)!;
      const label = roleContrast(cells, specimen.kicker)!;
      return { radius, title, label, difference: title - label };
    });
  });
}

/** Match the distance between the centre and the outermost sample, in model units. */
export function resolutionComparison() {
  return [designs.ledger, designs.folio].map(design => {
    const { palette, regions, title, kicker } = compose(design);
    return [{ columns: 32, rows: 24, radii: [2, 4] }, { columns: 48, rows: 36, radii: [3, 6] }].map(({ columns, rows, radii }) => {
      const field = sampleContrast(frame, palette.surface, regions, columns, rows);
      return radii.map(radius => {
        const cells = field.map(radius);
        return roleContrast(cells, title)! - roleContrast(cells, kicker)!;
      });
    });
  });
}
