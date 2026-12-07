import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

// Coverage is measured on what tsc emits, not on a loader's transform: tsc keeps dynamic imports
// as written, so every branch in the report is one the sources state.
// Each package is mirrored around its compiled sources so that tests find their assets and dependencies.
const out = "coverage/.build";
rmSync(out, { recursive: true, force: true });
// Node runs the compiler from its installed path, without looking up a command on PATH.
const require = createRequire(import.meta.url);
const manifest = require.resolve("typescript/package.json");
const tsc = join(dirname(manifest), require(manifest).bin.tsc);
execFileSync(process.execPath, [tsc, "-p", "tsconfig.json", "--outDir", out, "--rootDir", ".", "--sourceMap", "--inlineSources", "--declaration", "false", "--noEmit", "false"], { stdio: "inherit" });
for (const name of readdirSync("packages")) {
  const source = join("packages", name);
  const target = join(out, source);
  mkdirSync(target, { recursive: true });
  for (const entry of readdirSync(source)) {
    if (entry !== "src" && !existsSync(join(target, entry))) symlinkSync(resolve(source, entry), join(target, entry));
  }
  cpSync(join(source, "src"), join(target, "src"), { recursive: true, force: false });
}
copyFileSync("package.json", join(out, "package.json"));
