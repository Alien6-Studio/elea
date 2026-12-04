import { Plot } from "./Plot.js";
import { Button } from "@alien6-studio/elea-ui";
import { treatments } from "@alien6-studio/elea-media/photographic/collection";
import type { PhotoEdition } from "../../../scripts/photographic-proofs.js";
import { photographs, sourceURL, proofURL, labURL } from "./corpus.js";

export function Comparison() {
  const subject = photographs[4],
    treatment = treatments[8];
  return (
    <figure className="pr-comparison">
      <div>
        <img src={sourceURL(subject.id)} width="720" height="481" alt={subject.alt} />
        <span>Original</span>
      </div>
      <div>
        <img
          src={proofURL(subject.id, treatment.id)}
          width="720"
          height="481"
          alt="The same road with deeper blue shadows and warm lamps."
        />
        <span>{treatment.title}</span>
      </div>
      <figcaption>
        Blue watch draws the façades into shadow. The warm mask holds the lights along the carriageway.{" "}
        <a href={labURL(subject.id, treatment.id)}>Compare at another intensity</a>.
      </figcaption>
    </figure>
  );
}

export function PhotoAtlas({ editions }: Readonly<{ editions: Record<string, PhotoEdition> }>) {
  return (
    <article className="pr-atlas">
      <h1 data-elea-type="display">Photographic Atlas</h1>
      <Comparison />
      <details className="pr-index">
        <summary>Browse the {treatments.length} treatments</summary>
        <nav className="pr-links" aria-label="Photographic treatments">
          {treatments.map((t) => (
            <a href={"#" + t.id} key={t.id}>
              {t.title}
            </a>
          ))}
        </nav>
      </details>
      <section>
        <h2>Reference photographs</h2>
        <div className="pr-strip">
          {photographs.map((p) => (
            <figure key={p.id}>
              <img loading="lazy" src={sourceURL(p.id)} alt={p.alt} />
              <figcaption>
                <strong>{p.subject}</strong>
                <br />
                {p.title}
                <br />
                <a href={p.source}>
                  {p.credit} · {p.rights}
                </a>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
      <p className="pr-credit">
        The references are oriented sRGB reductions of the linked photographs. The {photographs.length * treatments.length} prints apply ELEA recipes to
        those same pixels. <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 dedication</a>.
      </p>
      {treatments.map((t) => {
        const edition = editions[t.id]!;
        return (
          <section id={t.id} key={t.id}>
            <header>
              <div>
                <span data-elea-type="label">{t.family}</span>
                <h2>{t.title}</h2>
              </div>
              <Button variant="outline" href={labURL("architecture", t.id)}>
                Compare in lab
              </Button>
            </header>
            <div className="pr-strip">
              {photographs.map((p) => {
                const m = edition.proofs[p.id]!;
                return (
                  <figure key={p.id}>
                    <a href={labURL(p.id, t.id)} aria-label={t.title + " on " + p.subject}>
                      <img loading="lazy" src={proofURL(p.id, t.id)} alt={t.title + " treatment. " + p.alt} />
                    </a>
                    <figcaption>
                      <strong>{p.subject}</strong>
                      <Plot
                        values={m.print.bins}
                        label={"Treated luminance histogram. Median " + m.print.median + " of 255."}
                      />
                      <small>
                        Median {m.source.median} → {m.print.median}
                      </small>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
            <p>{t.note}</p>
            <details>
              <summary>Grey response and recipe</summary>
              <div className="pr-details">
                <figure>
                  <Plot values={edition.response} label={"Neutral ramp response for " + t.title} curve />
                  <figcaption>
                    Neutral input, black to white. Height gives output brightness. Spatial effects and dither are
                    excluded.
                  </figcaption>
                </figure>
                <pre>{JSON.stringify(t.recipe, null, 2)}</pre>
              </div>
            </details>
          </section>
        );
      })}
    </article>
  );
}
