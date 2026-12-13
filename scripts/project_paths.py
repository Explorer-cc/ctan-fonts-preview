"""Project data paths shared by the site builder and the two font audits."""

from __future__ import annotations

import os
import stat
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def local_child(parent: Path, name: str) -> Path:
    """Add one component to a checked directory without following links or junctions."""
    if name in ("", ".", "..") or any(c in name for c in "/\\:"):
        raise ValueError(f"不是单个文件或目录名：{name!r}")
    path = parent / name
    try:
        info = path.lstat()
    except FileNotFoundError:
        return path  # Missing inputs and not-yet-created outputs are handled by the caller.
    if stat.S_ISLNK(info.st_mode) or getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT:
        raise ValueError(f"项目数据路径不能经过链接或重解析点：{path}")
    return path


CSV_PATH = local_child(ROOT, "font_families_list.csv")
FONT_ROOT = local_child(ROOT, "font-library")
OUTPUT = local_child(ROOT, "output")


def font_files(row: dict) -> list[str]:
    """Only the numbered directory identifies local files; CSV source paths are metadata."""
    directory = local_child(FONT_ROOT, f'{int(row["序号"]):03d}-{row["字体族名"]}')
    if not directory.is_dir():
        return []
    with os.scandir(directory) as entries:
        return sorted(
            entry.path for entry in entries
            if entry.name.lower().endswith((".otf", ".ttf", ".ttc", ".otc"))
            and entry.is_file(follow_symlinks=False)
        )
