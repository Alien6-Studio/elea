"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type ImgHTMLAttributes } from "react";
import { techniques, treatments, type TechniqueId, type TreatmentId } from "./collection.js";
import { cssPhotoFilter, type PhotoRecipe } from "./recipe.js";
import { exportPhoto, readPhoto } from "./canvas.js";

export interface PhotographicImageProps extends Pick<
  ImgHTMLAttributes<HTMLImageElement>,
  "className" | "style" | "width" | "height" | "loading" | "crossOrigin"
> {
  src: string;
  alt: string;
  recipe?: PhotoRecipe | undefined;
  treatment?: TreatmentId | TechniqueId | "original" | undefined;
  intensity?: number | undefined;
}

type Direction = Pick<PhotographicImageProps, "treatment" | "recipe" | "intensity">;
const PageDirection = createContext<Direction>({});

/** The nearest direction supplies defaults only to PhotographicImage descendants. */
export function PhotographicDirection({ children, ...settings }: Readonly<Direction & { children: ReactNode }>) {
  return <PageDirection.Provider value={settings}>{children}</PageDirection.Provider>;
}

interface Print {
  url: Promise<string>;
  href?: string;
  users: number;
}
// Images with the same source and recipe share one render and one object URL, revoked with its last image.
const prints = new Map<string, Print>();

function acquirePrint(key: string, original: HTMLImageElement, recipe: PhotoRecipe): Promise<string> {
  let print = prints.get(key);
  if (!print) {
    const entry: Print = { users: 0, url: Promise.resolve("") };
    entry.url = (async () => {
      entry.href = URL.createObjectURL(await exportPhoto(readPhoto(original, 1280), recipe));
      return entry.href;
    })();
    print = entry;
    prints.set(key, print);
  }
  print.users++;
  return print.url;
}

function releasePrint(key: string) {
  const print = prints.get(key);
  if (!print || --print.users > 0) return;
  prints.delete(key);
  if (print.href) URL.revokeObjectURL(print.href);
  else print.url.then(URL.revokeObjectURL, () => {});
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
  const [unreadable, setUnreadable] = useState(false);
  // A fresh instance owns each source/recipe pair, including its share of the generated URL.
  const initialRecipe = useRef(recipe);
  useEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth) setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded || !ref.current) return;
    let cancelled = false;
    const key = JSON.stringify([src, initialRecipe.current]);
    acquirePrint(key, ref.current, initialRecipe.current).then(
      (local) => { if (!cancelled) setUrl(local); },
      // Unreadable pictures retain their accessible source.
      () => { if (!cancelled) setUnreadable(true); },
    );
    return () => {
      cancelled = true;
      releasePrint(key);
    };
  }, [loaded]);
  // The source keeps its box but stays transparent until its print replaces it, so the two never alternate.
  const style = url || unreadable ? attributes.style : { ...attributes.style, opacity: 0 };
  return <img {...attributes} ref={ref} alt={alt} src={url ?? src} style={style} onLoad={() => setLoaded(true)} />;
}

function treatmentRecipe(id: TreatmentId | TechniqueId): PhotoRecipe {
  const match = [...treatments, ...techniques].find((item) => item.id === id);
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
