/**
 * Alien6 Observe motion contract v1.
 *
 * It records the life of a movement on the interface, never what the visitor does: it is a stream
 * apart from the interaction events, with its own grant and its own catalog, and the two are not
 * mixed. The browser's report of a movement and a model's description of it are told apart by
 * `source`. Times are whole milliseconds; the clock of a browser may be coarser than that.
 */
import type { CollectionGrantV1, ObserveContextV1, ObserveTargetV1 } from "./contract.js";
import { code, fields, parseContext, parseTarget, registrationKey } from "./validate.js";

/**
 * - `intent`: the application committed the state change that calls for a movement.
 * - `started`: the browser began to run it, after any delay.
 * - `completed`: it ran to its end.
 * - `interrupted`: a new movement of the same property took over while it ran.
 * - `cancelled`: it stopped without one taking over.
 */
export type MotionPhaseV1 = "intent" | "started" | "completed" | "interrupted" | "cancelled";

/** `model` is computed by the application from its own description of the movement; the others are reported by the browser. */
export type MotionSourceV1 = "css-transition" | "css-animation" | "web-animation" | "model";

export interface MotionV1 {
  readonly source: MotionSourceV1;
  /** The reason for the movement, from the design intents such as `open` or `select`. */
  readonly intent: string;
  /** The animated CSS property, or the name of the keyframes. */
  readonly property: string;
  /** The duration the movement was given, without its delay; null when unknown. */
  readonly plannedMs: number | null;
  /** Time run since the effective start, without the delay; null at `intent`. */
  readonly elapsedMs: number | null;
}

export interface MotionEventV1 {
  readonly schemaVersion: 1;
  readonly kind: "motion.phase";
  readonly phase: MotionPhaseV1;
  readonly target: ObserveTargetV1;
  readonly context: ObserveContextV1;
  readonly motion: MotionV1;
}

export interface MotionCatalogEntryV1 {
  readonly target: ObserveTargetV1;
  readonly context: ObserveContextV1;
  readonly intents: readonly string[];
  readonly properties: readonly string[];
}

export interface MotionCatalogV1 {
  readonly revision: string;
  readonly entries: readonly MotionCatalogEntryV1[];
}

export interface MotionGrantV1 extends Omit<CollectionGrantV1, "kinds"> {
  readonly phases: readonly MotionPhaseV1[];
}

export interface MotionObservation {
  readonly index: number;
  /** Milliseconds since the grant was given. */
  readonly atMs: number;
  readonly event: MotionEventV1;
}

export type MotionRecorderV1 = (event: MotionEventV1) => void;

export interface MotionCollectorV1 {
  attach(phases: readonly MotionPhaseV1[], record: MotionRecorderV1): () => void;
}

const phases = new Set<string>(["intent", "started", "completed", "interrupted", "cancelled"]);
const sources = new Set<string>(["css-transition", "css-animation", "web-animation", "model"]);
const maxMs = 60_000;

const wholeMs = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= maxMs;

export function isMotionPhase(value: unknown): value is MotionPhaseV1 {
  return typeof value === "string" && phases.has(value);
}

