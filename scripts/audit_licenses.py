#!/usr/bin/env python3
"""Cross-check 字体的开源许可证 against the license the font file itself declares.

Read only the master CSV and the corresponding numbered folders in
``./font-library/``. Compare the CSV license with the font's name table
IDs 13/14, then ID 0 and the CFF Notice if they contain license wording.
Missing or unrecognized declarations require review, not a package fallback.

Output: ``output/许可证-交叉核对.csv`` plus a console summary.

Usage::

    python scripts/audit_licenses.py
    python scripts/audit_licenses.py --limit 30
"""

from __future__ import annotations

import argparse
import csv
import os
import re
import sys

if __package__:
    from .project_paths import CSV_PATH, OUTPUT, font_files, local_child
else:
    from project_paths import CSV_PATH, OUTPUT, font_files, local_child

OUT_PATH = local_child(OUTPUT, "许可证-交叉核对.csv")

# ---------------------------------------------------------------- normalize

# CSV 值 -> 归一化标签。按顺序匹配，先长后短。
CSV_RULES = [
    ("ofl-1.1", "ofl"), ("ofl-1.0", "ofl"),
    ("sil open font license", "ofl"),
    ("gust font nosource", "gust"), ("gust font license", "gust"),
    ("gust", "gust"),
    ("bako", "bakoma"),
    ("atkinson", "atkinson"),
    ("arphic", "arphic"),
    ("ipa font license", "ipa"),
    ("paratype", "paratype"),
    ("baekmuk", "baekmuk"),
    ("nishiki", "nishiki"),
    ("bitstream vera", "bitstream-vera"),
    ("bitstream", "bitstream"),
    ("utopia", "utopia"),
    ("knuth", "knuth"),
    ("license-ref-cornpop", "cornpop"),
    ("licenseref-mcst", "mcst"),
    ("noassertion", "unknown"),
    ("agpl", "gpl"), ("lgpl", "gpl"),
    ("gpl", "gpl"),
    ("lppl", "lppl"),
    ("apache", "apache"),
    ("bsd", "bsd"),
    ("mit", "mit"),
    ("cc by-nd", "cc-by-nd"), ("cc by", "cc-by"),
    ("cc0", "pd"), ("公有领域", "pd"), ("public domain", "pd"),
    ("免费使用声明", "free-statement"),
    ("未知", "unknown"),
]

# 字体文件里出现的措辞 -> 归一化标签。每条正则独立尝试，一个文件可命中多条。
FONT_RULES = [
    (r"SIL (Open )?Font Licen[cs]e|SIL OFL|\bOFL\b|openfont|scripts\.sil\.org/OFL|openfontlicense\.org", "ofl"),
    (r"GUST Font Licen[cs]e(?!.*NoSource)|GUST-FONT-LICENSE", "gust"),
    (r"GUST Font NoSource", "gust-nosource"),
    (r"\bGUST\b", "gust"),
    (r"Apache Licen[cs]e", "apache"),
    (r"GNU (Affero )?(Lesser )?General Public Licen[cs]e|\bGPL\b|\bAGPL\b", "gpl"),
    (r"LaTeX Project Public Licen[cs]e|\bLPPL\b", "lppl"),
    (r"Bitstream Vera", "bitstream-vera"),
    (r"\bBitstream\b", "bitstream"),
    (r"\bMIT Licen[cs]e", "mit"),
    (r"BaKoMa", "bakoma"),
    (r"Arphic", "arphic"),
    (r"IPA Font Licen[cs]e", "ipa"),
    (r"ParaType", "paratype"),
    (r"Baekmuk", "baekmuk"),
    (r"CC0|dedicat\w* (to the )?public domain|is in the public domain|placed in the public domain|public domain dedicat\w*", "pd"),
    (r"Creative Commons Attribution-NoDerivs|CC BY-ND", "cc-by-nd"),
    (r"Creative Commons Attribution", "cc-by"),
    (r"Atkinson Hyperlegible", "atkinson"),
    (r"Nishiki", "nishiki"),
    (r"Knuth", "knuth"),
    (r"Utopia", "utopia"),
    (r"CornPop", "cornpop"),
    (r"MCST|문화체육관광부", "mcst"),
    # Short license identifiers embedded in fonts
    (r"^gfl$", "gust"), (r"^ofl", "ofl"), (r"^apache2", "apache"),
    (r"^gpl", "gpl"), (r"^lppl", "lppl"), (r"^cc-by-nd", "cc-by-nd"),
    (r"^cc-by", "cc-by"), (r"^pd$", "pd"), (r"^mit$", "mit"),
]

# 版权声明（name ID 0、CFF Notice）只在这些措辞出现时才当作许可线索。
LICENSE_WORDS = re.compile(
    r"licen[cs]|released under|sublicens|public domain|dedicat", re.I)


