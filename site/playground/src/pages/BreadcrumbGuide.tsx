import { useState } from "react";
import { Button } from "@alien6-studio/elea-ui";
import { Demo, PropsTable } from "../components/Demo.js";
import { ArchiveBreadcrumb } from "../examples/breadcrumb/ArchiveBreadcrumb.js";
import archiveSource from "../examples/breadcrumb/ArchiveBreadcrumb.tsx?raw";
import { ComponentTrail } from "../examples/breadcrumb/ComponentTrail.js";
import trailSource from "../examples/breadcrumb/ComponentTrail.tsx?raw";

const sections = ([
  ["periodicals", "Periodicals"],
  ["print", "Studies in print and book production"],
  ["workshop", "Field notes from the letterpress workshop"],
  ["proof", "How the workshop chose a second paper stock for the corrected proofs of the illustrated botanical plates"],
] as const).map(([id, label]) => ({ id, label, href: "/library/" + id }));

export function BreadcrumbPage() {
  const [depth, setDepth] = useState(sections.length);
  return <>
    <h1>Breadcrumb</h1>
    <p className="lead">Show where a page sits in a collection and give each parent a direct link.</p>
    <Demo title="Component trail" code={trailSource}>
      <ComponentTrail componentsHref="#/ui" />
    </Demo>
    <Demo title="A longer trail" description="In a narrow column the ellipsis opens the archive back to its root. Follow any ancestor to shorten the trail." code={archiveSource}>
      <div className="archive-location">
        <ArchiveBreadcrumb sections={sections.slice(0, depth)} onFollow={(event, href) => {
          event.preventDefault();
          setDepth(sections.findIndex(section => section.href === href) + 1);
        }} />
        {depth < sections.length && <Button variant="ghost" size="sm" onClick={() => setDepth(sections.length)}>Return to proof</Button>}
      </div>
    </Demo>
    <h2>Props</h2>
    <PropsTable rows={[
      { name: "items", type: "readonly BreadcrumbItem[]", description: "Ordered entries with a stable id, a label and an optional href. An optional decorative icon precedes the label. Set iconOnly on an entry with an icon to keep its label as its accessible name. The last entry names the current page." },
      { name: "label, overflowLabel", type: "string", description: "Names for the navigation landmark and disclosure. Supply each as a prop or through LabelsProvider." },
      { name: "maxItems", type: "number", defaultValue: "5", description: "Count limit including the disclosure, with a minimum of three. Keeps the first and last entries visible." },
      { name: "collapse", type: '"auto"', description: "At a container width of 32rem or less, show the disclosure, parent and current page. Shorter trails need no disclosure." },
      { name: "currentLines", type: "number", description: "Limit the current label to this many lines at 32rem or less. Its full text remains accessible." },
      { name: "separator", type: "ReactNode", defaultValue: "/", description: "Decoration between entries, hidden from assistive technology." },
      { name: "render", type: "(props: ButtonLinkRenderProps) => ReactElement", description: "Render ancestor links using the same router adapter as Button." },
    ]} />
  </>;
}
