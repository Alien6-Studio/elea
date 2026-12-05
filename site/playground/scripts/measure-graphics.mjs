import { chromium } from "@playwright/test";
import { exportSVG } from "@alien6-studio/elea-graphics";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 940 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  await page.setContent('<main id="plate"></main>');
  console.log("Chromium", browser.version());
  for (const size of [100, 1000, 10000]) {
    const values = Array.from({ length: size }, (_, x) => ({ x, y: Math.sin(x / 14) }));
    const svg = exportSVG({
      version: 1,
      title: "Line",
      source: "Synthetic",
      kind: "line",
      series: [{ name: "Sine", values }],
    });
    const times = await page.evaluate((markup) => {
      const plate = document.getElementById("plate"),
        durations = [];
      for (let i = 0; i < 24; i++) {
        plate.replaceChildren();
        const start = performance.now();
        plate.innerHTML = markup;
        plate.querySelector("svg").getBBox();
        const elapsed = performance.now() - start;
        if (i >= 4) durations.push(elapsed);
      }
      return durations.sort((a, b) => a - b);
    }, svg);
    console.log("Line", size, "median SVG insertion and layout (ms)", times[10].toFixed(2));
  }
  if (process.argv.includes("--capture")) {
    const root = new URL(
      "/research/graphics-and-visualisation/",
      process.env.ELEA_TEST_URL ?? "http://127.0.0.1:4186",
    );
    const directory = new URL("../../docs/assets/graphics/", import.meta.url);
    await mkdir(directory, { recursive: true });
    const capture = async (locator, name) => {
      await page.evaluate(() => document.fonts.ready);
      await locator.screenshot({ path: fileURLToPath(new URL(name + ".png", directory)) });
    };
    await page.goto(new URL("atlas/", root).href);
    await page.locator(".r7-lead .elea-graphic-drawing > svg").waitFor();
    await capture(page.locator(".r7-lead"), "tide");
    await capture(page.locator(".r7-grid").last(), "constructions");
    await page.goto(new URL("laboratory/", root).href);
    await page.getByRole("checkbox", { name: "Compare expressions" }).check();
    await capture(page.locator(".r7-comparison"), "editions");
  }
} finally {
  await browser.close();
}
