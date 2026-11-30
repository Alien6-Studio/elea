import { expect, test } from "@playwright/test";

const study = "/research/motion-and-time/";
const readout = (name: string) => `[data-readout="${name}"]`;
const initialOrder = ["Field Notes", "Coastal Atlas", "The Night Shift"];
const reversedOrder = [...initialOrder].reverse();

test("the study links the design rules and browser checks to the laboratory", async ({ page }) => {
  await page.goto(study);
  await expect(page.getByRole("heading", { name: "Rules for a design system" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Browser checks" })).toBeVisible();
  await page.getByRole("link", { name: "laboratory", exact: true }).last().click();
  await expect(page.getByRole("heading", { name: "Compare the same action" })).toBeVisible();
});

for (const presentation of ["Instant", "Transition"]) {
  test(`the ${presentation.toLowerCase()} presentation preserves focus, list order and save state`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(study + "laboratory/");
    const examples = page.getByRole("region", { name: "Compare the same action" });
    await examples.getByRole("radio", { name: presentation, exact: true }).check();

    const opener = examples.getByRole("button", { name: "Open publication details" });
    await opener.press("Enter");
    const detail = page.getByRole("dialog", { name: "Publication details" });
    await expect(detail.getByRole("button", { name: "Close details" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(detail).toBeHidden();
    await expect(opener).toBeFocused();

    const rows = examples.getByRole("list", { name: "Publication order" }).getByRole("listitem");
    await expect(rows).toHaveText(initialOrder);
    const reverse = examples.getByRole("button", { name: "Reverse order" });
    await reverse.press("Enter");
    await expect(rows).toHaveText(reversedOrder);
    await reverse.press("Enter");
    await expect(rows).toHaveText(initialOrder);
    await expect(reverse).toBeFocused();

    const status = examples.getByRole("status");
    await expect(status).toHaveText("Draft");
    await examples.getByRole("button", { name: "Start save" }).press("Enter");
    await expect(status).toHaveText("Saving…");
    const spinner = status.locator(".elea-save-status__spinner");
    await expect(spinner).toHaveCSS("animation-name", presentation === "Instant" ? "none" : "elea-save-status-turn");
    const complete = examples.getByRole("button", { name: "Report success" });
    await expect(complete).toBeFocused();
    await complete.press("Enter");
    await expect(status).toHaveText("Publication saved");
    await expect(examples.getByRole("button", { name: "Start save" })).toBeFocused();
  });
}

test("a second reorder starts at the visible row position", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(study + "laboratory/");
  await page.getByRole("radio", { name: "Transition", exact: true }).check();
  await page.getByRole("button", { name: "Record example motion" }).click();
  const list = page.getByRole("list", { name: "Publication order" });
  const reverse = page.getByRole("button", { name: "Reverse order" });
  const button = await reverse.elementHandle();
  const positions = await list.evaluate(async (element, control) => {
    if (!(control instanceof HTMLButtonElement)) throw new Error("Expected the reorder button");
    const reorderButton = control;
    const row = element.firstElementChild!;

    function reverseAt(time: number) {
      return new Promise<number>((resolve, reject) => {
        // Sample within the browser so transport delays cannot consume the transition.
        const observer = new MutationObserver(() => {
          observer.disconnect();
          const [animation] = row.getAnimations();
          if (!animation) {
            reject(new Error("Expected an active reorder animation"));
            return;
          }
          animation.pause();
          animation.currentTime = time;
          animation.ready.then(() => resolve(row.getBoundingClientRect().top), reject);
        });
        observer.observe(element, { childList: true });
        reorderButton.click();
      });
    }

    const initial = row.getBoundingClientRect().top;
    const interrupted = await reverseAt(80);
    const restarted = await reverseAt(0);
    return { initial, interrupted, restarted };
  }, button);
  expect(Math.abs(positions.interrupted - positions.initial)).toBeGreaterThan(1);
  expect(Math.abs(positions.restarted - positions.interrupted)).toBeLessThan(0.5);
  await expect(list.getByRole("listitem")).toHaveText(initialOrder);
  const interrupted = page.locator('[data-motion-source="web-animation"][data-motion-phase="interrupted"]');
  await expect(interrupted.getByRole("cell").nth(4)).toHaveText("80");
});

test("Observe Motion keeps model, WAAPI and CSS records separate and clears on revocation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(study + "laboratory/");
  const toggle = page.getByRole("button", { name: "Record example motion" });
  const table = page.getByRole("table", { name: "Motion observations" });
  const reverse = page.getByRole("button", { name: "Reverse order" });
  await reverse.press("Enter");
  await expect(table).toHaveCount(0);
  await toggle.press("Enter");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(table.getByRole("row")).toHaveCount(1);

  await page.getByRole("radio", { name: "Transition", exact: true }).check();
  await reverse.press("Enter");
  await expect(table.locator('[data-motion-source="web-animation"][data-motion-phase="completed"]'))
    .toContainText("transform");
  const intent = table.locator('[data-motion-source="model"][data-motion-phase="intent"]');
  await expect(intent.getByRole("cell").nth(3)).toHaveText("200");
  await expect(intent.getByRole("cell").nth(4)).toHaveText("—");

  await page.getByRole("button", { name: "Start save" }).press("Enter");
  await page.getByRole("button", { name: "Report success" }).press("Enter");
  const finished = table.locator('[data-motion-source="css-animation"][data-motion-phase="completed"]');
  await expect(finished).toContainText("elea-save-status-settle");
  const times = await table.locator("tbody tr").evaluateAll(rows => rows.map(row => Number(row.lastElementChild?.textContent)));
  expect(times).toEqual([...times].sort((a, b) => a - b));

  await toggle.press("Enter");
  await expect(table).toHaveCount(0);
  await toggle.press("Enter");
  await expect(table.getByRole("row")).toHaveCount(1);
});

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

test("changing the motion preference stops playback and makes the comparisons instant", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(study + "laboratory/");
  const app = page.getByRole("region", { name: "Compare the same action" });
  await app.getByRole("radio", { name: "Transition", exact: true }).check();
  await page.getByRole("button", { name: "Send to the other end" }).click();
  const clock = page.getByRole("slider", { name: "Time", exact: true });
  await expect(clock).not.toHaveValue("0");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(app.getByText("Both presentations update instantly.", { exact: false })).toBeVisible();
  await expect(page.getByText("Reduced motion is on")).toBeVisible();
  await expect(page.getByRole("switch", { name: "Run the clock" })).not.toBeChecked();
  await app.getByRole("button", { name: "Reverse order" }).press("Enter");
  const list = app.getByRole("list", { name: "Publication order" });
  await expect(list.getByRole("listitem")).toHaveText(reversedOrder);
  expect(await list.evaluate(element => element.getAnimations({ subtree: true }).length)).toBe(0);
  await app.getByRole("button", { name: "Start save" }).press("Enter");
  await expect(app.getByRole("status")).toHaveText("Saving…");
  await expect(app.locator(".elea-save-status__spinner")).toHaveCSS("animation-name", "none");
});

test("the atlas fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(study + "atlas/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});
