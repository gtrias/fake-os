"""Draws the letters of WICK from strokes: a square hand with short round corners, seen in the measured pictures but not copied from a font.
Needs shapely, fonttools and brotli.   python letters.py <style.css of fonts>"""
import base64, io, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.geometry import LineString, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

C, X, D = 690, 500, -170                    # heights: capitals, small letters, tails
def path(pts, r):
    """a line with its corners rounded by r"""
    out = [pts[0]]
    for a, b, c in zip(pts, pts[1:], pts[2:]):
        la, lc = LineString([b, a]).length, LineString([b, c]).length; k = min(r, la / 2, lc / 2); p = [b[i] + (a[i] - b[i]) * k / la for i in (0, 1)]; q = [b[i] + (c[i] - b[i]) * k / lc for i in (0, 1)]
        out += [tuple((1 - t) ** 2 * p[i] + 2 * t * (1 - t) * b[i] + t * t * q[i] for i in (0, 1)) for t in (0, .25, .5, .75, 1)]
    return out + [pts[-1]]
def loop(*pts): m = ((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2); return [m, *pts[1:], pts[0], m]
W = 440; H = C; M = 360; x = X; w = 370; dot = lambda a, y=0: [(a, y), (a, y + 1)]
G = {
 "A": (W, [[(0, 0), (0, H - 120), (90, H), (W, H), (W, 0)], [(0, 280), (W, 280)]]), "B": (W, [[(0, 0), (0, H), (W - 60, H), (W - 60, M), (0, M)], [(W - 60, M), (W, M), (W, 0), (0, 0)]]),
 "C": (W - 20, [[(W - 20, H), (0, H), (0, 0), (W - 20, 0)]]), "D": (W, [[(-30, H), (W - 70, H), (W, H - 90), (W, 90), (W - 70, 0), (30, 0), (30, H)]]), "E": (W - 40, [[(W - 40, H), (0, H), (0, 0), (W - 40, 0)], [(0, M), (W - 90, M)]]),
 "F": (W - 50, [[(W - 50, H), (0, H), (0, 0)], [(0, M - 20), (W - 100, M - 20)]]), "G": (W, [[(W - 10, H), (0, H), (0, 0), (W, 0), (W, M - 20), (210, M - 20)]]), "H": (W, [[(0, 0), (0, H)], [(W, 0), (W, H)], [(0, M), (W, M)]]),
 "I": (0, [[(0, 0), (0, H)]]), "J": (W - 70, [[(150, H), (W - 70, H), (W - 70, 0), (0, 0), (0, 140)]]), "K": (W, [[(0, 0), (0, H)], [(W - 20, H), (W - 20, M + 110), (W - 110, M), (0, M)], [(W - 110, M), (W, M - 120), (W, 0)]]),
 "L": (W - 50, [[(0, H), (0, 0), (W - 50, 0)]]), "M": (W + 90, [[(0, 0), (0, H), (60, H), (265, 330), (W + 30, H), (W + 90, H), (W + 90, 0)]]), "N": (W, [[(0, 0), (0, H), (50, H), (W - 50, 0), (W, 0), (W, H)]]),
 "O": (W, [loop((0, 0), (0, H), (W, H), (W, 0))]), "P": (W, [[(0, 0), (0, H), (W, H), (W, 300), (0, 300)]]), "Q": (W, [loop((0, 0), (0, H), (W, H), (W, 0)), [(280, 170), (W + 40, -60)]]),
 "R": (W, [[(0, 0), (0, H), (W, H), (W, 310), (0, 310)], [(250, 310), (W, 110), (W, 0)]]), "S": (W, [[(W - 10, H), (0, H), (0, M), (W, M), (W, 0), (0, 0)]]), "T": (W, [[(0, H), (W, H)], [(W / 2, H), (W / 2, 0)]]),
 "U": (W, [[(0, H), (0, 0), (W, 0), (W, H)]]), "V": (W + 20, [[(0, H), (0, H - 60), (W / 2 - 20, 0), (W / 2 + 40, 0), (W + 20, H - 60), (W + 20, H)]]), "W": (W + 130, [[(0, H), (0, 0), (W + 130, 0), (W + 130, H)], [(W / 2 + 65, 0), (W / 2 + 65, H - 180)]]),
 "X": (W, [[(0, H), (0, H - 60), (W, 60), (W, 0)], [(W, H), (W, H - 60), (0, 60), (0, 0)]]), "Y": (W, [[(0, H), (0, M - 40), (W, M - 40)], [(W, H), (W, M - 40), (W / 2, M - 40), (W / 2, 0)]]), "Z": (W, [[(0, H), (W, H), (W, H - 90), (0, 90), (0, 0), (W, 0)]]),
 "a": (w, [[(20, x), (w, x), (w, 0), (0, 0), (0, 290), (w, 290)]]), "b": (w, [[(0, H), (0, 0), (w, 0), (w, x), (0, x)]]), "c": (w - 30, [[(w - 30, x), (0, x), (0, 0), (w - 30, 0)]]), "d": (w, [[(w, H), (w, 0), (0, 0), (0, x), (w, x)]]),
 "e": (w, [[(w - 10, 0), (0, 0), (0, x), (w, x), (w, 240), (0, 240)]]), "f": (230, [[(60, 0), (60, H), (230, H)], [(0, x), (210, x)]]), "g": (w, [[(w, 0), (0, 0), (0, x), (w, x), (w, D), (20, D)]]), "h": (w, [[(0, 0), (0, H)], [(0, x), (w, x), (w, 0)]]),
 "i": (0, [[(0, 0), (0, x)], dot(0, H - 20)]), "j": (110, [[(110, x), (110, D), (0, D)], dot(110, H - 20)]), "k": (w - 10, [[(0, 0), (0, H)], [(w - 40, x), (w - 40, 380), (w - 110, 265), (0, 265)], [(w - 110, 265), (w - 10, 130), (w - 10, 0)]]), "l": (90, [[(0, H), (0, 0), (90, 0)]]),
 "m": (560, [[(0, 0), (0, x), (560, x), (560, 0)], [(280, x), (280, 0)]]), "n": (w, [[(0, 0), (0, x), (w, x), (w, 0)]]), "o": (w, [loop((0, 0), (0, x), (w, x), (w, 0))]), "p": (w, [[(0, D), (0, x), (w, x), (w, 0), (0, 0)]]), "q": (w, [[(w, D), (w, x), (0, x), (0, 0), (w, 0)]]),
 "r": (270, [[(0, 0), (0, x), (270, x)]]), "s": (w - 20, [[(w - 30, x), (0, x), (0, 262), (w - 20, 262), (w - 20, 0), (0, 0)]]), "t": (250, [[(60, H - 60), (60, 0), (250, 0)], [(0, x), (230, x)]]), "u": (w, [[(0, x), (0, 0), (w, 0), (w, x)]]),
 "v": (w, [[(0, x), (0, x - 50), (w / 2 - 20, 0), (w / 2 + 20, 0), (w, x - 50), (w, x)]]), "w": (560, [[(0, x), (0, 0), (560, 0), (560, x)], [(280, 0), (280, x - 60)]]), "x": (w, [[(0, x), (0, x - 50), (w, 50), (w, 0)], [(w, x), (w, x - 50), (0, 50), (0, 0)]]), "y": (w, [[(0, x), (0, 0), (w, 0)], [(w, x), (w, D), (20, D)]]), "z": (w - 20, [[(0, x), (w - 20, x), (w - 20, x - 60), (0, 60), (0, 0), (w - 20, 0)]]),
 "0": (W, [loop((0, 0), (0, H), (W, H), (W, 0))]), "1": (120, [[(0, H), (120, H), (120, 0)]]), "2": (W - 10, [[(0, H), (W - 10, H), (W - 10, M), (0, M), (0, 0), (W - 10, 0)]]), "3": (W - 10, [[(0, H), (W - 10, H), (W - 10, 0), (0, 0)], [(80, M), (W - 10, M)]]), "4": (W, [[(0, H), (0, 260), (W, 260)], [(W - 70, H - 260), (W - 70, 0)]]),
 "5": (W - 10, [[(W - 20, H), (0, H), (0, M + 20), (W - 10, M + 20), (W - 10, 0), (0, 0)]]), "6": (W, [[(W - 30, H), (0, H), (0, 0), (W, 0), (W, M), (0, M)]]), "7": (W - 30, [[(0, H), (W - 30, H), (W - 30, H - 130), (150, 200), (150, 0)]]), "8": (W, [loop((0, 0), (0, H), (W, H), (W, 0)), [(0, M), (W, M)]]), "9": (W, [[(30, 0), (W, 0), (W, H), (0, H), (0, 300), (W, 300)]]),
 ".": (0, [dot(0)]), ",": (40, [[(40, 10), (0, -120)]]), ":": (0, [dot(0, 40), dot(0, 430)]), ";": (40, [[(40, 10), (0, -120)], dot(40, 430)]), "-": (220, [[(0, 290), (220, 290)]]), "–": (400, [[(0, 290), (400, 290)]]), "'": (0, [[(0, H), (0, H - 150)]]), "’": (30, [[(30, H), (0, H - 150)]]),
 '"': (150, [[(0, H), (0, H - 150)], [(150, H), (150, H - 150)]]), "?": (W - 60, [[(0, H - 90), (0, H), (W - 60, H), (W - 60, M), (190, M), (190, 190)], dot(190)]), "!": (0, [[(0, H), (0, 200)], dot(0)]), "/": (300, [[(0, -40), (300, H + 40)]]), "(": (120, [[(120, H + 50), (0, H - 60), (0, 0), (120, -110)]]), ")": (120, [[(0, H + 50), (120, H - 60), (120, 0), (0, -110)]]),
 "+": (340, [[(0, 300), (340, 300)], [(170, 130), (170, 470)]]), "=": (340, [[(0, 220), (340, 220)], [(0, 390), (340, 390)]]), "%": (560, [loop((0, 420), (0, H), (180, H), (180, 420)), loop((380, 0), (380, 270), (560, 270), (560, 0)), [(120, 0), (440, H)]]), "·": (0, [dot(0, 300)]), "×": (280, [[(0, 160), (280, 440)], [(0, 440), (280, 160)]]),
 "←": (420, [[(420, 290), (0, 290)], [(170, 460), (0, 290), (170, 120)]]), "→": (420, [[(0, 290), (420, 290)], [(250, 460), (420, 290), (250, 120)]]), "↑": (340, [[(170, 60), (170, 560)], [(0, 390), (170, 560), (340, 390)]]), "↓": (340, [[(170, 40), (170, 540)], [(0, 210), (170, 40), (340, 210)]]),
}
def font(weight, name):
    fb = FontBuilder(1000, isTTF=True); names = {c: f"u{ord(c):04X}" for c in G}; fb.setupGlyphOrder([".notdef", "space", *names.values()]); fb.setupCharacterMap({32: "space", 160: "space", **{ord(c): n for c, n in names.items()}}); side = 78; draw, metric = {}, {}
    for n, adv in ((".notdef", 500), ("space", 330)): draw[n] = TTGlyphPen(None).glyph(); metric[n] = (adv, 0)
    for c, (wide, strokes) in G.items():
        shape = unary_union([LineString(path(s, 85)).buffer(weight / 2, quad_segs=3, cap_style=("square" if len(s) == 2 and abs(s[0][1] - s[1][1]) == 1 and s[0][0] == s[1][0] else "flat"), join_style="round") for s in strokes]).simplify(1.2)
        pen = TTGlyphPen(None)
        for g in getattr(shape, "geoms", [shape]):
            g = orient(g, -1)
            for ringed in (g.exterior, *g.interiors):
                pts = [(round(a + side + weight / 2), round(b + weight / 2 * (1 - 2 * min(1, max(0, b / C))) if 0 <= b <= C else b)) for a, b in ringed.coords[:-1]]; pen.moveTo(pts[0]); [pen.lineTo(q) for q in pts[1:]]; pen.closePath()
        gl = pen.glyph(); draw[names[c]] = gl; metric[names[c]] = (round(wide + weight + 2 * side), 0)
    fb.setupGlyf(draw); fb.setupHorizontalMetrics({n: (a, getattr(draw[n], "xMin", 0) if draw[n].numberOfContours else 0) for n, (a, _) in metric.items()}); fb.setupHorizontalHeader(ascent=860, descent=-240); fb.setupNameTable({"familyName": name, "styleName": "Regular"}); fb.setupOS2(sTypoAscender=860, sTypoDescender=-240, usWinAscent=900, usWinDescent=260, sCapHeight=C, sxHeight=X); fb.setupPost()
    fb.font.flavor = "woff2"; b = io.BytesIO(); fb.save(b); return base64.b64encode(b.getvalue()).decode()
css = "/* The letters of WICK, drawn by art/letters.py. Own work. */\n" + "".join(f'@font-face {{ font-family: "Wick"; font-weight: {n}; font-display: block; src: url(data:font/woff2;base64,{font(t, "Wick")}) format("woff2"); }}\n' for n, t in ((400, 76), (700, 98)))
open(sys.argv[1], "w").write(css); print(len(css))
