import { surfaces } from "@alien6-studio/elea-tokens/materials";
import { Button } from "@alien6-studio/elea-ui";
import { Board } from "./Boards.js";
import { editionIds, editions, type Edition } from "./editions.js";
import { editionPreset, ticket } from "./workspace.js";

export const studioRoot = "/research/materials-and-light/";
const decisions: Record<Edition, string> = {
  elevation:
    "The vertical title gives the façade a wider uninterrupted run of windows. The warm binding picks up the paper tone in the photographic proof.",
  axis: "The close crop gives the grip rings enough room to read as turned metal. The right-hand gauge carries the brushed surface, clear of the photograph.",
  register:
    "Nine offset folds run to the edges. Moving the title below them leaves the cool-to-warm sequence continuous. The night print provides a small photographic counterpoint.",
  console:
    "A wide reference image stays beside its output ticket. The glaze is confined to the sample rail so the source, print and field names remain legible on a solid surface.",
};
export function PresetBoard({ id }: Readonly<{ id: Edition }>) {
  const preset = editionPreset(id);
  return (
    <Board {...ticket(preset)} edition={id} variant={preset.variant} plane={"/assets/material-planes/" + id + ".png"} />
  );
}
export function Plates() {
  return (
    <div className="ml-plates">
      <h1 data-elea-type="display">Four compositions</h1>
      {editionIds.map((id) => (
        <section key={id} id={id}>
          <PresetBoard id={id} />
          <div className="ml-plate-caption">
            <p>{decisions[id]}</p>
            <Button size="sm" href={studioRoot + "studio/?edition=" + id}>
              Open {editions[id].title} in studio
            </Button>
          </div>
        </section>
      ))}
    </div>
  );
}

export function SampleBook() {
  return (
    <figure className="ml-book">
      <div>
        {Object.keys(surfaces).map((name) => (
          <figure key={name}>
            <img
              src={"/assets/material-planes/compare-" + name + ".png"}
              width={512}
              height={256}
              loading="lazy"
              alt={name + " illuminated from upper right and then from lower left"}
            />
            <figcaption>{name}</figcaption>
          </figure>
        ))}
      </div>
      <figcaption>
        One ground under two opposing lights. Each pair uses 85% relief, 12 cycles and 20% diffusion. Neutral preserves
        both halves byte for byte.
      </figcaption>
    </figure>
  );
}
