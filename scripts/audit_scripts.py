#!/usr/bin/env python3
"""Audit the 文字系统 column: does a font actually cover a script well enough
to set real text in it?

Reads every member font of font_families_list.csv from ./font-library/, tests the
Unicode cmap against a core character set per writing system, and reports which
current labels fail. Evidence goes to output/analysis/script_coverage.json;
nothing is written to the CSV here.

Usage (project root):  python scripts/audit_scripts.py [--verbose]
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import sys
from collections import Counter, defaultdict

from fontTools.ttLib import TTFont

if __package__:
    from .project_paths import CSV_PATH, OUTPUT, ROOT, font_files, local_child
else:
    from project_paths import CSV_PATH, OUTPUT, ROOT, font_files, local_child

OUT = local_child(local_child(OUTPUT, "analysis"), "script_coverage.json")

# --- core character sets: what "can set a paragraph in this script" means ---
LATIN_CORE = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
GREEK_CORE = "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρστυφχψω"
CYRILLIC_CORE = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя"
ARABIC_CORE = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي"
HEBREW_CORE = "אבגדהוזחטיכלמנסעפצקרשתךםןףץ"

# alphabetic groups are judged per constituent script: characters must sit in
# one script, not be sprinkled across several.
GROUP_TAGS = {
    "印度系": {"Deva", "Beng", "Guru", "Gujr", "Orya", "Taml", "Telu", "Knda", "Mlym", "Sinh", "Sidd"},
    "东南亚": {"Thai", "Laoo", "Khmr", "Mymr", "Tibt", "Tglg", "Thaa", "Tale", "Bugi", "Cham", "Rjng", "Kali"},
    "古文字/其他": {"Armn", "Geor", "Ethi", "Cher", "Cans", "Runr", "Goth", "Ogam", "Xsux", "Ugar",
                     "Xpeo", "Hluw", "Lydi", "Avst", "Hung", "Linb", "Ital", "Brai", "Lisu", "Vaii",
                     "Nkoo", "Osma", "Sgnw", "Tfng", "Bamu", "Cprt", "Phli", "Phlp", "Prti", "Samr",
                     "Mero", "Mani", "Thaa", "Cari", "Lydi", "Narb", "Palm", "Hatr"},
}

# minimum coverage: a font must reach this share of the core set, and the
# absolute counts keep tiny "one glyph" crumbs from ever qualifying.
# Alphabetic scripts need the whole basic alphabet, not a few shared letters:
# Latin A-Z a-z, Greek 24 + 24, Cyrillic 33 + 33, Arabic 28 letters,
# Hebrew 22 letters + 5 final forms.
RULES = {
    "拉丁": {"kind": "core", "core": LATIN_CORE, "ratio": 1.0},
    "希腊": {"kind": "core", "core": GREEK_CORE, "ratio": 1.0},
    "西里尔": {"kind": "core", "core": CYRILLIC_CORE, "ratio": 1.0},
    "阿拉伯": {"kind": "core", "core": ARABIC_CORE, "ratio": 1.0},
    "希伯来": {"kind": "core", "core": HEBREW_CORE, "ratio": 1.0},
    "印度系": {"kind": "group", "min": 40},
    "东南亚": {"kind": "group", "min": 40},
    "古文字/其他": {"kind": "group", "min": 25},
    "中文": {"kind": "han", "min_han": 3000, "min_bopo": 35, "min_yi": 500},
    "日文": {"kind": "kana", "min_hira": 80, "min_kana": 80, "min_han": 1000},
    "韩文": {"kind": "hangul", "min_hang": 1000},
}

TAG_OF_SCRIPT = {
    "Latn": "拉丁", "Grek": "希腊", "Copt": "希腊", "Cyrl": "西里尔", "Glag": "西里尔",
    "Hani": "中文", "Bopo": "中文", "Yiii": "中文", "Hira": "日文", "Kana": "日文",
    "Hang": "韩文", "Hebr": "希伯来",
}


def script_group(sc: str) -> str | None:
    if sc in TAG_OF_SCRIPT:
        return TAG_OF_SCRIPT[sc]
    for tag, members in GROUP_TAGS.items():
        if sc in members:
            return tag
    return None


def cmap_codepoints(path: str) -> tuple[set[int], str]:
    try:
        font = TTFont(path, fontNumber=0, lazy=True)
        cps: set[int] = set()
        uni = 0
        for t in font["cmap"].tables:
            if t.isUnicode():
                uni += 1
                cps |= set(t.cmap.keys())
        font.close()
        return cps, ("ok" if uni else "no-unicode-cmap")
    except Exception as exc:  # unreadable file
        return set(), "read-failed: %s" % exc.__class__.__name__


def coverage(cps: set[int]) -> dict:
    """Characters per script, plus the core-set hits that decide each label."""
    per_script: Counter[str] = Counter()
    for cp in cps:
        if cp < 0 or cp > 0x10FFFF or 0xD800 <= cp <= 0xDFFF:
            continue
        try:
            ch = chr(cp)
            sc = __import__("fontTools.unicodedata", fromlist=["script"]).script(ch)
        except Exception:
            continue
        per_script[sc] += 1

    out = {"scripts": dict(per_script), "core": {}}
    for tag, rule in RULES.items():
        if rule["kind"] == "core":
            core = rule["core"]
            hit = sum(1 for ch in core if ord(ch) in cps)
            out["core"][tag] = {"hit": hit, "total": len(core),
                                "pass": hit / len(core) >= rule["ratio"]}
        elif rule["kind"] == "group":
            members = GROUP_TAGS[tag]
            best = max(((sc, n) for sc, n in per_script.items() if sc in members),
                       key=lambda kv: kv[1], default=("", 0))
            out["core"][tag] = {"best_script": best[0], "count": best[1],
                                "pass": best[1] >= rule["min"]}
        elif rule["kind"] == "han":
            han, bopo, yi = per_script.get("Hani", 0), per_script.get("Bopo", 0), per_script.get("Yiii", 0)
            ok = han >= rule["min_han"] or bopo >= rule["min_bopo"] or yi >= rule["min_yi"]
            out["core"][tag] = {"Hani": han, "Bopo": bopo, "Yiii": yi, "pass": ok}
        elif rule["kind"] == "kana":
            hira, kana, han = per_script.get("Hira", 0), per_script.get("Kana", 0), per_script.get("Hani", 0)
            ok = hira >= rule["min_hira"] and kana >= rule["min_kana"] and han >= rule["min_han"]
            out["core"][tag] = {"Hira": hira, "Kana": kana, "Hani": han, "pass": ok}
        elif rule["kind"] == "hangul":
            hang = per_script.get("Hang", 0)
            out["core"][tag] = {"Hang": hang, "pass": hang >= rule["min_hang"]}
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--verbose", action="store_true")
    args = ap.parse_args()

    with CSV_PATH.open(encoding="utf-8-sig", newline="") as fh:
        rows = list(csv.DictReader(fh))
    report: dict[str, dict] = {}

    for i, row in enumerate(rows, 1):
        no, family = row["序号"], row["字体族名"]
        files = font_files(row)
        if not files:
            report[no] = {"family": family, "current": row["文字系统"], "files": [],
                          "status": "no-file", "core": {}, "proposed": None}
            continue
        # union of members: a label is supported if any single member qualifies
        best = {"core": {}, "scripts": {}}
        statuses = []
        for path in files:
            cps, status = cmap_codepoints(path)
            statuses.append(status)
            cov = coverage(cps)
            for tag, rec in cov["core"].items():
                prev = best["core"].get(tag)
                if prev is None or (rec.get("pass") and not prev.get("pass")):
                    best["core"][tag] = rec
        report[no] = {
            "family": family,
            "current": row["文字系统"],
            "files": [os.path.relpath(f, ROOT) for f in files],
            "status": ",".join(sorted(set(statuses))),
            "core": best["core"],
            "proposed": None,
        }
        if args.verbose:
            print("%3s %-40s %s" % (i, family[:40], report[no]["status"]), file=sys.stderr)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(report, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("wrote", os.path.relpath(OUT, ROOT), "rows", len(report))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())