"use client";
import {
  cloneElement,
  type CSSProperties,
  type ReactElement,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { ChartTarget, GraphicSelection } from "./chart-presentation.js";
import { hitIndex } from "./hit-test.js";
import { drawScene } from "./svg.js";
import type { Scene } from "./scene.js";
import type { GraphicLabels } from "./figure-parts.js";

export function sameSelection(a: GraphicSelection | null, b: GraphicSelection) {
  if (a?.series !== b.series || a.kind !== b.kind) return false;
  if (a.kind === "point" && b.kind === "point") return a.index === b.index;
  if (a.kind === "bin" && b.kind === "bin") return a.from === b.from && a.to === b.to;
  return true;
}
interface DrawingProps {
  scene: Scene;
  id: string;
  compact: boolean;
  continuous: boolean;
  targets: ChartTarget[];
  selection: GraphicSelection | null;
  select: (selection: GraphicSelection | null) => void;
  activate: ((selection: GraphicSelection) => void) | undefined;
  labels: GraphicLabels;
  formatX: ((x: string | number) => string) | undefined;
  formatValue: ((y: number) => string) | undefined;
  fill: ReactElement<{ id?: string }> | undefined;
  unit: string | undefined;
  utc: boolean;
}
export function ChartDrawing({
  scene,
  id,
  compact,
  continuous,
  targets,
  selection,
  select,
  activate,
  labels,
  formatX,
  formatValue,
  unit,
  utc,
  fill,
}: Readonly<DrawingProps>) {
  const ref = useRef<HTMLSpanElement>(null);
  const [cursor, setCursor] = useState<{ points: ChartTarget[]; target: ChartTarget | undefined }>();
  const setHover = (target: ChartTarget | undefined) => setCursor({ points: targets, target });
  const hover = useMemo(() => {
    if (!cursor?.target || cursor.points === targets) return cursor?.target;
    const previous = cursor.target.selection;
    return targets.find((candidate) => sameSelection(previous, candidate.selection));
  }, [cursor, targets]);
  const search = useMemo(() => hitIndex(targets, continuous), [targets, continuous]);
  const drawing = useMemo(() => drawScene(scene, id, compact), [scene, id, compact]);
  const selected = useMemo(
    () => selection && targets.find((t) => sameSelection(selection, t.selection)),
    [targets, selection],
  );
  const active = hover || selected;
  const [over, setOver] = useState(false);
  const [focused, setFocused] = useState(false);
  const shown = (over || focused) && active;
  function pick(event: PointerEvent<HTMLButtonElement>) {
    const element = ref.current?.querySelector("svg");
    const matrix = element?.getScreenCTM();
    if (!matrix || !targets.length) return;
    const cursor = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const clip = scene.clip;
    if (
      cursor.x < clip.x ||
      cursor.x > clip.x + clip.width ||
      cursor.y < clip.y ||
      cursor.y > clip.y + clip.height
    ) {
      setOver(false);
      return;
    }
    const nearest = search(cursor.x, cursor.y);
    setOver(Boolean(nearest));
    setHover(nearest);
    return nearest;
  }
  function toggle(target: ChartTarget) {
    select(sameSelection(selection, target.selection) ? null : target.selection);
  }
  function key(event: KeyboardEvent) {
    if (!targets.length) return;
    const current = active ? targets.indexOf(active) : 0;
    const target = targets[Math.max(0, current)]!;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        setHover(targets[Math.min(targets.length - 1, current + 1)]);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        setHover(targets[Math.max(0, current - 1)]);
        break;
      case "Home":
        setHover(targets[0]);
        break;
      case "End":
        setHover(targets.at(-1));
        break;
      case " ":
        toggle(target);
        break;
      case "Enter":
        activate?.(target.selection);
        break;
      case "Escape":
        setHover(undefined);
        setFocused(false);
        setOver(false);
        break;
      default:
        return;
    }
    if (event.key !== "Escape") setFocused(true);
    event.preventDefault();
  }
  const marker = shown || selected;
  const row = shown ? scene.rows[shown.row] : undefined;
  function quantity(value: string | number | null | undefined) {
    if (typeof value !== "number") return labels.missing;
    if (formatValue) return formatValue(value);
    return unit ? value + " " + unit : String(value);
  }
  function description() {
    if (!row || !shown) return "";
    if (shown.selection.kind === "bin")
      return `${row[0]} · ${quantity(row[1])} – ${quantity(row[2])} · ${labels.count} ${row[3]}`;
    const x = row[1]!;
    const coordinate = utc && typeof x === "string" ? Date.parse(x) : x;
    const formattedX = x === null ? labels.missing : (formatX?.(coordinate) ?? x);
    const bounds =
      row.length > 3 ? ` · ${labels.lower} ${quantity(row[3])} · ${labels.upper} ${quantity(row[4])}` : "";
    return `${row[0]} · ${formattedX} · ${quantity(row[2])}${bounds}`;
  }
  const picture = (
    <>
      {fill && (
        <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute" }}>
          <defs>{cloneElement(fill, { id: id + "-fill" })}</defs>
        </svg>
      )}
      <span
        ref={ref}
        style={{ display: "block" }}
        className="elea-graphic-drawing"
        dangerouslySetInnerHTML={{ __html: drawing.svg }}
      />
    </>
  );
  return (
    <div
      style={
        {
          position: "relative",
          ...(fill && { "--elea-chart-fill": "url(#" + id + "-fill)" }),
        } as CSSProperties
      }
    >
      {targets.length > 0 ? (
        <button
          type="button"
          style={{
            display: "block",
            width: "100%",
            padding: 0,
            border: 0,
            background: "transparent",
            color: "inherit",
            font: "inherit",
            textAlign: "inherit",
          }}
          onKeyDown={key}
          aria-label={scene.title}
          aria-describedby={id + "-instructions"}
          onFocus={() => {
            setFocused(true);
            setHover(selected || targets[0]);
          }}
          onBlur={() => setFocused(false)}
          onClick={(event) => {
            if (event.detail === 0) {
              const point = active || targets[0];
              if (point) activate?.(point.selection);
            }
          }}
          onPointerMove={pick}
          onPointerLeave={() => setOver(false)}
          onPointerUp={(event) => {
            if (event.button !== 0) return;
            const p = pick(event);
            if (p) {
              toggle(p);
              activate?.(p.selection);
            }
          }}
        >
          {picture}
        </button>
      ) : (
        picture
      )}
      {marker && (
        <svg
          aria-hidden="true"
          viewBox={drawing.box}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
        >
          {continuous && (
            <path
              d={`M${marker.x} ${scene.clip.y}v${scene.clip.height}`}
              stroke="currentColor"
              strokeDasharray="3 3"
            />
          )}
          <circle cx={marker.x} cy={marker.y} r="5" stroke="currentColor" fill="none" strokeWidth="2" />
        </svg>
      )}
      {targets.length > 0 && (
        <span id={id + "-instructions"} className="elea-chart-sr">
          {labels.explore}
        </span>
      )}
      {shown && (
        <output role="tooltip" aria-live={focused ? "polite" : "off"} className="elea-chart-tip">
          {description()}
        </output>
      )}
    </div>
  );
}
