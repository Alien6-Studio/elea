"use client";
import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import { treatments, type TreatmentId } from "./collection.js";
import { cssPhotoFilter, type PhotoRecipe } from "./recipe.js";
import { exportPhoto, readPhoto } from "./canvas.js";

export interface PhotographicImageProps extends Pick<
  ImgHTMLAttributes<HTMLImageElement>,
  "className" | "style" | "width" | "height" | "loading" | "crossOrigin"
> {
  src: string;
  alt: string;
  recipe?: PhotoRecipe | undefined;
  treatment?: TreatmentId | undefined;
  intensity?: number | undefined;
}

function RasterPreview({
  src,
  alt,
  recipe,
  ...attributes
}: Readonly<PhotographicImageProps & { recipe: PhotoRecipe }>) {
  const ref = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [url, setUrl] = useState<string>();
  // A fresh instance owns each source/recipe pair, including its generated URL.
  const initialRecipe = useRef(recipe);
  useEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth) setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded || !ref.current) return;
    let cancelled = false;
    let local: string | undefined;
    async function prepare(original: HTMLImageElement) {
      try {
        const blob = await exportPhoto(readPhoto(original, 1280), initialRecipe.current);
        if (!cancelled) {
          local = URL.createObjectURL(blob);
          setUrl(local);
        }
      } catch {
        // Unreadable pictures retain their accessible source.
      }
    }
    void prepare(ref.current);
    return () => {
      cancelled = true;
      if (local) URL.revokeObjectURL(local);
    };
  }, [loaded]);
  return <img {...attributes} ref={ref} alt={alt} src={url ?? src} onLoad={() => setLoaded(true)} />;
}

export function PhotographicImage({ recipe: custom, treatment, intensity, ...image }: Readonly<PhotographicImageProps>) {
  if (custom && treatment) throw new TypeError("Choose a treatment or a recipe");
  const source = treatment === undefined ? custom : treatments.find((item) => item.id === treatment)?.recipe;
  if (treatment !== undefined && !source) throw new RangeError("Unknown photographic treatment");
  const recipe = source && intensity !== undefined ? { ...source, intensity } : source;
  const filter = recipe ? cssPhotoFilter(recipe) : "none";
  if (recipe && filter === null)
    return <RasterPreview key={JSON.stringify([image.src, recipe])} {...image} recipe={recipe} />;
  return <img {...image} alt={image.alt} style={filter && filter !== "none" ? { ...image.style, filter } : image.style} />;
}
