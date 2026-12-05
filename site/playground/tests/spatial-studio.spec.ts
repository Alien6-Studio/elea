import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { compileSpatial, parseSpatialModel } from "@alien6-studio/elea-ui/spatial";
import {
  edition,
  families,
  makeWorkspace,
  studyCases,
  makeStudyWorkspace,
  emptyWorkspace,
  readWorkspace,
  laboratoryLink,
} from "../src/spatial-studio/document.js";

const laboratory = edition + "laboratory/";
const editor = (page: Page) => page.getByRole("complementary", { name: "Composition editor" });
const layer = (page: Page, name: string) =>
  page.getByRole("group", { name: "Drawing layers" }).getByRole("button", { name, exact: true });
const edit = (page: Page, name: string) =>
  editor(page).getByRole("tablist", { name: "Edit composition" }).getByRole("tab", { name, exact: true }).click();
async function pick(page: Page, field: string, option: string) {
  await page.getByRole("combobox", { name: field, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}
async function save(page: Page, name: string) {
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name, exact: true }).click();
  const file = await downloaded;
  return readFile((await file.path())!, "utf8");
}

test("all drawing and research sheets round-trip and reproduce their transitions", () => {
  for (const w of [
    ...families.map((f) => makeWorkspace(f)),
    ...studyCases.map((p) => makeStudyWorkspace(p)),
    emptyWorkspace(),
  ]) {
    expect(readWorkspace(JSON.parse(JSON.stringify(w)))).toEqual(w);
    const c = compileSpatial(w.model);
    for (const t of c.transitions) expect(c.solve(t.at).selected?.id).toBe(t.alternative);
    expect(() => readWorkspace({ ...w, activeRegion: "missing" })).toThrow();
  }
});

test("edit the blank sheet, compare admissible layouts and reproduce its selected configuration", async ({
  page,
}) => {
  await page.goto(laboratory);
  const picker = page.getByRole("combobox", { name: "Composition", exact: true });
  await picker.focus();
  await picker.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  await picker.press("End");
  await picker.press("Enter");
  await expect(picker).toHaveText("Blank sheet");
  await expect(picker).toBeFocused();
  await expect(page.locator(".ss-studio select")).toHaveCount(0);
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Press heading");
  await page.getByRole("textbox", { name: "Content", exact: true }).fill("Reading the estuary");
  await pick(page, "Active region", "Body");
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Legend");
  await page.getByLabel("Preferred width").fill("204");
  await page.getByRole("button", { name: "pair", exact: true }).click();
  await page.getByLabel("Spans in order").fill("1 2");
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByLabel("Spans in order").fill("1 1");
  await expect(page.getByLabel("Spans in order")).toBeFocused();
  await expect(page.getByRole("button", { name: "pair", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".ss-solutions").getByRole("status")).toContainText("pair");
  await page.getByRole("slider", { name: "Sheet width" }).fill("360");
  await layer(page, "Deviations").click();
  await expect(page.getByTestId("box-comparison")).toContainText("Model");
  await page.getByRole("button", { name: "Import / export" }).click();
  const workspace = JSON.parse(await save(page, "Save workspace"));
  expect(workspace.activeRegion).toBe("region-2");
  const spec = JSON.parse(await save(page, "Export specification"));
  expect(parseSpatialModel(spec)).toEqual(workspace.model);
  expect(spec.id).toBe("my-composition");
  expect(spec.alternatives.map((t: { id: string }) => t.id)).toEqual(["pair", "stack"]);
  const css = await save(page, "Export layout CSS");
  expect(css).toBe(compileSpatial(spec).css);
  expect(compileSpatial(spec).solve(360).selected?.id).toBe("pair");
  await pick(page, "Composition", "Counterforms");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Open workspace" }).click();
  await (
    await chooser
  ).setFiles({
    name: "sheet.studio.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(workspace)),
  });
  await expect(page.getByText("Workspace restored.")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Composition", exact: true })).toHaveText("Blank sheet");
  expect(JSON.parse(await save(page, "Save workspace"))).toEqual(workspace);
  await page
    .locator("input[type=file]")
    .setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from('{"version":22}') });
  await expect(page.getByText("Unsupported workspace settings.")).toBeVisible();
  expect(JSON.parse(await save(page, "Save workspace"))).toEqual(workspace);
});

