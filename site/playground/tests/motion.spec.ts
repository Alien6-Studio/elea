import { expect, test } from "@playwright/test";

const study = "/research/motion-and-time/";
const readout = (name: string) => `[data-readout="${name}"]`;

test("the atlas names its five plates and describes every drawing", async ({ page }) => {
  await page.goto(study + "atlas/");
  await expect(page).toHaveTitle("Motion and time, atlas · Elea");
  const studies = page.getByRole("navigation", { name: "Research", exact: true });
  await expect(studies.getByRole("link", { name: "Motion and time" })).toHaveAttribute("aria-current", "true");
  const guide = page.getByRole("navigation", { name: "Motion and time", exact: true });
  await expect(guide.getByRole("link")).toHaveText(["Study", "Atlas", "Laboratory"]);
  await expect(page.locator(".geo-plate")).toHaveCount(5);
  for (const title of ["A movement is a position over time", "Speed and acceleration", "Springs: damping decides",
    "Changing the destination in flight", "Equal intervals of time, unequal steps"]) {
    await expect(page.getByRole("heading", { level: 3, name: title })).toBeVisible();
  }
  const drawings = page.locator(".geo-plate svg[role=img]");
  await expect(drawings).toHaveCount(5);
  for (const drawing of await drawings.all()) {
    expect(await drawing.locator("title").textContent()).not.toBe("");
    expect(await drawing.locator("desc").textContent()).not.toBe("");
  }
  // A spring keeps its velocity when the destination changes; a curve does not.
  const table = page.locator(".geo-plate").nth(3).getByRole("table");
  await expect(table.getByRole("row", { name: /^Spring/ })).toContainText("0.00 distances per second");
  await expect(table.getByRole("row", { name: /^Curve/ })).not.toContainText("0.00 distances");
});

test("the laboratory is operated from the keyboard and shows what an interruption does", async ({ page }) => {
  await page.goto(study + "laboratory/");
  await expect(page).toHaveTitle("Motion and time, laboratory · Elea");
  const lab = page.locator(".mot-lab");
  await expect(lab.locator(readout("spring-overshoot"))).toHaveText("9.5 %");
  await expect(lab.locator(readout("curve-jump"))).toHaveText("no move yet");

  const damping = lab.getByRole("slider", { name: "Damping ratio" });
  await damping.focus();
  await page.keyboard.press("ArrowRight");
  await expect(lab.locator(readout("spring-overshoot"))).not.toHaveText("9.5 %");

  // Move, set the clock to 0.2 s, move again before arrival.
  const time = lab.getByRole("slider", { name: "Time" });
  await lab.getByRole("button", { name: "Send to the other end" }).click();
  await time.fill("0.2");
  await lab.getByRole("button", { name: "Send to the other end" }).click();
  await expect(lab.locator(readout("spring-jump"))).toHaveText("0.00");
  await expect(lab.locator(readout("curve-jump"))).not.toHaveText("0.00");
  await lab.getByRole("button", { name: "Reset" }).click();
  await expect(lab.locator(readout("curve-jump"))).toHaveText("no move yet");
});

test("under reduced motion nothing runs by itself", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(study + "laboratory/");
  await expect(page.getByText("Reduced motion is on")).toBeVisible();
  const time = page.locator(".mot-lab").getByRole("slider", { name: "Time" });
  await page.getByRole("button", { name: "Send to the other end" }).click();
  await page.waitForTimeout(400);
  await expect(time).toHaveValue("0");
});

test("the atlas fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(study + "atlas/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});
