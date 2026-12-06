import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkFiles, checkUrl, defaultRunOptions, inElea, run } from "./run.js";
import { serve } from "./serve.js";
import { vocabulary } from "./test/vocabulary.js";

async function project() {
  const root = await mkdtemp(join(tmpdir(), "elea-check-run-"));
  const files: Record<string, string> = {
    "index.html": `<link rel="stylesheet" href="page.css"><link rel="stylesheet" href="theme/direction.css"><link rel="stylesheet" href="node_modules/@alien6-studio/elea-ui/ui.css"><link rel="stylesheet" href="https://elsewhere.test/x.css"><link rel="stylesheet" href="skip/me.css"><main class="elea-dp-hero elea-grid"></main>`,
    "page.css": ".a { z-index: 1 }",
    "theme/direction.css": ".elea-dp-hero { color: #123 }",
    "skip/me.css": ".b { z-index: 1 }",
    "vendor/package.json": JSON.stringify({ name: "@alien6-studio/elea-ui" }),
    "vendor/ui.css": ".c { z-index: 1 }",
    "other/package.json": "{ not json",
    "other/o.css": ".d { z-index: 1 }",
    "node_modules/@alien6-studio/elea-ui/ui.css": ".e { z-index: 1 }",
    ".hidden/h.css": ".f { z-index: 1 }",
  };
  for (const [path, text] of Object.entries(files)) {
    await mkdir(join(root, path, ".."), { recursive: true });
    await writeFile(join(root, path), text);
  }
  return root;
}

test("a directory: themes extend the vocabulary, ELEA packages inside it and ignored paths are left out", async () => {
  const root = await project();
  try {
    assert.equal(inElea(join(root, "vendor/ui.css"), root), true);
    assert.equal(inElea(join(root, "other/o.css"), root), false);
    assert.equal(inElea(join(root, "page.css"), join(root, "page.css")), false);
    const options = { ...defaultRunOptions, ignore: ["skip/"], extend: ["direction.css"] };
    const { findings, pages } = await checkFiles(root, vocabulary, options);
    assert.deepEqual(pages, ["index.html"]);
    assert.deepEqual(findings.map((f) => f.file.split(/[\\/]/).slice(-2).join("/")).sort(), ["other/o.css", `${root.split(/[\\/]/).at(-1)}/page.css`].sort());
    assert.deepEqual((await checkFiles(join(root, "page.css"), vocabulary)).pages, []);
    const report = await run([root], vocabulary, options);
    assert.equal(report.pages, 1);
    assert.equal(report.findings.length, 2);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a URL: the page and its same-origin sheets, without ELEA's own or the theme's", async () => {
  const root = await project();
  const site = await serve(root);
  try {
    const options = { ...defaultRunOptions, ignore: ["skip/"], extend: ["direction.css"] };
    const findings = await checkUrl(`${site.url}index.html`, vocabulary, options);
    assert.deepEqual(findings.map((f) => `${f.rule} ${new URL(f.file).pathname}`), ["style/reserved /page.css"]);
    const report = await run([`${site.url}index.html`, `${site.url}index.html`], vocabulary, options);
    assert.equal(report.pages, 2);
    assert.equal(report.findings.length, 1, "a sheet two pages link is reported once");
    await assert.rejects(run([root], vocabulary, { ...options, browser: true, chrome: "/nowhere/chrome" }), /Chrome did not start/);
    await assert.rejects(run(["http://a.test/\nhttp://b.test/"], vocabulary), /not one URL/);
  } finally {
    await site.close();
    await rm(root, { recursive: true, force: true });
  }
});