test("one template choice drives the sheet, the editor and the fallback at narrower widths", async ({ page }) => {
  await page.goto(laboratoryLink("folio", "concise", 635));
  await edit(page, "Layouts");
  const choices = page.getByRole("group", { name: "Choose a template" });
  const choose = (name: string) => choices.getByRole("button", { name, exact: true });
  const heading = editor(page).getByRole("heading", { name: /Edit template/ });
  const spans = editor(page).getByLabel("Spans in order");
  const feedback = page.locator(".ss-solutions").getByRole("status");
  const grid = page.locator(".ss-stage [data-elea-spatial-grid]");
  const tracks = () => grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  const width = page.getByRole("slider", { name: "Sheet width" });
  await expect(editor(page).getByRole("combobox", { name: "Template", exact: true })).toHaveCount(0);
  await expect(heading).toContainText("fold");
  await expect.poll(tracks).toBe(6);
  await choose("stack").press("Enter");
  await expect(choose("stack")).toHaveAttribute("aria-pressed", "true");
  await expect(heading).toContainText("stack");
  await expect(spans).toHaveValue("1 1 1");
  await expect(editor(page).getByRole("button", { name: /Save changes|Remove template/ })).toHaveCount(0);
  await expect.poll(tracks).toBe(1);

  await page.getByLabel("Tracks", { exact: true }).fill("2");
  await spans.fill("1 2 1");
  await expect(editor(page).getByRole("alert")).toBeVisible();
  await expect.poll(tracks).toBe(1);
  await spans.fill("1 1 2");
  await expect(editor(page).getByRole("alert")).toHaveCount(0);
  await expect.poll(tracks).toBe(2);
  await choose("fold").click();
  await expect(spans).toHaveValue("2 4 6");
  await expect.poll(tracks).toBe(6);
  await choose("stack").click();
  await expect(spans).toHaveValue("1 1 2");
  await expect.poll(tracks).toBe(2);
  await width.fill("320");
  await choose("fold").click();
  await expect(feedback).toContainText("Showing Fallback stack at 320 px. First choice is fold.");
  await expect(feedback).toContainText("leaf needs");
  await expect(heading).toContainText("fold");
  await expect.poll(tracks).toBe(1);
  await width.fill("635");
  await expect(feedback).toHaveText("Showing fold at 635 px.");
  await expect.poll(tracks).toBe(6);

  await edit(page, "Relations");
  await page.getByRole("checkbox", { name: "Lock start edges" }).check();
  await expect(feedback).toContainText("First choice is fold.");
  await expect(feedback).toContainText("start track");
  await choose("fold").click();
  await expect(heading).toContainText("fold");
  await page.getByLabel("Tracks", { exact: true }).fill("2");
  await spans.fill("2 1 1");
  await spans.press("Enter");
  await expect(feedback).toHaveText("Showing fold at 635 px.");
  await expect.poll(tracks).toBe(2);
  await expect(choices.getByRole("button", { pressed: true })).toHaveText("fold");
});

