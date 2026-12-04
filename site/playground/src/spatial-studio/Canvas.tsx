import { useLayoutEffect, useRef, useState } from "react";
import { inspectSpatial } from "@alien6-studio/elea-ui/spatial/browser";
import type { CompiledSpatial } from "@alien6-studio/elea-ui/spatial";
import { Sheet } from "./Sheet.js";
import type { Workspace } from "./document.js";

export type Reading = ReturnType<typeof inspectSpatial>;
export type Candidate = ReturnType<CompiledSpatial["solve"]>["candidates"][number];
const round = (n: number) => Number(n.toFixed(1));
export const words = (s: string) => s.replaceAll("-", " ");

export function MiniPlan({ candidate, width }: Readonly<{ candidate: Candidate; width: number }>) {
  const boxes = Object.entries(candidate.boxes);
  const height = Math.max(1, ...boxes.map(([, b]) => b.y + b.height));
  return (
    <svg className="ss-mini" aria-hidden="true" viewBox="0 0 100 44" preserveAspectRatio="none">
      {boxes.map(([id, b]) => (
        <rect
          key={id}
          x={(100 * b.x) / width}
          y={(44 * b.y) / height}
          width={Math.max(0.5, (100 * b.width) / width - 1.6)}
          height={Math.max(0.5, (44 * b.height) / height - 1.6)}
        />
      ))}
    </svg>
  );
}

function Overlay({ w, report, selected, height }: Readonly<{ w: Workspace; report: Reading; selected: string; height: number }>) {
  const boxes = report.regions,
    chosen = report.solution.selected;
  const alternative = w.model.alternatives.find((a) => a.id === chosen?.id);
  const tracks = alternative?.tracks ?? 1,
    track = (w.width - (tracks - 1) * w.model.gap) / tracks;
  const active = boxes.find((r) => r.id === selected),
    idx = w.notes.findIndex((n) => n.id === selected);
  const dims = idx >= 0 && active ? { box: active.box, region: w.model.regions[idx]!, note: w.notes[idx]! } : null;
  return (
    <svg className="ss-overlay" width={w.width} height={height} aria-hidden="true" viewBox={`0 0 ${w.width} ${height}`}>
      {w.layers.includes("Empty space") &&
        report.surface.measured?.empty.map((b, i) => (
          <rect
            key={"empty" + i}
            x={b.x}
            y={b.y}
            width={b.width}
            height={b.height}
            fill="var(--ss-void)"
            opacity=".55"
          />
        ))}
      {w.layers.includes("Grid") && (
        <g className="ss-guide">
          {Array.from({ length: tracks }, (_, i) => (
            <path
              key={i}
              d={`M${i * (track + w.model.gap)} 0v${height} M${i * (track + w.model.gap) + track} 0v${height}`}
            />
          ))}
          {[...new Set(boxes.map((r) => r.box.y))].map((y) => (
            <path key={"y" + y} d={`M0 ${y + 0.5}h${w.width}`} />
          ))}
        </g>
      )}
      {w.layers.includes("Deviations") && (
        <g className="ss-expected">
          {boxes.map(
            (r) =>
              r.envelope && (
                <rect
                  key={r.id}
                  x={r.envelope.x + 1}
                  y={r.envelope.y + 1}
                  width={Math.max(0, r.envelope.width - 2)}
                  height={Math.max(0, r.envelope.height - 2)}
                />
              ),
          )}
        </g>
      )}
      {w.layers.includes("Dimensions") && dims && (
        <g transform={`translate(${dims.box.x + 1} ${dims.box.y + 1})`}>
          <rect className="ss-minimum" width={dims.region.minInline} height={dims.region.minBlock} />
          <rect className="ss-preferred" width={dims.note.preferredInline} height={dims.note.preferredBlock} />
        </g>
      )}
      {w.layers.includes("Relations") &&
        w.model.relations.map((r) => {
          const a = boxes.find((b) => b.id === r.from)?.box,
            b = boxes.find((b) => b.id === r.to)?.box;
          if (!a || !b) return null;
          const x = a.x + a.width / 2,
            y = a.y + a.height / 2,
            xx = b.x + b.width / 2,
            yy = b.y + b.height / 2;
          return (
            <g className="ss-relation" key={`${r.kind}:${r.from}:${r.to}`}>
              <line x1={x} y1={y} x2={xx} y2={yy} />
              <circle cx={x} cy={y} r="4" />
              <circle cx={xx} cy={yy} r="4" />
            </g>
          );
        })}
    </svg>
  );
}

