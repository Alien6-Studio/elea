import { useEffect, useRef, useState } from "react";
import { Button, Input, Slider } from "@alien6-studio/elea-ui";
import type { SpatialModel } from "@alien6-studio/elea-ui/spatial";

export function ProofSheet({ model }: Readonly<{ model: SpatialModel }>) {
  const [interactive, setInteractive] = useState(false);
  const [width, setWidth] = useState(46);
  const [editionNote, setEditionNote] = useState("First impression");
  const [reading, setReading] = useState("");
  const grid = useRef<HTMLDivElement>(null);
  const print = useRef<HTMLDivElement>(null);
  const stock = useRef<HTMLDivElement>(null);
  const edition = useRef<HTMLDivElement>(null);
  useEffect(() => { setInteractive(true); }, []);

  async function inspect() {
    const { compileSpatial } = await import("@alien6-studio/elea-ui/spatial");
    const { inspectSpatial } = await import("@alien6-studio/elea-ui/spatial/browser");
    if (!grid.current || !print.current || !stock.current || !edition.current) return;
    const r = inspectSpatial(compileSpatial(model), grid.current, [print.current, stock.current, edition.current]);
    const { selected, width, candidates } = r.solution;
    const arrangement = selected ? selected.id.replaceAll("-", " ") : "fallback stack";
    const details = selected ? r.regions.map(r => `${r.id} ${Math.round(r.box.width)} × ${Math.round(r.box.height)} px`).join(", ")
      : candidates.at(-1)!.conflicts.map(c => c.explanation).join(" ");
    setReading(`Last inspection at ${width.toFixed(2)} rem (${arrangement}). ${details}`);
  }

  return <figure className="proof-sheet" aria-label="Print room proof sheet">
    <div className="proof-controls" hidden={!interactive}>
      <Slider id="proof-width" label="Maximum sheet width" min={11} max={46} step={0.25}
        value={width} showValue formatValue={v => v + " rem"} onChange={v => { setWidth(v); setReading(""); }} />
      <Button id="inspect-proof" size="sm" variant="outline" onClick={inspect}>Inspect boxes</Button>
    </div>
    <div id="proof-frame" data-elea-spatial={model.id} data-elea-density="comfortable" style={{ maxInlineSize: width + "rem" }}>
      <div id="proof-grid" ref={grid} data-elea-spatial-grid="">
        <div id="proof-print" ref={print} data-elea-region="proof">
          <span>Type proof</span><strong>Rr</strong>
        </div>
        <div id="proof-stock" ref={stock} data-elea-region="stock">
          <span>Paper stock</span><strong>Warm white</strong><small>120 g/m² · uncoated</small>
        </div>
        <div id="proof-edition" ref={edition} data-elea-region="edition">
          <label htmlFor="proof-note">Edition note</label>
          <Input id="proof-note" value={editionNote} onChange={e => setEditionNote(e.currentTarget.value)} autoComplete="off" />
        </div>
      </div>
    </div>
    <figcaption>One type proof and two production notes. Edit the note and narrow the sheet.</figcaption>
    <output id="proof-reading" aria-live="polite">{reading}</output>
  </figure>;
}
