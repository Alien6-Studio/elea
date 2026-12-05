import { defineConfig, devices } from "@playwright/test";

const existingSite = process.env.ELEA_TEST_URL;
const visualTests = "**/visual.spec.ts";
const criticalFlows = [
  "**/banner-code-block.spec.ts", "**/graphics-product.spec.ts",
  "**/breadcrumb.spec.ts", "**/editorial.spec.ts",
  "**/select-position.spec.ts", "**/column-filters.spec.ts",
  "**/loading-guides.spec.ts",
  "**/stepper.spec.ts", "**/date-field.spec.ts", "**/multi-select.spec.ts", "**/number-input.spec.ts",
  "**/dialog-motion.spec.ts", "**/theme-proof.spec.ts", "**/layout-guides.spec.ts", "**/site-search.spec.ts",
  "**/composition.spec.ts", "**/composition-atlas.spec.ts", "**/computational-architecture.spec.ts", "**/spatial-engine.spec.ts", "**/spatial-studio.spec.ts", "**/edition-studio.spec.ts", "**/observatory.spec.ts", "**/motion.spec.ts", "**/visual-hierarchy.spec.ts",
  "**/content-viewer.spec.ts", "**/light-fields.spec.ts", "**/photographic-rendering.spec.ts", "**/graphics-studio.spec.ts", "**/photographic-backends.spec.ts", "**/materials-studio.spec.ts", "**/visual-utilities.spec.ts", "**/visual-media-gallery.spec.ts",
];
const desktop = { width: 1400, height: 1300 };

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: existingSite ?? "http://127.0.0.1:4174",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", testIgnore: visualTests, use: { ...devices["Desktop Chrome"], viewport: desktop } },
    { name: "firefox", testMatch: criticalFlows, use: { ...devices["Desktop Firefox"], viewport: desktop } },
    { name: "webkit", testMatch: criticalFlows, use: { ...devices["Desktop Safari"], viewport: desktop } },
    {
      name: "visual",
      testMatch: visualTests,
      snapshotPathTemplate: "{testDir}/baselines/{arg}{ext}",
      use: { ...devices["Desktop Chrome"], viewport: desktop, deviceScaleFactor: 1, reducedMotion: "reduce", locale: "en-US" },
      expect: { toHaveScreenshot: { animations: "disabled", caret: "hide", scale: "css", threshold: 0.12, maxDiffPixels: 12 } },
    },
  ],
  updateSnapshots: "none",
  webServer: existingSite ? [] : {
    command: "python3 -m http.server 4174 --bind 127.0.0.1 --directory ../.build/elea",
    url: "http://127.0.0.1:4174/",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
