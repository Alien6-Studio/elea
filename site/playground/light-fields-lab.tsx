import {
  Button,
  Checkbox,
  ColorPicker,
  Select,
  Slider,
  Tab,
  TabList,
  TabPanel,
  TabsRoot,
} from "@alien6-studio/elea-ui";
import { PlateBand } from "./src/pages/light/PlateBand.js";
import { printFrame, screenNames, wideFrame } from "./src/pages/light/print.js";
import { PageProof, SurfaceProof, MaterialProof } from "./src/pages/light/FieldApplications.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  colourValue,
  qualifyRegion,
  rasterize,
  toDTCG,
  textures,
  tileShapes,
  type Mosaic,
  type Colour,
  type Field,
  type Gradient,
  type Layer,
  type Space,
} from "@alien6-studio/elea-tokens/fields";
import { compositions, getComposition } from "@alien6-studio/elea-tokens/fields/collection";

const spaces: Space[] = ["srgb", "srgb-linear", "display-p3", "oklab", "oklch"];
const views = ["Plate", "Field", "Page", "Surface", "Graphic"] as const;

const region = { x: 0.08, y: 0.19, width: 0.34, height: 0.33 };
const requested = new URLSearchParams(location.search).get("plate");
const first =
  getComposition(requested ?? "") ?? getComposition("occultation")!;

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  globalThis.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function range(label: string, value: number, min: number, max: number, step: number, change: (n: number) => void) {
  return <Slider label={label} value={value} min={min} max={max} step={step} onChange={change} showValue />;
}
function choice<T extends string>(label: string, value: T, options: readonly T[], change: (s: T) => void, names?: Record<T, string>) {
  return (
    <div className="lf-option">
      <span data-elea-type="label">{label}</span>
      <Select
        label={label}
        value={value}
        options={options.map((option) => ({ label: names?.[option] ?? option, value: option }))}
        onChange={(next) => change(next as T)}
      />
    </div>
  );
}
function colourHex(color: Colour) {
  const { components } = colourValue(color);
  // All editable catalogue inks are sRGB; retain the stop alpha when its ink changes.
  return (
    "#" +
    components
      .map((value) =>
        Math.round(value * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function inkControl(label: string, color: Colour, change: (color: Colour) => void) {
  const alpha = colourValue(color).alpha ?? 1;
  return (
    <ColorPicker
      label={label}
      hexLabel={label + " hex"}
      invalidMessage="Enter six hexadecimal digits."
      value={colourHex(color)}
      onChange={(hex) => change({ ...colourValue(hex), alpha })}
    />
  );
}
function withGeometry(layer: Gradient, kind: Gradient["kind"]): Gradient {
  const common = { space: layer.space, stops: layer.stops };
  const angle = layer.kind === "radial" ? 0 : layer.angle;
  const centre = layer.kind === "linear" ? { x: 0.5, y: 0.5 } : layer.centre;
  if (kind === "linear") return { ...common, kind, angle };
  if (kind === "conic") return { ...common, kind, angle, centre };
  return { ...common, kind, centre, radii: layer.kind === "radial" ? layer.radii : { x: 0.6, y: 0.7 } };
}
function RampControls({ layer, change }: Readonly<{ layer: Gradient; change: (layer: Layer) => void }>) {
  const stop = (i: number, update: Partial<Gradient["stops"][number]>) =>
    change({ ...layer, stops: layer.stops.map((entry, j) => (i === j ? { ...entry, ...update } : entry)) });
  return (
    <>
      {choice("Geometry", layer.kind, ["linear", "radial", "conic"], (kind) => change(withGeometry(layer, kind)))}
      {choice("Interpolation", layer.space, spaces, (space) => change({ ...layer, space }))}
      {layer.kind !== "radial" &&
        range("Direction · degrees", layer.angle, 0, 360, 1, (angle) => change({ ...layer, angle }))}
      {layer.kind !== "linear" && (
        <>
          {range("Light centre X", layer.centre.x, -1, 2, 0.01, (x) =>
            change({ ...layer, centre: { ...layer.centre, x } }),
          )}
          {range("Light centre Y", layer.centre.y, -1, 2, 0.01, (y) =>
            change({ ...layer, centre: { ...layer.centre, y } }),
          )}
        </>
      )}
      {layer.kind === "radial" && (
        <>
          {range("Horizontal radius", layer.radii.x, 0.02, 2, 0.01, (x) =>
            change({ ...layer, radii: { ...layer.radii, x } }),
          )}
          {range("Vertical radius", layer.radii.y, 0.02, 2, 0.01, (y) =>
            change({ ...layer, radii: { ...layer.radii, y } }),
          )}
        </>
      )}
      <fieldset>
        <legend>Colour stops</legend>
        {layer.stops.map((entry, i) => (
          <div className="lf-stop" key={stopSlot(i)}>
            {inkControl("Ink " + (i + 1), entry.color, (color) => stop(i, { color }))}
            {range("Opacity " + (i + 1), colourValue(entry.color).alpha ?? 1, 0, 1, 0.01, (alpha) =>
              stop(i, { color: { ...colourValue(entry.color), alpha } }),
            )}
            {range(
              "Position " + (i + 1),
              entry.position,
              layer.stops[i - 1]?.position ?? 0,
              layer.stops[i + 1]?.position ?? 1,
              0.001,
              (position) => stop(i, { position }),
            )}
          </div>
        ))}
      </fieldset>
    </>
  );
}
// The editor exposes fixed slots within each chosen recipe; slots retain focus when a knot is edited.
const stopSlot = (i: number) => "stop-" + i;

function paint(canvas: HTMLCanvasElement, field: Field, width: number, height: number, dither: boolean) {
  const ctx = canvas.getContext("2d")!;
  canvas.width = width;
  canvas.height = height;
  ctx.putImageData(new ImageData(rasterize(field, { width, height }, "clip", dither), width, height), 0, 0);
}
function replaceVertex(mesh: Extract<Layer, { kind: "mesh" }>, x: number, y: number, color: Colour): Layer {
  const rows = mesh.rows.slice();
  const row = rows[y]!.slice();
  row[x] = color;
  rows[y] = row;
  return { ...mesh, rows };
}
function MosaicControls({ mosaic, change }: Readonly<{ mosaic: Mosaic | undefined; change: (next?: Mosaic) => void }>) {
  return (
    <fieldset className="lf-mosaic-controls">
      <legend>Colour mosaic</legend>
      {choice("Tile shape", mosaic?.shape ?? "continuous", ["continuous", ...tileShapes], (shape) =>
        change(shape === "continuous" ? undefined : { cells: 6, mix: 1, ...mosaic, shape }),
      )}
      {mosaic && (
        <>
          {range("Grid units on short edge", mosaic.cells, 2, 80, 1, (cells) => change({ ...mosaic, cells }))}
          {range("Faceting", mosaic.mix, 0, 1, 0.01, (mix) => change({ ...mosaic, mix }))}
        </>
      )}
    </fieldset>
  );
}
function previewPlate(plate: typeof first, field: Field) {
  const { ground, layers, mosaic } = field;
  if (field.material === plate.field.material && ground === plate.field.ground && layers === plate.field.layers && mosaic === plate.field.mosaic) return plate;
  const geometry = mosaic?.mix
    ? `${mosaic.shape} · ${mosaic.cells} grid units on the short edge · ${Math.round(mosaic.mix * 100)}% faceting`
    : "continuous colour";
  const mark = field.material ? screenNames[field.material.kind] : "Unprinted";
  return { ...plate, field, note: `Edited field · ${mark} · ${geometry}.` };
}
function Instrument({ plate }: Readonly<{ plate: typeof first }>) {
  const [field, setField] = useState<Field>(plate.field);
  const [layerNumber, setLayerNumber] = useState(1);
  const [surface, setSurface] = useState(Boolean(plate.field.material));
  const [dither, setDither] = useState(true);
  const [application, setApplication] = useState<string>(() => {
    const view = new URLSearchParams(location.search).get("view");
    return views.find((item) => item.toLowerCase() === view) ?? (plate.field.mosaic ? "Field" : plate.use);
  });
  const portrait = application === "Plate";
  const dimensions = portrait ? printFrame : wideFrame;
  const [ink, setInk] = useState(() => {
    const dark = qualifyRegion(plate.field, dimensions, region, "#131313");
    const light = qualifyRegion(plate.field, dimensions, region, "#ffffff");
    return dark.minimum >= light.minimum ? "#131313" : "#ffffff";
  });
  const [image, setImage] = useState("");
  const [probe, setProbe] = useState(false);
  const [readout, setReadout] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const plateCanvas = useRef<HTMLCanvasElement>(null);
  const changeView = (value: string) => {
    setApplication(value);
    const url = new URL(location.href);
    url.searchParams.set("view", value.toLowerCase());
    history.replaceState(null, "", url);
  };
  const { material } = field;
  const visible = useMemo(() => {
    const { material: print, ...drawing } = field;
    return surface && print ? { ...drawing, material: print } : drawing;
  }, [field, surface]);
  const preview = previewPlate(plate, visible);
  const layer = field.layers[layerNumber - 1]!;
  const change = (next: Layer) =>
    setField({ ...field, layers: field.layers.map((l, i) => (i === layerNumber - 1 ? next : l)) });
  useEffect(() => {
    const handle = requestAnimationFrame(() => {
      const target = (portrait ? plateCanvas : canvas).current!;
      paint(target, visible, dimensions.width, dimensions.height, dither);
      if (!portrait) setImage(target.toDataURL("image/png"));
      const q = qualifyRegion(visible, dimensions, region, ink);
      const label = q.method === "sampled" ? "sampled minimum · " + q.samples + " points" : "analytic lower bound";
      setReadout(q.minimum.toFixed(2) + ":1 · " + label + " · " + q.verdict);
    });
    return () => cancelAnimationFrame(handle);
  }, [visible, dimensions, portrait, dither, ink]);
  function savePNG() {
    const large = document.createElement("canvas");
    const scale = portrait ? 2 : 2.5;
    paint(large, visible, dimensions.width * scale, dimensions.height * scale, dither);
    large.toBlob((blob) => {
      if (blob) download(plate.id + ".png", blob);
    });
  }
  return (
    <div className="lf-instrument" data-portrait={portrait}>
      <div className="lf-preview">
        <TabsRoot value={application} onChange={changeView} keepMounted>
          <TabList label="Preview field in ELEA">
            {views.map((view) => (
              <Tab value={view} key={view}>
                {view}
              </Tab>
            ))}
          </TabList>
          <TabPanel value="Plate">
            <div className="lf-plate-proof">
              <PlateBand plate={preview}>
                <canvas ref={plateCanvas} {...printFrame} aria-label={plate.title + " edited plate"} />
                {probe && <span className="lf-probe" style={{ color: ink }}>Aa</span>}
              </PlateBand>
            </div>
          </TabPanel>
          <TabPanel value="Field">
            <div className="lf-stage">
              <canvas ref={canvas} {...wideFrame} aria-label={plate.title + " edited field"}>
                Calculated field.
              </canvas>
              {probe && (
                <span className="lf-probe" style={{ color: ink }}>
                  Aa
                </span>
              )}
            </div>
          </TabPanel>
          <TabPanel value="Page">{image && <PageProof plate={preview} image={image} />}</TabPanel>
          <TabPanel value="Surface">{image && <SurfaceProof plate={preview} image={image} ink={ink} />}</TabPanel>
          <TabPanel value="Graphic">{image && <MaterialProof plate={preview} image={image} />}</TabPanel>
        </TabsRoot>
        <p className="lf-caption" data-elea-type="annotation">
          {preview.note}
        </p>
      </div>
      <div className="lf-editors">
        <fieldset className="lf-mosaic-controls lf-screen-controls">
          <legend>Print screen</legend>
            <Checkbox checked={surface} label="Print texture" onCheckedChange={setSurface} />
            {surface && material && (
              <>
                {choice("Mark", material.kind, textures, (kind) =>
                  setField({ ...field, material: { ...material, kind } }), screenNames,
                )}
                {range("Mark density", material.frequency, 1, 80, 1, (frequency) =>
                  setField({ ...field, material: { ...material, frequency } }),
                )}
                {material.ink && inkControl("Screen ink", material.ink, (ink) => setField({ ...field, material: { ...material, ink } }))}
                {range("Ink strength", material.strength, 0, 1, 0.01, (strength) =>
                  setField({ ...field, material: { ...material, strength } }),
                )}
              </>
            )}
        </fieldset>
        <MosaicControls mosaic={field.mosaic} change={(mosaic) => setField({ ...field, mosaic })} />
        <div id="light-controls" className="lf-settings elea-grid">
          <fieldset className="elea-col-md-4 elea-col-lg-7">
            <legend>Light & colour</legend>
            {inkControl("Ground", field.ground, (ground) => setField({ ...field, ground }))}
            {choice(
              "Layer",
              String(layerNumber),
              field.layers.map((_, i) => String(i + 1)),
              (v) => setLayerNumber(Number(v)),
            )}
            {layer.kind === "mesh" ? (
              <fieldset>
                <legend>Bilinear mesh vertices</legend>
                {layer.rows.flatMap((row, y) =>
                  row.map((color, x) => {
                    const label = `Vertex ${x + 1} × ${y + 1}`;
                    return (
                      <div key={label}>
                        {inkControl(label, color, (next) => change(replaceVertex(layer, x, y, next)))}
                      </div>
                    );
                  }),
                )}
              </fieldset>
            ) : (
              <RampControls layer={layer} change={change} />
            )}
          </fieldset>
          <fieldset className="elea-col-md-4 elea-col-lg-5">
            <legend>Output & contrast</legend>
            <Checkbox checked={dither} label="Ordered 8-bit dither" onCheckedChange={setDither} />
            <Checkbox
              checked={probe}
              label="Show contrast region"
              onCheckedChange={(checked) => {
                setProbe(checked);
                if (checked && !portrait) changeView("Field");
              }}
            />
            {inkControl("Foreground", ink, (next) => setInk(colourHex(next)))}
            <p className="lf-readout">
              <output aria-label="Region contrast">{readout}</output>
            </p>
            <small>Region x 8–42%, y 19–52%. Reference field before 8-bit quantization. Target 4.5:1.</small>
            <div className="lf-actions">
              <Button onClick={savePNG}>Save PNG</Button>
              <Button
                variant="outline"
                onClick={() =>
                  download(
                    plate.id + ".json",
                    new Blob([JSON.stringify(toDTCG(visible), null, 2)], { type: "application/json" }),
                  )
                }
              >
                Save DTCG
              </Button>
            </div>
          </fieldset>
        </div>
      </div>
    </div>
  );
}
function Laboratory() {
  const [plate, setPlate] = useState(first);
  return (
    <div className="lf-lab">
      <header>
        <h1 data-elea-type="page">Light laboratory</h1>
        {choice(
          "Composition",
          plate.title,
          compositions.map((c) => c.title),
          (title) => {
            const selected = compositions.find((c) => c.title === title)!;
            setPlate(selected);
            const url = new URL(location.href);
            url.searchParams.set("plate", selected.id);
            history.replaceState(null, "", url);
          },
        )}
      </header>
      <Instrument key={plate.title} plate={plate} />
    </div>
  );
}
const host = document.getElementById("research-lab");
if (host) createRoot(host).render(<Laboratory />);
