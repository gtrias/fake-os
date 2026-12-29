"""Makes the bitmap-like lettering of FOOTPRINT and writes fonts.css. Not used by the page.

  python3 the-net-praetorian/lettering.py <dir>     needs fonttools and Pillow

The screens of the film are 640 x 480 with letters of one bit, without grey edges. Here open faces that look like the ones
in the frames are drawn at that size, and every lit pixel becomes a square of 64 units. At font-size 16px a square is one
pixel of the screen. <dir> holds the faces, from https://github.com/google/fonts (all SIL Open Font License 1.1)."""
import base64, io, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ASCII = "".join(chr(c) for c in range(32, 127))
MORE = "’“”–·é"
K, PX = 8, 64                      # drawn 8 times larger; font units for one pixel
# name: file, height of H in pixels, axes, width, slant, threshold, extra weight (in 1/8 pixel)
FACES = {
    "title": ("RussoOne-Regular", 15, None, 1.06, 0, 125, 0), "sub": ("RussoOne-Regular", 12, None, 1.0, 0, 135, 0), "label": ("RussoOne-Regular", 8, None, 1.0, 0, 120, 0),
    "body": ("Aldrich-Regular", 12, None, .93, 0, 120, 5), "menu": ("Aldrich-Regular", 11, None, .95, .2, 120, 4), "wide": ("Aldrich-Regular", 9, None, 1.12, 0, 110, 1),
    "hand": ("ArchitectsDaughter-Regular", 10, None, 1.08, 0, 100, 3), "button": ("ArchitectsDaughter-Regular", 8, None, 1.32, 0, 100, 5),
    "helv": ("Arimo", 12, [700], .86, 0, 120, 0), "sys": ("Arimo", 10, [700], 1, 0, 120, 0), "tiny": ("Arimo", 8, [500], .96, 0, 100, 0), "obl": ("Arimo", 17, [700], .95, .22, 120, 0), "obs": ("Arimo", 10, [700], 1.02, .2, 118, 0),
    "big": ("Inconsolata", 20, [700, 100], 1.04, 0, 120, 0), "cour": ("CourierPrime-Bold", 9, None, 1.2, 0, 112, 0), "mono": ("ShareTechMono-Regular", 9, None, 1.08, 0, 100, 1), "warn": ("ShareTechMono-Regular", 14, None, .94, 0, 105, 2), "hex": ("ShareTechMono-Regular", 8, None, 1, 0, 95, 0),
    "text": ("PT_Sans-Web-Regular", 9, None, 1.04, 0, 100, 1), "slant": ("PT_Sans-Web-Bold", 11, None, 1, .2, 115, 0), "name": ("ArchivoNarrow", 16, [700], 1, 0, 120, 0), "heavy": ("ArchivoBlack-Regular", 13, None, 1.16, .2, 125, 0), "tall": ("SixCaps", 46, None, 1.45, 0, 120, 0),
}
ONLY = {"tall": "EBMARSHTOWNGI "}  # one line only


