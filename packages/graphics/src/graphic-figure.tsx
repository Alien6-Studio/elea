"use client";
import { useMemo } from "react";
import { en, useLabels } from "@alien6-studio/elea-ui/context";
import type { Graphic } from "./model.js";
import { createInlineGraphic, sceneSVG } from "./render.js";
import { Values, useFigureFrame } from "./figure-parts.js";
import { figureAttributes, forwardFigureRef, type FigureAttributes } from "./figure-root.js";
export const GraphicFigure = forwardFigureRef(function GraphicFigure(
  {
    spec,
    responsive = true,
    ...attributes
  }: Readonly<FigureAttributes & { spec: Graphic; responsive?: boolean }>,
  forwardedRef,
) {
  const { id, ref, width, dark } = useFigureFrame(responsive, forwardedRef);
  const labels = useLabels("graphics", undefined, en.graphics);
  const scene = useMemo(
    () => createInlineGraphic({ ...spec, ...(responsive && width && { width }) }, dark),
    [spec, width, dark, responsive],
  );
  const svg = useMemo(() => sceneSVG(scene, id), [scene, id]);
  return (
    <figure ref={ref} {...figureAttributes(attributes, "elea-graphic")}>
      <div className="elea-graphic-drawing" dangerouslySetInnerHTML={{ __html: svg }} />
      <figcaption>
        <strong>{scene.title}</strong>
        <span> · {scene.source}</span>
      </figcaption>
      <Values scene={scene} labels={labels} />
    </figure>
  );
});
