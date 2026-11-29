"""Serve each page with the content rendered by the ELEA viewer."""
from pathlib import Path


def on_page_content(*_, page, config, **__):
    fragments = Path(config.config_file_path).parent / ".build" / "elea-docs"
    for name in ("trail", "pager"):
        part = fragments / f"{page.file.src_uri}.{name}.html"
        if part.exists():
            page.meta[name] = part.read_text(encoding="utf-8")
    return (fragments / f"{page.file.src_uri}.html").read_text(encoding="utf-8")
