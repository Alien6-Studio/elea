import { Badge, Button } from "@alien6-studio/elea-ui";
import { useSyncExternalStore } from "react";
import { repositoryUrl, sitePath } from "../../links.js";
import { Lab } from "./Lab.js";
import { StateChanges } from "./StateChanges.js";
import { ChronophotographPlate, CurvesPlate, InterruptionPlate, SpeedPlate, SpringPlate, statuses } from "./plates.js";

const study = `${sitePath}research/motion-and-time/`;
const source = `${repositoryUrl}/tree/main/packages/ui/src/motion`;

export type MotionView = "atlas" | "laboratory";

const views: Record<MotionView, { eyebrow: string; title: string; lead: string; other: MotionView; open: string }> = {
  atlas: {
    eyebrow: "Research · To read · five plates",
    title: "Atlas",
    lead: "Five plates on how a thing travels between two states: its position, its speed and acceleration, the spring that "
      + "replaces a fixed duration, what happens when the destination changes in flight, and the equal-time frames of "
      + "a chronophotograph. Nothing here moves: the plates are the reference the laboratory is read against.",
    other: "laboratory",
    open: "Open the laboratory",
  },
  laboratory: {
    eyebrow: "Research · To operate",
    title: "Laboratory",
    lead: "Open a detail view, reorder a list and confirm a save in two ways. Then use the curve and spring instrument "
      + "to see what happens when a movement changes direction.",
    other: "atlas",
    open: "Open the atlas",
  },
};

const motionPreference = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(change: () => void) {
  const media = matchMedia(motionPreference);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

function MotionLaboratory() {
  const reduced = useSyncExternalStore(subscribeToMotionPreference, () => matchMedia(motionPreference).matches, () => false);
  return (
    <>
      <StateChanges reduced={reduced} />
      <section className="geo-instrument" aria-labelledby="motion-trajectories">
        <h2 id="motion-trajectories">Curve and spring</h2>
        <p className="geo-note">Send both trajectories to the other end, then reverse them in flight. Scrub the clock to inspect where the two models start again and how their velocity changes.</p>
        <Lab reduced={reduced} />
      </section>
    </>
  );
}

export function MotionPage({ view }: Readonly<{ view: MotionView }>) {
  const { eyebrow, title, lead, other, open } = views[view];
  return (
    <article className="geo-page">
      <header className="geo-intro">
        <p className="geo-eyebrow">{eyebrow}</p>
        <h1 className="site-page-title">{title}</h1>
        <p className="geo-lead">
          {lead}
          {view === "atlas" && <> The numbers come from a <a href={source}>module of plain arithmetic over curves</a>.</>}
        </p>
        <div className="geo-intro__actions">
          <Button href={`${study}${other}/`}>{open}</Button>
          <Button href={study} variant="outline">Read the written study</Button>
        </div>
      </header>

      {view === "atlas" ? (
        <>
          <dl className="geo-legend" aria-label="How to read the plates">
            {Object.values(statuses).map(({ label, tone, note }) => (
              <div key={label}><dt><Badge tone={tone} variant="outline" size="sm">{label}</Badge></dt><dd>{note}</dd></div>
            ))}
          </dl>
          <div className="geo-atlas">
            <CurvesPlate />
            <SpeedPlate />
            <SpringPlate />
            <InterruptionPlate />
            <ChronophotographPlate />
          </div>
        </>
      ) : <MotionLaboratory />}
    </article>
  );
}
