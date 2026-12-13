"""Build the offline PDF font from the licensed Noto inputs in fonts/README.md.

Usage: python scripts/build-packet-font.py NotoSansCJKsc-VF.ttf
Requires fonttools. No season data is read.
"""
import hashlib
import sys
from pathlib import Path
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

fonts = Path(__file__).resolve().parents[1] / "apps/desktop/public/fonts"
source = Path(sys.argv[1])
source_hash = hashlib.sha256(source.read_bytes()).hexdigest()
expected_hash = "990c807e79c25662a5a9ecf7f971baeb2bf2eab9a559e5ecf15cdfdb8561d21f"
if source_hash != expected_hash:
    raise SystemExit("CJK source checksum does not match fonts/README.md")

base = TTFont(fonts / "NotoSans-Regular.ttf", recalcTimestamp=False)
cjk = TTFont(source)
assert base["head"].unitsPerEm == cjk["head"].unitsPerEm == 1000
glyphs = cjk.getGlyphSet(location={"wght": 400})
known = base.getBestCmap()
order = list(base.getGlyphOrder())
new_cmap = {}
for code, name in sorted(cjk.getBestCmap().items()):
    # jsPDF's Unicode TrueType encoder accepts BMP code units. Preserve the
    # original Noto Sans outlines and advance widths wherever they exist.
    if code in known or code > 0xFFFF or 0xD800 <= code <= 0xF8FF:
        continue
    glyph_name = f"packet{code:04X}"
    # Expand components so all outlines refer only to glyphs in the result.
    outline = DecomposingRecordingPen(glyphs)
    glyph = glyphs[name]
    glyph.draw(outline)
    pen = TTGlyphPen(None)
    outline.replay(pen)
    item = pen.glyph()
    item.recalcBounds(base["glyf"])
    base["glyf"][glyph_name] = item
    base["hmtx"][glyph_name] = (round(glyph.width), getattr(item, "xMin", 0))
    order.append(glyph_name)
    new_cmap[code] = glyph_name
base.setGlyphOrder(order)
for table in base["cmap"].tables:
    if table.isUnicode() and table.format in (4, 12):
        table.cmap.update(new_cmap)
for record in base["name"].names:
    names = {1: "Operation Santa Packet", 3: "Operation Santa Packet Regular 1",
             4: "Operation Santa Packet Regular", 6: "OperationSantaPacket-Regular",
             16: "Operation Santa Packet"}
    if record.nameID in names:
        record.string = names[record.nameID].encode(record.getEncoding())
base.save(fonts / "OperationSantaPacket.ttf")
print(f"Added {len(new_cmap)} code points to the original print font.")
