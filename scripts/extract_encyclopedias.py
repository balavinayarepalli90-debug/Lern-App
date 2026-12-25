#!/usr/bin/env python3
"""Extract the 11 RAG encyclopedias into subject-isolated page records."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from pypdf import PdfReader

SUBJECTS = {
    "BIO": {
        "subjectId": "biology",
        "titleDe": "Biologie-Enzyklopädie",
        "titleEn": "Biology Encyclopedia",
    },
    "DEU": {
        "subjectId": "german",
        "titleDe": "Deutsch-Enzyklopädie",
        "titleEn": "German Encyclopedia",
    },
    "ENG": {
        "subjectId": "english",
        "titleDe": "Englisch-Enzyklopädie",
        "titleEn": "English Encyclopedia",
    },
    "FRZ": {
        "subjectId": "french",
        "titleDe": "Französisch-Enzyklopädie",
        "titleEn": "French Encyclopedia",
    },
    "GEO": {
        "subjectId": "geography",
        "titleDe": "Geografie-Enzyklopädie",
        "titleEn": "Geography Encyclopedia",
    },
    "HIST": {
        "subjectId": "history",
        "titleDe": "Geschichte-Enzyklopädie",
        "titleEn": "History Encyclopedia",
    },
    "LER": {
        "subjectId": "ler",
        "titleDe": "LER-Enzyklopädie",
        "titleEn": "LER Encyclopedia",
    },
    "MATH": {
        "subjectId": "math",
        "titleDe": "Mathematik-Enzyklopädie",
        "titleEn": "Math Encyclopedia",
    },
    "PB": {
        "subjectId": "politische_bildung",
        "titleDe": "Politik-Enzyklopädie",
        "titleEn": "Politics Encyclopedia",
    },
    "PHYS": {
        "subjectId": "physics",
        "titleDe": "Physik-Enzyklopädie",
        "titleEn": "Physics Encyclopedia",
    },
    "WAT": {
        "subjectId": "wat",
        "titleDe": "WAT-Enzyklopädie",
        "titleEn": "WAT Encyclopedia",
    },
}

CARD_ID_RE = re.compile(
    r"\b(?:BIO|DEU|ENG|FRZ|GEO|HIST|LER|MATH|PB|PHYS|WAT)-\d{2}(?:-\d{2}){0,3}\b"
)
FOOTER_RE = re.compile(
    r"(?:Page|Seite)\s+\d+\s+of\s+\d+\s*$",
    re.IGNORECASE | re.MULTILINE,
)


def subject_code_from_name(name: str) -> str | None:
    prefix = name.split("_", 1)[0].upper()
    return prefix if prefix in SUBJECTS else None


def clean_page_text(raw: str) -> str:
    text = raw.replace("\u00a0", " ").replace("\r", "\n")
    text = FOOTER_RE.sub("", text)
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in text.split("\n")]
    collapsed: list[str] = []
    blank = False
    for line in lines:
        if not line:
            if not blank and collapsed:
                collapsed.append("")
            blank = True
            continue
        collapsed.append(line)
        blank = False
    return "\n".join(collapsed).strip()


def extract_pdf(pdf_path: Path) -> dict:
    code = subject_code_from_name(pdf_path.name)
    if not code:
        raise SystemExit(f"Unknown encyclopedia file: {pdf_path.name}")
    meta = SUBJECTS[code]
    reader = PdfReader(str(pdf_path))
    pages = []
    card_ids: set[str] = set()
    for index, page in enumerate(reader.pages, start=1):
        text = clean_page_text(page.extract_text() or "")
        ids = sorted(set(CARD_ID_RE.findall(text)))
        card_ids.update(ids)
        pages.append(
            {
                "page": index,
                "cardIds": ids,
                "text": text,
            }
        )
    return {
        "subjectId": meta["subjectId"],
        "code": code,
        "titleDe": meta["titleDe"],
        "titleEn": meta["titleEn"],
        "sourceFile": pdf_path.name.split("_RAG_")[0] + "_RAG.pdf",
        "pageCount": len(pages),
        "cardCount": len(card_ids),
        "pages": pages,
    }


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Usage: extract_encyclopedias.py <pdf-dir> <out-dir>")
    pdf_dir = Path(sys.argv[1])
    out_dir = Path(sys.argv[2])
    out_dir.mkdir(parents=True, exist_ok=True)

    books = []
    for pdf_path in sorted(pdf_dir.glob("*Encyclopedia*.pdf")):
        book = extract_pdf(pdf_path)
        out_path = out_dir / f"{book['subjectId']}.json"
        out_path.write_text(json.dumps(book, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        books.append(
            {
                "subjectId": book["subjectId"],
                "code": book["code"],
                "titleDe": book["titleDe"],
                "titleEn": book["titleEn"],
                "sourceFile": book["sourceFile"],
                "pageCount": book["pageCount"],
                "cardCount": book["cardCount"],
                "file": out_path.name,
            }
        )
        print(
            f"{book['code']}: {book['pageCount']} pages, {book['cardCount']} cards -> {out_path.name}"
        )

    if len(books) != 11:
        raise SystemExit(f"Expected 11 encyclopedias, found {len(books)}")

    index = {
        "databaseId": "lernheft-db",
        "collection": "encyclopedias",
        "subjects": books,
    }
    (out_dir / "index.json").write_text(
        json.dumps(index, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
