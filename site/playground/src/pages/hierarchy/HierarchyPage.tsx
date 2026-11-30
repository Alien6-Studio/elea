import { Button, RadioGroup, Select, Slider, Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@alien6-studio/elea-ui";
import { ExperimentProvider, useExperiment, type ExperimentSnapshot } from "@alien6-studio/elea-ui/experiments";
import { useMemo, useState } from "react";
import { compose, designs, inspect, type Design, type Reading, type Specimen as Composition } from "../../hierarchy/specimens.js";
import { hierarchyExperiment } from "../../hierarchy/experiment.js";
import { sitePath } from "../../links.js";
import { fixed, percent, Specimen, type Overlay } from "./Specimen.js";
import { HierarchyAtlas } from "./HierarchyAtlas.js";
import { WorkingScene } from "./WorkingScene.js";

const study = `${sitePath}research/visual-hierarchy/`;
type View = Overlay | "working";
const overlays: { value: View; label: string }[] = [
  { value: "working", label: "Working interface" },
  { value: "composition", label: "Composition" }, { value: "guides", label: "Guides" },
  { value: "space", label: "Negative space" }, { value: "near", label: "Near surround" }, { value: "wide", label: "Wide surround" },
];
const choices = <T extends string>(...values: T[]) => values.map(value => ({ value, label: value[0]!.toUpperCase() + value.slice(1) }));
const layouts = choices("ledger", "folio");
const palettes = choices("paper", "night");
const corners = choices("square", "soft");
const densities = choices("reading", "compact");
const motions = choices("instant", "transition");

function DesignControls({ label, design, update }: Readonly<{ label: string; design: Design; update: (design: Design) => void }>) {
  return (
    <details className="vh-controls">
      <summary>Edit composition {label}</summary>
      <div>
        <Slider label={`Title size ${label}`} min={34} max={58} step={2} value={design.titleSize} showValue
          formatValue={value => `${value} units`} onChange={titleSize => update({ ...design, titleSize })} />
        <Slider label={`Inset ${label}`} min={20} max={40} value={design.inset} showValue
          formatValue={value => `${value} units`} onChange={inset => update({ ...design, inset })} />
        <Select label={`Layout ${label}`} options={layouts} value={design.layout}
          onChange={value => update({ ...design, layout: value === "folio" ? "folio" : "ledger" })} />
        <Select label={`Palette ${label}`} options={palettes} value={design.palette}
          onChange={value => update({ ...design, palette: value === "night" ? "night" : "paper" })} />
        <Select label={`Corners ${label}`} options={corners} value={design.corners}
          onChange={value => update({ ...design, corners: value === "soft" ? "soft" : "square" })} />
        <Select label={`Density ${label}`} options={densities} value={design.density}
          onChange={value => update({ ...design, density: value === "compact" ? "compact" : "reading" })} />
        <Select label={`Motion ${label}`} options={motions} value={design.motion}
          onChange={value => update({ ...design, motion: value === "transition" ? "transition" : "instant" })} />
      </div>
    </details>
  );
}

const formatContrast = (value: number) => `${fixed(value)}:1`;
const formatSpace = (values: number[]) => values.map(percent).join(" / ");
const formatTarget = (reading: Reading) => `${reading.target.width} × ${reading.target.height}`;
const formatSurround = (reading: Reading, index: number) => {
  const { primary, secondary, difference } = reading.surrounds[index]!;
  return `${fixed(primary, 3)} / ${fixed(secondary, 3)} (Δ ${fixed(difference, 3)})`;
};

function Measurements({ a, b }: Readonly<{ a: Reading; b: Reading }>) {
  const metrics: [string, string, string][] = [
    ["Title to field label size", fixed(a.typeRatio), fixed(b.typeRatio)],
    ["Title / background contrast", formatContrast(a.titleContrast), formatContrast(b.titleContrast)],
    ["Field label / background contrast", formatContrast(a.secondaryContrast), formatContrast(b.secondaryContrast)],
    ["Action label / fill contrast", formatContrast(a.actionContrast), formatContrast(b.actionContrast)],
    ["Title to field label colour distance (ΔEOK)", fixed(a.colourDifference, 3), fixed(b.colourDifference, 3)],
    ["Title offset from reference x / y", `${a.align.x} / ${a.align.y}`, `${b.align.x} / ${b.align.y}`],
    ["Title to room plan separation", fixed(a.separation, 1), fixed(b.separation, 1)],
    ["Occupied area", percent(a.space.occupiedFraction), percent(b.space.occupiedFraction)],
    ["Free space by third, top to bottom", formatSpace(a.space.emptyByThird), formatSpace(b.space.emptyByThird)],
    ["Model action width × height", formatTarget(a), formatTarget(b)],
    ["24 × 24 reference at 1:1", a.target.fitsReference ? "Fits" : "Below", b.target.fitsReference ? "Fits" : "Below"],
    ["Near contrast, title / field label (difference)", formatSurround(a, 0), formatSurround(b, 0)],
    ["Wide contrast, title / field label (difference)", formatSurround(a, 1), formatSurround(b, 1)],
  ];
  return (
    <Table label="Composition readings" aria-label="Composition measurements">
      <TableHead><TableRow><TableHeaderCell>Measure</TableHeaderCell><TableHeaderCell>A</TableHeaderCell><TableHeaderCell>B</TableHeaderCell></TableRow></TableHead>
      <TableBody>{metrics.map(([label, first, second]) =>
        <TableRow key={label}><TableHeaderCell scope="row">{label}</TableHeaderCell><TableCell>{first}</TableCell><TableCell>{second}</TableCell></TableRow>,
      )}</TableBody>
    </Table>
  );
}

function Drawing({ label, specimen, reading, overlay, caption }: Readonly<{
  label: string; specimen: Composition; reading: Reading; overlay: Overlay; caption: string;
}>) {
  return (
    <figure className="vh-drawing">
      <Specimen label={label} specimen={specimen} reading={reading} overlay={overlay} />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export function HierarchyLaboratory({ initial }: Readonly<{ initial?: ExperimentSnapshot | undefined }>) {
  return <ExperimentProvider initial={initial}><CompositionComparison /></ExperimentProvider>;
}

function CompositionComparison() {
  const { snapshot, value } = useExperiment(hierarchyExperiment);
  const [a, setA] = useState<Design>(value);
  const [b, setB] = useState<Design>(designs.folio);
  const [overlay, setOverlay] = useState<View>("guides");
  const first = useMemo(() => { const specimen = compose(a); return { specimen, reading: inspect(specimen) }; }, [a]);
  const second = useMemo(() => { const specimen = compose(b); return { specimen, reading: inspect(specimen) }; }, [b]);
  return (
    <section aria-label="Composition comparison" data-design-snapshot={snapshot.arm}>
      <RadioGroup className="vh-views" label="Plate view" name="hierarchy-view" options={overlays} value={overlay}
        onChange={value => setOverlay(overlays.find(item => item.value === value)?.value ?? "composition")} />
      {(overlay === "near" || overlay === "wide") && (
        <p className="vh-note">Local contrast in ΔEOK. The unmarked paper represents 0 and full tint represents .45 or above. The solid and dashed lines mark the title and field label.</p>
      )}
      <div className="elea-grid vh-pair">
        <div className="elea-col-md-4 elea-col-lg-6">
          {overlay === "working" ? <WorkingScene label="A" specimen={first.specimen} />
            : <Drawing label="Composition A" {...first} overlay={overlay} caption="Composition A" />}
          <DesignControls label="A" design={a} update={setA} />
        </div>
        <div className="elea-col-md-4 elea-col-lg-6">
          {overlay === "working" ? <WorkingScene label="B" specimen={second.specimen} />
            : <Drawing label="Composition B" {...second} overlay={overlay} caption="Composition B" />}
          <DesignControls label="B" design={b} update={setB} />
        </div>
      </div>
      <div className="vh-measure">
        <h2>Measurements</h2>
        <p className="vh-note">Lengths use the specimen’s 480 × 360 coordinate system. The model action is drawn at the same scale as the rest of the plate.</p>
        <Measurements a={first.reading} b={second.reading} />
      </div>
    </section>
  );
}

export function HierarchyPage({ atlas }: Readonly<{ atlas: boolean }>) {
  return (
    <article className="geo-page">
      <header className="geo-intro">
        <h1 className="site-page-title">{atlas ? "Visual Hierarchy Atlas" : "Visual Hierarchy Laboratory"}</h1>
        <p className="geo-lead">{atlas
          ? "Four constructions measure the spacing of a notice, two properties of colour and the effect of a larger surround."
          : "A listening session has changed rooms. Compose the same notice in two ways and compare the drawing, the working controls and the readings."}</p>
        <div className="geo-intro__actions">
          <Button href={study + (atlas ? "laboratory/" : "atlas/")}>{atlas ? "Open the laboratory" : "Open the atlas"}</Button>
          <Button href={study} variant="outline">Read the study</Button>
        </div>
      </header>
      {atlas ? <HierarchyAtlas /> : <div className="vh-plate"><HierarchyLaboratory /></div>}
    </article>
  );
}
