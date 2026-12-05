import type { ReactNode } from "react";
import {
  AvatarSkeleton, BadgeSkeleton, ButtonSkeleton, CardSkeleton, CodeBlock,
  FieldSkeleton, Skeleton, StepperSkeleton, TableSkeleton,
} from "@alien6-studio/elea-ui";
import { exampleCopyLabels } from "../components/Demo.js";
import type { GuideSlug } from "../data/componentGuides.js";

interface Recipe {
  readonly placeholder: ReactNode;
  readonly imports: string;
  readonly example: string;
  readonly description: string;
}

const field: Recipe = {
  placeholder: <FieldSkeleton />,
  imports: "FieldSkeleton",
  example: "<FieldSkeleton />",
  description: "Hold the field’s label and control while its value or choices load.",
};

const button: Recipe = {
  placeholder: <ButtonSkeleton size="sm">Publish</ButtonSkeleton>,
  imports: "ButtonSkeleton",
  example: '<ButtonSkeleton size="sm">Publish</ButtonSkeleton>',
  description: "Pass the known label and size to keep the button’s width while its action loads.",
};

const badge: Recipe = {
  placeholder: <BadgeSkeleton>In review</BadgeSkeleton>,
  imports: "BadgeSkeleton",
  example: "<BadgeSkeleton>In review</BadgeSkeleton>",
  description: "Keep the space for a state label until its value is available.",
};

const card: Recipe = {
  placeholder: <CardSkeleton description lines={2} />,
  imports: "CardSkeleton",
  example: "<CardSkeleton description lines={2} />",
  description: "Match the card’s header, text and optional media or actions to the loaded card.",
};

const avatar: Recipe = {
  placeholder: <AvatarSkeleton size="lg" />,
  imports: "AvatarSkeleton",
  example: '<AvatarSkeleton size="lg" />',
  description: "Use the same size and shape as the avatar once its identity is available.",
};

const table: Recipe = {
  placeholder: <TableSkeleton rows={2} columns={3} />,
  imports: "TableSkeleton",
  example: "<TableSkeleton rows={2} columns={3} />",
  description: "Reserve the rows with the same columns and density as the loaded table.",
};

const stepper: Recipe = {
  placeholder: <StepperSkeleton steps={3} />,
  imports: "StepperSkeleton",
  example: "<StepperSkeleton steps={3} />",
  description: "Keep the step count and orientation while the workflow loads.",
};

function block(description: string, height: number, width = "100%", count = 1): Recipe {
  const countAttribute = count > 1 ? ` count={${count}}` : "";
  const attributes = `height={${height}} width="${width}"${countAttribute}`;
  return {
    placeholder: <Skeleton variant="rect" height={height} width={width} count={count} />,
    imports: "Skeleton",
    example: `<Skeleton variant="rect" ${attributes} />`,
    description,
  };
}

function text(description: string, lines: number, width = "100%"): Recipe {
  return {
    placeholder: <Skeleton lines={lines} width={width} />,
    imports: "Skeleton",
    example: `<Skeleton lines={${lines}} width="${width}" />`,
    description,
  };
}

const panel = text("Keep the overlay and its controls available. Place the skeleton inside the body while its content loads.", 3);
const message = text("Reserve the message body when an announcement has a known place in the page.", 2, "85%");
const image: Recipe = {
  placeholder: <Skeleton variant="rect" width="100%" style={{ aspectRatio: "2 / 1", blockSize: "auto" }} />,
  imports: "Skeleton",
  example: '<Skeleton variant="rect" width="100%"\n  style={{ aspectRatio: "2 / 1", blockSize: "auto" }} />',
  description: "Match the image slot to the loaded aspect ratio and reserve its dimensions in the layout.",
};
const options = block("Hold the space for the expected number of options while they load.", 22, "75%", 3);

