import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@alien6-studio/elea-ui";
import { MeasurementLog, MeasurementMap, MeasurementRecord } from "@alien6-studio/elea-ui/measurement";
import { createEventValidator, createLocalObserve, type LocalObservation } from "@alien6-studio/observe";
import { sitePath } from "../links.js";
import { catalog, collector, kinds, purpose, zones } from "../observe/site.js";
import { continueTimeline } from "../observe/timeline.js";

const storageKey = "elea-site-observe";
const openKey = "elea-site-observe-open";
const recordsKey = "elea-site-observe-records";
const capacity = 120;
const noRecords: readonly LocalObservation[] = [];
const validate = createEventValidator(catalog);
const seconds = (ms: number) => `${(ms / 1000).toFixed(2)} s`;
const zoneLabel = (slot: string) => zones.find(zone => zone.slot === slot)?.label ?? slot;
const signalLabel = (kind: string) => kinds.find(signal => signal.kind === kind)?.label ?? kind;

/** The visitor's choices last for the tab, so they follow them from page to page. */
function flag(key: string) {
  try { return sessionStorage.getItem(key) === "granted"; } catch { return false; }
}

const stored = () => flag(storageKey);

function store(key: string, on: boolean) {
  try {
    if (on) sessionStorage.setItem(key, "granted");
    else sessionStorage.removeItem(key);
  } catch { /* The choice then lasts for this page. */ }
}

/** The records of the pages visited earlier in this tab, checked against the catalog again. */
function earlier(): readonly LocalObservation[] {
  try {
    const kept: unknown = JSON.parse(sessionStorage.getItem(recordsKey) ?? "[]");
    if (!Array.isArray(kept)) return noRecords;
    return kept.flatMap(({ elapsedMs, event }: { elapsedMs?: unknown; event?: unknown }, index) => {
      const valid = validate(event);
      return valid && typeof elapsedMs === "number" ? [{ index, elapsedMs, event: valid }] : [];
    });
  } catch { return noRecords; }
}

function keep(records: readonly LocalObservation[]) {
  try {
    if (records.length) sessionStorage.setItem(recordsKey, JSON.stringify(records.slice(-capacity)));
    else sessionStorage.removeItem(recordsKey);
  } catch { /* The records then last for this page. */ }
}

function Records({ records }: Readonly<{ records: readonly LocalObservation[] }>) {
  const [selectedIndex, setSelectedIndex] = useState<number>();
  if (!records.length) return <p>Nothing recorded yet. Use or point at anything on the page.</p>;
  const selected = records.find(record => record.index === selectedIndex) ?? records.at(-1)!;
  const counts = new Map<string, number>();
  for (const { event } of records) counts.set(event.target.slot, (counts.get(event.target.slot) ?? 0) + 1);
  return (
    <>
      <MeasurementMap caption="Records per registered zone of the site."
        cells={[...counts].map(([slot, value]) => ({ id: slot, label: zoneLabel(slot), value }))} />
      <MeasurementLog aria-label="Recorded sequence" controls="site-observe-record"
        selected={String(selected.index)} onSelect={id => setSelectedIndex(Number(id))}
        entries={records.map(record => ({
          id: String(record.index),
          label: `${signalLabel(record.event.kind)} · ${zoneLabel(record.event.target.slot)}`,
          value: <time dateTime={`PT${record.elapsedMs / 1000}S`}>{seconds(record.elapsedMs)}</time>,
        }))} />
      <MeasurementRecord id="site-observe-record"><code>{JSON.stringify(selected.event, null, 2)}</code></MeasurementRecord>
    </>
  );
}

/**
 * The button that opens the panel, and the panel. A page rendered ahead of time hands the place of
 * the button in its footer as `mount`; the playground renders the button where it puts this component.
 */
