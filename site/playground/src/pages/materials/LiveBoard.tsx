import { useEffect, useMemo, useState } from "react";
import { treatments } from "@alien6-studio/elea-media/photographic/collection";
import { exportPhoto, paintPhoto, readPhoto } from "@alien6-studio/elea-media/photographic/canvas";
import { proofURL, sourceURL } from "../photography/corpus.js";
import { Board } from "./Boards.js";
import { editions, subjectFor } from "./editions.js";
import {
  activePrint,
  basePlane,
  effectiveField,
  editionPreset,
  finishPlane,
  ticket,
  type Composition,
} from "./workspace.js";

/** Keep a displayed image until its replacement is ready; exports always require an exact input match. */
function usePreview(make: (() => Promise<Blob>) | null, subject: string) {
  const [result, setResult] = useState<{ make: typeof make; subject: string; url?: string; failed?: true }>();
  useEffect(() => {
    if (!make) {
      setResult(undefined);
      return;
    }
    let current = true;
    async function encode() {
      try {
        const blob = await make!();
        if (current) setResult({ make, subject, url: URL.createObjectURL(blob) });
      } catch {
        if (current) setResult({ make, subject, failed: true });
      }
    }
    const frame = requestAnimationFrame(() => void encode());
    return () => {
      current = false;
      cancelAnimationFrame(frame);
    };
  }, [make, subject]);
  const url = result?.url;
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  const matching = result?.make === make && result.subject === subject;
  return {
    ready: matching ? url : undefined,
    displayed: make && result?.subject === subject ? url : undefined,
    failed: matching && result.failed,
  };
}

async function surfacePNG(base: ReturnType<typeof basePlane>, c: Composition) {
  const canvas = document.createElement("canvas");
  paintPhoto(canvas, finishPlane(base, c));
  return new Promise<Blob>((accept, reject) =>
    canvas.toBlob((blob) => (blob ? accept(blob) : reject(new Error("Encoding failed"))), "image/png"),
  );
}
const sources = new Map<string, Promise<ReturnType<typeof readPhoto>>>();
function photographicSource(url: string) {
  const cached = sources.get(url);
  if (cached) return cached;
  const img = new Image();
  img.src = url;
  const pending = img
    .decode()
    .then(() => readPhoto(img))
    .catch((error) => {
      sources.delete(url);
      throw error;
    });
  sources.set(url, pending);
  return pending;
}
export function LiveBoard({ c, slot }: Readonly<{ c: Composition; slot: "A" | "B" }>) {
  const definition = editions[c.edition],
    photo = subjectFor(c.edition);
  const field = c.enabled ? c.field : null,
    print = activePrint(c);
  const preset = useMemo(() => editionPreset(c.edition), [c.edition]);
  const staticPlane =
    c.enabled && JSON.stringify([c.field, c.pattern, c.surface]) === JSON.stringify([preset.field, preset.pattern, preset.surface])
      ? "/assets/material-planes/" + c.edition + ".png"
      : undefined;
  const effective = useMemo(() => effectiveField(c), [field, c.pattern, c.surface.invert, c.edition, c.enabled]);
  const base = useMemo(
    () => (!staticPlane && c.enabled ? basePlane(effective) : null),
    [staticPlane, effective, c.enabled],
  );
  const makePlane = useMemo(() => (base ? () => surfacePNG(base, c) : null), [base, c.surface, c.enabled]);
  const plane = usePreview(makePlane, c.edition);
  const planeURL = staticPlane ?? plane.ready;
  const original = sourceURL(photo.id),
    treatment = treatments.find((t) => t.id === print?.id);
  const pressProof = print && treatment && JSON.stringify(print.recipe) === JSON.stringify(treatment.recipe);
  const makePhoto = useMemo(
    () => (print && !pressProof ? async () => exportPhoto(await photographicSource(original), print.recipe) : null),
    [print, pressProof, original],
  );
  const processed = usePreview(makePhoto, original);
  const photoURL = pressProof ? proofURL(photo.id, print.id) : (processed.displayed ?? original);
  const labels = ticket(c);
  if (plane.failed) {
    labels.materialLabel = "Neutral";
    labels.fieldLabel = "Solid ground";
  }
  if (processed.failed) labels.printLabel = "Original";
  return (
    <section className="ml-preview" aria-label={"Composition " + slot}>
      <Board
        edition={c.edition}
        variant={c.variant}
        ground={definition.ground}
        plane={staticPlane ?? plane.displayed}
        photo={photoURL}
        {...labels}
      />
      {plane.failed && <output>The surface preview uses its solid ground because Canvas 2D is unavailable.</output>}
      {processed.failed && (
        <output>The original photograph is displayed because the adjusted print could not be rendered.</output>
      )}
      {planeURL && (
        <a className="ml-plane-export" download={c.edition + "-surface.png"} href={planeURL}>
          Download surface PNG · 256 × 256
        </a>
      )}
    </section>
  );
}
