"""Publish the lossless prints and measured histograms made by the ELEA docs renderer."""
import json
from pathlib import Path
from mkdocs.structure.files import File


def on_files(files, config):
    directory = Path(config.config_file_path).parent / ".build" / "photo-proofs"
    manifest = json.loads((directory / "measurements.json").read_text(encoding="utf-8"))
    names = [f"{look}-{subject}.webp" for look, edition in manifest.items() for subject in edition["proofs"]]
    for name in ["measurements.json", *names]:
        files.append(File.generated(config, "assets/photo-proofs/" + name, abs_src_path=str(directory / name)))
    return files
