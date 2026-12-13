"""Assemble GitHub Pages from this checkout and the offline site's binary assets."""

from __future__ import annotations

import shutil
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

if __package__:
    from . import build_site as site
    from .project_paths import OUTPUT, local_child
else:
    import build_site as site
    from project_paths import OUTPUT, local_child


def build(archive: ZipFile, dest: Path) -> None:
    # Only the checkout supplies executable content. Never unpack the whole release.
    assets = local_child(site.SITE, "assets")
    (dest / "assets").mkdir()
    site.copy_license(dest)
    for name in ("index.html", "font.html"):
        shutil.copyfile(local_child(site.SITE, name), dest / name)
    for name in ("app.js", "site.css", "favicon.svg"):
        shutil.copyfile(local_child(assets, name), dest / "assets" / name)
    for page in (*dest.glob("*.html"), *(dest / "assets").glob("*")):
        site.check_public_text(page.read_text(encoding="utf-8"), page.name)

    roots = {name.split("/", 1)[0] for name in archive.namelist()}
    if len(roots) != 1:
        raise ValueError("站点包应只含一个站点根目录")
    root = roots.pop()
    if sum(entry.file_size for entry in archive.infolist()) > 1_000_000_000:
        raise ValueError("站点包解压后超过 GitHub Pages 的 1 GB 上限")

    def copy_asset(folder: str, name: str, signature: bytes, offset: int = 0) -> None:
        target = local_child(dest / folder, name)
        with archive.open(f"{root}/{folder}/{name}") as source:
            header = source.read(offset + len(signature))
            if header[offset:] != signature:
                raise ValueError(f"资源格式不符：{folder}/{name}")
            with target.open("xb") as handle:
                handle.write(header)
                shutil.copyfileobj(source, handle)

    pdf_dir = dest / "pdf"
    pdf_dir.mkdir()
    prefix = f"{root}/pdf/"
    pdfs = {name[len(prefix):] for name in archive.namelist() if name.startswith(prefix) and name.endswith(".pdf")}
    for name in pdfs:
        copy_asset("pdf", name, b"%PDF-")

    rows, stats = site.build_records(pdf_dir)
    if [row["id"] for row in rows] != list(range(1, 852)):
        raise ValueError("主表序号应为 1–851，且连续不重复")
    expected = {f"{row['key']}-{row['family']}.pdf" for row in rows}
    if pdfs != expected:
        raise ValueError(f"PDF 与主表不符，缺少：{sorted(expected - pdfs)}，多出：{sorted(pdfs - expected)}")

    (dest / "specimens").mkdir()
    for row in rows:
        if not row["pages"]:
            raise ValueError(f"样张没有页面：{row['key']}")
        for page in range(1, row["pages"] + 1):
            copy_asset("specimens", f"{row['key']}-{page}.webp", b"WEBP", 8)

    (dest / "assets/fonts").mkdir()
    for style in site.PAGELLE_STYLES:
        copy_asset("assets/fonts", f"pagella-{style}.woff2", b"wOF2")
    site.write_data(rows, stats, dest / "data")
    print(f"{len(pdfs)} PDFs, {sum(row['pages'] for row in rows)} previews")


def main() -> None:
    bundle = local_child(OUTPUT, "CTAN-Type-Studies-site.zip")
    target = local_child(OUTPUT, "pages")
    with ZipFile(bundle) as archive, TemporaryDirectory(dir=OUTPUT) as staging:
        build(archive, Path(staging))
        Path(staging).rename(target)


if __name__ == "__main__":
    main()
