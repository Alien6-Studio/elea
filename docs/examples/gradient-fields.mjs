// Run against the built public package, exactly as a non-React consumer would.
import assert from "node:assert/strict";
import {
  compileField,
  cssBackground,
  encodeRGB,
  qualifyRegion,
  rasterize,
  toDTCG,
} from "@alien6-studio/elea-tokens/fields";
import { getComposition } from "@alien6-studio/elea-tokens/fields/collection";

const field = {
  ground: "#000000",
  layers: [
    {
      kind: "linear",
      angle: 90,
      space: "srgb-linear",
      stops: [
        { position: 0, color: "#000000" },
        { position: 1, color: "#ffffff" },
      ],
    },
  ],
};
const frame = { width: 320, height: 180 };
const region = { x: 0, y: 0, width: 0.1, height: 1 };
const midpoint = encodeRGB(compileField(field, frame)(0.5, 0.5).rgb);
assert.equal(Math.round(255 * midpoint[0]), 188);
assert.equal(qualifyRegion(field, frame, region, "#ffffff").verdict, "guaranteed");
assert.match(cssBackground(field), /linear-gradient/);

const plate = getComposition("occultation");
assert.ok(plate);
const printed = rasterize(plate.field, frame, "clip", true);
assert.equal(printed.length, 320 * 180 * 4);
assert.equal(qualifyRegion(plate.field, frame, region, "#ffffff").method, "sampled");
const tokens = toDTCG(plate.field).field;
const restored = JSON.parse(JSON.stringify(tokens)).$extensions["com.alien6.elea.chromatic-fields"].field;
assert.deepEqual(rasterize(restored, frame, "clip", true), printed);
console.log("Gradient API verified: midpoint 188, analytic and sampled contrast, CSS, RGBA and DTCG replay.");
