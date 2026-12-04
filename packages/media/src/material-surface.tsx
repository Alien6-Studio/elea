"use client";
import { useEffect, useMemo, useRef, useState, type HTMLAttributes } from "react";
import { cssBackground, rasterize, withPattern, type Field, type Pattern } from "@alien6-studio/elea-tokens/fields";
import { getComposition, type GradientId } from "@alien6-studio/elea-tokens/fields/collection";
import { defaultMaterialScale, renderSurface, type SurfaceRecipe, type Surface } from "@alien6-studio/elea-tokens/materials";

export interface MaterialSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  gradient: GradientId | Field;
  /** Named gradients start smooth. An explicit pattern replaces any decoration in a custom field. */
  pattern?: Pattern;
  material?: Surface;
  invert?: boolean;
  relief?: number;
  scale?: number;
  light?: Partial<SurfaceRecipe["light"]>;
}

const initialFrame = { width: 256, height: 256 };

/** A decorative background plane. Children remain ordinary DOM content. */
export function MaterialSurface({
  gradient, pattern, material = "neutral", relief = 0.5, scale = defaultMaterialScale, invert = false, light,
  children, className, style, ...attributes
}: Readonly<MaterialSurfaceProps>) {
  const input = typeof gradient === "string" ? getComposition(gradient)?.gradient : gradient;
  const field = useMemo(() => input && withPattern(input, pattern, invert), [input, pattern, invert]);
  if (!field) throw new RangeError("Unknown ELEA gradient");
  const { direction = 315, diffusion = 0.6, intensity = 1 } = light ?? {};
  const canvas = useRef<HTMLCanvasElement>(null);
  const [frame, setFrame] = useState(initialFrame);
  useEffect(() => {
    const element = canvas.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width <= 0 || height <= 0) return;
      const density = Math.min(window.devicePixelRatio || 1, 960 / Math.max(width, height), Math.sqrt(320_000 / (width * height)));
      const w = Math.max(1, Math.round(width * density));
      const h = Math.max(1, Math.round(height * density));
      setFrame(old => old.width === w && old.height === h ? old : { width: w, height: h });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const base = useRef<{ field: Field; frame: typeof frame; data: Uint8ClampedArray } | null>(null);
  useEffect(() => {
    const context = canvas.current?.getContext("2d", { colorSpace: "srgb" });
    if (!context) return;
    if (base.current?.field !== field || base.current.frame !== frame) base.current = { field, frame, data: rasterize(field, frame) };
    const source = { ...frame, data: base.current.data };
    const result = renderSurface(source, { version: 1, material, relief, scale, invert, light: { direction, diffusion, intensity } });
    const pixels = context.createImageData(frame.width, frame.height);
    pixels.data.set(result.data);
    context.putImageData(pixels, 0, 0);
  }, [field, frame, material, relief, scale, invert, direction, diffusion, intensity]);
  const classes = [typeof gradient === "string" && "gradient-" + gradient, className].filter(Boolean).join(" ");
  const ground = typeof field.ground === "string" ? field.ground : cssBackground({ ground: field.ground, layers: [] })!;
  return (
    <div {...attributes} className={classes || undefined} style={{ position: "relative", isolation: "isolate", backgroundColor: ground, ...style }}>
      <span aria-hidden="true" style={{
        position: "absolute", inset: 0, borderRadius: "inherit", overflow: "hidden", zIndex: -1, pointerEvents: "none",
      }}>
        <canvas ref={canvas} width={frame.width} height={frame.height} style={{ display: "block", width: "100%", height: "100%" }} />
      </span>
      {children}
    </div>
  );
}
