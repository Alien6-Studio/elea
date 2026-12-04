import { useRef, useState, type CSSProperties } from "react";
import { Button, Checkbox, RadioGroup, Slider } from "@alien6-studio/elea-ui";
import { parseRecipe, type PhotoRecipe } from "@alien6-studio/elea-media/photographic";
import { treatments } from "@alien6-studio/elea-media/photographic/collection";
import type { PhotographicImageProps } from "@alien6-studio/elea-media/photographic/image";
import { Demo, PropsTable } from "../components/Demo.js";
import { PrintPreview } from "./media-options/PrintPreview.js";
import { printCode } from "./media-options/snippets.js";
import { photographs, sourceURL } from "./photography/corpus.js";
import { RecipeEditor } from "./MediaOptions.js";
import pageCss from "./media-options/facade-print.css?raw";
import "./media-options.css";

const photo = photographs[0];
const masks = [
  ["mask-none", "None"], ["mask-circle", "Circle"], ["mask-fade-top", "Fade top"],
  ["mask-fade-right", "Fade right"], ["mask-fade-bottom", "Fade bottom"], ["mask-fade-left", "Fade left"],
] as const;

const defaultRecipe: PhotoRecipe = {
  version: 1, space: "srgb", enabled: true, intensity: 1, dither: false,
  operations: [{ kind: "brightness", factor: 0.8 }],
};

export function PhotographicImagePage() {
  const preview = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(false);
  const [edition, setEdition] = useState("prussian-wash");
  const [strength, setStrength] = useState(100);
  const [mask, setMask] = useState("mask-none");
  const [fadeStart, setFadeStart] = useState(55);
  const [recipe, setRecipe] = useState(defaultRecipe);
  const treatment = treatments.find(item => item.id === edition);
  const custom = edition === "custom";
  const sample: PhotographicImageProps = {
    src: sourceURL(photo.id), alt: photo.alt, treatment: treatment?.id, recipe: custom ? recipe : undefined,
    intensity: treatment || custom ? strength / 100 : undefined, className: mask,
    style: mask.startsWith("mask-fade-") ? { "--elea-mask-start": fadeStart + "%" } as CSSProperties : undefined,
  };
  return (
    <>
      <h1>Photographic<wbr />Image</h1>
      <p className="lead">Choose a print to see its effect on one photograph and copy the settings into your project.</p>
      <Demo title="Photographic treatments" id="cyanotype-print" code={printCode(sample, page)} files={page ? [{ name: "facade-print.css", code: pageCss, language: "css" }] : []}>
        <div className="media-options">
          <div className="media-options__edition" ref={preview} tabIndex={-1} role="region" aria-label="Photographic preview">
            <PrintPreview page={page} {...sample} />
            <p><strong>{treatment?.title ?? (custom ? "Custom recipe" : "Original")}</strong>{treatment && " · " + treatment.note}</p>
            <p className="media-options__credit">{photo.title} · {photo.credit} · <a href={photo.source}>{photo.rights}</a></p>
          </div>
          <div className="media-options__choices">
            <Checkbox label="Preview as a page composition" checked={page} onCheckedChange={setPage} />
            <RadioGroup name="photo-treatment" label="Print" value={edition} onChange={setEdition}
              options={[
                { value: "original", label: "Original" },
                ...treatments.map(item => ({ value: item.id, label: item.title, description: item.family })),
                { value: "custom", label: "Custom recipe" },
              ]} />
            <Slider label="Print intensity" min={0} max={100} value={strength} onChange={setStrength}
              disabled={!treatment && !custom} formatValue={value => value + "%"} showValue />
            {custom && <RecipeEditor label="Photographic recipe (JSON)" initial={recipe} parse={parseRecipe}
              onApply={value => { setRecipe(value); setStrength(100 * value.intensity); }} />}
            <RadioGroup name="photo-mask" label="Edge mask" value={mask} onChange={setMask}
              options={masks.map(([value, label]) => ({ value, label }))} />
            {mask.startsWith("mask-fade-") && <Slider label="Fade starts at" min={0} max={100}
              value={fadeStart} onChange={setFadeStart} formatValue={value => value + "%"} showValue />}
            <Button variant="outline" size="sm" className="media-options__return" onClick={() => preview.current?.focus()}>View preview</Button>
          </div>
        </div>
      </Demo>
      <h2>Props</h2>
      <PropsTable rows={[
        { name: "src, alt", type: "string", description: "Supply the original photograph and its text alternative." },
        { name: "treatment", type: 'TreatmentId | "original"', description: "Choose a print or optical style. Inside PhotographicDirection an image inherits the page recipe until you choose a local treatment, recipe or original." },
        { name: "recipe", type: "PhotoRecipe", description: "Use a custom versioned sRGB recipe in place of a named print. It stores the ordered operations, intensity, enabled state and dithering." },
        { name: "intensity", type: "number", description: "Override recipe strength from 0 (source) to 1 (full print)." },
        { name: "width, height", type: "number | string", description: "Reserve the original image dimensions." },
        { name: "loading, crossOrigin", type: "Image attributes", description: "Control image loading and cross-origin access to the source pixels." },
        { name: "className, style", type: "Image attributes", description: "Apply a mask from visuals.css. For fades, --elea-mask-start sets the end of the opaque region." },
      ]} />
      <p><a href="/research/photographic-rendering/atlas/">Photographic Atlas</a> · <a href="/photographic-api/">Photographic API</a></p>
    </>
  );
}
