import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { loadVocabulary } from "./index.js";
import { vocabulary } from "./test/vocabulary.js";

test("the vocabulary is read from the file the build writes", async () => {
  const dir = await mkdtemp(join(tmpdir(), "elea-check-"));
  try {
    await writeFile(join(dir, "vocabulary.json"), JSON.stringify(vocabulary));
    assert.deepEqual(loadVocabulary(join(dir, "vocabulary.json")), vocabulary);
    assert.throws(() => loadVocabulary(join(dir, "missing.json")), /ENOENT/);
  } finally {
    await rm(dir, { recursive: true });
  }
});
