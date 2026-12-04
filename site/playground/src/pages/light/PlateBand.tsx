import { CardTitle } from "@alien6-studio/elea-ui";
import type { Composition } from "@alien6-studio/elea-tokens/fields/collection";
import type { ReactNode } from "react";
import { printColours, screenNames } from "./print.js";

export function PlateBand({ plate, children }: Readonly<{ plate: Composition; children: ReactNode }>) {
  const { swatches, titleInk } = printColours(plate.field);
  return (
    <div className="lf-band">
      <ol className="lf-swatches" aria-label="Centreline colours of the underlying field in sRGB, top to bottom">
        {swatches.map(({ position, hex, ink }) => (
          <li key={position} style={{ backgroundColor: hex, color: ink }}>
            <span>{position}%</span><code>{hex}</code>
          </li>
        ))}
      </ol>
      <div className="lf-print-field">
        {children}
        <span className="lf-screen-label" style={{ color: swatches[0]!.ink }}>{plate.field.material ? screenNames[plate.field.material.kind] : "Unprinted"}</span>
        <CardTitle as="h2" className="lf-band-title" style={{ color: titleInk }}>{plate.title}</CardTitle>
      </div>
    </div>
  );
}
