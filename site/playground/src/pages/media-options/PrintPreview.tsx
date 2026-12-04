import { PhotographicImage, type PhotographicImageProps } from "@alien6-studio/elea-media/photographic/image";
import "@alien6-studio/elea-tokens/visuals.css";
import "./facade-print.css";

export function PrintPreview(props: Readonly<PhotographicImageProps>) {
  return <div className="facade-print__mount gradient-pumice">
    <PhotographicImage {...props} />
  </div>;
}
