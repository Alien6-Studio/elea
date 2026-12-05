import { useState } from "react";
import { Heatmap, LineChart } from "@alien6-studio/elea-graphics/react";
import { createDataInks } from "@alien6-studio/elea-graphics/data-inks";
import { Checkbox, Select } from "@alien6-studio/elea-ui";
import { Demo } from "../components/Demo.js";
import { useGraphicPaper } from "../graphics/useGraphicPaper.js";
import { records } from "./graphics-samples.js";

const ramps = ["Survey", "Estuary", "Balance", "Isotherm"] as const;
export function DataInksDemo() {
  const [ramp, setRamp] = useState<(typeof ramps)[number]>("Isotherm");
  const [compact, setCompact] = useState(true);
  const appearance = useGraphicPaper(false)?.appearance ?? "light";
  const sequence = ramp === "Isotherm" ? "isotherm" : "estuary";
  const scale =
    ramp === "Balance"
      ? ({ colourScale: "diverging", colourCentre: 16 } as const)
      : ({ colourScale: "sequential" } as const);
  const Component = ramp === "Survey" ? LineChart : Heatmap;
  const name = ramp === "Survey" ? "LineChart" : "Heatmap";
  const code = [
    "import { " + name + ' } from "@alien6-studio/elea-graphics/react";',
    'import { createDataInks } from "@alien6-studio/elea-graphics/data-inks";',
    'import "@alien6-studio/elea-graphics/styles.css";',
    "",
    "const readings = " + JSON.stringify(records) + ";",
    "",
    "export function TemperatureFigure() {",
    "  return <" + name + ' id="data-ink-map" title="Water temperature" unit="°C"',
    '    data={readings} x="hour" source="Synthetic bench readings"',
    '    series={[{name:"Inlet", y:"inlet"}, {name:"Outlet", y:"outlet"}]}',
    '    inks={createDataInks("' + appearance + '", "' + sequence + '")}',
    ...(ramp === "Survey"
      ? []
      : ['    colourScale="' + scale.colourScale + '"' + (ramp === "Balance" ? " colourCentre={16}" : "")]),
    "    compact={" + compact + "} />;",
    "}",
  ].join("\n");
  return (
    <Demo title="ELEA Data Inks" code={code}>
      <div className="catalog-stack">
        <Select
          label="Ink ramp"
          options={ramps.map((value) => ({ value, label: value }))}
          value={ramp}
          onChange={(value) => setRamp(value as typeof ramp)}
        />
        <Checkbox label="Compact presentation" checked={compact} onCheckedChange={setCompact} />
        <Component
          id="data-ink-map"
          title="Water temperature"
          unit="°C"
          source="Synthetic bench readings"
          data={records}
          x="hour"
          series={[
            { name: "Inlet", y: "inlet" },
            { name: "Outlet", y: "outlet" },
          ]}
          inks={createDataInks(appearance, sequence)}
          {...(ramp === "Survey" ? {} : scale)}
          compact={compact}
        />
      </div>
    </Demo>
  );
}
