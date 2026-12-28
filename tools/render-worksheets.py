#!/usr/bin/env python3
"""Build the public, blank, offline worksheets. Run on macOS with ReportLab 4 and Pillow."""

import json
from pathlib import Path

from PIL import Image
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4, letter
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
FONTS = Path("/System/Library/Fonts/Supplemental")
ART = ROOT / "docs/assets/garden"
OUTPUT = ROOT / "docs/worksheets"
LANGUAGES = json.loads((ROOT / "tools/worksheets.json").read_text(encoding="utf-8"))

for key, name in {
    "Heading": "Georgia", "Italic": "Georgia Italic", "Brand": "Georgia Bold",
    "Body": "Arial", "CJK": "Arial Unicode"
}.items():
    pdfmetrics.registerFont(TTFont(key, str(FONTS / (name + ".ttf"))))

INK = "#103f41"
BODY = "#344f50"
ACCENT = "#136b62"
MARGIN = 45


def render(lang, kind, garden):
    strings = LANGUAGES[lang]
    item = strings[kind]
    east_asian = lang in ("ja", "ko")
    title_font = "CJK" if east_asian else "Heading"
    text_font = "CJK" if east_asian else "Body"
    w, h = letter if lang == "en" else A4
    right = w - MARGIN
    file = OUTPUT / lang / (kind + ".pdf")
    file.parent.mkdir(parents=True, exist_ok=True)
    pdf = Canvas(str(file), pagesize=(w, h), invariant=True, lang=lang)
    pdf.setAuthor("CycleBalance")
    pdf.setTitle(item["title"] + " | CycleBalance")
    pdf.setSubject(item["desc"])

    def text(x, top, label, font=text_font, size=11.5, color=BODY, limit=right):
        width = pdfmetrics.stringWidth(label, font, size)
        if x + width > limit + 0.01:
            raise ValueError(f"{file}: too wide at {top}: {label}")
        pdf.setFont(font, size)
        pdf.setFillColor(HexColor(color))
        pdf.drawString(x, h - top, label)
        return x + width

    def lines(x, top, label, size, max_lines=2):
        # Japanese has no inter-word spaces. Avoid starting a line on punctuation.
        if lang == "ja":
            result = [""]
            for char in label:
                if pdfmetrics.stringWidth(result[-1] + char, text_font, size) > right - x - size:
                    if char not in "。、？」":
                        result.append("")
                result[-1] += char
        else:
            result = simpleSplit(label, text_font, size, right - x)
        if len(result) > max_lines:
            raise ValueError(f"{file}: too many lines: {label}")
        for i, row in enumerate(result):
            text(x, top + i * (size + 3), row, size=size)
        return len(result)

    def field(name, label, x, top, width, height, length, single=False):
        # Only blank, printable text widgets. Never attach URLs, scripts or actions.
        assert MARGIN <= x and x + width <= right + 0.1 and top + height < h - 66
        pdf.setFillColor(HexColor("#f6f9f7"))
        pdf.setStrokeColor(HexColor("#9cb9ad"))
        pdf.setLineWidth(0.85)
        pdf.roundRect(x, h - top - height, width, height, 6, stroke=1, fill=1)
        pdf.acroForm.textfield(
            name=name, tooltip=label, value="", x=x+6, y=h-top-height+5,
            width=width-12, height=height-10, borderWidth=0,
            fillColor=HexColor("#f6f9f7"), textColor=HexColor(INK),
            fieldFlags="doNotScroll doNotSpellCheck" + ("" if single else " multiline"),
            annotationFlags="print", fontName="Helvetica", fontSize=11, maxlen=length
        )

    def rule(top):
        pdf.setStrokeColor(HexColor("#a5bfb4"))
        pdf.setLineWidth(0.8)
        pdf.line(MARGIN, h-top, right, h-top)

    with Image.open(ART / (garden + "-small.webp")) as im:
        pdf.drawImage(ImageReader(im), MARGIN-4, h-64, 34, 34, mask="auto")
    text(79, 54, "CycleBalance", "Brand", 16, INK)
    prefix = "" if lang == "en" else "/" + lang
    website = f"cyclebalance.app{prefix}/tools"
    text(right-pdfmetrics.stringWidth(website, "Body", 11), 52, website, "Body", 11, ACCENT)
    rule(76)
    if lang == "en":
        first, last = item["title"].rsplit(" ", 1)
        if kind == "visit":
            first, last = "Notes for", "my visit"
        end = text(MARGIN, 121, first+" ", title_font, 35, INK)
        text(end, 121, last, "Italic", 35, ACCENT)
    else:
        size = min(32, (right-MARGIN) / pdfmetrics.stringWidth(item["title"], title_font, 1))
        text(MARGIN, 121, item["title"], title_font, size, INK)

    if kind == "journal":
        lines(MARGIN, 147, item["intro"], 12)
        split = MARGIN + 123
        text(MARGIN, 191, item["date"], title_font, 14, INK, split-6)
        text(split, 191, item["note"], title_font, 17, INK)
        lines(split, 209, item["hint"], 10.5, 1)
        spacing = (h - 345) / 7
        for n in range(1, 8):
            y = 219 + (n-1) * spacing
            field(f"date{n}", f'{item["date"]} ({n})', MARGIN, y, split-MARGIN-10, spacing-8, 15, True)
            field(f"entry{n}", f'{item["note"]} ({n})', split, y, right-split, spacing-8, 65 if east_asian else 100)
        text(MARGIN, h-109, item["reflect"], title_font, 16, INK)
        field("reflection", item["reflect"], MARGIN, h-99, right-MARGIN, 31, 38 if east_asian else 76, True)
    else:
        lines(MARGIN, 147, strings["type"], 12)
        spacing = (h-238) / 4
        for n, (label, hint) in enumerate(item["prompts"]):
            y = 195 + n * spacing
            text(MARGIN, y-1, f"0{n+1}", "Italic", 15, "#92551b")
            text(80, y, label, title_font, 19, INK)
            count = lines(80, y+20, hint, 11.5)
            top = y + 32 + (count-1) * 14.5
            field(f"note{n+1}", label, 80, top, right-80, y+spacing-25-top, 100 if east_asian else 170)

    rule(h-55)
    lines(MARGIN, h-34, strings["footer"], 10.7, 1)
    pdf.showPage()
    pdf.save()


if __name__ == "__main__":
    for locale in LANGUAGES:
        for sheet, scene in [("visit", "blossom"), ("symptoms", "meadow"), ("journal", "woodland")]:
            render(locale, sheet, scene)
    print(f"Rendered {3*len(LANGUAGES)} blank worksheets.")
