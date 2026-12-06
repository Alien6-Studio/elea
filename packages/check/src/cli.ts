#!/usr/bin/env node
// elea-check [targets...] [--browser] [--composition] [--widths 1440,390] [--chrome <path>] [--max-rules 24] [--ignore <part>] [--extend <part>] [--json]
import { realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { loadVocabulary } from "./index.js";
import { defaultRunOptions, run, type RunOptions } from "./run.js";
import type { Finding } from "./static.js";
import type { Vocabulary } from "./vocabulary.js";

const USAGE = `Usage: elea-check [directory | file | url ...] [options]

Checks that pages compose with ELEA instead of rebuilding it: known ELEA attributes, values and classes, inline
styles that carry only custom properties, page sheets without layout, type or depth declarations and without
literal colours. With --browser, also the rendered page: sideways scroll, broken images, small text, the contrast
of every line of copy, and the margins of copy.

  --browser          check the rendered pages in headless Chrome
  --composition      with --browser, also judge composition (grounds, title scale, photographs, voids, layouts)
  --widths <list>    viewport widths, comma separated (default 1440,390)
  --chrome <path>    the Chrome to run (default: CHROME_PATH or the usual install)
  --max-rules <n>    the most rules a page sheet may hold (default 24)
  --ignore <part>    leave out paths containing <part>; repeatable
  --extend <part>    read sheets whose path contains <part> as a theme built on ELEA: their classes,
                     properties and values join the vocabulary, and they are not checked; repeatable
  --json             print the findings as JSON
  --help             show this help`;

export function options(argv: string[]): { targets: string[]; json: boolean; help: boolean; options: RunOptions } {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      browser: { type: "boolean", default: false },
      composition: { type: "boolean", default: false },
      widths: { type: "string" },
      chrome: { type: "string" },
      "max-rules": { type: "string" },
      ignore: { type: "string", multiple: true, default: [] },
      extend: { type: "string", multiple: true, default: [] },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  const widths = values.widths?.split(",").map(Number).filter((n) => n > 0);
  const maxRules = Number(values["max-rules"]);
  return {
    targets: positionals.length ? positionals : ["."],
    json: values.json,
    help: values.help,
    options: {
      ...defaultRunOptions,
      browser: values.browser || values.composition,
      composition: values.composition,
      ignore: values.ignore,
      extend: values.extend,
      ...(widths?.length ? { widths } : {}),
      ...(values.chrome ? { chrome: values.chrome } : {}),
      ...(maxRules > 0 ? { maxRules } : {}),
    },
  };
}

export function format(findings: readonly Finding[], pages: number) {
  const lines = findings.map((f) => `${f.file}${f.line ? ":" + f.line : ""}  ${f.rule}  ${f.message}`);
  const rules = new Map<string, number>();
  for (const f of findings) rules.set(f.rule, (rules.get(f.rule) ?? 0) + 1);
  return [...lines, summary(findings.length, pages, rules)].join("\n");
}

function summary(found: number, pages: number, rules: Map<string, number>) {
  if (found) return `${found} findings in ${pages} pages: ${[...rules].map(([rule, n]) => rule + " " + n).join(", ")}`;
  if (!pages) return "no page or sheet found";
  return `${pages} ${pages === 1 ? "page complies" : "pages comply"} with ELEA`;
}

export async function main(argv: string[], out = (s: string) => console.log(s), err = (s: string) => console.error(s), vocabulary: () => Vocabulary = loadVocabulary): Promise<number> {
  let parsed;
  try {
    parsed = options(argv);
  } catch (error) {
    err(`${(error as Error).message}\n\n${USAGE}`);
    return 2;
  }
  if (parsed.help) {
    out(USAGE);
    return 0;
  }
  try {
    const report = await run(parsed.targets, vocabulary(), parsed.options, err);
    out(parsed.json ? JSON.stringify(report, null, 2) : format(report.findings, report.pages));
    return report.findings.length ? 1 : 0;
  } catch (error) {
    err(`elea-check: ${(error as Error).message}`);
    return 2;
  }
}

// Run when called as the command, through the bin link npm makes, not when imported.
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) process.exitCode = await main(process.argv.slice(2));
