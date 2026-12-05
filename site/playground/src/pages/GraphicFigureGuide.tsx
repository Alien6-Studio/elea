import { useState } from "react";
import { GraphicFigure } from "@alien6-studio/elea-graphics/react";
import { exportReact, expressions, type Chart, type Expression } from "@alien6-studio/elea-graphics";
import { Select } from "@alien6-studio/elea-ui";
import { Demo, PropsTable } from "../components/Demo.js";

const readings: Chart = {
  version: 1,
  kind: "interval",
  title: "Pressure readings",
  source: "Synthetic · three samples",
  unit: "Pressure (kPa)",
  xLabel: "Sample",
  series: [
    {
      name: "Bench probe",
      values: [
        { x: 1, y: 18, low: 16, high: 19 },
        { x: 2, y: 21, low: 18, high: 24 },
        { x: 3, y: 20, low: 19, high: 23 },
      ],
    },
  ],
};
export function GraphicFigureGuide() {
  const [expression, setExpression] = useState<Expression>("Precision");
  const spec = { ...readings, expression };
  return (
    <>
      <h1>
        Graphic
        <wbr />
        Figure
      </h1>
      <p className="lead">
        Draw observations, interval bounds and parametric constructions from a portable recipe.
      </p>
      <Demo title="Interval readings" code={exportReact(spec)}>
        <div>
          <GraphicFigure spec={spec} />
          <Select
            label="Expression"
            options={expressions.map((v) => ({ label: v, value: v }))}
            value={expression}
            onChange={(v) => setExpression(v as Expression)}
          />
        </div>
      </Demo>
      <h2>Properties</h2>
      <PropsTable
        rows={[
          {
            name: "spec",
            type: "Graphic",
            description:
              "A version 1 chart or construction with its title and source. The recipe contains its observations or mathematical parameters.",
          },
          {
            name: "responsive",
            type: "boolean",
            defaultValue: "true",
            description:
              "Recompute axes at the container width. Set false to keep the drawing dimensions in the recipe.",
          },
        ]}
      />
      <p>
        For a standalone SVG, pass the same recipe to <code>exportSVG(spec)</code> from{" "}
        <code>@alien6-studio/elea-graphics</code>.
      </p>
      <p>
        <a href="/research/graphics-and-visualisation/atlas/">Browse the graphics atlas</a> ·{" "}
        <a href="/research/graphics-and-visualisation/laboratory/">Open Graphics Studio</a>
      </p>
    </>
  );
}
