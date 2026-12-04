import { Button, Card, CardDescription, CardFooter, CardHeader, CardTitle, Dialog, RadioGroup, SaveStatus } from "@alien6-studio/elea-ui";
import type { MotionLog } from "@alien6-studio/observe/motion";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { MotionCapture, reorderDuration, useMotionCapture, watchReorder, writeReorder } from "./MotionCapture.js";

const presentations = [
  { value: "instant", label: "Instant" },
  { value: "transition", label: "Transition" },
];
const publications = ["Field Notes", "Coastal Atlas", "The Night Shift"];
const reverseOrder = [...publications].reverse();
const saveMessages = { idle: "Draft", saving: "Saving…", saved: "Publication saved" } as const;

function PublicationOrder({ animated, log }: Readonly<{ animated: boolean; log: RefObject<MotionLog | null> }>) {
  const [reversed, setReversed] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  const previousPositions = useRef<Map<Element, number> | null>(null);

  useLayoutEffect(() => {
    const previous = previousPositions.current;
    previousPositions.current = null;
    if (!animated || !previous || !list.current) return;

    const easing = getComputedStyle(list.current).getPropertyValue("--elea-motion-easing-standard").trim() || "ease";
    // Read every destination before applying any transforms.
    const moves = Array.from(list.current.children, row => {
      const top = row.getBoundingClientRect().top;
      return { row, distance: (previous.get(row) ?? top) - top };
    });
    const animations = moves.filter(({ distance }) => distance !== 0).map(({ row, distance }) => {
      const animation = row.animate([{ transform: `translateY(${distance}px)` }, { transform: "none" }], { duration: reorderDuration, easing });
      const current = log.current;
      const stop = current && row instanceof HTMLElement && row.dataset.motionProbe !== undefined ? watchReorder(current, animation) : undefined;
      return { animation, stop };
    });
    return () => animations.forEach(({ animation, stop }) => {
      stop?.(previousPositions.current !== null);
      animation.cancel();
    });
  }, [animated, log, reversed]);

  function reverse() {
    writeReorder(log.current, "intent", "model", animated ? reorderDuration : 0, null);
    if (animated && list.current) {
      // Include the current transforms so that a second command can reverse in flight.
      previousPositions.current = new Map(Array.from(list.current.children, row => [row, row.getBoundingClientRect().top]));
    }
    setReversed(value => !value);
  }

  return (
    <>
      <ol className="mot-changes__order" aria-label="Publication order" ref={list}>
        {(reversed ? reverseOrder : publications).map(publication =>
          <li key={publication} data-motion-probe={publication === publications[0] ? "" : undefined}>{publication}</li>,
        )}
      </ol>
      <CardFooter><Button variant="outline" onClick={reverse}>Reverse order</Button></CardFooter>
    </>
  );
}

export function StateChanges({ reduced }: Readonly<{ reduced: boolean }>) {
  const [mode, setMode] = useState("instant");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [save, setSave] = useState<keyof typeof saveMessages>("idle");
  const animated = mode === "transition" && !reduced;
  const capture = useMotionCapture();

  return (
    <section className="mot-changes" aria-labelledby="motion-state-changes">
      <h2 id="motion-state-changes">Compare the same action</h2>
      <RadioGroup className="mot-changes__presentation" label="Presentation" name="motion-presentation" options={presentations}
        value={mode} onChange={setMode} help={reduced ? "Reduced motion is active. Both presentations update instantly." : undefined} />
      <div className="elea-grid mot-changes__examples" data-animated={animated}>
        <Card variant="subtle" className="elea-col-4 elea-col-md-4 elea-col-lg-4">
          <CardHeader>
            <CardTitle>Open a detail view</CardTitle>
            <CardDescription>Open the details, then press Escape to return to the trigger.</CardDescription>
          </CardHeader>
          <CardFooter><Button variant="outline" onClick={() => setDetailsOpen(true)}>Open publication details</Button></CardFooter>
          <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} size="sm" motion={animated}
            title="Publication details" description="Coastal Atlas is scheduled for Thursday at 10:00." closeLabel="Close details" />
        </Card>
        <Card variant="subtle" className="elea-col-4 elea-col-md-4 elea-col-lg-4">
          <CardHeader>
            <CardTitle>Reorder a list</CardTitle>
            <CardDescription>Follow a title as the order changes. Reverse again while the rows are moving.</CardDescription>
          </CardHeader>
          <PublicationOrder animated={animated} log={capture.log} />
        </Card>
        <Card variant="subtle" className="elea-col-4 elea-col-md-8 elea-col-lg-4">
          <CardHeader>
            <CardTitle>Confirm a save</CardTitle>
            <CardDescription>Start a simulated save, then report success to confirm it.</CardDescription>
          </CardHeader>
          <SaveStatus ref={capture.status} state={save}>{saveMessages[save]}</SaveStatus>
          <CardFooter>
            <Button variant="outline" onClick={() => setSave(state => state === "saving" ? "saved" : "saving")}>
              {save === "saving" ? "Report success" : "Start save"}
            </Button>
          </CardFooter>
        </Card>
      </div>
      <MotionCapture active={capture.active} observations={capture.observations} toggle={capture.toggle} />
    </section>
  );
}
