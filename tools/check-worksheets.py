#!/usr/bin/env python3
"""Check the public worksheet downloads with pypdf, without editing the files."""

import json
from itertools import combinations
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
TRANSLATIONS = json.loads((ROOT / "tools/worksheets.json").read_text(encoding="utf-8"))
PUBLIC = ROOT / "docs/worksheets"


def check(file, lang, sheet):
    pdf = PdfReader(file, strict=True)
    catalog = pdf.trailer["/Root"]
    assert len(pdf.pages) == 1 and catalog["/Lang"] == lang
    assert not any(key in catalog for key in ("/OpenAction", "/AA", "/Names"))
    page = pdf.pages[0]
    assert "/AA" not in page
    text = "".join(page.extract_text().split())
    assert "".join(sheet["title"].split()) in text
    if "prompts" in sheet:
        expected = [pair[0] for pair in sheet["prompts"]]
        assert len(expected) == 4
    else:
        expected = [f"{sheet[key]} ({i})" for i in range(1, 8) for key in ("date", "note")]
        expected.append(sheet["reflect"])

    fields = pdf.get_fields()
    widgets = [ref.get_object() for ref in page["/Annots"]]
    assert len(widgets) == len(expected) == len(fields) == len(catalog["/AcroForm"]["/Fields"])
    assert not catalog["/AcroForm"].get("/XFA")
    assert [widget["/TU"] for widget in widgets] == expected
    assert len({widget["/T"] for widget in widgets}) == len(widgets)
    boxes = []
    for widget in widgets:
        assert widget["/Subtype"] == "/Widget" and widget["/FT"] == "/Tx"
        assert not any(key in widget for key in ("/A", "/AA"))
        assert widget["/V"] == fields[widget["/T"]]["/V"] == widget.get("/DV", "") == ""
        assert widget["/AP"]["/N"].get_object().get_data()
        assert widget["/F"] == 4 and not (widget["/Ff"] & 3)  # visible in print, editable, optional
        left, bottom, right, top = widget["/Rect"]
        assert 32 <= left < right <= page.mediabox.width-32
        assert 60 <= bottom < top <= page.mediabox.height-178
        boxes.append((left, bottom, right, top))
    for a, b in combinations(boxes, 2):
        assert a[2] <= b[0] or a[3] <= b[1] or a[0] >= b[2] or a[1] >= b[3]
    return len(widgets)


if __name__ == "__main__":
    files = {(PUBLIC / lang / (kind + ".pdf")): (lang, labels[kind])
             for lang, labels in TRANSLATIONS.items() for kind in ("visit", "symptoms", "journal")}
    assert set(PUBLIC.rglob("*.pdf")) == set(files)
    total = sum(check(file, *args) for file, args in files.items())
    print(f"Checked {len(files)} blank worksheets and {total} optional fields.")
