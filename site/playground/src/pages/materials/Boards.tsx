import type { CSSProperties } from "react";
import { ResponsiveImage, Table, TableBody, TableCell, TableHeaderCell, TableRow } from "@alien6-studio/elea-ui";
import { proofURL, sourceURL } from "../photography/corpus.js";

import { editions, subjectFor, type Edition } from "./editions.js";

interface BoardProps {
  edition: Edition;
  variant: "spread" | "detail";
  photo?: string;
  plane?: string;
  ground?: string;
  printLabel: string;
  fieldLabel: string;
  materialLabel: string;
}

export function Board({
  edition,
  variant,
  photo,
  plane,
  ground,
  printLabel,
  fieldLabel,
  materialLabel,
}: Readonly<BoardProps>) {
  const definition = editions[edition],
    subject = subjectFor(edition);
  const image = photo ?? proofURL(subject.id, definition.print);
  const style = {
    "--ml-ground": ground ?? definition.ground,
    "--ml-plane": plane ? 'url("' + plane + '")' : "none",
  } as CSSProperties;
  const photograph = <ResponsiveImage src={image} alt={subject.alt} className="ml-image" />;
  const credit = (
    <a href={subject.source}>
      {subject.credit} · {subject.rights}
    </a>
  );
  return (
    <article className={"ml-board ml-" + edition} data-layout={variant} style={style} aria-label={definition.title}>
      {edition === "elevation" && (
        <>
          <header className="ml-folio">
            <span>Façade studies</span>
            <span>Hong Kong</span>
          </header>
          <div className="ml-elevation-body">
            <div className="ml-elevation-type">
              <h2>
                Occupied
                <br />
                elevation
              </h2>
              <p>An archive of windows, washing lines and lived-in thresholds.</p>
            </div>
            <div className="ml-elevation-photo">{photograph}</div>
            <div className="ml-binding ml-coat" aria-hidden="true" />
          </div>
          <footer className="ml-folio">
            <span>Building façade</span>
            {credit}
          </footer>
        </>
      )}
      {edition === "axis" && (
        <>
          <header className="ml-folio">
            <span>Axial Works</span>
            <span>Optics catalogue</span>
          </header>
          <div className="ml-axis-body">
            <div className="ml-axis-type">
              <h2>
                Barrel
                <br />
                study<span>.</span>
              </h2>
              <p>Focus ring / optical assembly</p>
            </div>
            <div className="ml-axis-photo">{photograph}</div>
            <div className="ml-gauge ml-coat" aria-hidden="true" />
          </div>
          <footer className="ml-folio">
            <span>Object study · photographic proof</span>
            {credit}
          </footer>
        </>
      )}
      {edition === "register" && (
        <>
          <header className="ml-folio">
            <span>Colour in opposition</span>
            <span>Chromatic score</span>
          </header>
          <div className="ml-register-body">
            <div className="ml-folds" aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} className="ml-coat" style={{ "--ml-step": i } as CSSProperties} />
              ))}
            </div>
            <div className="ml-register-type">
              <h2>Counterphase</h2>
            </div>
          </div>
          <footer className="ml-register-footer">
            <div className="ml-proof-strip">{photograph}</div>
            <div>
              <strong>Photographic counterpoint</strong>
              <br />
              Night traffic · {credit}
            </div>
          </footer>
        </>
      )}
      {edition === "console" && (
        <>
          <header className="ml-folio">
            <span>Publication services</span>
            <span>Image preparation</span>
          </header>
          <div className="ml-console-title">
            <h2>Proof desk</h2>
            <a href={sourceURL(subject.id)}>Open source image</a>
          </div>
          <div className="ml-console-body">
            <figure>
              {photograph}
              <figcaption>Forest floor · {credit}</figcaption>
            </figure>
            <div className="ml-ticket">
              <div className="ml-coat ml-ticket-sample" aria-hidden="true" />
              <h3>Output ticket</h3>
              <Table label="Current proof settings" density="sm">
                <TableBody>
                  {[
                    ["Source", subject.id + ".png"],
                    ["Colour space", "sRGB"],
                    ["Print", printLabel],
                    ["Surface", materialLabel],
                    ["Field", fieldLabel],
                  ].map(([label, value]) => (
                    <TableRow key={label}>
                      <TableHeaderCell scope="row">{label}</TableHeaderCell>
                      <TableCell>{value}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </>
      )}
    </article>
  );
}
