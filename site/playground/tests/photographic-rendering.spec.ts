import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { treatments } from "@alien6-studio/elea-media/photographic/collection";

const pixels = (page: Page) =>
  page.locator(".pr-pair canvas").evaluate(async (el) => {
    const canvas = el as HTMLCanvasElement;
    const bytes = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, "0")).join("");
  });

const root = "/research/photographic-rendering/";
test("the public study and script-free atlas lead to the matching prints and image licences", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  await page.goto(root);
  await page.getByRole("link", { name: "Photographic Atlas", exact: true }).first().click();
  await expect(page.locator(".pr-strip")).toHaveCount(1 + treatments.length);
  await expect(page.locator(".pr-strip img")).toHaveCount(5 * (1 + treatments.length));
  await expect(page.locator(".pr-strip a[href^='https:']")).toHaveCount(5);
  await expect(page.locator(".pr-details pre")).toHaveCount(treatments.length);
  await expect(page.locator(".pr-strip .pr-plot")).toHaveCount(5 * treatments.length);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.locator("#blue-watch a[aria-label='Blue watch on Night scene']").click();
  await expect(page).toHaveURL(/subject=night&treatment=blue-watch/);
  await page.close();
});

test("the laboratory waits for decoded pixels before enabling the preview and export", async ({ page, request }) => {
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = async function () {
      if (this.matches(".pr-pair img")) {
        this.setAttribute("data-decoding", "");
        await new Promise<void>((resolve) => this.addEventListener("resume-decode", () => resolve(), { once: true }));
      }
      return decode.call(this);
    };
  });
  await page.goto(root + "laboratory/?subject=nature&treatment=silver-gelatin");
  const image = page.locator(".pr-pair img");
  await expect(image).toHaveAttribute("data-decoding", "");
  const exportButton = page.getByRole("button", { name: "Export full-size PNG" });
  await expect(exportButton).toBeDisabled();
  await expect(page.locator(".pr-pair canvas")).toBeHidden();
  await image.dispatchEvent("resume-decode");
  await expect(exportButton).toBeEnabled();
  const measures = await (await request.get("/assets/photo-proofs/measurements.json")).json();
  await expect.poll(() => pixels(page)).toBe(measures["silver-gelatin"].proofs.nature.digest);
});

test("a local photo changes on screen, can be bypassed and exports exactly the reference pixels", async ({ page }) => {
  await page.goto(root + "laboratory/?subject=portrait&treatment=prussian-wash");
  const source = await readFile(new URL("../../docs/assets/photographs/portrait.png", import.meta.url));
  const reference = treatments.find((t) => t.id === "prussian-wash")!.recipe;
  // Golden RGBA digests of the bundled 512 × 512 reference, independently decoded with libvips.
  const expected = "040a0871f78c3ccd124b6dbdafeb0becfddbbbd02023c625e8da5d921590e8cf";
  await expect.poll(() => pixels(page)).toBe(expected);
  const external: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET" || (/^https?:/.test(r.url()) && new URL(r.url()).origin !== new URL(page.url()).origin))
      external.push(r.url());
  });
  await page
    .locator("input[accept^='image/png']")
    .setInputFiles({ name: "private.png", mimeType: "image/png", buffer: source });
  await expect(page.locator(".pr-pair img")).toHaveAttribute("src", /^blob:/);
  await expect.poll(() => pixels(page)).toBe(expected);
  await page.getByLabel("Apply treatment").uncheck();
  await expect.poll(() => pixels(page)).toBe("0df3c62c654dd5432e753a8d273e73ad3fb7d5826848b395afaead620b89bdd0");
  await page.getByLabel("Apply treatment").check();
  await page.getByRole("slider", { name: /Intensity/ }).press("ArrowLeft");
  const adjusted = "7d1f677f449c99193db89db39a9f0493cef2930ebb65287af111b884242722de";
  await expect.poll(() => pixels(page)).toBe(adjusted);
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export full-size PNG" }).click();
  const png = await readFile((await (await pending).path())!);
  expect(
    await page.evaluate(async (encoded) => {
      const img = new Image();
      img.src = "data:image/png;base64," + encoded;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      const digest = await crypto.subtle.digest("SHA-256", ctx.getImageData(0, 0, canvas.width, canvas.height).data);
      return Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, "0")).join("");
    }, png.toString("base64")),
  ).toBe(adjusted);
  const json = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save recipe" }).click();
  expect(JSON.parse(await readFile((await (await json).path())!, "utf8"))).toEqual({ ...reference, intensity: 0.99 });
  const picker = page.locator("input[accept^='.json']");
  await picker.setInputFiles({
    name: "grade.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ ...reference, intensity: 0.99 })),
  });
  await expect(page.getByRole("combobox", { name: "Treatment", exact: true })).toContainText("Imported recipe");
  await expect.poll(() => pixels(page)).toBe(adjusted);
  await picker.setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from('{"version":2}') });
  await expect(page.getByRole("alert")).toContainText("valid version 1");
  await expect.poll(() => pixels(page)).toBe(adjusted);
  expect(external).toEqual([]);
});

for (const subject of ["architecture", "nature", "portrait", "product", "night"]) {
  test("all laboratory renders reproduce the atlas for " + subject, async ({ page, request }) => {
    test.setTimeout(90_000);
    const measures = await (await request.get("/assets/photo-proofs/measurements.json")).json();
    await page.goto(root + "laboratory/?subject=" + subject + "&treatment=" + treatments[0]!.id);
    for (const [index, t] of treatments.entries()) {
      if (index) {
        await page.getByRole("combobox", { name: "Treatment", exact: true }).click();
        await page.getByRole("option", { name: t.title, exact: true }).click();
      }
      await expect
        .poll(() => pixels(page), { message: t.title + " / " + subject })
        .toBe(measures[t.id].proofs[subject].digest);
    }
  });
}