def drawn(ft, ch, asc, h, wide, slant, limit, extra):
    """The lit pixels of one letter, as rows of booleans, with 4 columns free at the left."""
    im = Image.new("L", (int(ft.getlength(ch)) + 20 * K, h * K))
    ImageDraw.Draw(im).text((4 * K / wide, 0), ch, font=ft, fill=255)
    if extra:
        im = im.filter(ImageFilter.MaxFilter(3)) if extra < 3 else im.filter(ImageFilter.MaxFilter(extra // 2 * 2 + 1))
    im = im.transform((round(im.width * wide), im.height), Image.AFFINE, (1 / wide, slant / wide, -slant / wide * asc, 0, 1, 0), Image.BILINEAR)
    im = im.resize((round(im.width / K), h), Image.BOX)
    p = im.load()
    return [[p[x, y] > limit for x in range(im.width)] for y in range(h)]


def face(name, folder):
    file, cap, axes, wide, slant, limit, extra = FACES[name]
    path = os.path.join(folder, file + ".ttf")
    def at(size):
        ft = ImageFont.truetype(path, size)
        if axes:
            ft.set_variation_by_axes(axes)
        return ft
    size = 400 * cap / (lambda b: b[3] - b[1])(at(400).getbbox("H"))
    ft = at(size * K)
    base = -(-ft.getmetrics()[0] // K)          # rows above the baseline
    down = ft.getmetrics()[0] - base * K        # put the baseline between two rows
    h = base + -(-ft.getmetrics()[1] // K) + 2
    order, cmap, glyphs, metrics = [".notdef"], {}, {".notdef": TTGlyphPen(None).glyph()}, {".notdef": (512, 0)}
    for ch in sorted(set(ONLY.get(name, ASCII + MORE)) | {" "}):
        rows = drawn(ft, ch, base * K, h, wide, slant, limit, extra) if ch != " " else []
        open_runs, boxes = {}, []
        for y, row in enumerate(rows + [[]]):
            runs, x = set(), 0
            while x < len(row):
                if row[x]:
                    a = x
                    while x < len(row) and row[x]:
                        x += 1
                    runs.add((a, x))
                x += 1
            for r in [r for r in open_runs if r not in runs]:
                boxes.append((r[0] - 4, open_runs.pop(r), r[1] - 4, y))
            for r in runs:
                open_runs.setdefault(r, y)
        pen = TTGlyphPen(None)
        for a, top, b, bottom in boxes:
            pen.moveTo((a * PX, (base - top) * PX)); pen.lineTo((b * PX, (base - top) * PX)); pen.lineTo((b * PX, (base - bottom) * PX)); pen.lineTo((a * PX, (base - bottom) * PX)); pen.closePath()
        g = f"u{ord(ch):04X}"
        order.append(g); cmap[ord(ch)] = g; glyphs[g] = pen.glyph()
        metrics[g] = (max(1, round(ft.getlength(ch) * wide / K + (extra > 3 and .35))) * PX, min((b[0] for b in boxes), default=0) * PX)
    if name == "body":                          # figures of one width, so that the times stand in a column
        w = metrics["u0030"][0]
        for ch in "123456789":
            g = f"u{ord(ch):04X}"; move = (w - metrics[g][0]) // PX // 2 * PX
            glyphs[g].coordinates.translate((move, 0)); glyphs[g].recalcBounds(None); metrics[g] = (w, metrics[g][1] + move)
    fb = FontBuilder(16 * PX, isTTF=True)
    fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs); fb.setupHorizontalMetrics(metrics)
    up, low = base * PX, (h - base) * PX
    mid = (cap + 4) * PX                        # so that capitals stand in the middle of any line-height
    fb.setupHorizontalHeader(ascent=mid, descent=-4 * PX)
    fb.setupNameTable({"familyName": "Footprint " + name, "styleName": "Regular", "licenseDescription": "SIL Open Font License 1.1", "licenseInfoURL": "https://openfontlicense.org"})
    fb.setupOS2(version=4, sTypoAscender=mid, sTypoDescender=-4 * PX, sTypoLineGap=0, fsSelection=0xC0, usWinAscent=up, usWinDescent=low, sCapHeight=cap * PX); fb.setupPost(keepGlyphNames=False)
    out = io.BytesIO(); fb.font.flavor = "woff"; fb.font.save(out)
    return out.getvalue()


total, css = 0, """/* Lettering of FOOTPRINT, made by lettering.py: open faces redrawn as bitmaps of the size of a 640 x 480 screen.
   Modified versions under the SIL Open Font License 1.1 (https://openfontlicense.org), and still under it. Made from:
   Russo One (c) 2011-2012 Jovanny Lemonad; Aldrich (c) 2011 Matthew Desmond; Architects Daughter (c) 2010 Kimberly Geswein;
   Arimo (c) 2020 The Arimo Project Authors; Inconsolata (c) 2006 The Inconsolata Project Authors;
   Courier Prime (c) 2015 The Courier Prime Project Authors; Share Tech Mono (c) 2012 Carrois Type Design;
   PT Sans (c) 2010 ParaType Ltd.; Archivo Narrow (c) 2019 and Archivo Black (c) 2017 The Archivo Project Authors; Six Caps (c) 2010 Vernon Adams.
   Embedded, so that the page asks nothing from the network. */
"""
for name in FACES:
    data = face(name, sys.argv[1]); total += len(data)
    css += f'@font-face {{ font-family: "P {name}"; font-display: block; src: url(data:font/woff;base64,{base64.b64encode(data).decode()}) format("woff"); }}\n'
# The notes are paper, not a screen: the same hand, as it was drawn.
paper = subset.Subsetter(subset.Options(layout_features=[], notdef_outline=True))
font = TTFont(os.path.join(sys.argv[1], "ArchitectsDaughter-Regular.ttf"))
paper.populate(text=ASCII + MORE); paper.subset(font); font.flavor = "woff"
for r in font["name"].names:
    if r.nameID in (1, 3, 4, 6):
        r.string = "FootprintPaper"
out = io.BytesIO(); font.save(out); total += len(out.getvalue())
css += f'@font-face {{ font-family: "P paper"; font-display: block; src: url(data:font/woff;base64,{base64.b64encode(out.getvalue()).decode()}) format("woff"); }}\n'
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts.css"), "w") as f:
    f.write(css)
print(len(FACES) + 1, "faces,", total, "bytes")
