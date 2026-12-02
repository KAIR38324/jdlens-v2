#!/usr/bin/env python3
"""Build the embedded PDF font subsets for browser-side export (F05).

Source: system Noto Sans CJK SC (SIL Open Font License 1.1) at
/usr/share/fonts/opentype/noto/NotoSansCJK-{Regular,Bold}.ttc — CFF outlines,
converted to TrueType (cu2qu) so the PDF writer can embed a plain
CIDFontType2 + Identity-H font where CID == Unicode codepoint and an explicit
CIDToGIDMap stream maps codepoints to subset glyph ids.

Outputs (committed, served from /fonts/pdf/):
  NotoSansSC-{Regular,Bold}.subset.ttf.z  zlib-deflated subset TTF. The zlib
    stream is embedded into the PDF as-is with /Filter /FlateDecode, so the
    browser never needs to inflate it.
  metrics.json  per-weight metrics + {codepoint: [gid, advanceWidth]} table,
    plus the uncompressed TTF length (FontFile2 /Length1).
  OFL.txt + README.md  license and provenance.

Subset charset: full GB2312 (incl. its symbol zones), ASCII, Latin-1
supplement, general punctuation (U+2000-206F), CJK symbols (U+3000-303F),
halfwidth/fullwidth forms (U+FF00-FF65). Characters outside the subset are
reported honestly by the exporter's preflight instead of rendering .notdef.

Usage: python3 apps/web/scripts/build-pdf-fonts.py
Requires: fonttools >= 4.38 (cu2qu pen), system Noto Sans CJK fonts.
"""

from __future__ import annotations

import argparse
import io
import json
import shutil
import zlib
from pathlib import Path

from fontTools import subset
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTCollection, TTFont, newTable
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "fonts" / "pdf"
SOURCES = {
    "Regular": "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
    "Bold": "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
}


def build_charset() -> str:
    chars: set[str] = set()
    # Full GB2312 (hanzi zones + symbol zones; decode errors = unassigned).
    for hi in range(0xA1, 0xF8):
        for lo in range(0xA1, 0xFF):
            try:
                chars.add(bytes([hi, lo]).decode("gb2312"))
            except UnicodeDecodeError:
                continue
    # ASCII printable, Latin-1 supplement, general punctuation,
    # CJK symbols & punctuation, halfwidth/fullwidth forms.
    for start, end in (
        (0x0020, 0x007F),
        (0x00A0, 0x0100),
        (0x2000, 0x2070),
        (0x3000, 0x3040),
        (0xFF00, 0xFF66),
    ):
        chars.update(chr(cp) for cp in range(start, end))
    return "".join(sorted(chars))


def cff_to_truetype(font: TTFont, max_err: float = 1.0) -> None:
    """In-place CFF -> TrueType conversion (the standard otf2ttf recipe)."""
    glyph_order = font.getGlyphOrder()
    glyph_set = font.getGlyphSet()
    glyf = newTable("glyf")
    glyf.glyphOrder = glyph_order
    glyf.glyphs = {}
    for name in glyph_order:
        pen = TTGlyphPen(glyph_set)
        glyph_set[name].draw(Cu2QuPen(pen, max_err, reverse_direction=True))
        glyf.glyphs[name] = pen.glyph()
    font["glyf"] = glyf
    font["loca"] = newTable("loca")
    maxp = font["maxp"]
    maxp.tableVersion = 0x00010000
    maxp.maxZones = 1
    maxp.maxTwilightPoints = 0
    maxp.maxStorage = 0
    maxp.maxFunctionDefs = 0
    maxp.maxInstructionDefs = 0
    maxp.maxStackElements = 0
    maxp.maxSizeOfInstructions = 0
    maxp.maxComponentElements = 0
    for tag in ("CFF ", "VORG"):
        if tag in font:
            del font[tag]
    font.sfntVersion = "\x00\x01\x00\x00"


def subset_font(font: TTFont, text: str) -> None:
    opts = subset.Options()
    opts.hinting = False  # outlines only; print rendering does not need hints
    opts.notdef_outline = True
    opts.recalc_bounds = True
    opts.recalc_average_width = True
    opts.prune_unicode_ranges = True
    opts.name_IDs = ["*"]  # keep copyright/license name entries (OFL requires)
    subsetter = subset.Subsetter(opts)
    subsetter.populate(text=text)
    subsetter.subset(font)


