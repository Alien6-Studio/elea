import assert from "node:assert/strict";
import { test } from "node:test";
import { checkPage, COMPOSITION, judge, judgeComposition, judgeDejaVu } from "./browser.js";
import type { Browser } from "./chrome.js";
import type { Measures } from "./probe.js";
import { encodePng } from "./test/png.js";

const quiet: Measures = { width: 1440, height: 2000, hscroll: false, broken: [], small: [], spacing: { edge: [], picture: [], beside: [], band: [], block: [] }, texts: [] };

test("a clean capture has no finding", () => {
  assert.deepEqual(judge("p", quiet), []);
});

test("each measure becomes its rule, at its width", () => {
  const measures: Measures = {
    ...quiet, width: 390, hscroll: true, broken: ["a.png"], small: [{ label: "p «x»", size: 9 }],
    spacing: { edge: ["p 0px"], picture: ["p 4px"], beside: ["p 2px"], band: ["section 10/10px"], block: Array.from({ length: 8 }, (_, i) => `div ${i}px`) },
  };
  const findings = judge("p", measures);
  assert.deepEqual(findings.map((f) => f.rule), ["page/scroll", "page/image", "text/small", "space/edge", "space/picture", "space/beside", "space/block", "space/band"]);
  assert.ok(findings.every((f) => f.message.startsWith("390px: ")));
  assert.match(findings[6]!.message, /16px\).*; \+2$/);
  assert.match(judge("p", { ...quiet, spacing: { ...quiet.spacing, block: ["d"] } })[0]!.message, /20px/);
});

const composed = { title: 80, body: 16, grounds: 4, photoArea: 0.4, scales: [1, 0.5, 0.2], sheet: 3, voids: [{ section: "a", area: 0.1 }], signatures: ["12", "6|6", "4|8", "", "12", "12"], layered: 2, flat: [] };

test("a composed page passes the composition rules", () => {
  assert.deepEqual(judgeComposition("p", { ...quiet, composition: composed }, { ...quiet, width: 390, composition: { ...composed, title: 40 } }), []);
  assert.deepEqual(judgeComposition("p", quiet), []);
});

test("a template breaks every composition rule", () => {
  const flat = { title: 20, body: 0, grounds: 1, photoArea: 0.05, scales: [0.3], sheet: 1, voids: [{ section: "hero", area: 0.5 }], signatures: ["6|6", "6|6"], layered: 0, flat: ["section"] };
  const findings = judgeComposition("p", { ...quiet, composition: flat }, { ...quiet, width: 390, composition: { ...flat, title: 20 } });
  assert.deepEqual(findings.map((f) => f.rule), ["composition/grounds", "composition/title", "composition/title", "composition/photo", "composition/void", "composition/scales", "composition/sheet", "composition/layered", "composition/flat", "composition/neighbours"]);
  assert.equal(COMPOSITION.titleRatio, 3);
});

test("a page that mostly reuses the layouts of the others is déjà vu", () => {
  const pages = [
    { url: "a", findings: [], signatures: ["6|6", "4|8", "12"] },
    { url: "b", findings: [], signatures: ["6|6", "4|8", "3|9"] },
    { url: "c", findings: [], signatures: ["12", ""] },
  ];
  assert.deepEqual(judgeDejaVu(pages).map((f) => f.file), ["a", "b"]);
  assert.match(judgeDejaVu(pages)[0]!.message, /^2 of 2 bands/);
});

test("one width judges the composition alone, and reads contrast only for copy it measured on the capture", async () => {
  const ink: [number, number, number, number] = [120, 120, 120, 1];
  const measures: Measures = { ...quiet, height: 900, texts: [{ id: 0, label: "p «grey»", ink, large: false }], composition: composed };
  // The copy it measured, copy it did not, and copy outside the capture
  const boxes = [{ id: 0, x: 0, y: 0, w: 2, h: 2, ink }, { id: 3, x: 0, y: 0, w: 2, h: 2, ink }, { id: 0, x: 50, y: 50, w: 2, h: 2, ink }];
  const white = encodePng(4, 4, new Uint8Array(64).fill(255));
  let width = 0;
  const browser = {
    open: async (_url: string, at: number) => { width = at; },
    screenshot: async () => white,
    evaluate: async (expression: string) => (expression === "innerHeight" ? 900 : /\(\{"composition":true\}\); \}\)\(\)$/.test(expression) ? { ...measures, width } : /\)\(\); \}\)\(\)$/.test(expression) ? boxes : undefined),
  } as unknown as Browser;
  const result = await checkPage(browser, "p", { widths: [1440], height: 900, composition: true, settle: 0 });
  assert.deepEqual(result.findings.map((f) => f.message), ["1440px: copy under 4.5:1 (3:1 large): p «grey» 4.42:1"]);
  assert.deepEqual(result.signatures, composed.signatures);
  // Both widths: the narrow one is judged for its title
  const both = await checkPage(browser, "p", { widths: [390, 1440], height: 900, composition: true, settle: 0 });
  assert.deepEqual(both.findings.map((f) => f.rule), ["text/contrast", "text/contrast"]);
});
