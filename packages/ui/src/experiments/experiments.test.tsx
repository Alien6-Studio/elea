import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { defineExperiment, ExperimentProvider, readExperiment, resolveExperiment, useExperiment } from "./index.js";
import { createCodeSignalResolver } from "./code-signal.js";

const notice = defineExperiment({
  key: "notice", revision: "1", fallback: "standard",
  variants: { standard: { density: "standard" }, dense: { density: "compact" } },
});

test("the provider selects a declared design and leaves identity and payloads out of the snapshot", async () => {
  const snapshot = await resolveExperiment(notice, "fixture-01", request => {
    assert.deepEqual(request, { key: "notice", revision: "1", subject: "fixture-01" });
    return "dense";
  });
  assert.deepEqual(snapshot, { key: "notice", revision: "1", arm: "dense", origin: "assigned" });
  const result = readExperiment(notice, { ...JSON.parse(JSON.stringify(snapshot)), value: { density: "unexpected" } });
  assert.equal(result.value.density, "compact");
  assert.deepEqual(result.experiment, { key: "notice", revision: "1", arm: "dense" });

  const control = await resolveExperiment(notice, "fixture-02", async () => "standard");
  assert.equal(control.origin, "assigned");
  assert.equal(readExperiment(notice, control).experiment?.arm, "standard");
});

test("unavailable assignments and stale snapshots use the fallback without Observe attribution", async () => {
  const fallback = { key: "notice", revision: "1", arm: "standard", origin: "fallback" };
  for (const arm of ["unknown", "__proto__", "constructor", null]) {
    assert.deepEqual(await resolveExperiment(notice, "fixture-01", () => arm), fallback);
  }
  assert.deepEqual(await resolveExperiment(notice, "fixture-01"), fallback);
  let calls = 0;
  assert.deepEqual(await resolveExperiment(notice, " ", () => { calls++; return "dense"; }), fallback);
  assert.deepEqual(await resolveExperiment(notice, null, () => { calls++; return "dense"; }), fallback);
  assert.equal(calls, 0);
  assert.deepEqual(await resolveExperiment(notice, "fixture-01", async () => { throw new Error("offline"); }), fallback);

  const assignment = { ...fallback, arm: "dense", origin: "assigned" };
  for (const input of [null, "dense", { ...assignment, key: "other" }, { ...assignment, revision: "0" }, { ...assignment, arm: "unknown" }, fallback]) {
    assert.deepEqual(readExperiment(notice, input), { snapshot: fallback, value: notice.variants.standard, experiment: null });
  }
});

test("definitions require a revision and a declared fallback", () => {
  assert.throws(() => defineExperiment({ ...notice, key: "" }), /key and a revision/);
  assert.throws(() => defineExperiment({ ...notice, revision: "" }), /key and a revision/);
  assert.throws(() => defineExperiment({ ...notice,
    // @ts-expect-error The same validation also protects JavaScript callers.
    fallback: "missing",
  }), /declared arm/);
});

test("nested scopes preserve other experiments and can override the same experiment", async () => {
  const action = defineExperiment({ key: "action", revision: "1", fallback: "letter", variants: { letter: "Letter", number: "Number" } });
  function Values() {
    return <p>{useExperiment(notice).value.density} {useExperiment(action).value}</p>;
  }
  const dense = await resolveExperiment(notice, "fixture-01", () => "dense");
  const number = await resolveExperiment(action, "fixture-01", () => "number");
  const standard = await resolveExperiment(notice, "");
  const html = renderToStaticMarkup(<>
    <Values />
    <ExperimentProvider initial={dense}>
      <ExperimentProvider initial={number}><Values /></ExperimentProvider>
      <ExperimentProvider initial={standard}><Values /></ExperimentProvider>
    </ExperimentProvider>
  </>);
  assert.equal(html, "<p>standard Letter</p><p>compact Number</p><p>standard Letter</p>");
});

test("Code Signal sends a server-only assignment request and ignores remote design values", async () => {
  let calls = 0;
  const signal = createCodeSignalResolver({ origin: "https://signal.example.test", apiKey: "fixture-key", request: async (url, init) => {
    calls++;
    assert.equal(String(url), "https://signal.example.test/sdk/v1.2/experiments/notice/variant?userId=fixture%26one");
    assert.equal(new Headers(init?.headers).get("x-api-key"), "fixture-key");
    assert.equal(init?.cache, "no-store");
    assert.equal(init?.redirect, "error");
    assert.ok(init?.signal instanceof AbortSignal);
    return Response.json({ variantKey: "dense", value: { density: "unexpected" } });
  } });
  const snapshot = await resolveExperiment(notice, "fixture&one", signal);
  assert.equal(readExperiment(notice, snapshot).value.density, "compact");
  assert.equal(await signal({ key: "..", revision: "1", subject: "fixture-01" }), null);
  assert.equal(await signal({ key: "notice", revision: "1", subject: "" }), null);
  assert.equal(calls, 1);
});

test("Code Signal failures fall back and insecure adapter configuration is rejected", async () => {
  const options = { origin: "https://signal.example.test", apiKey: "fixture-key" };
  for (const response of [new Response(null, { status: 404 }), Response.json(null), Response.json("dense"),
    Response.json({}), Response.json({ variantKey: false }), new Response("broken")]) {
    const snapshot = await resolveExperiment(notice, "fixture-01", createCodeSignalResolver({ ...options, request: async () => response }));
    assert.equal(snapshot.origin, "fallback");
  }
  for (const origin of ["http://signal.example.test", "https://user@signal.example.test", "https://:token@signal.example.test"]) {
    assert.throws(() => createCodeSignalResolver({ ...options, origin }), /HTTPS origin/);
  }
  assert.throws(() => createCodeSignalResolver({ ...options, apiKey: "" }), /API key/);
  Object.defineProperty(globalThis, "window", { value: {}, configurable: true });
  try {
    assert.throws(() => createCodeSignalResolver(options), /on the server/);
  } finally {
    Reflect.deleteProperty(globalThis, "window");
  }
});