export function SiteObserve({ mount }: Readonly<{ mount?: HTMLElement }>) {
  const holder = useRef<HTMLDivElement>(null);
  const [granted, setGranted] = useState(stored);
  const [session, setSession] = useState(0);
  const [records, setRecords] = useState(noRecords);
  const [open, setOpen] = useState(() => flag(openKey));

  useEffect(() => {
    if (!granted) return;
    const before = earlier();
    const observe = createLocalObserve({ catalog, purpose, capacity, collectors: [collector()] });
    // The list numbers the records of the tab in order, across the pages visited
    const all = () => continueTimeline(before, observe.snapshot()).slice(-capacity).map((record, index) => ({ ...record, index: index + 1 }));
    let frame: number | undefined;
    const unsubscribe = observe.subscribe(() => {
      frame ??= requestAnimationFrame(() => {
        frame = undefined;
        setRecords(all());
      });
    });
    setRecords(all());
    observe.setGrant({ purpose, destination: "memory", kinds: kinds.map(signal => signal.kind) });
    // A link that leaves the page is recorded on the way out, so the records are kept for the next page first
    const leave = () => {
      keep(all());
      observe.dispose();
    };
    const restore = (event: PageTransitionEvent) => { if (event.persisted) setSession(count => count + 1); };
    globalThis.addEventListener("pagehide", leave);
    globalThis.addEventListener("pageshow", restore);
    return () => {
      globalThis.removeEventListener("pagehide", leave);
      globalThis.removeEventListener("pageshow", restore);
      unsubscribe();
      if (frame !== undefined) cancelAnimationFrame(frame);
      observe.dispose();
      setRecords(noRecords);
    };
  }, [granted, session]);

  function grant(next: boolean) {
    store(storageKey, next);
    if (!next) keep(noRecords);
    setGranted(next);
  }

  function show(next: boolean) {
    store(openKey, next);
    setOpen(next);
    if (!next) (mount ?? holder.current)?.querySelector("button")?.focus();
  }

  const count = `${records.length} ${records.length === 1 ? "record" : "records"}`;
  const button = (
    <Button variant="ghost" size="sm" aria-expanded={open} aria-controls="site-observe" onClick={() => show(!open)}>
      {granted ? "Observing this page" : "Observe this page"}
    </Button>
  );
  const beside = (panel: ReactNode) => mount ? panel : createPortal(panel, document.body);

  return (
    <>
      {mount ? createPortal(button, mount) : <div className="site-observe" ref={holder}>{button}</div>}
      {open && beside(
        <aside id="site-observe" className="site-observe__inset" aria-labelledby="site-observe-title">
          <Card padding="sm">
            <CardHeader>
              <CardTitle as="h2" id="site-observe-title">Observe on this page</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => show(false)}>Close</Button>
            </CardHeader>
            <CardContent className="site-observe__panel">
              <output>{granted ? `Collection on · ${count}` : "Collection off"}</output>
              {granted && <Records records={records} />}
              <CardDescription>
                Elea Observe can record which parts of this site you use or rest the pointer over, by their function:
                never what you type, nor where the pointer is.
                The records stay in this tab, are cleared when you stop or close it, and are sent nowhere.
                {" "}<a href={`${sitePath}observe/`}>How Observe works</a>
              </CardDescription>
            </CardContent>
            <CardFooter>
              <Button size="sm" variant={granted ? "outline" : "solid"} onClick={() => grant(!granted)}>
                {granted ? "Stop and clear" : "Start observing"}
              </Button>
            </CardFooter>
          </Card>
        </aside>
      )}
    </>
  );
}

/** Offers the visitor, from the footer, to observe their own use of the page. */
export function mountSiteObserve() {
  const row = document.querySelector(".site-footer .elea-footer__end");
  if (!row) return;
  const mount = document.createElement("div");
  mount.className = "site-observe";
  row.prepend(mount);
  createRoot(document.body.appendChild(document.createElement("div"))).render(<SiteObserve mount={mount} />);
}
