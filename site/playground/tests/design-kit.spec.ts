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
import io, sys, zipfile
with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as kit:
    skill = kit.read("elea-design-system/SKILL.md").decode()
    assert skill.startswith("---\\nname: elea-design-system\\n")
    assert kit.read("elea-design-system/packages/ui/package.json")
    for path in ["CHANGELOG.md", "docs/examples/graphics/ScientificPublication.tsx",
                 "site/playground/src/examples/icons.tsx",
                 "site/playground/src/examples/button/ButtonSizes.tsx",
                 "site/playground/src/examples/button/LoadingButton.tsx",
                 "site/playground/src/examples/field/InputSizes.tsx"]:
        assert kit.read("elea-design-system/" + path)
    sys.stdout.buffer.write(kit.read("elea-design-system/SOURCE.json"))
`;
  const source = JSON.parse(execFileSync("python3", ["-c", inspect], { input: bytes }).toString());
  expect(source.revision).toBe(manifest.revision);
  expect(source.packages).toEqual(manifest.packages);
});
