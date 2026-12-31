"""Draws the lettering of FOOTPATH and writes fonts.css. Not used by the page.

  python3 cuff-links/lettering.py <NotoSans-Regular.ttf>     needs fonttools, brotli and shapely

Two faces of our own, as strokes: "Footpath Line" for the titles (tall capitals, low small capitals, broken
strokes) and "Footpath Mono" for figures and column heads (square, fixed width, in two weights). The text face is a
subset of Noto Sans (SIL Open Font License 1.1)."""
import base64, io, math, os, sys
from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from shapely.geometry import LineString, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union


def soft(points, r, closed=False):
    """A polyline with its corners rounded; a point (x, y, 0) stays sharp."""
    n, out = len(points), []
    for i, p in enumerate(points):
        if not closed and i in (0, n - 1):
            out.append(p[:2]); continue
        a, b = points[i - 1], points[(i + 1) % n]
        rr = r if len(p) < 3 else p[2]
        da, db = math.dist(a[:2], p[:2]), math.dist(b[:2], p[:2])
        t = min(rr, da / 2, db / 2)
        if t < 1:
            out.append(p[:2]); continue
        s = [p[k] + (a[k] - p[k]) * t / da for k in (0, 1)]
        e = [p[k] + (b[k] - p[k]) * t / db for k in (0, 1)]
        for j in range(7):
            u = j / 6
            out.append(tuple((1 - u) ** 2 * s[k] + 2 * u * (1 - u) * p[k] + u * u * e[k] for k in (0, 1)))
    if closed:
        out.append(out[0])
    return out


def parse(text, r):
    """'x,y x,y / x,y …' strokes; a trailing z closes one; x,y,0 is a sharp corner; a lone point is a dot."""
    lines = []
    for part in text.split("/"):
        words = part.split()
        closed = words[-1] == "z"
        pts = [tuple(float(v) for v in w.split(",")) for w in words if w != "z"]
        if len(pts) == 1:
            pts.append((pts[0][0], pts[0][1] + 1))
        lines.append(soft(pts, r, closed))
    return lines


def build(name, glyphs, widths, weight, r, cap, xheight, css_weight=400):
    order, cmap, drawn, metrics = [".notdef", "space"], {32: "space"}, {}, {}
    empty = TTGlyphPen(None).glyph()
    drawn[".notdef"] = drawn["space"] = empty
    metrics[".notdef"] = metrics["space"] = (widths(" ", 0), 0)
    for ch, text in glyphs.items():
        g = f"u{ord(ch):04X}"
        lines = parse(text, r)
        shape = unary_union([LineString(l).buffer(weight / 2, cap_style="flat" if len(l) > 2 or l[0][1] != l[1][1] - 1 else "square", join_style="round", quad_segs=4) for l in lines]).simplify(1.2)
        pen = TTGlyphPen(None)
        polys = shape.geoms if hasattr(shape, "geoms") else [shape]
        for poly in polys:
            poly = orient(poly, -1)
            for ring in [poly.exterior, *poly.interiors]:
                pts = [(round(x), round(y)) for x, y in ring.coords[:-1]]
                pen.moveTo(pts[0])
                for p in pts[1:]:
                    pen.lineTo(p)
                pen.closePath()
        order.append(g); cmap[ord(ch)] = g; drawn[g] = pen.glyph()
        right = max(x for l in lines for x, _ in l)
        metrics[g] = (widths(ch, right), round(shape.bounds[0]))
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(drawn)
    fb.setupHorizontalMetrics(metrics); fb.setupHorizontalHeader(ascent=880, descent=-220)
    fb.setupNameTable({"familyName": name, "styleName": "Regular"})
    fb.setupOS2(sTypoAscender=880, sTypoDescender=-220, usWinAscent=880, usWinDescent=220, sCapHeight=cap, sxHeight=xheight, usWeightClass=css_weight)
    fb.setupPost()
    out = io.BytesIO(); fb.font.flavor = "woff2"; fb.font.save(out)
    return out.getvalue()


