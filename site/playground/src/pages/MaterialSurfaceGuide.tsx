import { useEffect, useRef, useState } from "react";
import { Button, Checkbox, ColorPicker, RadioGroup } from "@alien6-studio/elea-ui";
import { compileField, rasterize, withPattern, type Field, type PatternId } from "@alien6-studio/elea-tokens/fields";
import { compositions } from "@alien6-studio/elea-tokens/fields/collection";
import { defaultMaterialScale, renderSurface, surfaces, type Surface } from "@alien6-studio/elea-tokens/materials";
import { Demo, PropsTable } from "../components/Demo.js";
import { SurfacePreview, type SurfaceSettings } from "./media-options/SurfacePreview.js";
import { surfaceCode } from "./media-options/snippets.js";
import css from "./media-options/lit-surface.css?raw";
import { patternOptions } from "./materials/pattern-options.js";
import { RecipeEditor } from "./MediaOptions.js";
import "./media-options.css";

const materials = Object.keys(surfaces) as Surface[];
const title = (name: string) => name[0]!.toUpperCase() + name.slice(1);
const defaultField: Field = {
  ground: "#183238",
  layers: [{ kind: "linear", space: "oklab", angle: 115,
    stops: [{ position: 0, color: "#183238" }, { position: 1, color: "#d8bf82" }] }],
};

function readField(value: unknown): Field {
  const field = value as Field;
  compileField(field, { width: 256, height: 256 });
  return field;
}

function PatternSample({ pattern, invert }: Readonly<{ pattern: PatternId | "none"; invert: boolean }>) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const field = withPattern(defaultField, pattern, invert);
    // A detail crop gives every mark enough space to be read in the selector.
    if (field.material) field.material = { ...field.material, frequency: 5, strength: 0.78 };
    if (field.mosaic) field.mosaic = { ...field.mosaic, cells: 4 };
    const pixels = context.createImageData(canvas.width, canvas.height);
    pixels.data.set(rasterize(field, canvas));
    context.putImageData(pixels, 0, 0);
  }, [pattern, invert]);
  return <span aria-hidden="true"><canvas ref={ref} className="media-options__sample" width={160} height={48} /></span>;
}

function FinishSample({ material }: Readonly<{ material: Surface }>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const frame = context.createImageData(144, 48);
    for (let i = 0; i < frame.data.length; i += 4) frame.data.set([154, 151, 145, 255], i);
    const result = renderSurface(frame, { version: 1, material, relief: 0.82, scale: defaultMaterialScale,
      light: { direction: 270, diffusion: 0.22, intensity: 1 } });
    frame.data.set(result.data);
    context.putImageData(frame, 0, 0);
  }, [material]);
  return <span aria-hidden="true"><canvas ref={canvas} className="media-options__sample" width={144} height={48} /></span>;
}

export function MaterialSurfacePage() {
  const preview = useRef<HTMLElement>(null);
  const [gradient, setGradient] = useState("heat-shelf");
  const [pattern, setPattern] = useState<PatternId | "none">("none");
  const [invert, setInvert] = useState(false);
  const [material, setMaterial] = useState<Surface>("neutral");
  const [ground, setGround] = useState("#958c7a");
  const [field, setField] = useState<Field>(defaultField);
  const [settings, setSettings] = useState<SurfaceSettings>({
    relief: 0.82, scale: defaultMaterialScale, light: { direction: 270, diffusion: 0.22, intensity: 1 },
  });
  const selected = compositions.find(item => item.id === gradient);
  const sample = { gradient: selected?.id ?? (gradient === "solid" ? { ground, layers: [] } : field), pattern, material, invert, ...settings };
  const fieldLabel = selected?.title ?? (gradient === "solid" ? "Solid ground" : "Custom field");
  const caption = [fieldLabel, pattern !== "none" && patternOptions.find(p => p.value === pattern)?.label, title(material)].filter(Boolean).join(" · ");
  return (
    <>
      <h1>Material<wbr />Surface</h1>
      <p className="lead">Start with a smooth gradient or a solid colour. Choose a print pattern and a material finish independently.</p>
      <Demo title="Gradients, materials and light" id="directional-light" code={surfaceCode(sample)} files={[{ name: "lit-surface.css", code: css, language: "css" }]}>
        <div className="media-options">
          <section className="media-options__edition" ref={preview} tabIndex={-1} aria-label="Surface preview">
            <SurfacePreview sample={sample} onChange={setSettings}
              caption={caption} />
          </section>
          <div className="media-options__choices">
            <RadioGroup name="surface-gradient" label="Gradient" value={gradient} onChange={setGradient}
              options={[...compositions.map(item => ({
                value: item.id, description: item.family,
                label: <><span aria-hidden="true" className={"media-options__sample gradient-" + item.id} />{item.title}</>,
              })), { value: "solid", label: "Solid ground" }, { value: "custom", label: "Custom field" }]} />
            {gradient === "solid" && <ColorPicker label="Ground colour" hexLabel="Ground hex" invalidMessage="Enter a six-digit hex colour." value={ground} onChange={setGround} />}
            {gradient === "custom" && <RecipeEditor label="Gradient field (JSON)" initial={field} parse={readField} onApply={setField} />}
            <RadioGroup name="surface-pattern" label="Pattern" value={pattern} options={patternOptions.map(option => ({
                value: option.value, label: <><PatternSample pattern={option.value as PatternId | "none"} invert={invert} />{option.label}</>,
              }))}
              onChange={value => setPattern(value as PatternId | "none")} />
            <Checkbox label="Invert · white ink and relief" checked={invert} onCheckedChange={setInvert} />
            <RadioGroup name="surface-finish" label="Material" value={material}
              onChange={value => setMaterial(value as Surface)}
              options={materials.map(value => ({
                value, label: <><FinishSample material={value} />{title(value)}</>,
              }))} />
            <Button variant="outline" size="sm" className="media-options__return" onClick={() => preview.current?.focus()}>View preview</Button>
          </div>
        </div>
      </Demo>
      <h2>Props</h2>
      <PropsTable rows={[
        { name: "gradient", type: "GradientId | Field", description: "Use a named Light Atlas composition or a field with its own ground, layers and geometry." },
        { name: "pattern", type: "Pattern", description: "Named gradients are smooth by default. Choose a print screen, a mosaic, a custom pattern recipe or none. An explicit pattern replaces any decoration in a supplied field." },
        { name: "material", type: "Surface", defaultValue: "neutral", description: "Apply one of nine finishes. Neutral displays the underlying field." },
        { name: "invert", type: "boolean", defaultValue: "false", description: "Print marks in white and pick out the material relief with light. The gradient and content retain their colours." },
        { name: "light", type: "direction, diffusion, intensity", defaultValue: "315°, 0.6, 1", description: "Direction runs clockwise from the top. Diffusion and intensity range from 0 to 1." },
        { name: "relief, scale", type: "number", defaultValue: "0.5, 32", description: "Set relief from 0 to 1 and material scale from 1 to 32." },
        { name: "children", type: "ReactNode", description: "Place ordinary content above the decorative plane." },
        { name: "className, style, …", type: "HTMLAttributes<HTMLDivElement>", description: "Size the surface and pass ordinary div attributes to its container." },
      ]} />
      <p><a href="/research/materials-and-light/studio/">Materials &amp; Light Studio</a> · <a href="/visual-utilities/">Visual utilities</a></p>
    </>
  );
}
