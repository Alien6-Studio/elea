import { Button } from "@alien6-studio/elea-ui";
import type { Ref } from "react";
import type { Note, Workspace } from "./document.js";
import { Estuary, Impression, SectionDrawing, Trace } from "./Drawings.js";

function Lines({ rows }: Readonly<{ rows: readonly (readonly [string, string])[] }>) {
  return (
    <dl className="ss-lines">
      {rows.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
function Region({ w, n }: Readonly<{ w: Workspace; n: Note }>) {
  const full = w.volume === "extended";
  const label = <span className="ss-label">{n.label}</span>;
  switch (n.id) {
    case "leaf":
      return (
        <>
          {label}
          <strong className="ss-leaf-title">{n.text}</strong>
          {full && <p>Two banks, one shifting channel. A field edition of the south reach at low water.</p>}
        </>
      );
    case "chart":
      return (
        <>
          {label}
          <Estuary detailed={full} />
          <small>{n.text} · Transect A–A′</small>
        </>
      );
    case "margin":
      return (
        <>
          {label}
          <p>{n.text}</p>
          {full && <p>Soundings at the bend run from 1.6 to 3.2 metres. The survey line crosses both banks.</p>}
        </>
      );
    case "cut":
      return (
        <>
          {label}
          <SectionDrawing detailed={full} />
          <small>{n.text} · A–A′</small>
        </>
      );
    case "levels":
      return (
        <>
          {label}
          <strong>{n.text}</strong>
          <Lines
            rows={
              full
                ? [
                    ["Roof edge", "+3.20"],
                    ["Deck", "+0.54"],
                    ["Datum", "±0.00"],
                    ["Pile toe", "−1.40"],
                  ]
                : [
                    ["Deck", "+0.54"],
                    ["Datum", "±0.00"],
                  ]
            }
          />
        </>
      );
    case "detail":
      return (
        <>
          {label}
          <p>{n.text}</p>
          {full && <p>The dashed line joins the gauge reading to the section drawing.</p>}
        </>
      );
    case "impression":
    case "return":
      return (
        <>
          <Impression reverse={n.id === "return"} />
          <div className="ss-print-credit">
            {label}
            <b>{n.text}</b>
          </div>
        </>
      );
    case "colophon":
      return (
        <>
          {label}
          <p>{n.text}</p>
          {full && (
            <p>
              The reversed block turns around a second registration pin. Its inner contour slips towards the opposite
              edge.
            </p>
          )}
        </>
      );
    case "gauge":
      return (
        <>
          {label}
          <strong className="ss-reading">
            2.84<small> m</small>
          </strong>
          <small>{n.text} · 12:00</small>
        </>
      );
    case "trace":
      return (
        <>
          {label}
          <Trace detailed={full} />
          <small>{n.text}</small>
        </>
      );
    case "log":
      return (
        <>
          {label}
          <strong>{n.text}</strong>
          <Lines
            rows={
              full
                ? [
                    ["06:00", "Gauge opened"],
                    ["07:30", "Flood tide"],
                    ["09:00", "Mid-channel check"],
                    ["12:00", "Watch handed over"],
                  ]
                : [
                    ["06:00", "Gauge opened"],
                    ["12:00", "Watch handed over"],
                  ]
            }
          />
        </>
      );
    default:
      return (
        <>
          {label}
          <p>{n.text}</p>
        </>
      );
  }
}

export function Sheet({
  w,
  css,
  gridRef,
  register,
  onSelect,
}: Readonly<{
  w: Workspace;
  css: string;
  onSelect?: (id: string) => void;
  gridRef?: Ref<HTMLDivElement>;
  register?: (id: string, el: HTMLElement | null) => void;
}>) {
  return (
    <>
      <style>{css}</style>
      <div className="ss-sheet" data-family={w.family} data-elea-spatial={w.model.id}>
        <div data-elea-spatial-grid="" ref={gridRef}>
          {w.notes.map((n) => (
            <div
              key={n.id}
              data-elea-region={n.id}
              ref={(el) => {
                register?.(n.id, el);
              }}
            >
              <Region w={w} n={n} />
              {onSelect && (
                <Button
                  variant="ghost"
                  motion={false}
                  className="ss-select-region"
                  aria-label={"Edit " + n.label}
                  aria-pressed={w.activeRegion === n.id}
                  onClick={() => onSelect(n.id)}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
