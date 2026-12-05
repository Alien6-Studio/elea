import { constructionScene } from "@alien6-studio/elea-graphics";
import { compileSpatial } from "@alien6-studio/elea-ui/spatial";
import { photographs } from "../pages/photography/corpus.js";
import { WindowPrint } from "./VisualUtilities.js";

const layout = compileSpatial({
  version: 1, id: "between-windows", unit: "rem", gap: 0,
  regions: [{ id: "reading", minInline: 14 }, { id: "print", minInline: 21 }],
  alternatives: [{ id: "spread", tracks: 5, spans: [2, 3] }, { id: "stack", tracks: 1, spans: [1, 1] }],
});

const screen = constructionScene({
  version: 1, kind: "orbital", title: "Clothesline overprint", source: "ELEA Graphics",
  width: 360, height: 360, count: 13, frequency: 2, rotation: -32,
});
const { x, y, width, height } = screen.clip;

// The grid, paths and reading order are complete in the server response.
export function BetweenWindows() {
  const photo = photographs[0];
  return <>
    <style>{layout.css}</style>
    <article aria-labelledby="between-windows" className="window-spread" data-elea-spatial={layout.model.id}>
      <div data-elea-spatial-grid="">
        <header data-elea-region="reading" className="window-reading">
          <p data-elea-type="label">Hong Kong / Architecture</p>
          <h3 id="between-windows" data-elea-type="display">Between <em>windows</em></h3>
          <p data-elea-type="reading">From a distance, the windows form a grid. Up close, a shirt on a line breaks its rhythm.</p>
        </header>
        <figure data-elea-region="print" className="window-figure">
          <div className="window-plate" data-elea-composition="">
            <div data-elea-layers="" aria-hidden="true" inert>
              <div id="window-print"><WindowPrint /></div>
              <span className="window-ink" />
              <svg className="window-lines" viewBox={[x, y, width, height].join(" ")}
                fill="none" stroke="currentColor" focusable="false">
                {screen.marks.map((mark, i) => mark.kind === "path" &&
                  <path key={i} d={mark.d} strokeWidth={mark.weight} />)}
              </svg>
            </div>
            <label className="window-switch"><input type="checkbox" defaultChecked /> Show overprint</label>
          </div>
          <figcaption>{photo.alt} <a href={photo.source}>Photograph by {photo.credit} · {photo.rights}</a></figcaption>
        </figure>
      </div>
    </article>
  </>;
}
