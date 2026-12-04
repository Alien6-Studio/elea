"""Include the four reference planes rendered with the public surface API."""
import json
from pathlib import Path
from mkdocs.structure.files import File


def on_files(files, config):
    directory = Path(config.config_file_path).parent / ".build" / "material-planes"
    for name in json.loads((directory / "manifest.json").read_text(encoding="utf-8")):
        image = directory / name
        files.append(File.generated(config, "assets/material-planes/" + image.name,
                                    abs_src_path=str(image)))
