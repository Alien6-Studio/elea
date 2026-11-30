# Alien6 Observe

Observe is a dependency-free TypeScript SDK for registered, semantic interface
events. The root export runs without a DOM. The browser collector is in
`@alien6-studio/observe/browser` and works with native HTML or forwarded
component refs. The [guide](https://elea.alien6.com/observe/) explains the
catalog, the grant and the six events.

```sh
npm install @alien6-studio/observe
```

The package shares the version of the ELEA packages and does not depend on
them.

## Bind a native button

```ts
import { createLocalObserve, type ObserveContextV1, type ObserveTargetV1 } from "@alien6-studio/observe";
import { createBrowserCollector } from "@alien6-studio/observe/browser";

export function bind(button: HTMLButtonElement, enable: HTMLButtonElement, disable: HTMLButtonElement) {
  const target = {
    surface: "editor", component: "button", slot: "document.save",
    role: "button", state: "ready", variant: null,
  } satisfies ObserveTargetV1;
  const context = { theme: null, appearance: null, density: null, experiment: null } satisfies ObserveContextV1;
  const kinds = ["interaction.activated", "focus.changed"] as const;
  const observer = createLocalObserve({
    purpose: "local-demo",
    catalog: { revision: "editor-1", entries: [{ target, context, kinds }] },
    collectors: [createBrowserCollector([{ element: button, target: () => target, activation: true, focus: true }], () => context)],
  });
  const start = () => observer.setGrant({ purpose: "local-demo", destination: "memory", kinds });
  const stop = () => observer.setGrant(null);
  enable.addEventListener("click", start);
  disable.addEventListener("click", stop);
  return {
    observer,
    dispose() {
      enable.removeEventListener("click", start);
      disable.removeEventListener("click", stop);
      observer.dispose();
    },
  };
}
```

The context function receives the element an event comes from, so it can describe that element
instead of the page. With ELEA UI, `eleaObserveContext(element)` from `@alien6-studio/elea-ui/observe`
returns the theme, appearance and density of its nearest scopes. It reads attributes only, and the
catalog still declares every context an event may carry.

## Rules

- The host owns consent, scope and teardown. A grant attaches only the
  collectors for its kinds. Revoking it clears the buffer and pending dwell
  measurements; release any snapshot you kept.
- The SDK stores, transfers and exports nothing, and refuses export grants.
- A catalog entry lists one approved target and context, its event kinds and
  its transition, task, exposure or hover codes. Review it as application code.
- `createEventValidator(catalog)` rejects unknown fields and unregistered
  combinations and returns a frozen event. Filters receive that event and
  return `true` to keep it; keep them pure.
- Report state transitions and task outcomes with `record`. Use one
  activation source per action. A browser click reports `pointer` or
  `unknown`; an application keyboard command can report `keyboard`.
- A local record adds a sequence number and a relative time rounded to 10 ms.
  Both stay outside the wire event. A full buffer drops its oldest record.
- Keep coordinates and form content out of the catalog and the events. A hover
  names the target a pointer rested over, never where the pointer was.

## Extension points

- **Motion.** The movement of an interface has its own stream, described in
  [Measure a movement](#measure-a-movement). A host callback can still report a
  committed state transition as an interaction.
- **Experiment.** The context callback supplies an approved key, revision and
  arm. Keep the assignment fixed during a grant and replace the grant when it
  changes. Assignment, analysis and permission stay with the host.
- **Delivery.** A sink can implement `ObserveSinkV1` once each destination
  and its privacy policy are reviewed.

See the [integration decisions](../../docs/architecture/interaction-observatory/README.md).

## Measure a movement

`@alien6-studio/observe/motion` is a second contract, apart from the interaction
events, so a behaviour and a movement are never read as one measure. It records
the life of a movement and nothing about the visitor. Like the interaction log
it collects nothing until a grant is given, keeps a bounded buffer in memory and
sends nothing.

```ts
import { createMotionLog } from "@alien6-studio/observe/motion";
import { createMotionCollector } from "@alien6-studio/observe/motion/browser";

const log = createMotionLog({
  purpose: "motion-review",
  catalog: { revision: "1", entries: [{ target, context, intents: ["open", "close"], properties: ["height", "opacity"] }] },
  collectors: [createMotionCollector([{ element: panel, target: () => target, intent: "open" }], () => context)],
});
log.setGrant({ purpose: "motion-review", destination: "memory", phases: ["started", "completed", "interrupted", "cancelled"] });
```

Each event is a `motion.phase` of one of five phases:

- `intent`: the application committed the state change that calls for a movement.
- `started`: the browser began to run it, after any delay.
- `completed`: it ran to its end.
- `interrupted`: a new movement of the same property on the same element took over.
- `cancelled`: it stopped and nothing took over.

`source` tells a measure the browser reported (`css-transition`,
`css-animation`, `web-animation`) from one the application computed from its own
model (`model`). `plannedMs` is the duration without its delay, and `elapsedMs`
is the time run since the effective start, in whole milliseconds, up to 60 s.
`atMs` on a record is the time since the grant.

The DOM collector reads the transition and animation events of the browser. It
adds listeners only while attached and reads no style. Chromium and WebKit
report a cancelled transition and the one that replaces it at the same instant,
the cancellation first. Gecko reports the replacement first, as a [CSS working
group issue](https://github.com/w3c/csswg-drafts/issues/11064) records, so the
collector accepts both orders and decides at the next frame: a cancellation with
a replacement in the same frame is an interruption, and one without is a
cancellation. Gecko is covered by a unit test of that order, not yet by a run
in Firefox. The browser names
the physical property (`width` for `inline-size`), so the catalog does too.
The `intent` phase is the host's to report with `log.record`: the browser knows
nothing of why a movement ran, and the collector gives each binding one intent.

`node packages/observe/scripts/benchmark-motion.mjs` measures the recording path
as the interaction benchmark does.

## Check local overhead

Build the package and run `node packages/observe/scripts/benchmark.mjs` from
the repository root. It compares the disabled recording path with validation
and insertion into a full 120-record buffer, without DOM delivery or
rendering.
