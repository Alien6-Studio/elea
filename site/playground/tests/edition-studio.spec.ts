import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import sharp from "sharp";
import { editions, type Edition } from "../src/spatial-studio/editions/document.js";

const studio = "/research/studio-editions/studio/";
const lab = "/research/computational-architecture/laboratory/";
async function pick(page: Page, name: string, option: string) {
  await page.getByRole("combobox", { name, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}
async function target(page: Page, category: string, label: string) {
  await pick(page, "Operation", category);
  await pick(page, "Target", label);
}
async function save(page: Page, name: string) {
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name, exact: true }).click();
  return readFile((await (await downloaded).path())!, "utf8");
}
async function consumer(html: string) {
  const requests: string[] = [];
  const server = createServer((req, res) => {
    requests.push(req.url!);
    if (req.url === "/favicon.ico") {
      res.writeHead(204).end();
      return;
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    if (req.url === "/work.html") res.end(html);
    else if (req.url === "/")
      res.end(
        '<!doctype html><meta name="viewport" content="width=device-width"><title>Consumer</title><style>*{box-sizing:border-box}body{margin:0}iframe{display:block;width:100%;height:100vh;border:0}</style><main><iframe title="Work" src="/work.html"></iframe></main>',
      );
    else res.writeHead(404).end();
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    url: "http://127.0.0.1:" + (server.address() as AddressInfo).port,
    requests,
    close: () => server.close(),
  };
}
const view = (p: Page, id: Edition) =>
  p.frameLocator('iframe[title="' + id[0]!.toUpperCase() + id.slice(1) + ' composition"]');
test.use({ reducedMotion: "reduce" });
test("Research and saved laboratory links open the edition editor with its own catalogue", async ({ page }) => {
  await page.goto("/research/");
  await page.getByRole("link", { name: "Creative Studio · Studio editions", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(studio + "$"));
  await expect(view(page, "impressions").locator("h1")).toHaveText("Impressions.");
  await page.getByRole("combobox", { name: "Edition", exact: true }).click();
  await expect(page.getByRole("option")).toHaveText(["Impressions", "Aperture", "Resonance"]);
  await page.getByRole("option", {name: "Aperture", exact: true}).click();
  await expect(page).toHaveURL(new RegExp(studio + "\\?edition=aperture$"));
  await page.goto(lab + "?family=hours&edition=resonance");
  await expect(page).toHaveURL(new RegExp(studio + "\\?edition=resonance$"));
  await expect(view(page, "resonance").locator("h1")).toHaveText("Resonance.");
});

test("Impressions links the actual plates, saves the draft and reproduces all edits in another application", async ({
  page,
  browser,
}) => {
  test.setTimeout(100_000);
  await page.goto("/research/studio-editions/impressions/");
  await page.getByRole("link", { name: "Edit in Creative Studio" }).click();
  const frame = view(page, "impressions");
  await expect(frame.locator("#im-name")).toHaveText("Impressions.");
  await target(page, "Text", "Impressions.");
  await page.getByRole("textbox", { name: "Text", exact: true }).fill("Proof");
  await expect(frame.locator("#im-name i")).toHaveText("sions.");
  await expect(frame.locator("#im-name")).toHaveText("Proofsions.");
  await target(page, "Printing plates", "Checklist cut");
  const original = await frame.locator(".deck-hand").getAttribute("src");
  await page.getByLabel("Ink", { exact: true }).fill("#247c84");
  await page.getByRole("slider", { name: /Line frequency/ }).fill("2.05");
  await page.getByRole("textbox", { name: /Cut contour/ }).fill("M140 195H292V355H140Z");
  await expect.poll(() => frame.locator(".deck-hand").getAttribute("src")).not.toBe(original);
  await expect
    .poll(
      async () =>
        (await frame.locator(".deck-hand").getAttribute("src")) ===
        (await frame.locator(".im-checklist").getAttribute("src")),
    )
    .toBe(true);
  await target(page, "Photographs", "Flight deck photograph");
  const photo = await sharp({ create: { width: 150, height: 100, channels: 3, background: "#e8a040" } })
    .png()
    .toBuffer();
  await page
    .getByLabel("Replace photograph")
    .setInputFiles({ name: "source.png", mimeType: "image/png", buffer: photo });
  await expect(frame.locator("#im-proof img").first()).toHaveAttribute(
    "src",
    "data:image/png;base64," + photo.toString("base64"),
  );
  await target(page, "Layers", "Checklist");
  await page.getByRole("slider", { name: /Opacity/ }).fill("72");
  await pick(page, "Blend mode", "multiply");
  await page.getByRole("textbox", { name: /Clip polygon/ }).fill("0% 0%, 96% 0%, 80% 100%, 0% 100%");
  await expect(frame.locator(".im-checklist")).toHaveCSS("opacity", "0.72");
  await target(page, "Layers", "The checklist, back in her hand. · layers");
  await page.getByRole("button", { name: "Move Deck hand earlier" }).click();
  await expect(frame.locator(".deck-hand")).toHaveCSS("z-index", "0");
  await expect(frame.locator(".deck-base")).toHaveCSS("z-index", "1");
  await pick(page, "Preview width", "Desktop · 1280 px");
  await target(page, "Grid placement", "Free-flight window");
  await page.getByRole("slider", { name: /Starting column/ }).fill("4");
  await expect(frame.locator(".free-print")).toHaveCSS("grid-column-start", "4");
  await target(page, "Regions", "Photograph and proof text");
  await page.getByRole("slider", { name: /First region/ }).fill("65");
  await expect
    .poll(() =>
      frame.locator(".im-proof").evaluate((el) => {
        const [a, b] = getComputedStyle(el).gridTemplateColumns.split(" ").map(parseFloat);
        return Math.round((100 * a!) / (a! + b!));
      }),
    )
    .toBe(65);
  await pick(page, "Relationship", "Stacked");
  await expect
    .poll(async () =>
      frame.locator(".im-proof").evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length),
    )
    .toBe(1);
  await target(page, "Regions", "Reading order");
  await page.getByRole("button", { name: "Move At the controls. earlier", exact: true }).click();
  await expect(frame.locator(".elea-content > :first-child")).toContainText("At the controls.");
  const json = await save(page, "Save edition"),
    html = await save(page, "Export HTML");
  const editedHand = await frame.locator(".deck-hand").getAttribute("src");
  await page.setViewportSize({ width: 375, height: 812 });
  await pick(page, "Preview width", "Fit the studio");
  expect(await page.locator("html").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.setViewportSize({ width: 1400, height: 1000 });
  const saved = JSON.parse(json);
  expect(Object.keys(saved.values).length).toBeGreaterThanOrEqual(10);
  await page.reload();
  await expect(frame.locator("#im-name")).toHaveText("Proofsions.");
  expect(JSON.parse(await save(page, "Save edition"))).toEqual(saved);
  // Import into a new browser profile, starting on a different edition.
  const clean = await browser.newContext({ baseURL: new URL(page.url()).origin, reducedMotion: "reduce" });
  const imported = await clean.newPage();
  const host = await consumer(html);
  try {
    await imported.goto(studio + "?edition=aperture");
    await imported
      .getByLabel("Edition document")
      .setInputFiles({ name: "proof.json", mimeType: "application/json", buffer: Buffer.from(json) });
    await expect(view(imported, "impressions").locator("#im-name")).toHaveText("Proofsions.");
    expect(JSON.parse(await save(imported, "Save edition"))).toEqual(saved);
    const invalid = { ...saved, values: { ...saved.values, "unrecognised.field": "?" } };
    await imported.getByLabel("Edition document").setInputFiles({
      name: "broken.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(invalid)),
    });
    await expect(imported.getByRole("status").first()).toContainText("Invalid edition field");
    expect(JSON.parse(await save(imported, "Save edition"))).toEqual(saved);
    await imported.goto(lab);
    await imported.getByRole("button", { name: "Import / export" }).click();
    await imported
      .getByLabel("Workspace JSON")
      .setInputFiles({ name: "proof.edition.json", mimeType: "application/json", buffer: Buffer.from(json) });
    await expect(view(imported, "impressions").locator("#im-name")).toHaveText("Proofsions.");
    expect(JSON.parse(await save(imported, "Save edition"))).toEqual(saved);
    const external: string[] = [];
    await imported.route(/^https?:/, (route) => {
      if (new URL(route.request().url()).origin === host.url) return route.continue();
      external.push(route.request().url());
      return route.abort();
    });
    await imported.goto(host.url);
    const work = imported.frameLocator('iframe[title="Work"]');
    await expect(work.locator("#im-name")).toHaveText("Proofsions.");
    await expect(work.locator(".im-checklist")).toHaveCSS("mix-blend-mode", "multiply");
    await expect(work.locator(".overprint")).toHaveAttribute("src", /^data:image\/png/);
    await expect
      .poll(async () => (await work.locator(".deck-hand").getAttribute("src")) === editedHand)
      .toBe(true);
    await work.getByRole("button", { name: "Lift the violet ink" }).click();
    await expect(work.locator("#lift")).toHaveAttribute("aria-pressed", "true");
    await imported.setViewportSize({ width: 375, height: 812 });
    expect(await work.locator("html").evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    expect(external).toEqual([]);
    expect(host.requests.every((p) => ["/", "/work.html", "/favicon.ico"].includes(p))).toBe(true);
  } finally {
    await clean.close();
    host.close();
  }
});

for (const edition of editions) {
  test(
    edition + " preserves the complete authored rendering at desktop and mobile widths",
    async ({ page }) => {
      test.setTimeout(75_000);
      await page.goto(studio + "?edition=" + edition);
      const host = await consumer(await save(page, "Export HTML"));
      try {
        for (const width of [1152, 390]) {
          await page.setViewportSize({ width, height: 820 });
          const captures: Buffer[] = [];
          for (const url of ["/research/studio-editions/" + edition + "/", host.url + "/work.html"]) {
            await page.goto(url);
            await page.locator("main.edition").evaluate(async (el) => {
              // Compare the work at the same pixel origin, independent of the site's masthead.
              for (const sibling of [...el.parentElement!.children])
                if (sibling !== el && sibling instanceof HTMLElement) sibling.hidden = true;
              await document.fonts.ready;
              await Promise.all([...el.querySelectorAll("img")].map((img) => img.decode()));
            });
            captures.push(
              await page.locator("main.edition").screenshot({ animations: "disabled", timeout: 20000 }),
            );
          }
          const [first, second] = await Promise.all(
            captures.map((buffer) => sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true })),
          );
          expect(second!.info).toEqual(first!.info);
          let different = 0;
          for (let i = 0; i < first!.data.length; i += 3)
            if ([0, 1, 2].some((c) => Math.abs(first!.data[i + c]! - second!.data[i + c]!) > 8)) different++;
          expect(different / (first!.info.width * first!.info.height)).toBeLessThan(0.001);
        }
      } finally {
        host.close();
      }
    },
  );
}
for (const edition of ["aperture", "resonance"] as const) {
  test(
    edition + " restores its instrument and reproduces the interactive artwork independently",
    async ({ page }) => {
      await page.goto(studio + "?edition=" + edition);
      const frame = view(page, edition);
      await pick(page, "Operation", "Instrument");
      const isLight = edition === "aperture";
      const slider = page.getByRole("slider", { name: isLight ? /Initial angle/ : /Initial phase/ });
      await slider.fill(isLight ? "24" : "170");
      if (isLight) {
        await page.getByRole("slider", { name: "Receiver depth" }).fill("3.2");
        await expect(frame.locator("#exposure-image")).toHaveAttribute("src", /^data:image\/svg/);
      } else {
        await pick(page, "Winding ratio", "3 : 5");
        await page.getByRole("slider", { name: /Filaments/ }).fill("37");
        await page.getByRole("slider", { name: /Cycle speed/ }).fill("43");
        await expect(frame.locator("canvas")).toBeVisible();
      }
      const selector = isLight ? 'output[for="incidence"]' : 'output[for="phase-angle"]';
      await expect(frame.locator(selector)).toHaveText(isLight ? "+24°" : "170°");
      const json = await save(page, "Save edition"),
        host = await consumer(await save(page, "Export HTML"));
      try {
        await page.reload();
        await expect(frame.locator(selector)).toHaveText(isLight ? "+24°" : "170°");
        expect(await save(page, "Save edition")).toEqual(json);
        await page.goto(host.url);
        const work = page.frameLocator('iframe[title="Work"]');
        await expect(work.locator(selector)).toHaveText(isLight ? "+24°" : "170°");
        await work.locator(isLight ? "#incidence" : "#phase-angle").fill(isLight ? "-12" : "240");
        await expect(work.locator(selector)).toHaveText(isLight ? "-12°" : "240°");
        if (isLight) await expect(work.locator("#exposure-image")).toHaveAttribute("src", /^data:image\/svg/);
        else {
          await work.locator("#play").click();
          await expect(work.locator("#play")).toHaveAttribute("aria-pressed", "true");
        }
      } finally {
        host.close();
      }
    },
  );
}
