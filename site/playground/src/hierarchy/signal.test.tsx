import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { test } from "node:test";
import { resolveExperiment } from "@alien6-studio/elea-ui/experiments";
import { createCodeSignalResolver } from "@alien6-studio/elea-ui/experiments/code-signal";
import { JSDOM } from "jsdom";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { HierarchyLaboratory } from "../pages/hierarchy/HierarchyPage.js";
import { hierarchyExperiment } from "./experiment.js";

test("the server and the hydrated laboratory use the identical design snapshot", async () => {
  const initial = await resolveExperiment(hierarchyExperiment, "fixture-01", () => "folio");
  const next = await resolveExperiment(hierarchyExperiment, "fixture-02", () => "ledger");
  const dom = new JSDOM(`<div id="mount">${renderToString(<HierarchyLaboratory initial={initial} />)}</div>`, { pretendToBeVisual: true });
  const values = { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true };
  const descriptors = Object.fromEntries(Object.keys(values).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(values)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  const mount = dom.window.document.getElementById("mount")!;
  const errors: unknown[] = [];
  try {
    assert.equal(mount.firstElementChild?.getAttribute("data-design-snapshot"), "folio");
    const root = hydrateRoot(mount, <HierarchyLaboratory initial={JSON.parse(JSON.stringify(initial))} />,
      { onRecoverableError: error => errors.push(error) });
    await act(async () => {});
    assert.deepEqual(errors, []);
    assert.equal(mount.firstElementChild?.getAttribute("data-design-snapshot"), "folio");
    await act(async () => { root.render(<HierarchyLaboratory initial={next} />); });
    assert.equal(mount.firstElementChild?.getAttribute("data-design-snapshot"), "folio");
    await act(async () => { root.render(<HierarchyLaboratory key="new-session" initial={next} />); });
    assert.equal(mount.firstElementChild?.getAttribute("data-design-snapshot"), "ledger");
    await act(async () => { root.unmount(); });
  } finally {
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
    dom.window.close();
  }
});

const checkout = process.env.ELEA_CODE_SIGNAL_CHECKOUT;

test("the built Code Signal API assigns both arms to stable synthetic subjects", { skip: !checkout }, async () => {
  const requireSignal = createRequire(resolve(checkout!, "packages/api/package.json"));
  requireSignal("reflect-metadata");
  const { ExperimentsService } = requireSignal("./dist/experiments/experiments.service.js");
  const { SdkExperimentsController } = requireSignal("./dist/experiments/sdk-experiments.controller.js");
  const projectId = "synthetic-project";
  let lookups = 0;
  const repository = {
    findOne: async ({ where }: { where: { projectId: string; key: string } }) => {
      assert.deepEqual(where, { projectId, key: hierarchyExperiment.key });
      lookups++;
      return { variants: [{ key: "ledger", weight: 50, value: null }, { key: "folio", weight: 50, value: null }] };
    },
  };
  const controller = new SdkExperimentsController(new ExperimentsService(repository, {}, {}, {}));
  const signal = createCodeSignalResolver({
    origin: "https://signal.example.test", apiKey: "test-key",
    request: async input => {
      const url = new URL(String(input));
      assert.equal(url.pathname, `/sdk/v1.2/experiments/${hierarchyExperiment.key}/variant`);
      return Response.json(await controller.getVariant({ projectId }, hierarchyExperiment.key, url.searchParams.get("userId")));
    },
  });
  const arms = new Set<string>();
  for (let index = 0; index < 32; index++) {
    const resolveForSubject = () => resolveExperiment(hierarchyExperiment, `fixture-${index}`, signal);
    const first = await resolveForSubject();
    assert.equal(first.origin, "assigned");
    assert.deepEqual(await resolveForSubject(), first);
    arms.add(first.arm);
  }
  assert.equal(lookups, 64);
  assert.deepEqual([...arms].sort(), ["folio", "ledger"]);
});
