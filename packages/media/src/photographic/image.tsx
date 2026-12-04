"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type ImgHTMLAttributes } from "react";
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
  treatment?: TreatmentId | "original" | undefined;
  intensity?: number | undefined;
}

type Direction = Pick<PhotographicImageProps, "treatment" | "recipe" | "intensity">;
const PageDirection = createContext<Direction>({});

/** The nearest direction supplies defaults only to PhotographicImage descendants. */
export function PhotographicDirection({ children, ...settings }: Readonly<Direction & { children: ReactNode }>) {
  return <PageDirection.Provider value={settings}>{children}</PageDirection.Provider>;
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

function treatmentRecipe(id: TreatmentId): PhotoRecipe {
  const match = treatments.find((item) => item.id === id);
  if (!match) throw new RangeError("Unknown photographic treatment");
  return match.recipe;
}

export function PhotographicImage({ recipe: localRecipe, treatment: localTreatment, intensity: localIntensity, ...image }: Readonly<PhotographicImageProps>) {
  const page = useContext(PageDirection);
  const inherit = localRecipe === undefined && localTreatment === undefined;
  const { treatment, recipe: custom } = inherit ? page : { treatment: localTreatment, recipe: localRecipe };
  const intensity = localIntensity ?? (inherit ? page.intensity : undefined);
  if (custom && treatment) throw new TypeError("Choose a treatment or a recipe");
  if (treatment === "original") return <img {...image} alt={image.alt} />;
  const source = treatment === undefined ? custom : treatmentRecipe(treatment);
  const recipe = source && intensity !== undefined ? { ...source, intensity } : source;
  const filter = recipe ? cssPhotoFilter(recipe) : "none";
  if (recipe && filter === null)
    return <RasterPreview key={JSON.stringify([image.src, recipe])} {...image} recipe={recipe} />;
  return <img {...image} alt={image.alt} style={filter && filter !== "none" ? { ...image.style, filter } : image.style} />;
}
