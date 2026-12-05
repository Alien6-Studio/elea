"""Serve each page with the content rendered by the ELEA viewer."""
from pathlib import Path
from subprocess import run


def on_page_content(*_, page, config, **__):
    fragments = Path(config.config_file_path).parent / ".build" / "elea-docs"
    if page.file.src_uri == "research/index.md":
        page.meta["graphics_preview"] = (fragments / "graphics-preview.svg").read_text(encoding="utf-8")
    for name in ("trail", "pager"):
        part = fragments / f"{page.file.src_uri}.{name}.html"
        if part.exists():
            page.meta[name] = part.read_text(encoding="utf-8")
    return (fragments / f"{page.file.src_uri}.html").read_text(encoding="utf-8")


def on_post_build(*, config, **_):
    site = Path(config.config_file_path).parent
    run(["node", str(site / "playground/scripts/masterpieces/edition-kit.mjs"), config.site_dir], check=True)
