"""Build GitHub Pages from the checked-in catalogue, public PDFs and UI subsets."""

from __future__ import annotations

import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

if __package__:
    from . import build_site as site
    from .project_paths import OUTPUT, local_child
else:
    import build_site as site
    from project_paths import OUTPUT, local_child


def copy_site_assets(dest: Path) -> None:
    assets = local_child(site.SITE, "assets")
    (dest / "assets").mkdir()
    site.copy_license(dest)
    for name in ("index.html", "font.html", "about.html"):
        shutil.copyfile(local_child(site.SITE, name), dest / name)
    for name in ("app.js", "columns.js", "site.css", "favicon.svg"):
        shutil.copyfile(local_child(assets, name), dest / "assets" / name)
    for page in (*dest.glob("*.html"), *(dest / "assets").glob("*")):
        site.check_public_text(page.read_text(encoding="utf-8"), page.name)

    fonts = dest / "assets/fonts"
    fonts.mkdir()
    for style in site.PAGELLE_STYLES:
        name = f"pagella-{style}.woff2"
        source = local_child(site.UI_FONT_DIR, name)
        with source.open("rb") as font:
            if font.read(4) != b"wOF2":
                raise ValueError(f"界面字体格式不符：{name}")
        shutil.copyfile(source, fonts / name)


def build(dest: Path) -> None:
    copy_site_assets(dest)
    pdfs = {pdf.name for pdf in site.PDF_DIR.glob("*.pdf")}
    rows, stats = site.build_records(site.PDF_DIR)
    if [row["id"] for row in rows] != list(range(1, 852)):
        raise ValueError("主表序号应为 1–851，且连续不重复")
    expected = {f"{row['key']}-{row['family']}.pdf" for row in rows}
    if pdfs != expected:
        raise ValueError(f"PDF 与主表不符，缺少：{sorted(expected - pdfs)}，多出：{sorted(pdfs - expected)}")

    pdf_dir = dest / "pdf"
    pdf_dir.mkdir()
    for row in rows:
        if not row["pages"]:
            raise ValueError(f"样张没有页面：{row['key']}")
        name = f"{row['key']}-{row['family']}.pdf"
        shutil.copyfile(local_child(site.PDF_DIR, name), pdf_dir / name)

    site.render_images(rows, pdf_dir=pdf_dir, image_dir=dest / "specimens")
    site.write_data(rows, stats, dest / "data")
    print(f"{len(pdfs)} PDFs, {sum(row['pages'] for row in rows)} previews")


def main() -> None:
    OUTPUT.mkdir(exist_ok=True)
    target = local_child(OUTPUT, "pages")
    with TemporaryDirectory(dir=OUTPUT) as staging:
        build(Path(staging))
        Path(staging).rename(target)


if __name__ == "__main__":
    main()
