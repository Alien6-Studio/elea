import { MaterialSurface } from "@alien6-studio/elea-media/material-surface";
import { PhotographicImage } from "@alien6-studio/elea-media/photographic/image";
import { photographs, sourceURL } from "../pages/photography/corpus.js";

const photo = photographs[0];
const imageStyle = { display: "block", width: "100%", height: "auto" } as const;

export function VisualUtilities() {
  return (
    <figure>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 13rem), 1fr))", gap: "1rem" }}>
        <div>
          <img src={sourceURL(photo.id)} alt={photo.alt} style={imageStyle} />
          <span>Original photograph</span>
        </div>
        <div>
          <MaterialSurface gradient="pumice" material="alloy" light={{ direction: 60, diffusion: 0.3 }}>
            <PhotographicImage src={sourceURL(photo.id)} alt={photo.alt} style={imageStyle}
              treatment="silver-gelatin" intensity={0.75} className="mask-fade-bottom" />
          </MaterialSurface>
          <span>Silver gelatin on Pumice and alloy</span>
        </div>
      </div>
      <figcaption>Hong Kong façade, Wilfredor · CC0. The lower edge of the print reveals the underlying surface.</figcaption>
    </figure>
  );
}

// This is the only part of the spread that needs client rendering after the first paint.
export function WindowPrint() {
  return (
    <MaterialSurface className="window-stock" gradient="red-earth" material="paper"
      light={{ direction: 105, diffusion: 0.65 }}>
      <PhotographicImage src={sourceURL(photo.id)} alt="" treatment="silver-gelatin"
        intensity={0.85} className="window-photo" />
    </MaterialSurface>
  );
}
