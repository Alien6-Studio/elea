"use client";
import { useMemo } from "react";
import { rasterize, type Field } from "@alien6-studio/elea-tokens/fields";

/** An R06 field sampled into an SVG paint server. Import only when a chart uses a decorative fill. */
export function FieldPaint({
  field,
  resolution = 48,
  id,
}: Readonly<{
  field: Field;
  resolution?: number;
  id?: string;
}>) {
  const paths = useMemo(() => {
    if (!Number.isInteger(resolution) || resolution < 8 || resolution > 128)
      throw new RangeError("Field paint resolution must be 8–128");
    const rgba = rasterize(field, { width: resolution, height: resolution });
    const colours = new Map<string, string[]>();
    for (let y = 0; y < resolution; y++) {
      for (let x = 0; x < resolution; x++) {
        const i = (y * resolution + x) * 4;
        const colour =
          "#" + [rgba[i]!, rgba[i + 1]!, rgba[i + 2]!].map((c) => c.toString(16).padStart(2, "0")).join("");
        const strokes = colours.get(colour) ?? [];
        strokes.push(`M${x} ${y}h1v1h-1z`);
        colours.set(colour, strokes);
      }
    }
    return Array.from(colours, ([fill, parts]) => <path key={fill} fill={fill} d={parts.join("")} />);
  }, [field, resolution]);
  return (
    <pattern
      id={id}
      width="1"
      height="1"
      viewBox={`0 0 ${resolution} ${resolution}`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
    >
      {paths}
    </pattern>
  );
}
