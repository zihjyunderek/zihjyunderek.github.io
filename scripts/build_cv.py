"""Generate the one-page CVs: English for the site, Chinese for the repository.

The CVs are build artifacts: the wording is in ``scripts/cv/cv.yaml`` (English)
and ``scripts/cv/cv_zh.yaml`` (Chinese), the shared layout in
``scripts/cv/cv.typ``, and this script compiles them with Typst.

    uv run python scripts/build_cv.py

The English CV goes to ``public/cv/`` and is published with the site. The
Chinese CV goes to ``docs/cv/``, which the site build does not read.

The build fails when a typeface or a character is missing or a CV runs past
one page, so neither a blank glyph nor a second page can ship. Unchanged CVs
rebuild byte for byte.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import typst
from fontTools.ttLib import TTFont

SCRIPTS_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPTS_DIR.parent
SOURCE = SCRIPTS_DIR / "cv" / "cv.typ"
WORDING = {"en": SCRIPTS_DIR / "cv" / "cv.yaml", "zh": SCRIPTS_DIR / "cv" / "cv_zh.yaml"}
FONT_DIR = SCRIPTS_DIR / "fonts"
FONT_FILES = (
    "SourceSans3-Regular.ttf",
    "SourceSerif4-Semibold.ttf",
    "SourceSerif4Display-Semibold.ttf",
    "CVSansTC-Regular.ttf",
    "CVSansTC-SemiBold.ttf",
)
OUTPUTS = {
    "en": REPO_ROOT / "public" / "cv" / "ZihJyunHuang_CV_en.pdf",
    "zh": REPO_ROOT / "docs" / "cv" / "ZihJyunHuang_CV_zh.pdf",
}


def check_fonts() -> None:
    """Stop when a bundled typeface is missing."""
    missing = [name for name in FONT_FILES if not (FONT_DIR / name).exists()]
    if missing:
        raise FileNotFoundError(f"Missing in {FONT_DIR}: {', '.join(missing)}")


def find_missing_characters(lang: str) -> list[str]:
    """Return the characters of one wording file that no bundled font can draw.

    CV Sans TC is a subset of IBM Plex Sans TC: the 5,401 common Big5 characters,
    Latin and punctuation. Typst leaves a blank box for anything else, silently.
    """
    covered = {code for name in FONT_FILES for code in TTFont(FONT_DIR / name, lazy=True).getBestCmap()}
    lines = WORDING[lang].read_text(encoding="utf-8").splitlines()
    text = "".join(line for line in lines if not line.startswith("#"))
    return sorted({char for char in text if ord(char) not in covered})


def build(lang: str, output: Path) -> bool:
    """Compile one CV and write it when it fits on one page."""
    missing = find_missing_characters(lang)
    if missing:
        print(f"  ! {lang}: no glyph for {' '.join(missing)} in {FONT_DIR.name}/.", file=sys.stderr)
        return False

    options = {
        "root": str(SOURCE.parent),
        "font_paths": [str(FONT_DIR)],
        "ignore_system_fonts": True,
        "sys_inputs": {"lang": lang},
    }
    pages = json.loads(typst.query(str(SOURCE), "<pages>", field="value", one=True, **options))
    if pages != 1:
        print(f"  ! {lang}: {pages} pages. Shorten its wording in scripts/cv/.", file=sys.stderr)
        return False

    pdf = typst.compile(str(SOURCE), **options)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(pdf)
    print(f"  > {lang}: {output.relative_to(REPO_ROOT).as_posix()} ({len(pdf) / 1024:.1f} KB)")
    return True


def main() -> int:
    """Build every CV; report a failure after trying them all."""
    print("\n--- Build CVs ---")
    check_fonts()
    results = [build(lang, output) for lang, output in OUTPUTS.items()]
    return 0 if all(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
