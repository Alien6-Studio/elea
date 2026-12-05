"""Package the documentation and npm distributions used to import ELEA into a design tool."""
import argparse
import base64
import hashlib
import json
import re
import subprocess
import tempfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
# Public examples and named references used by DESIGN.md. Package additions and
# new research articles are picked up when they land in the source checkout.
REFERENCES = [
    "LICENSE", "CHANGELOG.md", "site/docs/spatial-engine.md",
    "site/docs/graphics-api.md", "site/docs/visual-utilities.md", "site/docs/photographic-api.md", "site/docs/assets/elea-mark.svg",
    "site/docs/assets/masterpieces/chamber.webp", "site/docs/assets/masterpieces/cockpit.webp",
    "site/docs/assets/photographs/portrait.png", "site/docs/assets/photographs/CREDITS.txt",
    "site/docs/assets/masterpieces/impressions-390.webp", "site/docs/assets/masterpieces/impressions-1440.webp",
    "site/playground/src/examples/icons.tsx", "site/playground/src/examples/button/ButtonSizes.tsx",
    "site/playground/src/examples/button/LoadingButton.tsx",
    "site/playground/src/examples/field/InputSizes.tsx", "docs/examples/graphics/ScientificPublication.tsx",
    "site/playground/src/examples/button/ButtonVariants.tsx", "site/playground/src/examples/field/ValidatedField.tsx",
    "site/playground/src/examples/dialog/PublishArticle.tsx", "site/playground/src/examples/select/PublicationLanguage.tsx",
    "site/playground/src/examples/table/WeeklyWords.tsx", "site/playground/src/components/PhaseReading.tsx",
    "site/playground/scripts/masterpieces/phase-film.mjs", "site/playground/scripts/masterpieces/make-plate.mjs",
    "site/playground/src/components/Gathering.tsx", "site/playground/src/components/gathering.css",
    "site/docs/assets/masterpieces/phase-cycle.mp4",
    "site/docs/assets/masterpieces/phase-rest.webp", "site/docs/assets/masterpieces/phase-film.webp",
    "site/docs/assets/masterpieces/first-separation.webp", "site/docs/assets/masterpieces/phase-score.webp",
    "site/docs/assets/masterpieces/aperture-390.webp", "site/docs/assets/masterpieces/aperture-1440.webp",
    "site/docs/assets/masterpieces/resonance-390.webp", "site/docs/assets/masterpieces/resonance-1440.webp",
]


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n").encode()


def write_zip(path, entries):
    with ZipFile(path, "w") as archive:
        for name, data in sorted(entries.items()):
            member = ZipInfo(f"elea-design-system/{name}", date_time=(1980, 1, 1, 0, 0, 0))
            member.create_system = 3
            member.external_attr = 0o100644 << 16
            archive.writestr(member, data, compress_type=ZIP_DEFLATED)


def add_design_sources(workspace, pack, entries):
    for item in pack["files"]:
        src = workspace / item["path"]
        if src.suffix != ".map":
            entries[src.relative_to(ROOT).as_posix()] = src.read_bytes()
    for src in (workspace / "src").rglob("*"):
        if src.suffix in {".ts", ".tsx", ".css"} and ".test." not in src.name and "test" not in src.parts:
            entries[src.relative_to(ROOT).as_posix()] = src.read_bytes()


def package_files(directory, entries):
    # npm supplies the file list and integrity of the same pack used for release.
    # Read the workspace files directly, including its built ES modules and CSS.
    packs = json.loads(subprocess.check_output(
        ["npm", "pack", "--workspaces", "--dry-run", "--ignore-scripts", "--json"], cwd=ROOT))
    by_name = {pack["name"]: pack for pack in packs}
    versions = {}
    for manifest in sorted((ROOT / "packages").glob("*/package.json")):
        pkg = json.loads(manifest.read_bytes())
        if pkg.get("private"):
            continue
        name, version = pkg["name"], pkg["version"]
        versions[name] = version
        pack = by_name[name]
        if directory is not None:
            archive = directory / pack["filename"]
            digest = base64.b64encode(hashlib.sha512(archive.read_bytes()).digest()).decode()
            if pack["integrity"] != "sha512-" + digest:
                raise ValueError(f"{archive.name} differs from the built workspace")
        add_design_sources(manifest.parent, pack, entries)
    return versions


def generate(directory, output, revision, modified):
    entries = {name: (ROOT / name).read_bytes() for name in REFERENCES}
    entries["SKILL.md"] = (ROOT / "DESIGN.md").read_bytes()
    # Keep the original kit paths available to readers of older instrument recipes.
    for instrument in ("orbits.mjs", "optics.mjs"):
        entries["site/docs/assets/masterpieces/" + instrument] = (ROOT / "packages/ui/instruments" / instrument).read_bytes()
    for path in sorted((ROOT / "site/docs/research").rglob("*.md")):
        entries[path.relative_to(ROOT).as_posix()] = path.read_bytes()
    versions = package_files(directory, entries)
    source = {"repository": "https://github.com/Alien6-Studio/elea", "revision": revision,
              "workingTreeModified": modified, "packages": versions, "formatVersion": 1}
    entries["SOURCE.json"] = json_bytes(source)
    output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output) as temp:
        stage = Path(temp)
        kit = stage / "elea-design-system.zip"
        write_zip(kit, entries)
        sums = {kit.name: hashlib.sha256(kit.read_bytes()).hexdigest()}
        (stage / "manifest.json").write_bytes(json_bytes({**source, "sha256": sums}))
        for name in [*sums, "manifest.json"]:
            (stage / name).replace(output / name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--packages", type=Path, help="directory with npm-packed workspace tarballs")
    parser.add_argument("--output", type=Path, default=ROOT / "artifacts/design-system")
    parser.add_argument("--revision", help="source commit when running from an archived checkout")
    args = parser.parse_args()
    revision = args.revision or subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    if not re.fullmatch(r"[a-f0-9]{40,64}", revision):
        parser.error("Expected a complete source commit")
    modified = False if args.revision else bool(subprocess.check_output(
        ["git", "status", "--porcelain", "--", *REFERENCES, "DESIGN.md", "packages", "site/docs/research", "scripts/design-kit.py"], cwd=ROOT))
    generate(args.packages, args.output, revision, modified)
