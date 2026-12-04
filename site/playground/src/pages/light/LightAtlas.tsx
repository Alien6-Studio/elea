import { Button, Card, CardContent, CardFooter } from "@alien6-studio/elea-ui";
import { compositions, reviewTitles, type Composition } from "@alien6-studio/elea-tokens/fields/collection";
import { PlateBand } from "./PlateBand.js";
import { printFrame } from "./print.js";
import { sitePath } from "../../links.js";

const reasons: Record<(typeof reviewTitles)[number], string> = {
  "West window":
    "Cool violet holds the top of the band. The change to apricot happens below its midpoint, after a longer lilac interval.",
  Occultation:
    "Follow the fine diamond screen as its warm ground darkens. The same ink nearly disappears in copper and reads lighter over plum.",
  Gnomon:
    "Broad diagonal planes cross the progression from straw to olive. The quiet divisions separate ochres of similar lightness.",
  "Sounding line":
    "A pale current crosses the jade diagonally before it disappears into the deepest blue. Follow the left and right edges separately.",
  "Pressure bell":
    "The middle brings chalky greens against sea glass. The colour gathers into larger dark patches at either end.",
  "Oxide fault":
    "The warm break between green slate and rust has a dry edge. Follow its angle across the sheet.",
  "Nacre fold":
    "Rose and celadon meet through a small interval of butter yellow. The fold crosses that interval at an angle.",
  "Shell interior":
    "Peach opens into pale pearl, then cools through a hint of green before the lower edge settles into lilac.",
  "Kiln mouth":
    "The passage through brick red lasts longer than the final apricot interval. The warmth builds towards the foot.",
  "Borrowed daylight":
    "The brightest limestone sits inside the sheet. A blush at the head and a cooler seam at the foot give the pale middle a visible direction.",
  "Vein register":
    "A short grey bed runs between two broad planes of ivory. Its oblique edges remain visible as the colours approach the same lightness.",
  "Sodium quay":
    "The woven screen shifts from slate blue to tarnished brass. Its crossover is clearest where dark and warm tones meet.",
};

export const slug = (name: string) => name.toLowerCase().replaceAll(" ", "-");
const asset = (name: string) => sitePath + "assets/light-fields/" + name;
const root = sitePath + "research/light-and-chromatic-fields/";
const families = Array.from(new Set(compositions.map((c) => c.family)));
const selected = new Map<string, string>(reviewTitles.map((title) => [title, reasons[title]]));

function Plate({ plate }: Readonly<{ plate: Composition }>) {
  const id = plate.id;
  const reason = selected.get(plate.title);
  return (
    <article id={"plate-" + id} className="lf-plate elea-col-2 elea-col-md-2 elea-col-lg-2"
      data-family={slug(plate.family)} data-selected={reason ? true : undefined}>
      <Card padding="none" variant="outline">
        <PlateBand plate={plate}>
          <img {...printFrame} loading="lazy" src={asset(id + "-preview.png")} alt={plate.note} />
          <canvas {...printFrame} data-field={id} aria-label={plate.note} />
        </PlateBand>
        <CardContent>
          <span data-elea-type="label">{plate.family} · {plate.use}</span>
          <p>{plate.note}</p>
          <a href={sitePath + "visual-utilities/"}><code>{"gradient-" + id}</code></a>
          {reason && <p className="lf-review-note">{reason}</p>}
        </CardContent>
        <CardFooter>
          <a href={root + "laboratory/?plate=" + id + "&view=plate"}>Edit field</a>
          <a href={asset(id + ".json")} download>Tokens</a>
        </CardFooter>
      </Card>
    </article>
  );
}

export function LightAtlas() {
  return (
    <article id="selected-plates" className="lf-atlas">
      <style>{families.map((family) => {
        const id = slug(family);
        return `.lf-atlas:has(#${id}:target) .lf-plate:not([data-family="${id}"]) { display: none; }`;
      }).join("\n")}</style>
      <header id="all-families">
        <h1 data-elea-type="display">Light Atlas</h1>
        <p className="lf-all">{compositions.length} compositions in eight colour families.</p>
        {families.map((family) => <p key={family} id={slug(family)} className="lf-family-status">{family}</p>)}
        <p className="lf-picked">12 compositions selected for independent artistic review.</p>
        <div className="lf-index-actions">
          <details className="lf-family-index lf-all">
            <summary data-elea-type="label">Browse by family</summary>
            <ul>{families.map((family) => <li key={family}><a href={"#" + slug(family)}>{family}</a></li>)}</ul>
          </details>
          <Button className="lf-all" href="#selected-plates" variant="outline">12 selected plates</Button>
          <Button className="lf-return" href="#all-families" variant="outline">All {compositions.length} plates</Button>
          <Button className="lf-picked" href={asset("selected-plates.zip")} download variant="outline">Download the 12 originals</Button>
          <Button href={root + "laboratory/"}>Open laboratory</Button>
        </div>
      </header>
      <div className="elea-grid lf-catalogue">
        {compositions.map((plate) => <Plate key={plate.title} plate={plate} />)}
      </div>
    </article>
  );
}
