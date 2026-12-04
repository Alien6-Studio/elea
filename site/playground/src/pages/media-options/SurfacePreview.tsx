import { Slider } from "@alien6-studio/elea-ui";
import { MaterialSurface } from "@alien6-studio/elea-media/material-surface";
import type { SurfaceRecipe } from "@alien6-studio/elea-tokens/materials";
import type { MaterialSurfaceProps } from "@alien6-studio/elea-media/material-surface";
import "@alien6-studio/elea-tokens/visuals.css";
import "./lit-surface.css";

export type SurfaceSettings = Pick<SurfaceRecipe, "light" | "relief" | "scale">;
export type SurfaceSample = Required<Pick<MaterialSurfaceProps, "gradient" | "material" | "pattern" | "invert">> & SurfaceSettings;

export function SurfacePreview({ sample, caption, onChange }: Readonly<{
  sample: SurfaceSample;
  caption: string;
  onChange: (value: SurfaceSettings) => void;
}>) {
  const { light, relief, scale } = sample;
  const neutral = sample.material === "neutral";
  const percent = (value: number) => value + "%";
  function changeLight(value: Partial<typeof light>) {
    onChange({ relief, scale, light: { ...light, ...value } });
  }
  return <div className="lit-surface">
    <figure>
      <MaterialSurface className="lit-surface__sample" {...sample} />
      <figcaption>{caption}</figcaption>
    </figure>
    <div className="lit-surface__settings">
      <Slider label="Light direction" min={0} max={360} value={light.direction} disabled={neutral}
        onChange={direction => changeLight({ direction })} formatValue={value => value + "°"} showValue />
      <Slider label="Diffusion" value={Math.round(100 * light.diffusion)} disabled={neutral}
        onChange={value => changeLight({ diffusion: value / 100 })} formatValue={percent} showValue />
      <Slider label="Light intensity" value={Math.round(100 * light.intensity)} disabled={neutral}
        onChange={value => changeLight({ intensity: value / 100 })} formatValue={percent} showValue />
      <Slider label="Relief" value={Math.round(100 * relief)} disabled={neutral}
        onChange={value => onChange({ light, relief: value / 100, scale })} formatValue={percent} showValue />
      <Slider label="Material scale" min={1} max={32} value={scale} disabled={neutral}
        onChange={value => onChange({ light, relief, scale: value })} showValue />
    </div>
  </div>;
}