export function Canvas({
  w,
  compiled,
  selected,
  onSelect,
}: Readonly<{
  w: Workspace;
  compiled: CompiledSpatial;
  selected: string;
  onSelect: (id: string) => void;
}>) {
  const stage = useRef<HTMLDivElement>(null),
    grid = useRef<HTMLDivElement>(null);
  const regions = useRef(new Map<string, HTMLElement>());
  const [size, setSize] = useState({ stage: w.width, height: 220 });
  const [report, setReport] = useState<Reading | null>(null);
  const last = useRef<{ model: string; layout: string; reading: Reading } | null>(null);
  const [transition, setTransition] = useState<{ from: string; to: string; at: number; previous: Reading } | null>(
    null,
  );
  useLayoutEffect(() => {
    const g = grid.current!,
      pane = stage.current!;
    const items = w.model.regions.map((r) => regions.current.get(r.id)!);
    let active = true;
    function read() {
      if (!active || g.offsetWidth === 0) return;
      const measured = inspectSpatial(compiled, g, items);
      const layout = measured.solution.selected?.id ?? "fallback stack";
      const before = last.current;
      if (before && before.model !== compiled.model.id) setTransition(null);
      else if (before && before.layout !== layout) {
        setTransition({ from: before.layout, to: layout, at: measured.frameWidth, previous: before.reading });
      }
      last.current = { model: compiled.model.id, layout, reading: measured };
      setSize({ stage: pane.clientWidth, height: g.offsetHeight });
      setReport(measured);
    }
    read();
    const observer = new ResizeObserver(read);
    [pane, g, ...items].forEach((el) => observer.observe(el));
    void document.fonts.ready.then(read);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [compiled, w.volume, w.width, w.notes, w.model.regions]);
  const scale = Math.min(1, size.stage / w.width);
  const current = report?.regions.find((r) => r.id === selected);
  return (
    <>
      <div className="ss-stage" ref={stage}>
        <div className="ss-stage-size" style={{ width: w.width * scale, height: size.height * scale }}>
          <div className="ss-stage-sheet" style={{ width: w.width, transform: `scale(${scale})` }}>
            <Sheet
              w={w}
              css={compiled.css}
              onSelect={onSelect}
              gridRef={grid}
              register={(id, el) => {
                if (el) regions.current.set(id, el);
                else regions.current.delete(id);
              }}
            />
            {transition && (
              <svg
                key={transition.from + transition.to + transition.at}
                className="ss-overlay ss-previous"
                aria-hidden="true"
                width={w.width}
                height={size.height}
              >
                {transition.previous.regions.map(({ id, box }) => (
                  <rect
                    key={id}
                    x={box.x + 1}
                    y={box.y + 1}
                    width={Math.max(0, box.width - 2)}
                    height={Math.max(0, box.height - 2)}
                  />
                ))}
              </svg>
            )}
            {report && <Overlay w={w} selected={selected} report={report} height={size.height} />}
          </div>
        </div>
      </div>
      <div className="ss-canvas-scale">
        <span>
          Sheet {w.width} × {size.height} px
        </span>
        <span>View {Math.round(scale * 100)}%</span>
      </div>
      {transition && (
        <p className="ss-key">
          Last change · {words(transition.from)} → {words(transition.to)} at {round(transition.at)} px.
        </p>
      )}
      {w.layers.includes("Dimensions") && (
        <p className="ss-key">
          Solid outline · minimum &nbsp; / &nbsp; Dashed outline · preferred size of{" "}
          {w.notes.find((n) => n.id === selected)?.label}
        </p>
      )}
      {w.layers.includes("Empty space") && report?.surface.measured && (
        <p className="ss-key">
          Shaded gaps · {round(100 * (1 - report.surface.measured.occupiedFraction))}% of the rendered sheet is
          unoccupied.
        </p>
      )}
      {w.layers.includes("Relations") && (
        <p className="ss-key">
          {report?.relations.length
            ? report.relations
                .map((r) => `${words(r.kind)} · ${r.from} / ${r.to} (${r.satisfied ? "met" : "unmet"})`)
                .join(" · ")
            : "Choose the regions and their constraints in Relations."}
        </p>
      )}
      {w.layers.includes("Grid") && (
        <p className="ss-key">Construction lines mark the track edges and the start of each row.</p>
      )}
      {w.layers.includes("Deviations") && current && (
        <p className="ss-key" data-testid="box-comparison">
          {words(current.id)} · actual {round(current.box.width)} × {round(current.box.height)} px.
          {current.envelope
            ? ` Model ${round(current.envelope.width)} × ${round(current.envelope.height)} px. Start offset ${round(current.offset!.x)}, ${round(current.offset!.y)} px.`
            : " Fallback stack. No admissible envelope."}
          {current.inlineOverflow > 0 && ` Overflow ${current.inlineOverflow} px.`}
        </p>
      )}
    </>
  );
}
