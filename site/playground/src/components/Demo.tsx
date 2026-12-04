import { createContext, useContext, useState, type ReactNode } from "react";
import { CodeBlock } from "@alien6-studio/elea-ui";
import exampleIcons from "../examples/icons.tsx?raw";

/** The guide route includes the theme query when someone shares a custom profile. */
export const GuideRoute = createContext("");

export function sectionId(label: string) {
  return label.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-").replaceAll(/(?:^-)|(?:-$)/g, "");
}

export function sectionHref(guide: string, id: string) {
  const [path, query] = guide.split("?");
  return `${path}/${id}${query ? "?" + query : ""}`;
}

export function visitSection(heading: HTMLElement) {
  if (heading.tagName === "SUMMARY" && heading.parentElement instanceof HTMLDetailsElement) heading.parentElement.open = true;
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: "start" });
}

export interface DemoProps {
  title?: string;
  /** Keeps a guide permalink when its heading changes. */
  id?: string;
  description?: ReactNode;
  /** A render function places the live source beside its example. */
  children: ReactNode | ((source: ReactNode) => ReactNode);
  /** The code shown under the demo. */
  code: string;
  /** Application files needed by the displayed snippet. */
  files?: readonly { name: string; code: string; language?: string }[];
}

export const exampleCopyLabels = {
  copy: "Copy code", copied: "Copied",
  selected: "Code selected. Use your copy shortcut.",
  failed: "Select the code and copy it manually.",
};

/** A live example with its source. */
export function Demo({ title, id: givenId, description, children, code, files = [] }: Readonly<DemoProps>) {
  const guide = useContext(GuideRoute);
  const id = givenId ?? (title && sectionId(title));
  const [sourceVersion, setSourceVersion] = useState(0);
  const iconImport = 'from "../icons"';
  const withIcons = code.includes(iconImport);
  const source = withIcons ? code.replace(iconImport, 'from "./icons"') : code;
  const sources = withIcons ? [...files, { name: "icons.tsx", code: exampleIcons, language: "tsx" }] : files;
  const panel = (
    <details className="catalog-source" onToggle={event => {
      if (!event.currentTarget.open) setSourceVersion(version => version + 1);
    }}>
      <summary>View code</summary>
      <CodeBlock key={sourceVersion} code={source.trim()}
        aria-label={`${title ?? "Example"} source`} copyLabels={exampleCopyLabels} />
      {sources.map(file => (
        <div className="catalog-source__file" key={`${sourceVersion}-${file.name}`}>
          <h3>{file.name}</h3>
          <CodeBlock code={file.code.trim()} language={file.language} aria-label={file.name}
            copyLabels={{ ...exampleCopyLabels, copy: `Copy ${file.name}` }} />
        </div>
      ))}
    </details>
  );
  return (
    <section className="demo">
      {title && <h2 className="demo__title" id={id} tabIndex={-1}>
        {guide && id ? <a href={sectionHref(guide, id)} onClick={event => {
          if (event.currentTarget.hash === location.hash) visitSection(event.currentTarget.parentElement!);
        }}>{title}</a> : title}
      </h2>}
      {description && <p className="demo__description">{description}</p>}
      <div className="demo__stage">{typeof children === "function" ? children(panel) : children}</div>
      {typeof children !== "function" && panel}
    </section>
  );
}

export interface PropRow {
  name: string;
  type: string;
  description: string;
  defaultValue?: string;
}

/** The props of a component, or the parts it is composed from, as a table. */
export function PropsTable({ rows, parts = false }: Readonly<{ rows: PropRow[]; parts?: boolean }>) {
  return (
    <div className="catalog-props" role="region" aria-label={parts ? "Component parts" : "Component props"} tabIndex={0}>
      <table className="props">
        <thead>
          <tr>
            <th scope="col">{parts ? "Part" : "Prop"}</th>
            <th scope="col">{parts ? "Props" : "Type"}</th>
            <th scope="col">Default</th>
            <th scope="col">Description</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <th scope="row"><code>{row.name}</code></th>
              <td><code>{row.type}</code></td>
              <td>{row.defaultValue ? <code>{row.defaultValue}</code> : "—"}</td>
              <td>{row.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