/** Checks a value against the catalog and returns a frozen copy of the event, or null. */
export function createMotionValidator(catalog: MotionCatalogV1): (value: unknown) => MotionEventV1 | null {
  if (!code(catalog.revision)) throw new TypeError("Invalid Observe motion catalog revision");
  const entries = new Map(catalog.entries.map(entry => {
    const target = parseTarget(entry.target);
    const context = parseContext(entry.context);
    if (!target || !context || !entry.intents.every(code) || !entry.properties.every(code)) {
      throw new TypeError("Invalid Observe motion catalog entry");
    }
    return [registrationKey(target, context), { intents: new Set(entry.intents), properties: new Set(entry.properties) }] as const;
  }));
  if (entries.size !== catalog.entries.length) throw new TypeError("Duplicate Observe motion catalog entry");

  return value => {
    const event = fields(value, ["schemaVersion", "kind", "phase", "target", "context", "motion"]);
    if (!event || event.schemaVersion !== 1 || event.kind !== "motion.phase" || !isMotionPhase(event.phase)) return null;
    const target = parseTarget(event.target);
    const context = parseContext(event.context);
    const motion = fields(event.motion, ["source", "intent", "property", "plannedMs", "elapsedMs"]);
    const entry = target && context ? entries.get(registrationKey(target, context)) : undefined;
    if (!target || !context || !motion || !entry) return null;
    const { source, intent, property, plannedMs, elapsedMs } = motion;
    if (typeof source !== "string" || !sources.has(source) || !code(intent) || !entry.intents.has(intent)
      || !code(property) || !entry.properties.has(property)
      || !(plannedMs === null || wholeMs(plannedMs))
      || !(event.phase === "intent" ? elapsedMs === null : wholeMs(elapsedMs))) return null;
    return Object.freeze({
      schemaVersion: 1, kind: "motion.phase", phase: event.phase, target: Object.freeze(target), context: Object.freeze(context),
      motion: Object.freeze({ source, intent, property, plannedMs, elapsedMs }),
    }) as MotionEventV1;
  };
}

export interface MotionLogOptions {
  readonly purpose: string;
  readonly catalog: MotionCatalogV1;
  readonly capacity?: number;
  readonly collectors?: readonly MotionCollectorV1[];
  readonly now?: () => number;
}

export interface MotionLog {
  readonly active: boolean;
  record(event: unknown): boolean;
  setGrant(grant: MotionGrantV1 | null): void;
  snapshot(): readonly MotionObservation[];
  subscribe(listener: () => void): () => void;
  dispose(): void;
}

/**
 * Keeps the movement events of a granted purpose in memory, bounded, from the moment the grant is
 * given. Nothing is collected without a grant, and nothing leaves memory.
 */
export function createMotionLog(options: MotionLogOptions): MotionLog {
  const { purpose, capacity = 128, now = () => performance.now() } = options;
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1024) throw new RangeError("Observe capacity must be between 1 and 1024");
  const validate = createMotionValidator(options.catalog);
  const listeners = new Set<() => void>();
  const detach: (() => void)[] = [];
  let grant: MotionGrantV1 | null = null;
  let start = 0;
  let index = 0;
  let generation = 0;
  let disposed = false;
  let records: readonly MotionObservation[] = [];

  const notify = () => { for (const listener of listeners) { try { listener(); } catch { /* A view must not interrupt collection. */ } } };

  function reset() {
    grant = null;
    records = [];
    index = 0;
    for (const stop of detach.splice(0)) { try { stop(); } catch { /* Continue detaching independent collectors. */ } }
    return ++generation;
  }

  function record(value: unknown) {
    if (!grant) return false;
    const event = validate(value);
    if (!event || !grant.phases.includes(event.phase)) return false;
    const atMs = Math.max(0, Math.round(now() - start));
    records = Object.freeze([...records.slice(Math.max(0, records.length + 1 - capacity)), Object.freeze({ index: ++index, atMs, event })]);
    notify();
    return true;
  }

  return {
    get active() { return grant !== null; },
    record,
    setGrant(next) {
      if (disposed) return;
      const current = reset();
      if (next?.destination === "memory" && next.purpose === purpose && next.phases.length > 0 && next.phases.every(isMotionPhase)) {
        grant = Object.freeze({ ...next, phases: Object.freeze([...new Set(next.phases)]) });
        start = now();
        try {
          for (const collector of options.collectors ?? []) {
            const stop = collector.attach(grant.phases, event => { if (current === generation) record(event); });
            detach.push(stop);
          }
        } catch {
          reset();
        }
      }
      notify();
    },
    snapshot: () => records,
    subscribe(listener) {
      if (!disposed) listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      reset();
      notify();
      listeners.clear();
    },
  };
}
