import { Button, Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@alien6-studio/elea-ui";
import type { ObserveContextV1, ObserveTargetV1 } from "@alien6-studio/observe";
import { createMotionLog, type MotionLog, type MotionObservation, type MotionPhaseV1, type MotionSourceV1 } from "@alien6-studio/observe/motion";
import { createMotionCollector } from "@alien6-studio/observe/motion/browser";
import { useEffect, useRef, useState } from "react";

const purpose = "motion-laboratory";
const phases = ["intent", "started", "completed", "interrupted", "cancelled"] as const;
const context: ObserveContextV1 = { theme: null, appearance: null, density: null, experiment: null };
const row: ObserveTargetV1 = { surface: purpose, component: "publication-order", slot: "first-title", role: "region", state: null, variant: null };
const save: ObserveTargetV1 = { surface: purpose, component: "save-status", slot: "indicator", role: "status", state: null, variant: null };
export const reorderDuration = 200;

export function writeReorder(log: MotionLog | null, phase: MotionPhaseV1, source: MotionSourceV1, plannedMs: number, elapsedMs: number | null) {
  log?.record({ schemaVersion: 1, kind: "motion.phase", phase, target: row, context,
    motion: { source, intent: "reorder", property: "transform", plannedMs, elapsedMs } });
}

/** Watches the single WAAPI movement owned by the reorder example. */
export function watchReorder(log: MotionLog, animation: Animation) {
  let ended = false;
  const time = () => typeof animation.currentTime === "number" ? Math.max(0, Math.round(animation.currentTime)) : 0;
  const finish = () => {
    ended = true;
    writeReorder(log, "completed", "web-animation", reorderDuration, time());
  };
  animation.addEventListener("finish", finish, { once: true });
  void animation.ready.then(() => {
    if (!ended) writeReorder(log, "started", "web-animation", reorderDuration, 0);
  }, () => {});

  return (replacing: boolean) => {
    animation.removeEventListener("finish", finish);
    if (!ended) {
      if (animation.playState === "finished") finish();
      else writeReorder(log, replacing ? "interrupted" : "cancelled", "web-animation", reorderDuration, time());
    }
    ended = true;
  };
}

export function useMotionCapture() {
  const status = useRef<HTMLDivElement>(null);
  const log = useRef<MotionLog | null>(null);
  const detach = useRef<(() => void) | null>(null);
  const [active, setActive] = useState(false);
  const [observations, setObservations] = useState<readonly MotionObservation[]>([]);

  function close() {
    detach.current?.();
    detach.current = null;
    log.current?.dispose();
    log.current = null;
  }
  useEffect(() => close, []);

  function toggle() {
    if (log.current) {
      close();
      setObservations([]);
      setActive(false);
      return;
    }
    const element = status.current;
    if (!element) return;
    const next = createMotionLog({
      purpose, capacity: 24,
      catalog: { revision: "lab-r1", entries: [
        { target: row, context, intents: ["reorder"], properties: ["transform"] },
        { target: save, context, intents: ["save"], properties: ["elea-save-status-turn", "elea-save-status-settle"] },
      ] },
      collectors: [createMotionCollector([{ element, target: () => save, intent: "save" }], () => context)],
    });
    detach.current = next.subscribe(() => setObservations(next.snapshot()));
    log.current = next;
    next.setGrant({ purpose, destination: "memory", phases });
    setActive(next.active);
  }

  return { status, log, active, observations, toggle };
}

export function MotionCapture({ active, observations, toggle }: Readonly<{
  active: boolean; observations: readonly MotionObservation[]; toggle: () => void;
}>) {
  return (
    <section className="mot-capture" aria-labelledby="motion-capture-title">
      <h3 id="motion-capture-title">Observe Motion</h3>
      <p className="geo-note">Record the reorder and save indicators in this page. The log keeps 24 events in memory. Planned duration, elapsed animation time and time since recording began use separate columns.</p>
      <Button variant="outline" aria-pressed={active} onClick={toggle}>Record example motion</Button>
      {active && <Table label="Motion record table" aria-label="Motion observations">
        <TableHead><TableRow>{["Source", "Phase", "Property", "Planned (ms)", "Elapsed (ms)", "Since recording (ms)"].map(label =>
          <TableHeaderCell key={label}>{label}</TableHeaderCell>,
        )}</TableRow></TableHead>
        <TableBody>{observations.map(({ index, atMs, event }) => (
          <TableRow key={index} data-motion-source={event.motion.source} data-motion-phase={event.phase}>
            <TableCell>{event.motion.source}</TableCell><TableCell>{event.phase}</TableCell>
            <TableCell>{event.motion.property}</TableCell><TableCell>{event.motion.plannedMs ?? "—"}</TableCell>
            <TableCell>{event.motion.elapsedMs ?? "—"}</TableCell><TableCell>{atMs}</TableCell>
          </TableRow>
        ))}</TableBody>
      </Table>}
    </section>
  );
}