# Titles. Capitals 720 high; the small ones 470, some with a stem that goes up or down. The gaps are drawn.
LINE = {
    "A": "0,0 210,720,0 420,0 / 130,205 330,205", "B": "0,0 0,720 / 60,720 330,720 330,395 90,395 / 175,395 380,395 380,0 0,0",
    "C": "390,640 300,720 0,720 0,0 300,0 390,80", "D": "0,650 0,0 / 0,720 390,720 390,0 70,0",
    "E": "370,720 0,720 0,0 370,0 / 70,380 300,380", "F": "370,720 0,720 0,0 / 70,380 300,380",
    "G": "390,640 300,720 0,720 0,0 390,0 390,330 230,330", "H": "0,0 0,720 / 400,0 400,720 / 70,370 400,370",
    "I": "0,0 0,720", "J": "260,720 260,0 0,0 0,140", "K": "0,0 0,720 / 370,720 60,350,0 390,0", "L": "0,720 0,0 360,0",
    "M": "0,0 0,720,0 245,260,0 490,720,0 490,0", "N": "0,0 0,720,0 400,0,0 400,650", "O": "150,720 0,720 0,0 440,0 440,720 220,720",
    "P": "0,0 0,650 / 0,720 370,720 370,330 70,330", "Q": "0,0 0,720 430,720 430,0 z / 270,150 470,-70",
    "R": "0,0 0,650 / 0,720 370,720 370,350 70,350 / 190,350 390,0", "S": "370,640 290,720 0,720 0,390 380,390 380,0 60,0 0,70",
    "T": "0,720 440,720 / 220,650 220,0", "U": "0,720 0,0 400,0 400,720", "V": "0,720 205,0,0 410,720",
    "W": "0,720 150,0,0 290,560,0 430,0,0 580,720", "X": "0,0 400,720 / 0,720 165,425 / 235,295 400,0", "Y": "0,720 200,350,0 400,720 / 200,290 200,0",
    "Z": "0,720 390,720,0 0,0,0 390,0",
    "a": "0,0 165,470,0 330,0 / 100,140 262,140", "b": "0,720 0,0 300,0 300,430 70,430", "c": "300,410 240,470 0,470 0,0 240,0 300,60",
    "d": "300,720 300,0 0,0 0,430 230,430", "e": "0,245 290,245 290,470 0,470 0,0 290,0", "f": "290,470 0,470 0,0 / 70,250 230,250",
    "g": "300,410 240,470 0,470 0,0 300,0 300,220 170,220", "h": "0,0 0,720 / 70,430 300,430 300,0", "i": "0,0 0,470 / 0,650",
    "j": "130,470 130,-170 0,-170 / 130,650", "k": "0,0 0,720 / 280,470 50,235,0 300,0", "l": "0,720 0,0 150,0",
    "m": "0,0 0,470,0 190,150,0 380,470,0 380,0", "n": "0,0 0,470,0 310,0,0 310,470", "o": "110,470 0,470 0,0 340,0 340,470 180,470",
    "p": "0,-190 0,400 / 0,470 300,470 300,40 70,40", "q": "300,-190 300,470 0,470 0,40 230,40", "r": "0,0 0,400 / 0,470 290,470 290,220 70,220 / 150,220 310,0",
    "s": "290,410 230,470 0,470 0,250 300,250 300,0 50,0 0,50", "t": "0,470 330,470 / 165,620 165,0", "u": "0,470 0,0 310,0 310,470",
    "v": "0,470 160,0,0 320,470", "w": "0,470 120,0,0 230,360,0 340,0,0 460,470", "x": "0,0 310,470 / 0,470 125,280 / 185,190 310,0",
    "y": "0,470 160,40,0 / 330,470 90,-190", "z": "0,470 300,470,0 0,0,0 300,0",
    "0": "0,0 0,720 370,720 370,0 z", "1": "0,600 130,720,0 130,0", "2": "0,640 60,720 360,720 360,400 0,120 0,0,0 370,0", "3": "0,720 360,720 360,0 0,0 / 100,380 360,380",
    "4": "290,0 290,720,0 0,200,0 390,200", "5": "350,720 20,720 0,410 360,410 360,0 0,0", "6": "320,720 0,720 0,0 370,0 370,400 70,400", "7": "0,720 370,720,0 130,0",
    "8": "20,720 350,720 350,385 20,385 z / 0,385 370,385 370,0 0,0 z", "9": "300,320 0,320 0,720 370,720 370,0 50,0",
    "/": "0,-120 330,780", "-": "0,260 210,260", "’": "0,740 0,600", "'": "0,740 0,600", ".": "0,20", ",": "20,40 -20,-90", "&": "390,0 60,560 60,720 270,720 270,560 0,220 0,0 270,0 390,240",
    ":": "0,60 / 0,400", "!": "0,220 0,720 / 0,20",
}
# Figures and heads: one width, square with soft corners.
MONO = {
    "0": "20,0 20,700 440,700 440,0 z", "1": "90,580 230,700,0 230,0", "2": "20,700 440,700 440,370 20,370 20,0,0 440,0", "3": "20,700 440,700 440,0 20,0 / 130,360 440,360",
    "4": "340,0 340,700,0 20,190,0 460,190", "5": "430,700 20,700,0 20,410,0 440,410 440,0 20,0", "6": "400,700 20,700 20,0 440,0 440,410 20,410", "7": "20,700 440,700 440,520 200,0",
    "8": "30,700 430,700 430,370 30,370 z / 20,370 440,370 440,0 20,0 z", "9": "60,0 440,0 440,700 20,700 20,300 440,300",
    "A": "20,0 20,700 440,700 440,0 / 20,300 440,300", "B": "20,0,0 20,700,0 410,700 410,370 20,370 / 200,370 440,370 440,0 20,0", "C": "440,700 20,700 20,0 440,0", "D": "20,0,0 20,700,0 440,700 440,0 20,0,0",
    "E": "440,700 20,700,0 20,0,0 440,0 / 20,360 380,360", "F": "440,700 20,700,0 20,0 / 20,350 380,350", "G": "440,700 20,700 20,0 440,0,0 440,330 250,330", "H": "20,0 20,700 / 440,0 440,700 / 20,360 440,360",
    "I": "90,700 370,700 / 230,700 230,0 / 90,0 370,0", "J": "440,700 440,0 20,0 20,180", "K": "20,0 20,700 / 430,700 20,330,0 440,0", "L": "20,700 20,0,0 440,0", "M": "20,0 20,700,0 230,330,0 440,700,0 440,0",
    "N": "20,0 20,700,0 440,0,0 440,700", "O": "20,0 20,700 440,700 440,0 z", "P": "20,0 20,700,0 440,700 440,310 20,310", "Q": "20,0 20,700 440,700 440,0 z / 280,150 460,-80", "R": "20,0 20,700,0 440,700 440,320 20,320 / 230,320 440,0",
    "S": "440,700 20,700 20,370 440,370 440,0 20,0", "T": "10,700 450,700 / 230,700 230,0", "U": "20,700 20,0 440,0 440,700", "V": "10,700 230,0,0 450,700", "W": "10,700 100,0,0 230,430,0 360,0,0 450,700",
    "X": "20,0 440,700 / 20,700 440,0", "Y": "10,700 230,330,0 450,700 / 230,330 230,0", "Z": "20,700 440,700,0 20,0,0 440,0",
    "m": "10,0 10,480,0 450,480 450,0 / 230,480 230,0", "k": "40,0 40,700 / 400,480 40,210,0 420,0", "g": "430,480,0 30,480 30,30 430,30 / 430,480 430,-190 60,-190", "l": "100,700 230,700 230,0 400,0", "x": "40,0 420,480 / 40,480 420,0",
    "h": "40,0 40,700 / 40,480 420,480 420,0", "i": "110,480 230,480,0 230,0 / 230,650", "n": "40,0 40,480,0 420,480 420,0", "s": "420,480 40,480 40,240 420,240 420,0 40,0",
    ".": "230,30", ",": "240,60 190,-90", ":": "230,90 / 230,420", "/": "60,-60 400,760", "-": "70,340 390,340", "+": "60,340 400,340 / 230,170 230,510", "(": "330,780 170,640 170,60 330,-80", ")": "130,780 290,640 290,60 130,-80",
    "%": "20,700 180,700 180,480 20,480 z / 280,220 440,220 440,0 280,0 z / 60,0 400,700", "#": "130,0 190,700 / 290,0 350,700 / 20,470 450,470 / 10,220 440,220", "=": "60,240 400,240 / 60,440 400,440", "≈": "50,220 150,280 300,180 410,240 / 50,430 150,490 300,390 410,450",
    "'": "230,720 230,560", "×": "70,170 390,510 / 70,510 390,170", "°": "130,700 330,700 330,500 130,500 z", "!": "230,220 230,700 / 230,30", "?": "40,700 420,700 420,380 230,380 230,210 / 230,30", "_": "0,-60 460,-60",
}


