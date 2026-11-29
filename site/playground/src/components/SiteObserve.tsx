import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { Button, Sheet } from "@alien6-studio/elea-ui";
import { MeasurementLog, MeasurementMap, MeasurementRecord } from "@alien6-studio/elea-ui/measurement";
import { createLocalObserve, type LocalObservation } from "@alien6-studio/observe";
import { createBrowserCollector } from "@alien6-studio/observe/browser";
import { sitePath } from "../links.js";
import { bindings, catalog, context, kinds, purpose, zones } from "../observe/site.js";

const storageKey = "elea-site-observe";
const noRecords: readonly LocalObservation[] = [];
const seconds = (ms: number) => `${(ms / 1000).toFixed(2)} s`;
const zoneLabel = (slot: string) => zones.find(zone => zone.slot === slot)?.label ?? slot;
const signalLabel = (kind: string) => kinds.find(signal => signal.kind === kind)?.label ?? kind;

/** The visitor's choice lasts for the tab, so it follows them from page to page. */
function stored() {
  try { return sessionStorage.getItem(storageKey) === "granted"; } catch { return false; }
}

function store(granted: boolean) {
  try {
    if (granted) sessionStorage.setItem(storageKey, "granted");
    else sessionStorage.removeItem(storageKey);
  } catch { /* The choice then lasts for this page. */ }
}

function Records({ records }: Readonly<{ records: readonly LocalObservation[] }>) {
  const [selectedIndex, setSelectedIndex] = useState<number>();
  if (!records.length) return <p>Nothing recorded yet. Close this panel and use the menu, the search, the theme controls or a guide.</p>;
  const selected = records.find(record => record.index === selectedIndex) ?? records.at(-1)!;
  const counts = new Map<string, number>();
  for (const { event } of records) counts.set(event.target.slot, (counts.get(event.target.slot) ?? 0) + 1);
  return (
    <>
      <MeasurementMap caption="Records per registered zone of this page."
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

function SiteObserve({ mount }: Readonly<{ mount: HTMLElement }>) {
  const [granted, setGranted] = useState(stored);
  const [session, setSession] = useState(0);
  const [records, setRecords] = useState(noRecords);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!granted) return;
    const observe = createLocalObserve({ catalog, purpose, capacity: 120, collectors: [createBrowserCollector(bindings(), context)] });
    let frame: number | undefined;
    const unsubscribe = observe.subscribe(() => {
      frame ??= requestAnimationFrame(() => {
        frame = undefined;
        setRecords(observe.snapshot());
      });
    });
    observe.setGrant({ purpose, destination: "memory", kinds: kinds.map(signal => signal.kind) });
    // Leaving the page discards its records; a page restored from the history starts again
    const leave = () => observe.dispose();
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
    store(next);
    setGranted(next);
  }

  return (
    <>
      {createPortal(
        <Button variant="ghost" size="sm" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          {granted ? "Observing this page" : "Observe this page"}
        </Button>, mount)}
      <Sheet open={open} onClose={() => setOpen(false)} size="sm" title="Observe on this page" closeLabel="Close"
        description="Elea Observe can record which registered controls of this site you use or rest the pointer over, never where the pointer is: the menu, the search, the theme controls and the tools of a guide. The records stay in the memory of this tab, are discarded when you leave the page, and are sent nowhere."
        actions={
          <Button variant={granted ? "outline" : "solid"} onClick={() => grant(!granted)}>
            {granted ? "Stop and clear" : "Start observing"}
          </Button>
        }>
        <div className="site-observe__panel">
          <output>{granted ? `Collection on · ${records.length} ${records.length === 1 ? "record" : "records"}` : "Collection off"}</output>
          {granted && <Records records={records} />}
          <p><a href={`${sitePath}observe/`}>How Observe works</a></p>
        </div>
      </Sheet>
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
