import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button, Checkbox, Input, Select, Slider } from "@alien6-studio/elea-ui";
import {
  chartKinds,
  constructionKinds,
  extent,
  expressions,
  exportReact,
  exportSVG,
  isChart,
  parseGraphic,
  type Chart,
  type Construction,
  type Graphic,
} from "@alien6-studio/elea-graphics";
import { GraphicFigure } from "@alien6-studio/elea-graphics/react";
import { compositions } from "@alien6-studio/elea-tokens/fields/collection";
import { patternIds } from "@alien6-studio/elea-tokens/fields";
import { useGraphicPaper } from "./useGraphicPaper.js";
import { chartPlate, constructionPlate, names, plates, root, type Dataset } from "./specimens.js";

function Choice<T extends string>({
  label,
  value,
  options,
  change,
}: Readonly<{
  label: string;
  value: T;
  options: readonly T[];
  change: (v: T) => void;
}>) {
  const id = useId();
  return (
    <div className="r7-choice">
      <label htmlFor={id}>{label}</label>
      <Select
        id={id}
        label={label}
        listWidth="trigger"
        value={value}
        options={options.map((v) => ({ value: v, label: v }))}
        onChange={(v) => change(v as T)}
      />
    </div>
  );
}
function download(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const epoch = Date.UTC(2025, 0, 1),
  hour = 3600000;
function timeScale(spec: Chart, utc: boolean): Chart {
  const convert = (x: string | number) => (utc ? epoch + Number(x) * hour : (Number(x) - epoch) / hour);
  const { annotations, xDomain, ...rest } = spec;
  return {
    ...rest,
    xScale: utc ? "utc" : "linear",
    xLabel: utc ? "Time (UTC)" : "Elapsed time (h)",
    series: spec.series.map((s) => ({ ...s, values: s.values.map((r) => ({ ...r, x: convert(r.x) })) })),
    ...(annotations && { annotations: annotations.map((a) => ({ ...a, x: convert(a.x) })) }),
    ...(xDomain && { xDomain: [convert(xDomain[0]), convert(xDomain[1])] }),
  };
}
function AnnotationControls({
  chart,
  change,
}: Readonly<{
  chart: Chart;
  change: (notes: NonNullable<Chart["annotations"]>) => void;
}>) {
  const [seriesName, setSeriesName] = useState(""),
    [position, setPosition] = useState(0),
    [label, setLabel] = useState("");
  const series = chart.series.find((s) => s.name === seriesName) ?? chart.series[0];
  const values = useMemo(() => series?.values.filter((r) => r.y !== null) ?? [], [series]);
  const index = Math.min(position, Math.max(0, values.length - 1));
  const row = values[index];
  const notes = chart.annotations ?? [];
  const occurrences = new Map<string, number>();
  const noteKeys = notes.map(note => {
    const key = JSON.stringify([note.series, note.x, note.y, note.label]);
    const n = occurrences.get(key) ?? 0;
    occurrences.set(key, n + 1);
    return key + "/" + n;
  });
  return (
    <fieldset className="r7-notes">
      <legend>Annotations</legend>
      {series && (
        <Choice
          label="Annotation series"
          options={chart.series.map((s) => s.name)}
          value={series.name}
          change={(s) => {
            setSeriesName(s);
            setPosition(0);
          }}
        />
      )}
      {values.length > 1 && (
        <Slider
          label="Observation number"
          min={1}
          max={values.length}
          value={index + 1}
          onChange={(v) => setPosition(v - 1)}
          showValue
        />
      )}
      {row && (
        <p>
          {chart.xScale === "utc" ? new Date(Number(row.x)).toISOString() : row.x} · {row.y} {chart.unit}
        </p>
      )}
      <label>
        Annotation text
        <Input value={label} maxLength={120} onChange={(e) => setLabel(e.target.value)} />
      </label>
      <Button
        variant="outline"
        disabled={!row || notes.length >= 64}
        onClick={() => {
          if (row?.y == null) return;
          change([
            ...notes,
            {
              series: series!.name,
              x: row.x,
              y: row.y,
              label: label.trim() || String(row.y) + " " + (chart.unit ?? ""),
            },
          ]);
          setLabel("");
        }}
      >
        Add annotation
      </Button>
      {notes.length > 0 && (
        <ul>
          {notes.map((a, i) => (
            <li key={noteKeys[i]}>
              {a.label}{" "}
              <Button
                variant="outline"
                aria-label={"Remove annotation " + a.label}
                onClick={() => change(notes.filter((_, j) => j !== i))}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
function hasContinuousX(base: Graphic): base is Chart {
  return isChart(base) && !["bar", "heatmap", "histogram", "pie", "radar", "polar-area"].includes(base.kind) && base.xScale !== "category";
}
function horizontalDomain(base: Graphic) {
  if (!hasContinuousX(base)) return undefined;
  const scale = base.xScale === "category" ? "linear" : base.xScale ?? "linear";
  return extent(base.series.flatMap(s => s.values.map(r => Number(r.x))), scale);
}
function windowName(window: Chart["xDomain"], domain: NonNullable<Chart["xDomain"]>) {
  if (!window) return "Full domain";
  if (window[0] === domain[0]) return "First half";
  return window[1] === domain[1] ? "Second half" : "Custom window";
}
export function Studio({ initial = plates.envelope! }: Readonly<{ initial?: Graphic }>) {
  const [base, setBase] = useState(initial),
    [excluded, setExcluded] = useState<string[]>([]),
    [compare, setCompare] = useState(false);
  const [notice, setNotice] = useState(""),
    [dataset, setDataset] = useState<Dataset | "Imported data">(
      initial.source.includes("Thermal") ? "Thermal bench" : "Tidal stations",
    );
  const file = useRef<HTMLInputElement>(null);
  const host = useRef<HTMLElement>(null);
  const [availableWidth, setAvailableWidth] = useState(760);
  useEffect(() => {
    if (!host.current || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setAvailableWidth(Math.max(280, Math.min(760, Math.floor(entry.contentRect.width))));
    });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  const visible = useMemo(
    () => (isChart(base) ? { ...base, series: base.series.filter((s) => !excluded.includes(s.name)) } : base),
    [base, excluded],
  );
  const paper = useGraphicPaper(!isChart(base), base.appearance);
  const spec = useMemo(
    () => ({
      ...visible,
      ...(paper && { appearance: visible.appearance ?? paper.appearance }),
      ...(paper && { inks: visible.inks ?? paper.inks }),
      width: visible.width ?? availableWidth,
      height: visible.height ?? 320,
    }),
    [visible, availableWidth, paper],
  );
  const apply = (s: Graphic) => {
    setBase(s);
    setExcluded([]);
    setNotice("");
  };
  const updateChart = (fields: Partial<Chart>) => {
    if (isChart(base)) setBase({ ...base, ...fields });
  };
  const updateField = (fields: Partial<Construction>) => {
    if (!isChart(base)) setBase({ ...base, ...fields });
  };
  const reactCode = useMemo(() => exportReact(spec), [spec]);
  const continuousX = hasContinuousX(base);
  const domain = useMemo(() => horizontalDomain(base), [base]);
  const selectPlate = (id: string) => {
    const s = plates[id];
    if (!s) return;
    apply(s);
    setDataset(s.source.includes("Thermal") ? "Thermal bench" : "Tidal stations");
  };
  const editionOptions = expressions;

  const dataControls = isChart(base) && (
    <>
      <Choice
        label="Dataset"
        value={dataset}
        options={
          dataset === "Imported data"
            ? ["Imported data", "Tidal stations", "Thermal bench"]
            : ["Tidal stations", "Thermal bench"]
        }
        change={(d) => {
          if (d === "Imported data") return;
          setDataset(d);
          apply({ ...chartPlate(base.kind, d, base.orientation === "horizontal"), expression: base.expression });
        }}
      />
      {dataset !== "Imported data" && (
        <Choice
          label="Mark"
          value={base.kind}
          options={chartKinds}
          change={(kind) => apply({ ...chartPlate(kind, dataset), expression: base.expression })}
        />
      )}
      {base.kind === "band" && base.xScale !== "category" && (
        <Choice
          label="Band layout"
          value={base.bandLayout === "strips" ? "Matched strips" : "Overlay"}
          options={["Matched strips", "Overlay"]}
          change={(v) => updateChart({ bandLayout: v === "Matched strips" ? "strips" : "overlay" })}
        />
      )}
      {base.kind === "bar" && (
        <Choice
          label="Orientation"
          value={base.orientation ?? "vertical"}
          options={["vertical", "horizontal"] as const}
          change={(orientation) => updateChart({ orientation })}
        />
      )}
      {base.kind === "histogram" && (
        <Slider
          label="Bins"
          min={2}
          max={40}
          value={base.bins ?? 12}
          onChange={(bins) => updateChart({ bins })}
          showValue
        />
      )}
      {base.kind === "heatmap" && (
        <Choice
          label="Colour scale"
          value={base.colourScale ?? "sequential"}
          options={["sequential", "diverging"] as const}
          change={(colourScale) => updateChart({ colourScale })}
        />
      )}
      {dataset !== "Imported data" &&
        continuousX &&
        (base.xScale === undefined || base.xScale === "linear" || base.xScale === "utc") && (
          <Choice
            label="Horizontal scale"
            value={base.xScale ?? "linear"}
            options={["linear", "utc"] as const}
            change={(v) => setBase(timeScale(base, v === "utc"))}
          />
        )}
      {["scatter", "line", "interval", "band"].includes(base.kind) &&
        (base.annotations ?? []).every((a) => a.y > 0) &&
        base.series.every((s) =>
          s.values.every((r) => (r.y === null || r.y > 0) && (r.low == null || r.low > 0)),
        ) && (
          <Choice
            label="Value scale"
            value={base.yScale ?? "linear"}
            options={["linear", "log"] as const}
            change={(yScale) => {
              const { yDomain, ...rest } = base;
              setBase({ ...rest, yScale });
            }}
          />
        )}
      {domain && (
        <Choice
          label="Horizontal window"
          value={windowName(base.xDomain, domain)}
          options={["Full domain", "First half", "Second half", ...(base.xDomain ? ["Custom window"] : [])]}
          change={(v) => {
            if (v === "Custom window") return;
            const { xDomain, ...rest } = base;
            const middle =
              base.xScale === "log"
                ? Math.exp((Math.log(domain[0]) + Math.log(domain[1])) / 2)
                : domain[0] + (domain[1] - domain[0]) / 2;
            if (v === "Full domain" || middle <= domain[0] || middle >= domain[1]) setBase(rest);
            else updateChart({ xDomain: v === "First half" ? [domain[0], middle] : [middle, domain[1]] });
          }}
        />
      )}
      <fieldset>
        <legend>Visible series</legend>
        {base.series.map((s) => (
          <Checkbox
            key={s.name}
            label={s.name}
            checked={!excluded.includes(s.name)}
            onCheckedChange={(v) => setExcluded(v ? excluded.filter((x) => x !== s.name) : [...excluded, s.name])}
          />
        ))}
      </fieldset>
      {isChart(spec) && !["histogram", "heatmap"].includes(spec.kind) && (
        <AnnotationControls chart={spec} change={(annotations) => updateChart({ annotations })} />
      )}
    </>
  );
  const fieldControls = !isChart(base) && (
    <>
      <Choice
        label="Construction"
        value={base.kind}
        options={constructionKinds}
        change={(kind) => apply(constructionPlate(kind))}
      />
      <Slider
        label="Count"
        min={2}
        max={64}
        value={base.count ?? 18}
        onChange={(count) => updateField({ count })}
        showValue
      />
      <Slider
        label="Frequency"
        min={1}
        max={12}
        value={base.frequency ?? 3}
        onChange={(frequency) => updateField({ frequency })}
        showValue
      />
      <Slider
        label="Phase (degrees)"
        min={-360}
        max={360}
        value={base.phase ?? 0}
        onChange={(phase) => updateField({ phase })}
        showValue
      />
      <Slider
        label="Rotation (degrees)"
        min={-360}
        max={360}
        value={base.rotation ?? 0}
        onChange={(rotation) => updateField({ rotation })}
        showValue
      />
      <Choice
        label="Colour field"
        value={base.gradient ?? "Theme inks"}
        options={["Theme inks", ...compositions.map((c) => c.id)]}
        change={(v) => {
          const { gradient, ...rest } = base;
          setBase(v === "Theme inks" ? rest : { ...rest, gradient: v });
        }}
      />
      <Choice
        label="Print screen"
        value={base.pattern ?? "None"}
        options={["None", ...patternIds]}
        change={(v) => {
          const { pattern, ...rest } = base;
          setBase(v === "None" ? rest : { ...rest, pattern: v });
        }}
      />
    </>
  );
  return (
    <article className="r7-studio" ref={host}>
      <header className="r7-head">
        <h1 data-elea-type="display">Graphics Studio</h1>
        <a href={root + "atlas/"}>Graphics Atlas</a>
      </header>
      <div className={compare ? "r7-comparison" : "r7-preview"}>
        {(compare ? editionOptions : [spec.expression ?? "Precision"]).map((expression) => (
          <section key={expression} aria-label={expression}>
            {compare && <h2>{expression}</h2>}
            <GraphicFigure
              responsive={false}
              spec={{ ...spec, expression, ...(compare && { width: Math.min(spec.width, 360) }) }}
            />
          </section>
        ))}
      </div>
      <noscript>
        <p>Enable JavaScript to change the figure or export a recipe.</p>
      </noscript>
      <div className="r7-controls">
        <label>
          <span>Specimen</span>
          <Select
            label="Specimen"
            value={Object.keys(plates).find((k) => plates[k]!.title === base.title) ?? "custom"}
            options={[
              ...Object.entries(plates).map(([id, s]) => ({ value: id, label: s.title })),
              ...(Object.values(plates).some((s) => s.title === base.title) ? [] : [{ value: "custom", label: base.title }]),
            ]}
            onChange={selectPlate}
          />
        </label>
        <Choice
          label="Expression"
          value={base.expression ?? "Precision"}
          options={expressions}
          change={(expression) => setBase({ ...base, expression })}
        />
        <Choice
          label={isChart(base) ? "Paper" : "Ink appearance"}
          value={base.appearance ?? "Page"}
          options={["Page", "light", "dark"] as const}
          change={(mode) => {
            const next = { ...base };
            delete next.inks;
            if (mode === "Page") delete next.appearance;
            else next.appearance = mode;
            setBase(next);
          }}
        />
        <Checkbox label="Compare expressions" checked={compare} onCheckedChange={setCompare} />
        {dataControls}
        {fieldControls}
        <Slider
          label="Drawing width"
          min={280}
          max={Math.max(spec.width, 1600)}
          step={10}
          value={spec.width}
          onChange={(width) => setBase({ ...base, width })}
          showValue
        />
        <Slider
          label="Drawing height"
          min={200}
          max={Math.max(spec.height, 900)}
          step={10}
          value={spec.height}
          onChange={(height) => setBase({ ...base, height })}
          showValue
        />
      </div>
      {compare && (
        <p>
          Exports use the {spec.expression ?? "Precision"} expression at a drawing size of {spec.width} ×{" "}
          {spec.height}.
        </p>
      )}
      <div className="r7-actions">
        <Button onClick={() => download("elea-graphic.svg", exportSVG(spec), "image/svg+xml")}>Export SVG</Button>
        <Button
          variant="outline"
          onClick={() => download("elea-graphic.json", JSON.stringify(spec, null, 2), "application/json")}
        >
          Save JSON
        </Button>
        <Button variant="outline" onClick={() => file.current?.click()}>
          Open JSON
        </Button>
        <input
          hidden
          ref={file}
          type="file"
          accept=".json,application/json"
          onChange={async (event) => {
            const f = event.target.files?.[0];
            event.target.value = "";
            if (!f) return;
            try {
              if (f.size > 8_000_000) throw new Error("File exceeds 8 MB");
              const s = parseGraphic(await f.text());
              apply(s);
              setDataset("Imported data");
              setNotice("Opened " + f.name);
            } catch (e) {
              setNotice(e instanceof Error ? e.message : "Invalid graphic");
            }
          }}
        />
        <output aria-live="polite">{notice}</output>
      </div>
      <details>
        <summary>React code · {names[spec.kind]}</summary>
        <pre>
          <code>{reactCode}</code>
        </pre>
        <Button variant="outline" onClick={() => download("Figure.tsx", reactCode, "text/plain")}>
          Download React code
        </Button>
      </details>
    </article>
  );
}