def shift(glyphs, dx):
    return {c: " / ".join(" ".join(",".join([str(float(w.split(",")[0]) + dx), *w.split(",")[1:]]) if w != "z" else w for w in p.split()) for p in t.split("/")) for c, t in glyphs.items()}


def text_face(path):
    font = TTFont(path)
    opts = subset.Options(); opts.flavor = "woff2"; opts.layout_features = ["kern", "liga"]; opts.hinting = False
    s = subset.Subsetter(opts)
    s.populate(text="".join(map(chr, range(32, 127))) + "·×–—…’‘“”°≈é←→↑↓")
    s.subset(font); out = io.BytesIO(); font.flavor = "woff2"; font.save(out)
    return out.getvalue()


faces = [
    ("Footpath Line", 400, build("Footpath Line", shift(LINE, 60), lambda c, w: 230 if c == " " else round(w + 70), 52, 95, 720, 470)),
    ("Footpath Mono", 300, build("Footpath Mono Light", shift(MONO, 60), lambda c, w: 580, 40, 105, 700, 480, 300)),
    ("Footpath Mono", 600, build("Footpath Mono", shift(MONO, 60), lambda c, w: 580, 88, 105, 700, 480, 600)),
    ("Footpath Text", 400, text_face(sys.argv[1])),
]
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts.css"), "w") as f:
    f.write("""/* FOOTPATH — the lettering, made by lettering.py. "Footpath Line" and "Footpath Mono" are drawn for this tribute.
   "Footpath Text" is a subset of Noto Sans, Copyright 2022 The Noto Project Authors
   (https://github.com/notofonts/latin-greek-cyrillic), SIL Open Font License 1.1 (https://openfontlicense.org). */
""")
    for family, weight, data in faces:
        f.write(f'@font-face {{ font-family: "{family}"; font-weight: {weight}; src: url(data:font/woff2;base64,{base64.b64encode(data).decode()}) format("woff2"); }}\n')
        print(family, weight, len(data))
        if os.environ.get("OUT"):
            open(os.path.join(os.environ["OUT"], f"{family}-{weight}.woff2"), "wb").write(data)
