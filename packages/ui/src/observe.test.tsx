import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, render, screen } from "@testing-library/react";
import { eleaObserveContext } from "./observe.js";

afterEach(cleanup);

test("the context of an element is the nearest theme, appearance and density around it", () => {
  render(
    <div data-elea-theme="outer" data-elea-appearance="light" data-elea-density="comfortable">
      <section data-elea-theme="journal" data-elea-appearance="dark" data-elea-density="compact">
        <span data-testid="inner" />
      </section>
      <span data-testid="outer" />
    </div>,
  );
  assert.deepEqual(eleaObserveContext(screen.getByTestId("inner")), { theme: "journal", appearance: "dark", density: "compact", experiment: null });
  assert.deepEqual(eleaObserveContext(screen.getByTestId("outer")), { theme: "outer", appearance: "light", density: "comfortable", experiment: null });
});

test("an element outside any scope has no theme, appearance or density", () => {
  render(<span data-testid="bare" />);
  assert.deepEqual(eleaObserveContext(screen.getByTestId("bare")), { theme: null, appearance: null, density: null, experiment: null });
});
