import { Button, Dialog } from "@alien6-studio/elea-ui";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Specimen } from "../../hierarchy/specimens.js";

export function WorkingScene({ label, specimen }: Readonly<{ label: string; specimen: Specimen }>) {
  const { design, palette } = specimen;
  const [open, setOpen] = useState(false);
  const [targetSize, setTargetSize] = useState("—");
  const action = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = action.current?.querySelector("button");
    if (!element) return;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      setTargetSize(`${Math.round(width)} × ${Math.round(height)} CSS px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);

  return (
    <figure className="vh-drawing">
      <article className="vh-working" data-layout={design.layout} aria-label={`Working composition ${label}`}
        style={{ "--vh-paper": palette.surface, "--vh-ink": palette.ink, "--vh-ruling": palette.muted,
          "--vh-plan": palette.image, "--vh-inset": `${design.inset / 2}px`, "--vh-title": `${design.titleSize / 16}rem`,
          "--vh-radius": `${specimen.radius}px` } as CSSProperties}>
        <p className="vh-working__label">14:00 · Listening room</p>
        <h3>Room changed</h3>
        <dl className="vh-working__plan">
          <div><dt>Previous room</dt><dd>Main hall</dd></div>
          <div><dt>Revised room</dt><dd>Upstairs studio</dd></div>
        </dl>
        <p className="vh-working__note">Take the west stair or the lift beside reception.</p>
        <div className="vh-working__action" ref={action}>
          <Button size={design.density === "compact" ? "sm" : "md"} onClick={() => setOpen(true)}>
            View room
          </Button>
          <Dialog open={open} onClose={() => setOpen(false)} title="Upstairs studio" closeLabel="Close room"
            description="Listening room, 14:00. Take the west stair or the lift beside reception."
            motion={design.motion === "transition"} />
        </div>
      </article>
      <figcaption>Composition {label} · Rendered action <output aria-label={`Rendered action ${label}`}>{targetSize}</output></figcaption>
    </figure>
  );
}
