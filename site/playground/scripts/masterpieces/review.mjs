import { chromium, webkit } from "playwright";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import sharp from "sharp";
const assets = fileURLToPath(
  new URL("../../../docs/assets/masterpieces/", import.meta.url),
);
const base = new URL(
  "research/studio-editions/",
  process.env.ELEA_TEST_URL || "http://127.0.0.1:4174/",
);
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const width of [1440, 390, 320]) {
      const page = await browser.newPage({
        viewport: { width, height: width === 1440 ? 960 : 844 },
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("response", (response) => {
        if (response.status() >= 400)
          errors.push(response.status() + " " + response.url());
      });
      for (const name of ["", "aperture", "impressions", "resonance"]) {
        await page.goto(new URL(name ? name + "/" : "", base).href);
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            Array.from(document.images, (image) => {
              // Full-page captures include the site footer below the viewport.
              image.loading = "eager";
              return image.decode();
            }),
          );
        });
        assert.equal(await page.locator("main h1").count(), 1);
        assert.equal(await page.locator(".edition .is-exposed").count(), 0);
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          true,
          name + " overflow at " + width,
        );
        assert.equal(await page.locator(name ? "main.elea-frame" : "main.docs-layout").count(), 1);
        assert.equal(await page.locator("header.site__masthead").count(), 1);
        assert.equal(await page.locator("footer.site-footer").count(), 1);
        const nav = page.getByRole("navigation", { name: "Studio editions", exact: true });
        assert.deepEqual(await nav.getByRole("link").allTextContents(), ["Study", "Aperture", "Impressions", "Resonance", name ? "Edit in Creative Studio" : "Creative Studio"]);
        assert.equal(await nav.locator('[aria-current="page"]').innerText(), name ? name[0].toUpperCase() + name.slice(1) : "Study");
        if (name && engine === chromium && width !== 320) {
          const screenshot = await page.screenshot({
            fullPage: true,
            animations: "disabled",
          });
          await sharp(screenshot)
            .webp({ quality: 84 })
            .toFile(assets + name + "-" + width + ".webp");
        }
        if (name === "aperture") {
          const slider = page.getByRole("slider", { name: "Light angle" });
          for (const [key, label] of [
            ["Home", "-24°"],
            ["End", "+24°"],
          ]) {
            await slider.focus();
            await slider.press(key);
            assert.equal(await page.locator("main output").innerText(), label);
            await page
              .locator(".ap-bench img")
              .evaluateAll((images) =>
                Promise.all(images.map((image) => image.decode())),
              );
            const angle = key === "Home" ? "-24" : "24";
            assert.ok(
              (
                await page.locator("#exposure-image").getAttribute("src")
              ).endsWith("exposure-" + angle + ".webp"),
            );
            assert.ok(
              (await page.locator("#lip-image").getAttribute("src")).endsWith(
                "detail-" + angle + ".webp",
              ),
            );
          }
        }
        if (name === "impressions") {
          const button = page.getByRole("button", {
            name: "Lift the violet ink",
          });
          await button.click();
          assert.equal(await page.locator(".overprint").isVisible(), false);
          await button.press("Space");
          assert.equal(await page.locator(".overprint").isVisible(), true);
        }
        if (name === "resonance") {
          const film = page.locator(".re-film img");
          assert.ok(
            (await film.evaluate((image) => image.currentSrc)).endsWith(
              width <= 650 ? "phase-film-upright.webp" : "phase-film.webp",
            ),
          );
          const slider = page.getByRole("slider", {
            name: "Cycle",
            exact: true,
          });
          assert.equal(await page.locator("main canvas").isVisible(), false);
          await slider.focus();
          await slider.press("Home");
          await slider.press("ArrowRight");
          assert.equal(await page.locator("output").innerText(), "1°");
          assert.equal(await page.locator("main canvas").isVisible(), true);
          const headPosition = await page
            .locator(".phase-track")
            .evaluate((track) => {
              const rect = track.getBoundingClientRect();
              return (
                (track.querySelector("i").getBoundingClientRect().x - rect.x) /
                rect.width
              );
            });
          assert.ok(Math.abs(headPosition - (36 + 1608 / 360) / 1680) < 0.01);
          await page.getByRole("button", { name: "Play cycle" }).click();
          await page.waitForFunction(
            () => Number(document.querySelector("#phase-angle").value) > 1,
          );
          await page.getByRole("button", { name: "Pause cycle" }).click();
        }
      }
      assert.deepEqual(errors, []);
      console.log(
        engine.name(),
        width,
        "four pages, controls and overflow checked",
      );
      await page.close();
    }
    const motionPage = await browser.newPage({
      viewport: { width: 1100, height: 900 },
      reducedMotion: "no-preference",
    });
    for (const [name, selector, animation] of [
      ["aperture", ".ap-shutter", "chamber-open"],
      ["impressions", ".im-checklist", "red-register"],
    ]) {
      await motionPage.goto(new URL(name + "/", base).href);
      await motionPage.locator(selector).scrollIntoViewIfNeeded();
      await motionPage.waitForFunction(
        ([selector, animation]) =>
          getComputedStyle(document.querySelector(selector)).animationName === animation,
        [selector, animation],
      );
    }
    const hand = motionPage.locator(".deck-hand");
    await hand.scrollIntoViewIfNeeded();
    await motionPage.locator(".deck-print.is-exposed").waitFor();
    await hand.evaluate((image) =>
      Promise.all(image.getAnimations().map((effect) => effect.finished)),
    );
    const register = await hand.evaluate((image) => {
      const sheet = image.parentElement.getBoundingClientRect();
      const cut = image.getBoundingClientRect();
      return [(cut.x - sheet.x) / sheet.width, (cut.y - sheet.y) / sheet.height];
    });
    assert.ok(Math.abs(register[0] - 280 / 1300) < .001);
    assert.ok(Math.abs(register[1] - 390 / 900) < .001);
    const lift = motionPage.getByRole("button", { name: "Lift the violet ink" });
    await lift.click();
    await motionPage.locator(".overprint").waitFor({ state: "hidden" });
    await lift.press("Space");
    await motionPage.locator(".overprint").waitFor({ state: "visible" });
    // Interrupt a lift while the ink is still moving. The sheet must register again.
    await lift.press("Space");
    await lift.press("Space");
    assert.equal(await lift.getAttribute("aria-pressed"), "false");
    await motionPage.goto(new URL("resonance/", base).href);
    await motionPage.locator(".re-film").scrollIntoViewIfNeeded();
    await motionPage.waitForFunction(() => Number(document.querySelector(".live-threads").style.opacity) > .3);
    const thread = motionPage.locator(".live-threads path").first();
    const first = await thread.getAttribute("d");
    await motionPage.waitForFunction(
      (first) => document.querySelector(".live-threads path").getAttribute("d") !== first,
      first,
    );
    await motionPage.emulateMedia({ reducedMotion: "reduce" });
    await motionPage.locator(".live-threads").waitFor({ state: "hidden" });
    await motionPage.emulateMedia({ reducedMotion: "no-preference" });
    await motionPage.setViewportSize({ width: 390, height: 844 });
    await motionPage.reload();
    await motionPage.locator(".re-film").scrollIntoViewIfNeeded();
    await motionPage.waitForFunction(() => document.querySelector(".live-threads").getAttribute("viewBox") === "0 0 640 760");
    await motionPage.locator(".re-seam").scrollIntoViewIfNeeded();
    await motionPage.waitForFunction(() => Math.abs(Number(document.querySelector(".return-dot circle").getAttribute("cx")) - 205) > 10);
    console.log(engine.name(), "exposures, hand registration, ink lift and harmonic motion checked");
    await motionPage.close();
    const routes = await browser.newPage();
    await routes.goto(new URL("../", base).href);
    await routes.locator("#studio-editions .research-open").click();
    assert.equal(routes.url(), base.href);
    const readings = routes.getByRole("link", { name: "Download the measurements (JSON)" });
    const data = await routes.request.get(new URL(await readings.getAttribute("href"), base).href);
    assert.ok(data.ok());
    const readingsByEdition = await data.json();
    assert.equal(readingsByEdition.aperture.rows.length, 33);
    const tableCells = (table) => table.locator("tbody tr").evaluateAll(rows =>
      rows.map(row => Array.from(row.cells, cell => cell.textContent.trim())));
    const angleLabel = (degrees) => {
      if (degrees < 0) return "−" + (-degrees);
      return degrees > 0 ? "+" + degrees : "0";
    };
    assert.deepEqual(await tableCells(routes.getByRole("table").nth(0)),
      readingsByEdition.aperture.rows.filter(row => row.degrees % 12 === 0)
        .map(row => [angleLabel(row.degrees) + "°", row.areaPercent.toFixed(2) + "%", row.centroidX.toFixed(1) + " px"]));
    const inkRows = [224, 112, 56, 28].map(width => [
      width + " px",
      ...readingsByEdition.impressions.rows.filter(row => row.cropWidth === width)
        .map(row => row.meanGreyChangeOneRowPhaseShift === 0 ? "0" : row.meanGreyChangeOneRowPhaseShift.toFixed(2)),
    ]);
    assert.deepEqual(await tableCells(routes.getByRole("table").nth(1)), inkRows);
    for (const part of ["", "aperture/", "impressions/", "resonance/"]) {
      const suffix = part ? "?from=bookmark#main" : "?from=bookmark#studies";
      const target = new URL(part + suffix, base);
      await routes.goto(new URL("../../masterpieces/" + part + suffix, base).href);
      await routes.waitForURL(target.href);
      assert.equal(await routes.locator(new URL(routes.url()).hash).count(), 1);
    }
    await routes.goto(new URL("../../visual-utilities/", base).href);
    assert.equal(await routes.getByRole("navigation", { name: "Documentation", exact: true }).getByRole("link", { name: "Studio editions" }).count(), 0);
    await routes.getByRole("article").getByRole("link", {name: "Studio editions", exact: true}).click();
    assert.equal(routes.url(), base.href);
    await routes.close();
    const staticPage = await browser.newPage({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    for (const name of ["aperture", "impressions", "resonance"]) {
      await staticPage.goto(new URL(name + "/", base).href);
      assert.ok((await staticPage.locator("main h2").count()) >= 3);
      assert.equal(
        await staticPage.locator("main").getByRole("button").count(),
        0,
      );
    }
    await staticPage.close();
  } finally {
    await browser.close();
  }
}