def extract_metrics(font: TTFont) -> dict:
    head, hhea, hmtx = font["head"], font["hhea"], font["hmtx"]
    os2 = font["OS/2"]
    cmap = font.getBestCmap() or {}
    glyphs: dict[str, list[int]] = {}
    for cp, glyph_name in sorted(cmap.items()):
        if cp > 0xFFFF:  # Identity-H BMP-only writer; skip SIP by design
            continue
        glyphs[str(cp)] = [font.getGlyphID(glyph_name), hmtx[glyph_name][0]]
    post = font["post"]
    return {
        "postScriptName": font["name"].getDebugName(6),
        "unitsPerEm": head.unitsPerEm,
        "ascent": hhea.ascent,
        "descent": hhea.descent,
        "capHeight": getattr(os2, "sCapHeight", None) or hhea.ascent,
        "bbox": [head.xMin, head.yMin, head.xMax, head.yMax],
        "italicAngle": int(getattr(post, "italicAngle", 0)),
        "stemV": 80,
        "flags": 4,  # Symbolic (CID-keyed embedding, non-Latin charset)
        "glyphs": glyphs,
    }


def build_serif(source: Path, license_path: Path) -> None:
    sans = json.loads((OUT / "metrics.json").read_text(encoding="utf-8"))
    codepoints = {int(cp) for weight in sans.values() for cp in weight["glyphs"]}
    font = TTFont(source)
    missing = codepoints - set(font.getBestCmap() or {})
    if missing:
        raise ValueError(f"Noto Serif SC is missing {len(missing)} codepoints from the existing PDF font range")
    subset_font(font, "".join(map(chr, sorted(codepoints))))
    static_font = instantiateVariableFont(font, {"wght": 600}, inplace=True, updateFontNames=True)
    buffer = io.BytesIO()
    static_font.save(buffer)
    raw = buffer.getvalue()
    compressed = zlib.compress(raw, 9)
    metrics = extract_metrics(TTFont(io.BytesIO(raw)))
    if set(map(int, metrics["glyphs"])) != codepoints:
        raise ValueError("The serif subset does not match the existing PDF font range")
    metrics.update(ttfLength=len(raw), deflatedLength=len(compressed))
    (OUT / "NotoSerifSC-SemiBold.subset.ttf.z").write_bytes(compressed)
    (OUT / "serif-metrics.json").write_text(json.dumps(metrics, separators=(",", ":")), encoding="utf-8")
    shutil.copyfile(license_path, OUT / "OFL-NotoSerifSC.txt")
    print(f"Noto Serif SC: {len(codepoints)} glyphs, deflated {len(compressed) / 1e6:.2f}MB")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--serif-source", type=Path, help="Noto Serif SC variable TrueType file")
    parser.add_argument("--serif-license", type=Path, help="SIL Open Font License supplied with the serif font")
    args = parser.parse_args()
    if args.serif_source or args.serif_license:
        if not args.serif_source or not args.serif_license:
            parser.error("--serif-source and --serif-license must be supplied together")
        build_serif(args.serif_source, args.serif_license)
        return
    OUT.mkdir(parents=True, exist_ok=True)
    charset = build_charset()
    metrics: dict[str, dict] = {}
    for weight, source in SOURCES.items():
        collection = TTCollection(source)
        font = next(
            f
            for f in collection.fonts
            if (f["name"].getDebugName(4) or "").replace(" Bold", "") == "Noto Sans CJK SC"
        )
        subset_font(font, charset)
        cff_to_truetype(font)
        ttf_path = OUT / f"NotoSansSC-{weight}.subset.ttf"
        font.save(ttf_path)
        raw = ttf_path.read_bytes()
        (OUT / f"NotoSansSC-{weight}.subset.ttf.z").write_bytes(zlib.compress(raw, 9))
        ttf_path.unlink()
        entry = extract_metrics(font)
        entry["ttfLength"] = len(raw)
        entry["deflatedLength"] = len(zlib.compress(raw, 9))
        metrics[weight.lower()] = entry
        print(
            f"{weight}: {len(entry['glyphs'])} glyphs, "
            f"ttf {len(raw)/1e6:.2f}MB, deflated {entry['deflatedLength']/1e6:.2f}MB"
        )
    (OUT / "metrics.json").write_text(json.dumps(metrics, separators=(",", ":")))
    print(f"metrics.json: {(OUT / 'metrics.json').stat().st_size/1e3:.0f}KB")


if __name__ == "__main__":
    main()
