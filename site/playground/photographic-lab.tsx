import { Plot } from "./src/pages/photography/Plot.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, Checkbox, Select, Slider } from "@alien6-studio/elea-ui";
import { useObjectUrl } from "@alien6-studio/elea-media";
import { histogram, parseRecipe, renderPhoto } from "@alien6-studio/elea-media/photographic";
import { exportPhoto, paintPhoto, readPhoto } from "@alien6-studio/elea-media/photographic/canvas";
import { treatments } from "@alien6-studio/elea-media/photographic/collection";
import { photographs, sourceURL } from "./src/pages/photography/corpus.js";

const params = new URLSearchParams(location.search);
const first = treatments.find((t) => t.id === params.get("treatment")) ?? treatments[8];
type LabTreatment = Omit<typeof first, "id"> & { id: typeof first.id | "custom" };
const initial = photographs.find((p) => p.id === params.get("subject")) ?? photographs[4];
function save(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}
function Histogram({ bins }: Readonly<{ bins: number[] }>) {
  const total = bins.reduce((a, b) => a + b, 0);
  let sum = 0;
  const median = bins.findIndex((n) => (sum += n) >= total / 2);
  return (
    <div>
      <Plot values={bins} label={"Luminance histogram, median " + median + " of 255"} />
      <small>Median {median} / 255</small>
    </div>
  );
}
function Instrument({
  src,
  alt,
  subject,
  treatment,
  intensity,
  enabled,
}: Readonly<{
  src: string;
  alt: string;
  subject: string;
  treatment: LabTreatment;
  intensity: number;
  enabled: boolean;
}>) {
  const original = useRef<HTMLImageElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [frame, setFrame] = useState<ReturnType<typeof readPhoto>>();
  const [error, setError] = useState("");
  const recipe = useMemo(
    () => ({ ...treatment.recipe, intensity: intensity / 100, enabled }),
    [treatment, intensity, enabled],
  );
  const result = useMemo(() => frame && renderPhoto(frame, recipe), [frame, recipe]);
  const before = useMemo(() => frame && histogram(frame), [frame]);
  const after = useMemo(() => result && histogram(result), [result]);
  useEffect(() => {
    if (canvas.current && result) paintPhoto(canvas.current, result);
  }, [result]);
  const decode = async (image: HTMLImageElement) => {
    try {
      await image.decode();
      if (original.current === image) setFrame(readPhoto(image, 960));
    } catch {
      if (original.current === image) setError("This image could not be decoded into an sRGB preview.");
    }
  };
  const write = async () => {
    try {
      save(await exportPhoto(readPhoto(original.current!), recipe), subject + "-" + treatment.id + ".png");
    } catch {
      setError("Full-size PNG export requires readable pixels, up to 8192 per edge and 16 megapixels.");
    }
  };
  return (
    <>
      <div className="pr-pair">
        <figure>
          <img
            ref={original}
            src={src}
            alt={alt}
            onLoad={(event) => void decode(event.currentTarget)}
            onError={() => setError("This image could not be opened.")}
          />
          <figcaption>Original</figcaption>
          {before && <Histogram bins={before} />}
        </figure>
        <figure>
          <canvas ref={canvas} hidden={!result} aria-label={treatment.title + ". " + alt} />
          <figcaption>{enabled ? treatment.title + " · " + intensity + "%" : "Treatment disabled"}</figcaption>
          {after && <Histogram bins={after} />}
        </figure>
      </div>
      <div className="pr-actions">
        <Button disabled={!frame} onClick={write}>
          Export full-size PNG
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            save(new Blob([JSON.stringify(recipe, null, 2)], { type: "application/json" }), treatment.id + ".json")
          }
        >
          Save recipe
        </Button>
      </div>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
function Laboratory() {
  const [treatment, setTreatment] = useState<LabTreatment>(first),
    [photo, setPhoto] = useState(initial);
  const [imported, setImported] = useState<LabTreatment>();
  const recipePicker = useRef<HTMLInputElement>(null);
  const importSequence = useRef(0);
  const [intensity, setIntensity] = useState(100),
    [enabled, setEnabled] = useState(true);
  const [local, setLocal] = useState<File>(),
    [error, setError] = useState("");
  const objectURL = useObjectUrl(local),
    picker = useRef<HTMLInputElement>(null);
  const options = photographs.map((p) => ({ value: p.id, label: p.subject + " · " + p.title }));
  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set("subject", photo.id);
    if (treatment.id === "custom") url.searchParams.delete("treatment");
    else url.searchParams.set("treatment", treatment.id);
    history.replaceState(null, "", url);
  }, [photo, treatment]);
  const src = local ? objectURL : sourceURL(photo.id);
  return (
    <article className="pr-lab">
      <h1 data-elea-type="display">Photographic laboratory</h1>
      <div className="pr-controls">
        <div>
          <span data-elea-type="label">Photograph</span>
          <Select
            label="Photograph"
            value={local ? "local" : photo.id}
            options={local ? [...options, { value: "local", label: local.name }] : options}
            onChange={(id) => {
              const p = photographs.find((p) => p.id === id);
              if (p) {
                setLocal(undefined);
                setPhoto(p);
                setError("");
              }
            }}
          />
        </div>
        <div>
          <span data-elea-type="label">Treatment</span>
          <Select
            label="Treatment"
            value={treatment.id}
            options={[...treatments, ...(imported ? [imported] : [])].map((t) => ({ value: t.id, label: t.title }))}
            onChange={(id) => {
              importSequence.current++;
              setTreatment(treatments.find((t) => t.id === id) ?? imported!);
            }}
          />
        </div>
        <Slider label="Intensity" min={0} max={100} step={1} value={intensity} onChange={setIntensity} showValue />
        <Checkbox label="Apply treatment" checked={enabled} onCheckedChange={setEnabled} />
      </div>
      {src && (
        <Instrument
          key={src}
          src={src}
          alt={local ? "Selected local photograph" : photo.alt}
          subject={local ? "photograph" : photo.id}
          {...{ treatment, intensity, enabled }}
        />
      )}
      <div className="pr-actions">
        <Button variant="outline" onClick={() => picker.current?.click()}>
          Open a local photograph
        </Button>
        <input
          hidden
          ref={picker}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
              setError("Choose a JPEG, PNG or WebP photograph.");
              return;
            }
            setLocal(file);
            setError("");
          }}
        />
        <Button variant="outline" onClick={() => recipePicker.current?.click()}>
          Open recipe
        </Button>
        <input
          hidden
          ref={recipePicker}
          type="file"
          accept=".json,application/json"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            const request = ++importSequence.current;
            try {
              if (file.size > 4_000_000) throw new RangeError("Recipe exceeds 4 MB");
              const recipe = parseRecipe(JSON.parse(await file.text()));
              if (request !== importSequence.current) return;
              const selected: LabTreatment = { id: "custom", family: "Custom", title: "Imported recipe", note: "", recipe };
              setImported(selected);
              setTreatment(selected);
              setIntensity(recipe.intensity * 100);
              setEnabled(recipe.enabled);
              setError("");
            } catch {
              if (request === importSequence.current) setError("Choose a valid version 1 sRGB recipe under 4 MB.");
            }
          }}
        />
        {treatment.id !== "custom" && <a href={"../atlas/#" + treatment.id}>See this treatment on all five subjects</a>}
      </div>
      {error && <p role="alert">{error}</p>}
    </article>
  );
}
const host = document.getElementById("research-lab");
if (host) createRoot(host).render(<Laboratory />);
