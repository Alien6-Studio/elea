import "./test/dom.js";
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { cleanup, render } from "@testing-library/react";
import { getComposition } from "@alien6-studio/elea-tokens/fields/collection";
import { rasterize } from "@alien6-studio/elea-tokens/fields";
import { renderSurface } from "@alien6-studio/elea-tokens/materials";
import { MaterialSurface } from "./material-surface.js";

afterEach(cleanup);

test("a named surface matches the studio plane and responds to a light or field change", (t) => {
  const frame = { width: 256, height: 256 };
  let pixels: Uint8ClampedArray | undefined;
  const context = {
    createImageData: () => ({ data: new Uint8ClampedArray(frame.width * frame.height * 4) }),
    putImageData: ({ data }: { data: Uint8ClampedArray }) => { pixels = data; },
  };
  t.mock.method(document.createElement("canvas").constructor.prototype, "getContext", () => context);
  const plane = (direction: number) => <MaterialSurface gradient="pumice" material="alloy" relief={0.75} scale={5}
    light={{ direction, diffusion: 0.2, intensity: 0.8 }}><a href="/detail">Inspect</a></MaterialSurface>;
  const view = render(plane(15));
  const data = rasterize(getComposition("pumice")!.gradient, frame);
  for (const direction of [15, 195]) {
    view.rerender(plane(direction));
    assert.deepEqual(pixels, renderSurface({ ...frame, data }, {
      version: 1, material: "alloy", relief: 0.75, scale: 5, light: { direction, diffusion: 0.2, intensity: 0.8 },
    }).data);
  }
  assert.equal(view.getByRole("link").getAttribute("href"), "/detail");
  assert.equal(view.container.querySelector("canvas")?.parentElement?.getAttribute("aria-hidden"), "true");
  view.rerender(<MaterialSurface gradient={{ ground: "#ffffff", layers: [] }} />);
  assert.ok(pixels?.every(channel => channel === 255));
});

test("a surface without Canvas exposes its gradient fallback and accessible children", (t) => {
  t.mock.method(document.createElement("canvas").constructor.prototype, "getContext", () => null);
  const view = render(<MaterialSurface gradient="west-window" className="hero"><h2>Evening edition</h2></MaterialSurface>);
  assert.equal(view.getByRole("heading").parentElement?.className, "gradient-west-window hero");
});
