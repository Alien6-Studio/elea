import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { format, main, options } from "./cli.js";
import { vocabulary } from "./test/vocabulary.js";

const site = fileURLToPath(new URL("./test/site/", import.meta.url));

test("options read targets, widths, rules and repeated parts; composition implies the browser", () => {
  const parsed = options(["a", "b", "--composition", "--widths", "800,x,390", "--max-rules", "10", "--ignore", "x", "--ignore", "y", "--extend", "direction.css", "--chrome", "/c", "--json"]);
  assert.deepEqual(parsed.targets, ["a", "b"]);
  assert.equal(parsed.json, true);
  assert.deepEqual({ browser: parsed.options.browser, widths: parsed.options.widths, maxRules: parsed.options.maxRules, ignore: parsed.options.ignore, extend: parsed.options.extend, chrome: parsed.options.chrome },
    { browser: true, widths: [800, 390], maxRules: 10, ignore: ["x", "y"], extend: ["direction.css"], chrome: "/c" });
  const plain = options([]);
  assert.deepEqual(plain.targets, ["."]);
  assert.deepEqual(plain.options.widths, [1440, 390]);
  assert.equal(plain.options.maxRules, 24);
  assert.equal(plain.options.browser, false);
});

test("format lists findings and sums them by rule", () => {
  const findings = [{ rule: "a/b", file: "x.css", line: 3, message: "m" }, { rule: "a/b", file: "y", line: 0, message: "n" }];
  assert.equal(format(findings, 2), "x.css:3  a/b  m\ny  a/b  n\n2 findings in 2 pages: a/b 2");
  assert.equal(format([], 1), "1 page complies with ELEA");
  assert.equal(format([], 3), "3 pages comply with ELEA");
  assert.equal(format([], 0), "no page or sheet found");
});

test("main prints help, refuses unknown options and exits by its findings", async () => {
  const out: string[] = [];
  const err: string[] = [];
  const io = [(s: string) => out.push(s), (s: string) => err.push(s), () => vocabulary] as const;
  assert.equal(await main(["--help"], ...io), 0);
  assert.match(out.pop()!, /^Usage: elea-check/);
  assert.equal(await main(["--nope"], ...io), 2);
  assert.match(err.pop()!, /Unknown option/);
  assert.equal(await main([`${site}good.html`], ...io), 0);
  assert.equal(out.pop(), "1 page complies with ELEA");
  assert.equal(await main([site, "--json"], ...io), 1);
  const report = JSON.parse(out.pop()!) as { pages: number; findings: { rule: string }[] };
  assert.equal(report.pages, 2);
  assert.ok(report.findings.some((f) => f.rule === "color/literal"));
  assert.equal(await main(["/nowhere/at/all"], ...io), 2);
  assert.match(err.pop()!, /^elea-check: ENOENT/);
});

test("the module runs as the command, and only then", async () => {
  const run = promisify(execFile);
  // The command next to this test, whether the sources run directly or compiled.
  const cli = fileURLToPath(new URL(`./cli${import.meta.url.slice(import.meta.url.lastIndexOf("."))}`, import.meta.url));
  assert.match((await run(process.execPath, ["--import", "tsx", cli, "--help"])).stdout, /^Usage: elea-check/);
  await assert.rejects(run(process.execPath, ["--import", "tsx", cli, "--nope"]), (error: { code: number; stderr: string }) => error.code === 2 && /Unknown option/.test(error.stderr));
  const imported = await run(process.execPath, ["--import", "tsx", "--input-type=module", "-e", `await import(${JSON.stringify(cli)})`]);
  assert.equal(imported.stdout, "");
});
