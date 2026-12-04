import { Button } from "@alien6-studio/elea-ui";
import { useLayoutEffect, useRef, useState } from "react";
import { LayoutFigure } from "../architecture/LayoutComparison.js";
import { wrap } from "../architecture/corpus.js";
import { diagonalCut } from "../geometry/corner.js";
import { words, type Candidate } from "./Canvas.js";
import { type Workspace } from "./document.js";

const px = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 1 }) + " px";
const inset = Math.ceil((16 * diagonalCut(1)) / Math.SQRT2);

function OpeningHours({ w, change }: Readonly<{ w: Workspace; change: (w: Workspace) => void }>) {
  const probes = useRef<HTMLDivElement>(null);
  const [sizes, setSizes] = useState<number[]>([]);
  useLayoutEffect(() => {
    const entries = Array.from(probes.current!.children);
    const read = () => setSizes(entries.map((entry) => entry.getBoundingClientRect().width));
    read();
    const observer = new ResizeObserver(read);
    entries.forEach((entry) => observer.observe(entry));
    return () => observer.disconnect();
  }, [w.notes]);
  const entries = w.notes.map((note) => (
    <span key={note.id} className={note.id === "hours" ? "arch-hours" : "arch-day"} style={{ paddingInline: inset }}>
      {note.text || note.label}
    </span>
  ));
  const ready = sizes.length === entries.length;
  const bound = sizes.reduce((sum, size) => sum + size, 0) + w.model.gap * (entries.length - 1);
  const arrangement = w.width >= bound ? "Side by side" : "Stacked";
  return (
    <section className="arch-lab" aria-label="Native wrapping">
      <h2>Native wrapping</h2>
      <figure className="arch-demo">
        <div className="arch-probes" ref={probes} aria-hidden="true">
          {entries}
        </div>
        <div className="ss-reference-scroll">
          <div className="arch-sheet" style={{ width: w.width, gap: w.model.gap }}>
            {entries}
          </div>
        </div>
        <figcaption>
          <output aria-label="Arrangement">
            {ready ? arrangement + " in " + px(w.width) : "Measuring the text"}
          </output>
          {ready && w.width < Math.max(...sizes) && " · The longer entry wraps to keep its full text visible."}
        </figcaption>
      </figure>
      {ready && (
        <>
          <p>
            These entries need {px(bound)} on one line. Equal columns need{" "}
            {px(Math.max(...sizes) * sizes.length + w.model.gap * (sizes.length - 1))}.
          </p>
          <Button
            size="sm"
            variant="outline"
            disabled={w.model.regions.every((r, i) => r.minInline === sizes[i]) || sizes.some((v) => v > 65536)}
            onClick={() =>
              change({
                ...w,
                model: { ...w.model, regions: w.model.regions.map((r, i) => ({ ...r, minInline: sizes[i]! })) },
              })
            }
          >
            Use measured text widths on sheet
          </Button>
        </>
      )}
    </section>
  );
}

export function StudyComparison({
  w,
  preferred,
  change,
}: Readonly<{
  w: Workspace;
  preferred: Candidate;
  change: (w: Workspace) => void;
}>) {
  if (w.family === "hours") return <OpeningHours w={w} change={change} />;
  const regions = w.model.regions.map((r) => ({ id: r.id, minWidth: r.minInline, height: r.minBlock }));
  const names = new Map(w.notes.map((n) => [n.id, n.label]));
  return (
    <section className="arch-lab" aria-label="Compare layouts">
      <h2>Compare layouts at {px(w.width)}</h2>
      <div className="arch-comparison">
        <LayoutFigure
          title="Wrap in reading order"
          layout={wrap({ regions, gap: w.model.gap }, w.width)}
          regions={regions}
          names={names}
        />
        <LayoutFigure
          title={words(preferred.id)}
          layout={{ width: w.width, boxes: preferred.boxes }}
          regions={regions}
          names={names}
        />
      </div>
    </section>
  );
}
