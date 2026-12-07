import { readFileSync } from "node:fs";
import type { Vocabulary } from "./vocabulary.js";

export { checkPage, COMPOSITION, defaultBrowserOptions, judge, judgeComposition, judgeDejaVu, type BrowserOptions, type PageResult } from "./browser.js";
export { Browser, findChrome } from "./chrome.js";
export { groundUnder, luminance, over, ratio, worstContrast, type Box, type Rgb } from "./contrast.js";
export { decodePng, type Bitmap } from "./png.js";
export type { Measures, ProbeOptions, TextSample } from "./probe.js";
export { checkFiles, checkUrl, defaultRunOptions, inElea, run, type Report, type RunOptions } from "./run.js";
export { serve, type Served } from "./serve.js";
export { checkCss, checkHtml, defaultStaticOptions, linkedSheets, type Finding, type StaticOptions } from "./static.js";
export { collectVocabulary, extendVocabulary, knowsClass, knowsProperty, knowsValue, type Source, type Vocabulary } from "./vocabulary.js";

/** The vocabulary of the ELEA version this checker was built with, or one written to another file. */
export function loadVocabulary(file: URL | string = new URL("./vocabulary.json", import.meta.url)): Vocabulary {
  return JSON.parse(readFileSync(file, "utf8")) as Vocabulary;
}
