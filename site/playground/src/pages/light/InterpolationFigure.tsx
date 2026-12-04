import { compileField, cssBackground, encodeRGB, type Field } from "@alien6-studio/elea-tokens/fields";

const spaces = [
  ["sRGB", "srgb"],
  ["Linear sRGB", "srgb-linear"],
  ["Oklab", "oklab"],
] as const;

export function InterpolationFigure() {
  return (
    <figure className="lf-interpolation" aria-label="Black to white in three colour spaces">
      <dl>
        {spaces.map(([name, space]) => {
          const field: Field = {
            ground: "#000000",
            layers: [{ kind: "linear", angle: 90, space, stops: [
              { position: 0, color: "#000000" }, { position: 1, color: "#ffffff" },
            ] }],
          };
          const sample = compileField(field, { width: 256, height: 32 });
          const code = (encodeRGB(sample(0.5, 0.5).rgb)[0] * 255).toFixed(1);
          return (
            <div key={space}>
              <dt>{name}</dt>
              <dd><span aria-hidden="true" style={{ background: cssBackground(field)! }} /><code>{code} / 255</code></dd>
            </div>
          );
        })}
      </dl>
      <figcaption>All three ramps start at black and end at white. The marks locate the halfway point.
        The values show its sRGB level before rounding to an 8-bit code.</figcaption>
    </figure>
  );
}