def norm_csv(value):
    v = (value or "").strip().lower()
    if not v:
        return ""
    for key, tag in CSV_RULES:
        if key in v:
            return tag
    return "other:" + v


def norm_text(text):
    tags = []
    low = text or ""
    for pattern, tag in FONT_RULES:
        flags = re.I if not pattern.startswith("^") else re.I | re.M
        if re.search(pattern, low, flags):
            tags.append(tag)
    return tags


# ---------------------------------------------------------------- evidence


def package_keys(row):
    """Extract package labels from CSV text for display only."""
    keys = []
    for url in (row.get("公开来源") or "").split(","):
        url = url.strip()
        m = re.search(r"/archive/([^/]+?)\.tar\.(xz|gz|bz2)$", url)
        if m:
            keys.append(m.group(1))
            continue
        m = re.search(r"/pkg/([^/?#]+)$", url)
        if m:
            keys.append(m.group(1))
    return keys


def font_declaration(path):
    """Return (strong text, weak text, tags, error) for one font file.

    ``strong`` comes from name ID 13/14, which exist to state the license.
    ``weak`` is name ID 0 plus the CFF ``Notice``: usually pure copyright,
    so it only counts when it carries an explicit license phrase.
    """
    faces = [0]
    if os.path.splitext(path)[1].lower() in (".ttc", ".otc"):
        faces = list(range(4))

    strong, weak, errors = [], [], []
    for face in faces:
        err = _read_face(path, face, strong, weak)
        if err:
            errors.append(err)
        elif face == 0 or not errors:
            break
    strong_text = " ".join(strong)
    weak_text = " ".join(weak)
    tags = norm_text(strong_text)
    if not tags and LICENSE_WORDS.search(weak_text):
        tags = norm_text(weak_text)
    return strong_text, weak_text, tags, "; ".join(errors[:1]) if not strong and not weak else ""


def _read_face(path, face, strong, weak):
    from fontTools.ttLib import TTFont

    try:
        font = TTFont(path, fontNumber=face, lazy=True)
    except Exception as err:  # noqa: BLE001
        return str(err)[:60]
    try:
        if "name" in font:
            for rec in font["name"].names:
                if rec.nameID in (13, 14, 0):
                    try:
                        text = rec.toUnicode()
                    except Exception:  # noqa: BLE001
                        continue
                    (strong if rec.nameID in (13, 14) else weak).append(text)
        if "CFF " in font:
            try:
                top = font["CFF "].cff.topDictIndex[0]
                notice = getattr(top, "Notice", None)
            except Exception:  # noqa: BLE001
                notice = None
            if notice:
                weak.append(str(notice))
    except Exception as err:  # noqa: BLE001
        return str(err)[:60]
    finally:
        font.close()
    return ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0)
    args = ap.parse_args()

    with CSV_PATH.open(encoding="utf-8-sig", newline="") as fh:
        rows = list(csv.DictReader(fh))
    if args.limit:
        rows = rows[:args.limit]

    report = []
    for row in rows:
        files = font_files(row)
        font_tags, blob_parts, errors = set(), [], []
        for path in files:
            strong, weak, tags, err = font_declaration(path)
            if err:
                errors.append(os.path.basename(path) + ": " + err)
            if tags:
                font_tags.update(tags)
            blob = strong or weak
            if blob:
                blob_parts.append(blob)

        csv_tag = norm_csv(row["字体的开源许可证"])
        font_tag = "|".join(sorted(font_tags))
        if not files:
            verdict = "未找到本地字体"
        elif errors:
            verdict = "文件读取失败"
        elif not font_tags:
            verdict = "本地证据不足"
        elif csv_tag in font_tags:
            verdict = "一致（字体声明）"
        else:
            verdict = "字体与CSV不符"

        evidence = " ".join(blob_parts)
        m = re.search(
            r"[^.]*\b(licen[cs]e[ds]?|licen[cs]ing)\b[^.]{0,160}", evidence, re.I)
        snippet = (m.group(0) if m else evidence[:160]).strip()
        snippet = re.sub(r"\s+", " ", snippet)[:180]

        report.append({
            "序号": row["序号"],
            "字体族名": row["字体族名"],
            "包名": row["包名"],
            "发行包": "; ".join(package_keys(row)),
            "本地字体文件数": len(files),
            "CSV许可证": row["字体的开源许可证"],
            "字体声明标签": font_tag,
            "字体原文": snippet,
            "判定": verdict,
            "备注": "; ".join(errors),
        })

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8-sig", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=list(report[0].keys()))
        writer.writeheader()
        writer.writerows(report)

    counts = {}
    for item in report:
        counts[item["判定"]] = counts.get(item["判定"], 0) + 1
    print("rows", len(report), "->", OUT_PATH)
    for key, value in sorted(counts.items(), key=lambda kv: -kv[1]):
        print("  %-14s %d" % (key, value))


if __name__ == "__main__":
    sys.exit(main())