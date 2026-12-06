// A run: the pages and page sheets of each target, checked statically, then in the browser when asked.
import { existsSync, readFileSync } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { checkPage, defaultBrowserOptions, judgeDejaVu, type BrowserOptions, type PageResult } from "./browser.js";
import { Browser, findChrome } from "./chrome.js";
import { serve } from "./serve.js";
import { checkCss, checkHtml, defaultStaticOptions, linkedSheets, type Finding, type StaticOptions } from "./static.js";
import { collectVocabulary, extendVocabulary, type Vocabulary } from "./vocabulary.js";

export interface RunOptions extends StaticOptions, BrowserOptions {
  browser: boolean;
  chrome?: string;
  /** Paths holding any of these strings are left out. */
  ignore: string[];
  /** Sheets whose paths hold any of these strings are a theme built on ELEA: they extend the vocabulary and are not checked. */
  extend: string[];
}

export const defaultRunOptions: RunOptions = { ...defaultStaticOptions, ...defaultBrowserOptions, browser: false, ignore: [], extend: [] };

const SKIP = new Set(["node_modules", ".git", "dist", "coverage"]);

async function walk(dir: string, found: string[] = []): Promise<string[]> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory() && !SKIP.has(entry.name) && !entry.name.startsWith(".")) await walk(path, found);
    else if (entry.isFile() && /\.(?:html?|css)$/i.test(entry.name)) found.push(path);
  }
  return found;
}

/** Whether a file lies in an ELEA package inside the target: its stylesheets are the vocabulary, not a page sheet. */
export function inElea(file: string, root: string) {
  for (let dir = dirname(file); dir.startsWith(root + sep); dir = dirname(dir)) {
    const manifest = join(dir, "package.json");
    if (existsSync(manifest)) {
      try {
        return String((JSON.parse(readFileSync(manifest, "utf8")) as { name?: string }).name ?? "").startsWith("@alien6-studio/");
      } catch {
        return false;
      }
    }
  }
  return false;
}

/** Static findings of a directory or file: every page and every page sheet in it. */
export async function checkFiles(target: string, vocabulary: Vocabulary, options: RunOptions = defaultRunOptions): Promise<{ findings: Finding[]; pages: string[] }> {
  const root = resolve(target);
  const files = (await stat(root)).isDirectory() ? await walk(root) : [root];
  const base = (await stat(root)).isDirectory() ? root : dirname(root);
  const kept = files.filter((file) => !options.ignore.some((part) => file.includes(part)) && !inElea(file, base));
  const themes = kept.filter((file) => file.endsWith(".css") && options.extend.some((part) => file.includes(part)));
  if (themes.length) vocabulary = extendVocabulary(vocabulary, collectVocabulary(await Promise.all(themes.map(async (path) => ({ path, text: await readFile(path, "utf8") })))));
  const findings: Finding[] = [];
  for (const file of kept.filter((file) => !themes.includes(file))) {
    const text = await readFile(file, "utf8");
    const name = relative(process.cwd(), file) || file;
    findings.push(...(file.endsWith(".css") ? checkCss(text, name, vocabulary, options) : checkHtml(text, name, vocabulary, options)));
  }
  return { findings, pages: kept.filter((file) => /\.html?$/i.test(file)).map((file) => relative(base, file).split("\\").join("/")) };
}

/** Static findings of a page on the web and of the same-origin sheets it links. */
export async function checkUrl(url: string, vocabulary: Vocabulary, options: RunOptions = defaultRunOptions): Promise<Finding[]> {
  const html = await (await fetch(url)).text();
  const sheets: { href: string; css: string }[] = [];
  for (const href of linkedSheets(html)) {
    const sheet = new URL(href, url);
    if (sheet.origin !== new URL(url).origin || options.ignore.some((part) => sheet.href.includes(part))) continue;
    sheets.push({ href: sheet.href, css: await fetch(sheet).then((r) => (r.ok ? r.text() : "")) });
  }
  const theme = (href: string) => options.extend.some((part) => href.includes(part));
  const themes = sheets.filter((sheet) => theme(sheet.href));
  if (themes.length) vocabulary = extendVocabulary(vocabulary, collectVocabulary(themes.map((sheet) => ({ path: sheet.href, text: sheet.css }))));
  const findings = checkHtml(html, url, vocabulary, options);
  for (const { href, css } of sheets.filter((sheet) => !theme(sheet.href))) {
    const sheet = new URL(href);
    // ELEA's own sheets are the vocabulary: they come from its packages, not from the page.
    if (css && !/\/(?:node_modules\/)?@?alien6-studio\/|\/packages\/(?:tokens|ui|media|graphics|content-viewer)\//.test(sheet.pathname)) findings.push(...checkCss(css, sheet.href, vocabulary, options));
  }
  return findings;
}

export interface Report {
  findings: Finding[];
  pages: number;
}

/** The pages of one target, checked statically, and the URLs they are served at when the browser checks them. */
async function readTarget(target: string, vocabulary: Vocabulary, options: RunOptions, servers: { close(): Promise<void> }[]) {
  if (/^https?:\/\//.test(target)) {
    // A URL parser drops line breaks, so several unsplit URLs would read as one page.
    if (/\s/.test(target)) throw new Error(`not one URL: ${JSON.stringify(target.slice(0, 80))}`);
    return { findings: await checkUrl(target, vocabulary, options), urls: [target], pages: 1 };
  }
  const result = await checkFiles(target, vocabulary, options);
  if (!options.browser || !result.pages.length) return { findings: result.findings, urls: [], pages: result.pages.length };
  const root = (await stat(target)).isDirectory() ? target : dirname(target);
  const served = await serve(root);
  servers.push(served);
  return { findings: result.findings, urls: result.pages.map((page) => new URL(page, served.url).href), pages: result.pages.length };
}

/** What the rendered pages break, one after the other in one Chrome, and the layouts they share. */
async function checkRendered(urls: readonly string[], options: RunOptions, log: (line: string) => void): Promise<Finding[]> {
  const chrome = findChrome(options.chrome);
  if (!chrome) throw new Error("No Chrome found: pass --chrome <path> or set CHROME_PATH.");
  const browser = await Browser.launch(chrome);
  const results: PageResult[] = [];
  try {
    for (const url of urls) {
      log(`checking ${url}`);
      results.push(await checkPage(browser, url, options));
    }
  } finally {
    await browser.close();
  }
  const findings = results.flatMap((result) => result.findings);
  if (options.composition && results.length > 1) findings.push(...judgeDejaVu(results));
  return findings;
}

/** Checks each target (a directory, a file or a URL), statically and, when asked, in the browser. */
export async function run(targets: readonly string[], vocabulary: Vocabulary, options: RunOptions = defaultRunOptions, log: (line: string) => void = () => {}): Promise<Report> {
  const findings: Finding[] = [];
  const urls: string[] = [];
  const servers: { close(): Promise<void> }[] = [];
  let pages = 0;
  try {
    for (const target of targets) {
      const read = await readTarget(target, vocabulary, options, servers);
      findings.push(...read.findings);
      urls.push(...read.urls);
      pages += read.pages;
    }
    if (options.browser && urls.length) findings.push(...await checkRendered(urls, options, log));
  } finally {
    await Promise.all(servers.map((server) => server.close()));
  }
  // A sheet several pages link is checked with each of them: it is reported once.
  const unique = new Map(findings.map((f) => [`${f.rule} ${f.file} ${f.line} ${f.message}`, f]));
  return { findings: [...unique.values()], pages };
}
