import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { serve } from "./serve.js";

test("serves a directory with its types, index pages, and nothing outside it", async () => {
  const site = await serve(fileURLToPath(new URL("./test/", import.meta.url)));
  try {
    const page = await fetch(`${site.url}site/good.html`);
    assert.equal(page.status, 200);
    assert.match(page.headers.get("content-type")!, /^text\/html/);
    assert.equal((await fetch(`${site.url}png.ts`)).headers.get("content-type"), "application/octet-stream");
    assert.equal((await fetch(`${site.url}site/`)).status, 404);
    assert.equal((await fetch(`${site.url}missing.html`)).status, 404);
    assert.equal((await fetch(`${site.url}..%2fcli.ts`)).status, 403);
  } finally {
    await site.close();
  }
});
