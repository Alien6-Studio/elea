"""Add the plates computed from the library to the MkDocs publication."""
from pathlib import Path
import subprocess
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from mkdocs.structure.files import File

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".build" / "light-fields"


def on_files(files, config):
    visuals = ROOT / "playground/node_modules/@alien6-studio/elea-tokens/dist/visuals"
    for asset in [visuals / "visuals.css", *sorted((visuals / "fields").glob("*.png"))]:
        files.append(File.generated(config, "assets/visuals/" + asset.relative_to(visuals).as_posix(), abs_src_path=str(asset)))
    subprocess.run(["node", str(ROOT / "scripts/research/light-fields.mjs"), str(OUT)], check=True)
    for name in (OUT / "assets.txt").read_text(encoding="utf-8").splitlines():
        files.append(File.generated(config, "assets/light-fields/" + name, abs_src_path=str(OUT / name)))
    archive = OUT / "selected-plates.zip"
    with ZipFile(archive, "w") as folio:
        for index, slug in enumerate((OUT / "selected.txt").read_text(encoding="utf-8").splitlines(), start=1):
            for suffix in (".svg", ".json"):
                # Fixed ZIP metadata keeps the downloadable folio reproducible.
                entry = ZipInfo(f"{index:02d}-{slug}{suffix}", date_time=(1980, 1, 1, 0, 0, 0))
                entry.external_attr = 0o644 << 16
                folio.writestr(entry, (OUT / (slug + suffix)).read_bytes(), compress_type=ZIP_DEFLATED)
    files.append(File.generated(config, "assets/light-fields/" + archive.name, abs_src_path=str(archive)))
    return files
