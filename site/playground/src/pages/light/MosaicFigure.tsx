import { wideFrame, screenNames } from "./print.js";
import { sitePath } from "../../links.js";

const assets = sitePath + "assets/light-fields/";
function Sample({ unprinted }: Readonly<{ unprinted?: boolean }>) {
  const name = unprinted ? "occultation-unprinted.png" : "occultation-wide.png";
  const label = unprinted ? "Unprinted transition from gold through copper to plum" : "The same transition printed with a fine diamond screen";
  return (
    <div className={unprinted ? "lf-print-field lf-unprinted-half" : "lf-print-field"}>
      <img {...wideFrame} src={assets + name} alt={label} />
      <canvas {...wideFrame} data-field="occultation" data-unprinted={unprinted || undefined} aria-label={label} />
    </div>
  );
}

export function MosaicFigure() {
  return (
    <figure className="lf-cover" aria-label="One colour field, before and after screening">
      <div className="lf-mosaic-comparison"><Sample /><Sample unprinted /></div>
      <div className="lf-comparison-key"><span>Unprinted</span><span>{screenNames.diamonds}</span></div>
      <figcaption>
        <a href={sitePath + "research/light-and-chromatic-fields/atlas/#plate-occultation"}><em>Occultation</em></a>. Both sides share one colour field. The small diamonds recede near the ends and show most clearly over the copper.
        {" "}<a href={sitePath + "research/light-and-chromatic-fields/laboratory/?plate=occultation&view=field"}>Vary the screen in the laboratory</a>.
      </figcaption>
    </figure>
  );
}
