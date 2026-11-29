"""Serve each page with the content rendered by the ELEA viewer."""
from pathlib import Path


def on_page_content(*_, page, config, **__):
    fragments = Path(config.config_file_path).parent / ".build" / "elea-docs"
    trail = fragments / f"{page.file.src_uri}.trail.html"
    if trail.exists():
        page.meta["trail"] = trail.read_text(encoding="utf-8")
    return (fragments / f"{page.file.src_uri}.html").read_text(encoding="utf-8")
