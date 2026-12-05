import { GraphicFigure } from "@alien6-studio/elea-graphics/react";
import { plates, notes, root, names } from "./specimens.js";

function Plate({ id }: Readonly<{ id: string }>) {
  const spec = plates[id]!;
  return (
    <article className="r7-plate" id={id}>
      <header>
        <h3>{spec.title}</h3>
        {names[spec.kind] !== spec.title && <span>{names[spec.kind]}</span>}
      </header>
      <GraphicFigure spec={{ ...spec, width: 560, height: 265 }} />
      <p>
        {notes[id]} <a href={root + "laboratory/?plate=" + id}>Open in studio</a>
      </p>
    </article>
  );
}
export function Cover() {
  return <GraphicFigure spec={{ ...plates.envelope!, width: 900, height: 390 }} />;
}
export function Atlas() {
  return (
    <div className="r7-atlas">
      <h1 data-elea-type="display">Graphics Atlas</h1>
      <div className="r7-lead">
        <div>
          <h2>The tidal envelope</h2>
          <a href={root + "laboratory/?plate=envelope"}>Open in Graphics Studio</a>
        </div>
        <Cover />
        <p>{notes.envelope}</p>
      </div>
      <h2>Data graphics</h2>
      <div className="r7-grid">
        {["tide", "soundings", "distribution", "gauges", "profile", "stations", "chambers", "probes"].map((id) => (
          <Plate key={id} id={id} />
        ))}
      </div>
      <h2>Parametric constructions</h2>
      <div className="r7-grid">
        {["orbital", "harmonic", "contour", "vector"].map((id) => (
          <Plate key={id} id={id} />
        ))}
      </div>
    </div>
  );
}
