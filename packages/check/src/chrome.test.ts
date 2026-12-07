import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { Browser, findChrome } from "./chrome.js";
import { checkPage } from "./browser.js";
import { serve } from "./serve.js";

test("finds the given Chrome, CHROME_PATH, or none where nothing is installed", () => {
  assert.equal(findChrome("/my/chrome"), "/my/chrome");
  assert.equal(findChrome(undefined, { CHROME_PATH: "/env/chrome" }), "/env/chrome");
  assert.equal(findChrome(undefined, { PATH: "/nowhere" }, "linux"), undefined);
  assert.equal(findChrome(undefined, {}, "linux"), undefined);
  assert.equal(findChrome(undefined, { PROGRAMFILES: "/nowhere" }, "win32"), undefined);
  assert.equal(typeof (findChrome(undefined, {}, "darwin") ?? ""), "string");
});

test("a missing browser does not start", async () => {
  await assert.rejects(Browser.launch("/nowhere/chrome"), /Chrome did not start/);
});

const chrome = findChrome();

test("the rendered fixtures: the bad page breaks each rule, the good page none", { skip: !chrome && "no Chrome on this machine", timeout: 60_000 }, async () => {
  const site = await serve(fileURLToPath(new URL("./test/site/", import.meta.url)));
  const browser = await Browser.launch(chrome!);
  try {
    const options = { widths: [800], height: 900, composition: true, settle: 100 };
    const bad = await checkPage(browser, `${site.url}bad.html`, options);
    const rules = bad.findings.map((f) => f.rule);
    for (const rule of ["page/scroll", "page/image", "text/small", "space/edge", "text/contrast", "composition/photo"]) assert.ok(rules.includes(rule), rule);
    const contrast = bad.findings.find((f) => f.rule === "text/contrast")!.message;
    assert.match(contrast, /Pale grey copy/);
    assert.match(contrast, /Dark on dark/);
    assert.doesNotMatch(contrast, /Large grey title/);
    const good = await checkPage(browser, `${site.url}good.html`, { ...options, composition: false });
    assert.deepEqual(good.findings, []);
    assert.equal(await browser.evaluate<number>("1 + 1"), 2);
    await assert.rejects(browser.evaluate("throw new Error('in page')"), /in page/);
    await assert.rejects(browser.evaluate("Promise.reject()"), /Uncaught/);
    await assert.rejects(browser.send("Nothing.here"), /^Error: Nothing\.here: /);
  } finally {
    await browser.close();
    await site.close();
  }
});