test("locks expose conflicts and the exact recovery threshold without losing the design", async ({ page }) => {
  await page.goto(laboratoryLink("folio", "extended", 720));
  await edit(page, "Relations");
  await expect(page.getByRole("combobox", { name: "From", exact: true })).toHaveText("Field note");
  await pick(page, "To", "Margin");
  await pick(page, "To", "Sounding chart");
  await page.getByRole("checkbox", { name: "Lock start edges" }).check();
  await expect(page.locator(".ss-solutions").getByRole("status")).toContainText("marginalia");
  await expect(layer(page, "Relations")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("checkbox", { name: "Lock to same row" }).check();
  await expect(page.locator(".ss-solutions").getByRole("status")).toContainText("Fallback stack");
  await expect(page.getByText("No template satisfies the locked relations.")).toBeVisible();
  await page.getByRole("checkbox", { name: "Lock to same row" }).uncheck();
  const model = compileSpatial({
    ...makeWorkspace("folio").model,
    relations: [{ kind: "aligned-start", from: "leaf", to: "chart" }],
  });
  const threshold = model.transitions.at(-1)!;
  await page.getByRole("button", { name: threshold.at + " px", exact: true }).click();
  await expect(page.getByRole("slider")).toHaveValue(String(threshold.at));
  await page.getByRole("slider").fill(String(threshold.at - 1));
  await expect(page.locator(".ss-solutions").getByRole("status")).toContainText("stack");
  await page.getByRole("button", { name: "Edit Sounding chart" }).press("Enter");
  await expect(page.getByRole("combobox", { name: "Active region" })).toHaveText("Sounding chart");
  for (const name of ["Grid", "Dimensions", "Empty space", "Deviations"]) await layer(page, name).click();
  await expect(page.getByText(/of the rendered sheet is unoccupied/)).toBeVisible();
  await expect(page.getByTestId("box-comparison")).toContainText("actual");
  await page.getByLabel("Min width (px)").fill("950");
  await expect(page.locator(".ss-solutions").getByRole("status")).toContainText("Fallback stack");
  await pick(page, "Composition", "Signal watch");
  await pick(page, "Composition", "Tidal leaves");
  await expect(page.getByLabel("Min width (px)")).toHaveValue("950");
});

test("retired edition links lead to the study and its atlas", async ({ page }) => {
  for (const [oldPath, destination] of [["publication", ""], ["compositions", "atlas/"]] as const) {
    await page.goto(edition + oldPath + "/");
    await expect(page).toHaveURL(url => url.pathname === edition + destination);
    const menu = page.getByRole("navigation", { name: "Computational architecture", exact: true });
    await expect(menu.getByRole("link")).toHaveText(["Study", "Atlas", "Laboratory"]);
  }
});

test("study cases are directly editable sheets with local changes and a fixed catalogue", async ({ page }) => {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(laboratory);
  const composition = page.getByRole("combobox", { name: "Composition", exact: true });
  const width = page.getByRole("slider", { name: "Sheet width" });
  await expect(page.getByRole("tab", { name: /Compose|Laboratory/ })).toHaveCount(0);
  await expect(composition).toHaveText("Opening hours");
  await page.getByLabel("Min width (px)").fill("191");
  await pick(page, "Composition", "Address form");
  await width.fill("416");
  await pick(page, "Active region", "City");
  await page.getByLabel("Min width (px)").fill("300");
  await expect(page.locator(".arch-comparison")).toContainText("City needs 300 px");
  await expect(page.getByRole("button", { name: /Add region|Remove region|Edit these regions/ })).toHaveCount(0);
  await edit(page, "Relations");
  await expect(page.getByRole("button", { name: /Add relation|Remove relation/ })).toHaveCount(0);
  await pick(page, "Composition", "Opening hours");
  await edit(page, "Regions");
  await expect(page.getByLabel("Min width (px)")).toHaveValue("191");
  await pick(page, "Composition", "Address form");
  await expect(width).toHaveValue("416");
  await expect(page.getByLabel("Min width (px)")).toHaveValue("300");
  await composition.click();
  await expect(page.getByRole("option")).toHaveCount(8);
  for (const label of ["Impressions", "Aperture", "Resonance"]) await expect(page.getByRole("option", {name:label, exact:true})).toHaveCount(0);
  await composition.press("Escape");
  await page.reload();
  await expect(composition).toHaveText("Address form");
  await pick(page, "Active region", "City");
  await expect(page.getByLabel("Min width (px)")).toHaveValue("272");
  expect(writes).toEqual([]);
  await page.goto(edition + "studio/?from=study#drawing-sheet");
  await expect(composition).toHaveText("Opening hours");
  await expect(page).toHaveURL(/laboratory\/\?from=study&family=hours#drawing-sheet$/);
  await pick(page, "Content volume", "Extended");
  await expect(page.getByRole("textbox", { name: "Content", exact: true })).toHaveValue(
    "Saturdays during the school holidays",
  );
  await page.getByRole("textbox", { name: "Content", exact: true }).fill("Market days");
  await expect(page.locator(".arch-sheet")).toContainText("Market days");
  await page.getByRole("button", { name: "Use measured text widths on sheet" }).click();
  const day = await page.locator(".arch-probes span").first().boundingBox();
  expect(Number(await page.getByLabel("Min width (px)").inputValue())).toBeCloseTo(day!.width);
});

test("the workbench responds to its own frame and keeps the editor focused across the inferred threshold", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(laboratoryLink("folio", "concise", 635));
  const field = page.getByRole("textbox", { name: "Name", exact: true });
  await field.fill("Survey sheet");
  const frame = page.locator('[data-elea-spatial="laboratory"]');
  for (const root of [16, 20]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = size + "px"; }, root);
    for (const offset of [-1, 0, 1]) {
      await frame.evaluate((el, width) => { el.style.width = width + "px"; }, 52 * root + offset);
      const drawing = await page.locator(".ss-work").boundingBox();
      const panel = await editor(page).boundingBox();
      if (offset < 0) {
        expect(panel!.y).toBeGreaterThan(drawing!.y);
        expect(panel!.x).toBeCloseTo(drawing!.x);
      } else {
        expect(panel!.y).toBeCloseTo(drawing!.y);
        expect(panel!.width).toBeGreaterThanOrEqual(16 * root - 0.02);
        expect(drawing!.width).toBeGreaterThanOrEqual(34 * root - 0.02);
      }
      await expect(field).toBeFocused();
      await expect(field).toHaveValue("Survey sheet");
    }
  }
});

