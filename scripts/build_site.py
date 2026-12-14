#!/usr/bin/env python3
"""Build the static site assets for the CTAN font catalogue.

Source of truth is ``font_families_list.csv`` (851 rows x 24 columns).
This script only *derives* things from it:

* ``site/data/fonts.js``   -- window.CTAN_DATA, one record per CSV row
* ``site/specimens/``      -- rendered specimen pages (WebP), one file per page
* ``site/pdf/``            -- copy of the specimen PDFs, embedded by the viewer
* ``site/assets/fonts/``   -- subset WOFF2 of TeX Gyre Pagella for the UI chrome
* ``site/LICENSE.txt``    -- MIT notice for the site's source code

Hand written files (index.html, font.html, assets/site.css, assets/app.js)
are never touched.

Usage::

    python scripts/build_site.py                # full build
    python scripts/build_site.py --skip-images  # data + UI fonts + license
    python scripts/build_site.py --only-images  # only (re)render specimens
    python scripts/build_site.py --limit 20     # quick smoke test
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import re
import shutil
import sys
import unicodedata
from pathlib import Path

if __package__:
    from .project_paths import CSV_PATH, FONT_ROOT, OUTPUT, ROOT, local_child
else:
    from project_paths import CSV_PATH, FONT_ROOT, OUTPUT, ROOT, local_child

SPECIMEN_DIR = local_child(OUTPUT, "specimens")
SITE = local_child(ROOT, "site")
DATA_DIR = local_child(SITE, "data")
IMAGE_DIR = local_child(SITE, "specimens")
PDF_DIR = local_child(SITE, "pdf")
UI_FONT_DIR = local_child(local_child(SITE, "assets"), "fonts")

PAGELLE_DIR = local_child(FONT_ROOT, "770-TeX Gyre Pagella")
PAGELLE_STYLES = {
    "regular": "texgyrepagella-regular.otf",
    "bold": "texgyrepagella-bold.otf",
    "italic": "texgyrepagella-italic.otf",
}

# Pages are only used by the small hover preview and the image fallback of the
# detail viewer, so they can stay modest; the PDF itself is served at full
# resolution.
IMAGE_WIDTH = 760
IMAGE_QUALITY = 72

CTAN_DIRS = json.loads(local_child(Path(__file__).parent, "ctan_directories.json").read_text(encoding="utf-8"))
CTAN_PACKAGE = "https://ctan.org/pkg/"
PUBLIC_SOURCES = (
    CTAN_PACKAGE,
    "https://mirrors.aliyun.com/CTAN/systems/texlive/tlnet/archive/",
    "https://contrib.texlive.info/current/archive/",
    "https://tug.org/FontCatalogue/",
)
PRIVATE_TEXT = re.compile(
    r"本地|本机|font_families_list\.csv|file://|localhost|127\.0\.0\.1|"
    r"(?:font-library|CTAN-fonts|packages|output|scripts|texlive[/\\]\d{4})[/\\]|"
    r"(?<!\w)[a-z]:[\\/](?!/)", re.IGNORECASE,
)


def check_public_text(text: str, name: str) -> None:
    if PRIVATE_TEXT.search(text):
        raise ValueError(f"{name} 含有工作目录或维护信息，不能发布")


# ---------------------------------------------------------------- CSV -> data


def split_multi(value: str, sep: str = ";") -> list[str]:
    return [part.strip() for part in value.split(sep) if part.strip()]


def split_links(value: str) -> list[str]:
    links = split_multi(value, ",")
    for link in links:
        if not link.startswith(PUBLIC_SOURCES):
            raise ValueError(f"未识别的公开来源：{link}")
        if link.startswith(CTAN_PACKAGE) and link.removeprefix(CTAN_PACKAGE) not in CTAN_DIRS:
            raise ValueError(f"缺少 CTAN 目录记录：{link}")
    return links


def _public_files(value: str) -> list[str]:
    """Only publish names from packages, or paths relative to texmf-dist."""
    files = []
    for path in split_multi(value):
        parts = path.replace("\\", "/").split("/")
        if any(part in ("", ".", "..") or ":" in part for part in parts):
            raise ValueError(f"无效的字体来源路径：{path}")
        if parts[0] == "packages" and len(parts) > 1:
            files.append(parts[-1])
        elif (len(parts) > 4 and parts[0] == "texlive" and parts[1].isdigit()
              and parts[2] == "texmf-dist" and parts[3].lower() in ("fonts", "doc")):
            files.append("/".join(parts[3:]))
        else:
            raise ValueError(f"未识别的字体来源路径：{path}")
    return list(dict.fromkeys(files))


def specimen_index(directory: Path = SPECIMEN_DIR) -> dict[str, Path]:
    """Map zero padded number -> specimen PDF path."""
    index: dict[str, Path] = {}
    for pdf in directory.glob("*.pdf"):
        match = re.match(r"(\d{3})", pdf.name)
        if match:
            index[match.group(1)] = local_child(directory, pdf.name)
    return index


def _specimen_path(row: dict, directory: Path = SPECIMEN_DIR) -> Path | None:
    key = row["specimen"]
    pdf = local_child(directory, f"{key}-{row['family']}.pdf")
    if pdf.exists():
        return pdf
    candidate = min(directory.glob(f"{key}-*.pdf"), default=None)
    return local_child(directory, candidate.name) if candidate else None


def build_records(specimen_dir: Path = SPECIMEN_DIR) -> tuple[list[dict], dict]:
    specs = specimen_index(specimen_dir)
    rows: list[dict] = []
    with CSV_PATH.open(encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            number = int(row["序号"])
            key = f"{number:03d}"
            if row["是否数学字体"] not in ("是", "否"):
                raise ValueError(f"条目 {key} 的「是否数学字体」只能填「是」或「否」")
            pdf = specs.get(key)
            sizes: list[list[float]] = []
            pages = 0
            if pdf and pdf.exists():
                import pypdfium2 as pdfium

                with pdfium.PdfDocument(pdf) as doc:
                    pages = len(doc)
                    for index, page in enumerate(doc, 1):
                        width, height = page.get_size()
                        sizes.append([round(width, 1), round(height, 1)])
                        check_public_text(page.get_textpage().get_text_bounded(), f"{pdf.name} 第 {index} 页")
            rows.append(
                {
                    "id": number,
                    "key": key,
                    "family": row["字体族名"],
                    "subfamily": row["字体子族名"],
                    "fullName": row["全名"],
                    "psName": row["PostScript 名"],
                    "typoFamily": row["排版族名"],
                    "compatFull": row["兼容全名（Mac）"],
                    "familyNames": split_multi(row["Family Name"]),
                    "package": row["包名"],
                    "format": row["格式"],
                    "outlines": split_multi(row["字形技术"]),
                    "math": row["是否数学字体"],
                    "scripts": split_multi(row["文字系统"]),
                    "style": row["造型风格"],
                    "cjk": split_multi(row["CJK分类"]),
                    "width": row["字宽模式"],
                    "features": split_multi(row["支持的OpenType特性"]),
                    "stylesets": split_multi(row["样式集"]),
                    "license": row["字体的开源许可证"],
                    "members": split_multi(row["成员字体名称"]),
                    "sources": split_links(row["公开来源"]),
                    "files": _public_files(row["文件路径"]),
                    "weightCount": int(row["字重数"] or 0),
                    "weights": [w.strip() for w in row["字重列表"].split(",") if w.strip()],
                    "specimen": key if pdf and pdf.exists() else None,
                    "pages": pages,
                    "sizes": sizes,
                }
            )

    stats = summarise(rows)
    return rows, stats


def summarise(rows: list[dict]) -> dict:
    def count(field: str) -> dict[str, int]:
        tally: dict[str, int] = {}
        for row in rows:
            value = row[field] if isinstance(row[field], str) else ""
            tally[value] = tally.get(value, 0) + 1
        return dict(sorted(tally.items(), key=lambda kv: (-kv[1], kv[0])))

    def count_lists(field: str) -> dict[str, int]:
        tally: dict[str, int] = {}
        for row in rows:
            for value in row[field]:
                tally[value] = tally.get(value, 0) + 1
        return dict(sorted(tally.items(), key=lambda kv: (-kv[1], kv[0])))

    return {
        "rows": len(rows),
        "families": len({row["family"] for row in rows}),
        "formats": count("format"),
        "styles": count("style"),
        "math": count("math"),
        "widths": count("width"),
        "licenses": count("license"),
        "scripts": count_lists("scripts"),
        "cjk": count_lists("cjk"),
        "weights": {str(n): sum(1 for r in rows if r["weightCount"] == n) for n in range(1, 12)},
        "withSpecimen": sum(1 for row in rows if row["specimen"]),
        "withPackage": sum(1 for row in rows if row["package"]),
        "withStylesets": sum(1 for row in rows if row["stylesets"]),
    }


# ------------------------------------------------------------ specimen images


def render_images(
    rows: list[dict], limit: int | None = None, *,
    pdf_dir: Path = SPECIMEN_DIR, image_dir: Path = IMAGE_DIR,
) -> None:
    import pypdfium2 as pdfium
    from PIL import Image

    image_dir.mkdir(parents=True, exist_ok=True)
    scale = IMAGE_WIDTH / 595.276

    todo = [row for row in rows if row["specimen"]]
    if limit:
        todo = todo[:limit]

    for done, row in enumerate(todo, 1):
        key = row["specimen"]
        pdf_path = _specimen_path(row, pdf_dir)
        if pdf_path is None:
            continue

        doc = pdfium.PdfDocument(pdf_path)
        page_count = len(doc)
        row["pages"] = page_count
        modified = pdf_path.stat().st_mtime_ns
        for page_index in range(page_count):
            target = local_child(image_dir, f"{key}-{page_index + 1}.webp")
            if target.exists():
                cached = target.stat()
                if cached.st_size and cached.st_mtime_ns >= modified:
                    continue
            bitmap = doc[page_index].render(scale=scale)
            image = bitmap.to_pil().convert("RGB")
            # Specimen pages are pure dark ink on white; a light warm tint keeps
            # them in family with the site paper colour.
            image.save(target, "WEBP", quality=IMAGE_QUALITY, method=4)
            image.close()
        doc.close()
        if done % 100 == 0 or done == len(todo):
            print(f"  specimens {done}/{len(todo)}", flush=True)


# --------------------------------------------------------------- specimen PDFs


def copy_pdfs(rows: list[dict]) -> None:
    """Copy the specimen PDFs next to the site so the viewer can embed them."""
    PDF_DIR.mkdir(parents=True, exist_ok=True)
    copied = 0
    for row in rows:
        if not row["specimen"]:
            continue
        source = _specimen_path(row)
        if source is None:
            continue
        target = local_child(PDF_DIR, source.name)
        if target.exists():
            current, original = target.stat(), source.stat()
            if current.st_size == original.st_size and current.st_mtime_ns == original.st_mtime_ns:
                continue
        shutil.copy2(source, target)
        copied += 1
    print(f"  pdf: {len(list(PDF_DIR.glob('*.pdf')))} files, {copied} updated", flush=True)


# ------------------------------------------------------------------ UI fonts


def build_ui_fonts() -> None:
    from fontTools.subset import main as subset_main

    UI_FONT_DIR.mkdir(parents=True, exist_ok=True)
    unicode_ranges = (
        "U+0020-007E,U+00A0-00FF,U+2010-2027,U+2030-205E,"
        "U+2190-21FF,U+2200-22FF,U+25A0-25FF,U+2713,U+2018-201D"
    )
    for name, filename in PAGELLE_STYLES.items():
        source = local_child(PAGELLE_DIR, filename)
        target = local_child(UI_FONT_DIR, f"pagella-{name}.woff2")
        if target.exists() or not source.exists():
            continue
        argv = [
            "subset",
            str(source),
            f"--output-file={target}",
            f"--unicodes={unicode_ranges}",
            "--layout-features=kern,liga,onum",
            "--flavor=woff2",
            "--no-hinting",
            "--desubroutinize",
        ]
        saved, sys.argv = sys.argv, argv
        try:
            subset_main()
        finally:
            sys.argv = saved
        print(f"  ui font {name}: {target.stat().st_size / 1024:.0f} KB")


# --------------------------------------------------------------------- output


def write_data(rows: list[dict], stats: dict, data_dir: Path = DATA_DIR) -> None:
    data_dir.mkdir(parents=True, exist_ok=True)
    payload = {
        "ctanDirectories": CTAN_DIRS,
        "stats": stats,
        "rows": rows,
    }
    text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    check_public_text(text, "fonts.js")
    target = local_child(data_dir, "fonts.js")
    target.write_text("window.CTAN_DATA=" + text + ";\n", encoding="utf-8")
    print(f"  data: {target.stat().st_size / 1024:.0f} KB, {len(rows)} rows")


def copy_license(directory: Path) -> None:
    shutil.copyfile(local_child(ROOT, "LICENSE"), local_child(directory, "LICENSE.txt"))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skip-images", action="store_true", help="do not render specimens")
    parser.add_argument("--only-images", action="store_true", help="only render specimens")
    parser.add_argument("--limit", type=int, default=None, help="process only the first N rows")
    parser.add_argument("--quiet", action="store_true")
    args = parser.parse_args()

    rows, stats = build_records()
    if args.limit:
        rows = rows[: args.limit]

    if not args.only_images:
        if not args.quiet:
            print("building data + ui fonts")
        build_ui_fonts()
        copy_license(SITE)

    if not args.skip_images:
        if not args.quiet:
            print("rendering specimens")
        render_images(rows, args.limit)

        copy_pdfs(rows)

    if not args.only_images:
        write_data(rows, stats)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())