import { PhotographicDirection, PhotographicImage, type PhotographicImageProps } from "@alien6-studio/elea-media/photographic/image";
import "@alien6-studio/elea-tokens/visuals.css";
import "./facade-print.css";

export function PrintPreview({ page, ...props }: Readonly<PhotographicImageProps & { page: boolean }>) {
  if (page) {
    const { treatment, recipe, intensity, ...image } = props;
    return <PhotographicDirection treatment={treatment} recipe={recipe} intensity={intensity}>
      <article className="facade-spread">
        <header><span>Architecture</span><h3>Occupied elevation</h3></header>
        <PhotographicImage {...image} />
        <footer>Windows, awnings and washing lines on a Hong Kong façade.</footer>
      </article>
    </PhotographicDirection>;
  }
  return <div className="facade-print__mount gradient-pumice">
    <PhotographicImage {...props} />
  </div>;
}
