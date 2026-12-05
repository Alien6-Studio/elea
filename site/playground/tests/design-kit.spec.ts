import { test, expect } from "@playwright/test";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

test("the Research guide distributes an installable ELEA skill for its source revision", async ({ page, request }) => {
  await page.goto("/research/");
  await page.getByRole("link", { name: /use the research in your own designs/i }).click();
  await expect(page.getByRole("heading", { name: "Design with Claude or Codex" })).toBeVisible();

  const download = async (label: string) => {
    const href = await page.getByRole("link", { name: label, exact: true }).getAttribute("href");
    if (!href) throw new Error("Missing download link for " + label);
    const response = await request.get(new URL(href, page.url()).href);
    expect(response.ok()).toBe(true);
    return response;
  };
  const manifest = await (await download("manifest")).json();
  const bytes = await (await download("Download the ELEA design kit")).body();
  expect(manifest.sha256).toEqual({ "elea-design-system.zip": createHash("sha256").update(bytes).digest("hex") });
  expect(manifest.revision).toMatch(/^[a-f0-9]{40,64}$/);
  if (process.env.ELEA_SOURCE_REVISION) expect(manifest.revision).toBe(process.env.ELEA_SOURCE_REVISION);

  const inspect = `
import io, pathlib, subprocess, sys, tempfile, zipfile
with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as kit:
    skill = kit.read("elea-design-system/SKILL.md").decode()
    assert skill.startswith("---\\nname: elea-design-system\\n")
    assert kit.read("elea-design-system/packages/ui/package.json")
    for path in ["CHANGELOG.md", "docs/examples/graphics/ScientificPublication.tsx",
                 "site/playground/src/examples/icons.tsx",
                 "site/playground/src/examples/button/ButtonSizes.tsx",
                 "site/playground/src/examples/button/LoadingButton.tsx",
                 "site/playground/src/examples/field/InputSizes.tsx",
                 "site/playground/src/examples/dialog/PublishArticle.tsx",
                 "site/playground/src/examples/select/PublicationLanguage.tsx",
                 "site/playground/src/examples/table/WeeklyWords.tsx",
                 "site/playground/src/components/PhaseReading.tsx",
                 "site/playground/src/components/Gathering.tsx", "site/playground/src/components/gathering.css",
                 "site/docs/research/studio-editions/make-a-plate.md", "site/docs/photographic-api.md",
                 "site/docs/assets/masterpieces/chamber.webp", "site/docs/assets/masterpieces/cockpit.webp",
                 "site/docs/assets/photographs/portrait.png", "site/docs/assets/photographs/CREDITS.txt",
                 "packages/ui/dist/editorial/reader.js", "packages/ui/instruments/plates.mjs",
                 "site/docs/assets/masterpieces/phase-cycle.mp4", "site/docs/assets/masterpieces/phase-rest.webp",
                 "packages/ui/dist/Editorial.js", "packages/ui/dist/css/editorial.css",
                 "packages/tokens/dist/editorial.css", "packages/tokens/dist/fonts/SourceSerif4-LICENSE.txt"]:
        assert kit.read("elea-design-system/" + path)
    with tempfile.TemporaryDirectory() as temp:
        kit.extractall(temp)
        root = pathlib.Path(temp, "elea-design-system")
        tool = root / "site/playground/scripts/masterpieces/make-plate.mjs"
        for args in [["light", "--angle=-24"], ["weave", "--threads=13", "--winding=1:4"]]:
            plate = subprocess.check_output(["node", str(tool), *args], cwd=root)
            assert plate.startswith(b"<svg") and plate.endswith(b"</svg>")
    sys.stdout.buffer.write(kit.read("elea-design-system/SOURCE.json"))
`;
  const source = JSON.parse(execFileSync("python3", ["-c", inspect], { input: bytes }).toString());
  expect(source.revision).toBe(manifest.revision);
  expect(source.packages).toEqual(manifest.packages);
});
