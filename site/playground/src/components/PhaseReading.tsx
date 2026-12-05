import {
  EditorialFilm,
  EditorialPage,
  EditorialSection,
  type StudioEdition,
} from "@alien6-studio/elea-ui/editorial";

export function PhaseFilm({ assets }: Readonly<{ assets: string }>) {
  return (
    <figure>
      <div data-elea-media="frame">
        <EditorialFilm
          ambient
          label="One cycle of the 83-filament weave"
          poster={assets + "/phase-rest.webp"}
          src={assets + "/phase-cycle.mp4"}
        />
      </div>
      <figcaption>
        One turn at constant speed. The weave opens over the first half and
        closes over the second. Silent film, four seconds.
      </figcaption>
    </figure>
  );
}

interface PhaseReadingProps {
  assets: string;
  edition?: StudioEdition;
}

export function PhaseReading({
  assets, edition = "resonance",
}: Readonly<PhaseReadingProps>) {
  return (
    <EditorialPage edition={edition} aria-label="One turn">
      <EditorialSection kind="opening" data-elea-cue="sequence">
        <p data-elea-type="annotation">Resonance · Phase study</p>
        <h1 data-elea-type="masthead">One turn.</h1>
        <figure>
          <div data-elea-media="frame" data-elea-grain="">
            <img
              data-elea-cue="parallax"
              src={assets + "/phase-film.webp"}
              alt="Two threads open into a woven field and meet again."
            />
          </div>
          <figcaption>133 exposures of the two outer threads</figcaption>
        </figure>
      </EditorialSection>
      <EditorialSection kind="chapter">
        <h2 data-elea-type="chapter-title">Two rotations</h2>
        <p>
          Each of the 83 filaments circles the tube three times while travelling
          twice around its axis. The endpoints meet after one turn.
        </p>
      </EditorialSection>
      <EditorialSection kind="gallery" aria-label="Two readings of one turn">
        <figure>
          <img
            data-elea-cue="reveal"
            src={assets + "/first-separation.webp"}
            alt="Thirteen traces fan out along the first bend."
          />
          <figcaption>Detail of the first bend</figcaption>
        </figure>
        <figure>
          <img
            src={assets + "/phase-score.webp"}
            alt="The projected coordinates converge at the ends of the score."
          />
          <figcaption>Both coordinates over the complete cycle</figcaption>
        </figure>
      </EditorialSection>
      <EditorialSection kind="case-study">
        <PhaseFilm assets={assets} />
        <div data-elea-cue="pin">
          <h2 data-elea-type="chapter-title">Which way?</h2>
          <p>
            At 90° and 270° the curves coincide. Watch the film from the start
            to tell which way the strands are moving.
          </p>
        </div>
      </EditorialSection>
      <EditorialSection kind="quote" aria-label="Observation">
        <blockquote cite="https://elea.alien6.com/research/studio-editions/">
          Even a perfectly sharp still of the knot leaves the direction of
          travel undecided.
        </blockquote>
        <p data-elea-type="annotation">
          ELEA · Studio editions, “Two instants with one shape”
        </p>
      </EditorialSection>
      <EditorialSection kind="credits">
        <h2>Construction</h2>
        <p>
          ELEA Studio. Winding 2∶3, 83 filaments, one phase cycle.{" "}
          <a href="https://elea.alien6.com/research/studio-editions/resonance/">
            Explore the instrument
          </a>.
        </p>
      </EditorialSection>
    </EditorialPage>
  );
}
