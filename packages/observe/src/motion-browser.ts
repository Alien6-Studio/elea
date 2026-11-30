import type { ObserveContextV1, ObserveTargetV1 } from "./contract.js";
import type { MotionCollectorV1, MotionPhaseV1, MotionSourceV1 } from "./motion.js";

export interface MotionBinding {
  /** The element, and every element inside it, whose CSS transitions and animations are reported. */
  readonly element: Element;
  readonly target: () => ObserveTargetV1;
  /** The reason for the movements under this element, from the catalog. */
  readonly intent: string;
}

interface Run {
  readonly plannedMs: number | null;
  readonly elapsedMs?: number;
}

type Step = "run" | "start" | "end" | "cancel";

const isElement = (value: EventTarget | null): value is Element => (value as Node | null)?.nodeType === 1;
const ms = (seconds: number) => Math.max(0, Math.round(seconds * 1000));
const later: (callback: () => void) => unknown = callback => (globalThis.requestAnimationFrame ?? ((run: () => void) => setTimeout(run, 0)))(callback);

/** The duration of the running transition or animation of a property, when the browser can tell it. */
function plannedOf(element: Element, name: string): number | null {
  try {
    const found = element.getAnimations?.().find(animation =>
      ("transitionProperty" in animation ? animation.transitionProperty : "animationName" in animation ? animation.animationName : undefined) === name);
    const duration = found?.effect?.getComputedTiming().duration;
    return typeof duration === "number" ? Math.round(duration) : null;
  } catch { return null; }
}

/**
 * Reports the CSS transitions and animations that run under the bound elements, from the events of
 * the browser: the effective start, the end, and a cancellation. A cancellation followed in the same
 * frame by a new transition of the same property on the same element is an interruption, since the
 * browser reports the two in that order; one that is not followed is a cancellation. It adds
 * listeners only while attached and reads no style.
 */
export function createMotionCollector(bindings: readonly MotionBinding[], context: (element: Element) => ObserveContextV1): MotionCollectorV1 {
  return {
    attach(_phases, record) {
      const stops = bindings.map(({ element, target, intent }) => {
        const running = new WeakMap<Element, Map<string, Run>>();
        const stopped = new WeakMap<Element, Map<string, Run>>();
        // The run a new transition replaced, kept for the frame in which the browser reports the cancellation after it.
        const replaced = new WeakMap<Element, Map<string, Run | undefined>>();
        const table = (map: WeakMap<Element, Map<string, Run>>, from: Element) => {
          const found = map.get(from) ?? new Map<string, Run>();
          map.set(from, found);
          return found;
        };
        const emit = (phase: MotionPhaseV1, source: MotionSourceV1, property: string, plannedMs: number | null, elapsedMs: number) => {
          try {
            record({
              schemaVersion: 1, kind: "motion.phase", phase, target: target(), context: context(element),
              motion: { source, intent, property, plannedMs, elapsedMs },
            });
          } catch { /* A telemetry callback must leave native behavior alone. */ }
        };
        const handle = (source: MotionSourceV1, name: string, step: Step, from: Element, elapsed: number) => {
          const key = `${source}:${name}`;
          const current = table(running, from);
          const held = table(stopped, from);
          const fresh = replaced.get(from) ?? new Map<string, Run | undefined>();
          replaced.set(from, fresh);
          if (step === "run") {
            const previous = held.get(key);
            if (previous) {
              held.delete(key);
              emit("interrupted", source, name, previous.plannedMs, previous.elapsedMs ?? 0);
            } else {
              fresh.set(key, current.get(key));
              later(() => { fresh.delete(key); });
            }
          } else if (step === "start") {
            const plannedMs = plannedOf(from, name);
            current.set(key, { plannedMs });
            emit("started", source, name, plannedMs, 0);
          } else if (step === "end") {
            const plannedMs = current.get(key)?.plannedMs ?? null;
            current.delete(key);
            emit("completed", source, name, plannedMs, ms(elapsed));
          } else if (fresh.has(key)) {
            // Gecko reports the new transition before the cancellation of the one it replaced.
            const before = fresh.get(key);
            fresh.delete(key);
            emit("interrupted", source, name, before?.plannedMs ?? null, ms(elapsed));
          } else {
            const run: Run = { plannedMs: current.get(key)?.plannedMs ?? null, elapsedMs: ms(elapsed) };
            current.delete(key);
            held.set(key, run);
            later(() => {
              if (held.get(key) !== run) return;
              held.delete(key);
              emit("cancelled", source, name, run.plannedMs, run.elapsedMs ?? 0);
            });
          }
        };
        const transition = (step: Step) => (event: Event) => {
          const { propertyName, elapsedTime } = event as Event & { propertyName?: unknown; elapsedTime?: unknown };
          if (isElement(event.target) && typeof propertyName === "string") {
            handle("css-transition", propertyName, step, event.target, typeof elapsedTime === "number" ? elapsedTime : 0);
          }
        };
        const animation = (step: Step) => (event: Event) => {
          const { animationName, elapsedTime } = event as Event & { animationName?: unknown; elapsedTime?: unknown };
          if (isElement(event.target) && typeof animationName === "string") {
            handle("css-animation", animationName, step, event.target, typeof elapsedTime === "number" ? elapsedTime : 0);
          }
        };
        const listeners: readonly (readonly [string, (event: Event) => void])[] = [
          ["transitionrun", transition("run")], ["transitionstart", transition("start")],
          ["transitionend", transition("end")], ["transitioncancel", transition("cancel")],
          ["animationstart", animation("start")], ["animationend", animation("end")], ["animationcancel", animation("cancel")],
        ];
        for (const [name, listener] of listeners) element.addEventListener(name, listener);
        return () => { for (const [name, listener] of listeners) element.removeEventListener(name, listener); };
      });
      return () => { for (const stop of stops) stop(); };
    },
  };
}