const recipes = {
  button,
  badge,
  field,
  select: field,
  calendar: block("Hold the month grid at its expected size while the calendar data loads.", 120),
  "date-field": field,
  "number-input": field,
  "time-field": field,
  "multi-select": field,
  combobox: field,
  "color-picker": field,
  media: image,
  "photographic-image": image,
  "graphic-figure": image,
  "pie-chart": image,
  "radar-chart": image,
  "polar-area-chart": image,
  "line-chart": image,
  "area-chart": image,
  "bar-chart": image,
  "scatter-plot": image,
  "histogram": image,
  "heatmap": image,
  "interval-plot": image,
  "band-chart": image,
  "sparkline": image,
  "graphics-products": image,
  "material-surface": image,
  choice: options,
  "radio-group": options,
  dialog: panel,
  sheet: panel,
  popover: panel,
  menu: block("Reserve the item rows in the open menu while its actions load.", 28, "72%", 3),
  tooltip: text("Keep the trigger usable and reserve a short line inside the tooltip if its text loads on demand.", 1, "55%"),
  slider: block("Hold the track until its range is known. Add the control when it can be adjusted.", 8, "88%"),
  alert: message,
  banner: block("Reserve the announcement strip while the message is fetched.", 48),
  toast: text("When a notification needs more data, reserve only its body and keep its close control available.", 2, "76%"),
  progress: block("Reserve the track until a progress indicator is available.", 8, "90%"),
  "save-status": text("Reserve label space before the first status is available.", 1, "45%"),
  skeleton: text("Compose the lines or shapes to match the content expected in the region.", 3),
  "content-comparison": text("Keep the text area in place while the document comparison loads.", 3),
  card,
  "code-block": block("Reserve the source area at its expected height. Place the copy control when the code is available.", 112),
  avatar,
  table,
  "data-table": { ...table, description: "Reserve the rows while the data loads and keep the available filters and actions visible." },
  navbar: block("Hold the height of the navigation before its links are available.", 38),
  sidebar: block("Keep the space for the visible navigation rows, with room for their labels.", 24, "70%", 3),
  carousel: { ...image, description: "Match the slide’s aspect ratio and keep the carousel’s controls in place." },
  pagination: block("Keep the pagination row in place until the page count arrives.", 28, "65%"),
  breadcrumb: text("Reserve a single line above the page title while its ancestors load.", 1, "60%"),
  stepper,
  tabs: text("Keep the tab list available and place the placeholder in the panel that is loading.", 3),
  hero: { ...image, description: "Match the hero’s image slot and reserve space for the headline in the same layout." },
  accordion: text("Leave the accordion headings available and place the placeholder in the open panel.", 2),
  separator: block("Keep the same divider space while the sections around it load.", 1),
  footer: block("Keep the space for the footer’s identity and link groups before their content arrives.", 24, "73%", 3),
} satisfies Record<GuideSlug, Recipe>;

export function LoadingPreview({ slug }: Readonly<{ slug: GuideSlug }>) {
  return <div className="catalog-loading-preview" aria-hidden="true">{recipes[slug].placeholder}</div>;
}

export function LoadingGuide({ slug, name, themed }: Readonly<{ slug: GuideSlug; name: string; themed: boolean }>) {
  const { imports, example, description } = recipes[slug];
  const source = [
    `import { ${imports} } from "@alien6-studio/elea-ui";`,
    "",
    "export function LoadingExample() {",
    "  return (",
    ...example.split("\n").map(line => `    ${line}`),
    "  );",
    "}",
  ].join("\n");
  return (
    <details className="catalog-loading-guide" data-elea-theme={themed ? "brand" : undefined}>
      <summary>Loading state</summary>
      <p>{description}</p>
      <div className="catalog-loading-stage"><LoadingPreview slug={slug} /></div>
      <CodeBlock code={source} language="tsx" copyLabels={exampleCopyLabels}
        aria-label={`${name} loading source`} />
    </details>
  );
}
