import { expect, test } from "@playwright/test";
import { componentGuides } from "../src/data/componentGuides.js";

for (const { slug, name } of componentGuides) {
  test(`${name} renders and exposes its public examples`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.setViewportSize({ width: 320, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (source: string) => {
          document.documentElement.dataset.copiedExample = source;
        } },
      });
    });

    await page.goto(`/playground/#/ui/${slug}`);
    const guide = page.locator(".catalog-guide");
    const examples = guide.locator(".demo");
    await expect(examples.first()).toBeVisible();
    const count = await examples.count();
    info.annotations.push({ type: "examples", description: String(count) });

    for (const example of await examples.all()) {
      const source = example.locator(".catalog-source");
      const preview = example.locator(".demo__stage");
      const label = await example.locator(".demo__title").textContent();
      await expect(preview.locator('[class*="elea-"], [data-elea-type]').first(), label ?? name).toBeAttached();
      await source.locator("summary").press("Enter");
      const blocks = source.locator("pre");
      const primary = blocks.first();
      await expect(primary).toBeVisible();
      const code = await primary.locator("code").innerText();
      expect(code, `${label}: use a public ELEA import`).toMatch(/from\s+["']@alien6-studio\/elea-/);
      const files = await blocks.evaluateAll(nodes => nodes.slice(1).map(node => node.getAttribute("aria-label")));
      for (const [, dependency] of code.matchAll(/\b(?:from\s+|import\s*)["'](\.[^"']+)["']/g)) {
        const file = dependency!.replace(/^\.\//, "");
        expect(files.some(name => name === file || name === `${file}.tsx`), `${label}: provide ${dependency}`).toBe(true);
      }

      await source.getByRole("button", { name: "Copy code", exact: true }).press("Enter");
      await expect(page.locator("html")).toHaveAttribute("data-copied-example", code);
    }

    await expect(guide.locator(".catalog-loading-guide > summary")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    expect(errors).toEqual([]);
  });
}