test("relation choices stay legible within the viewport with long region names on a 635 px sheet", async ({
  page,
}, info) => {
  await page.goto(laboratoryLink("folio", "concise", 635));
  const name = page.getByRole("textbox", { name: "Name", exact: true });
  const titles = [
    "Sediment deposits at the upper bank of the estuary and the level schedule for the architect",
    "A".repeat(90),
  ];
  await name.fill(titles[0]!);
  await pick(page, "Active region", "Sounding chart");
  await name.fill(titles[1]!);
  await edit(page, "Relations");
  for (const width of [1687, 375, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const paneWidth = await page.locator(".ss-stage").evaluate((el) => el.clientWidth);
    await expect(page.locator(".ss-canvas-scale")).toContainText(`View ${Math.round(100 * Math.min(1, paneWidth / 635))}%`);
    for (const label of ["From", "To"]) {
      const trigger = page.getByRole("combobox", { name: label, exact: true });
      expect(
        await trigger.evaluate(
          (el) =>
            el.getBoundingClientRect().right -
            el.querySelector(".elea-ui-select__chevron")!.getBoundingClientRect().right,
        ),
      ).toBeGreaterThanOrEqual(16);
      await trigger.click();
      const list = page.getByRole("listbox", { name: label, exact: true });
      await expect(list.getByRole("option", { selected: true })).toHaveText(titles[label === "From" ? 0 : 1]!);
      const box = (await list.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
      expect(await list.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (width === 320 && label === "From")
        await page.screenshot({ path: info.outputPath("long-region-options.png") });
      await trigger.press("Escape");
      await expect(trigger).toBeFocused();
    }
  }
});

test("each composition opens in the laboratory with the matching sheet and content", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const f of families)
    for (const volume of ["concise", "extended"] as const) {
      const width = volume === "concise" ? 900 : 344;
      await page.goto(laboratoryLink(f, volume, width));
      await expect(page.getByRole("combobox", { name: "Content volume" })).toHaveText(
        volume === "concise" ? "Concise" : "Extended",
      );
      const canvas = page.locator(".ss-stage [data-elea-spatial-grid]");
      await expect(canvas.locator(":scope > *")).toHaveCount(3);
      const actual = await canvas.evaluate((e) => Array.from(e.children, (el) => el.getBoundingClientRect().top));
      const selected = compileSpatial(makeWorkspace(f).model).solve(width).selected!;
      const expected = Object.values(selected.boxes).map((b) => b.y);
      expect(actual.map((top, i) => i === 0 || Math.abs(top - actual[i - 1]!) > 0.1)).toEqual(
        expected.map((top, i) => i === 0 || top !== expected[i - 1]),
      );
    }
  expect(errors).toEqual([]);
});

test("capture the laboratory at two viewport sizes and in both themes", async ({
  page,
  browserName,
}, info) => {
  test.skip(browserName !== "chromium", "Review photographs use a single browser for comparable framing");
  test.setTimeout(100000);
  for (const [width, height] of [
    [1440, 1000],
    [375, 820],
  ] as const)
    for (const theme of ["light", "dark"] as const) {
      const setting = width + "-" + theme;
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.goto(laboratory);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await page.getByLabel("Active region").waitFor();
      await layer(page, "Grid").click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await page.screenshot({ path: info.outputPath("studio-" + setting + ".png") });
      if (width === 375 && theme === "light") {
        const picker = page.getByRole("combobox", { name: "Composition", exact: true });
        await picker.click();
        await expect(page.getByRole("option", { name: "Blank sheet", exact: true })).toBeVisible();
        await page.screenshot({ path: info.outputPath("composition-select-375-light.png") });
        await picker.press("Escape");
        await expect(picker).toBeFocused();
      }
      if (width === 1440 && theme === "light") {
        await edit(page, "Relations");
        await page.getByRole("checkbox", { name: "Lock start edges" }).check();
        for (const name of ["Dimensions", "Empty space", "Deviations"]) await layer(page, name).click();
        await page.locator(".ss-workbench").screenshot({ path: info.outputPath("construction-and-measurements.png") });
      }
      await pick(page, "Composition", "Address form");
      await page.screenshot({ path: info.outputPath("laboratory-" + setting + ".png") });
      if (theme === "dark") {
        await page.getByRole("combobox", { name: "Site theme" }).click();
        await page.getByRole("option", { name: /Braise/ }).click();
        await page.goto(laboratoryLink("prints", "extended", width === 375 ? 344 : 720));
        await expect(page.locator("html")).toHaveAttribute("data-elea-theme", "site-braise");
        await page.getByLabel("Active region").waitFor();
        await page.screenshot({ path: info.outputPath("studio-braise-" + setting + ".png") });
        await page.getByRole("combobox", { name: "Site theme" }).click();
        await page.getByRole("option", { name: /Ponctuation/ }).click();
      }
    }
});
