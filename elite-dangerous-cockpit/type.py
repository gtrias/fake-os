"""Draws the two typefaces of WHEELHOUSE and writes them as .woff files.
They are the tribute's own: a skeleton of lines, wide and square like the lettering of
the frames, once with letters as wide as they need and once with every sign as wide as
the next, for the figures. Needs fonttools; run it only to change a letter:
    python3 elite-dangerous-cockpit/type.py
A glyph is "width|stroke|stroke…"; a stroke is "x,y x,y …". x goes from 0 to 1 across the
letter. y is a line: D tail, B base, X small letters, C capitals, or a mix such as BX5
(halfway from B to X). Corners are round; '!' after a point makes its corner sharp."""
import math
import os
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

GLYPHS = {
"a": "1|.08,X 1,X 1,Be|1,BX5 0,BX5 0,B 1,B", "b": "1|0,Ce 0,B 1,B 1,X 0,X", "c": ".9|1,X 0,X 0,B 1,B", "d": "1|1,Ce 1,B 0,B 0,X 1,X",
"e": "1|.94,B 0,B 0,X 1,X 1,BX46! 0,BX46", "f": ".68|.28,Be .28,C 1,C|0,X 1,X", "g": "1|1,B 0,B 0,X 1,X 1,D .1,D", "h": "1|0,Be 0,Ce|0,X 1,X 1,Be",
"i": "0|0,Be 0,Xe|0,Cd 0,Ce", "j": ".3|1,Xe 1,D 0,D|1,Cd 1,Ce", "k": ".95|0,Be 0,Ce|0,BX5 .4,BX5! 1,Xe|.4,BX5! 1,Be", "l": "0|0,Be 0,Ce",
"m": "1.75|0,Be 0,Xe|0,X 1,X 1,Be|.5,X .5,Be", "n": "1|0,Be 0,Xe|0,X 1,X 1,Be", "o": "1|.5,B 0,B 0,X 1,X 1,B .5,B", "p": "1|0,De 0,X 1,X 1,B 0,B",
"q": "1|1,De 1,X 0,X 0,B 1,B", "r": ".66|0,Be 0,X 1,X", "s": ".95|.95,X 0,X 0,BX5 1,BX5 1,B .05,B", "t": ".68|.28,XC7 .28,B 1,B|0,X 1,X",
"u": "1|0,Xe 0,B 1,B|1,Xe 1,Be", "v": "1|0,Xe .5,B! 1,Xe", "w": "1.7|0,Xe .24,B! .5,X! .76,B! 1,Xe", "x": "1|0,Xe 1,Be|1,Xe 0,Be",
"y": "1|0,Xe 0,B 1,B|1,Xe 1,D .1,D", "z": ".95|0,X 1,X! 0,B! 1,B",
"A": "1.2|0,Be .5,C! 1,Be|.2,BC28 .8,BC28", "B": "1.12|.5,B 0,B! 0,C! .94,C .94,BC54 0,BC54|.5,BC54 1,BC54 1,B .5,B", "C": "1.18|1,C 0,C 0,B 1,B",
"D": "1.15|.5,B 0,B! 0,C! 1,C 1,B .5,B", "E": "1.02|1,C 0,C! 0,B! 1,B|0,BC52 .9,BC52", "F": "1|1,C 0,C! 0,Be|0,BC48 .88,BC48", "G": "1.15|1,C 0,C 0,B 1,B 1,BC5! .55,BC5",
"H": "1.15|0,Be 0,Ce|1,Be 1,Ce|0,BC52 1,BC52", "I": "0|0,Be 0,Ce", "J": ".8|1,Ce 1,B 0,B 0,BC3", "K": "1.12|0,Be 0,Ce|0,BC5 .4,BC5! 1,Ce|.4,BC5! 1,Be",
"L": ".95|0,Ce 0,B! 1,B", "M": "1.85|0,Be 0,C! .5,BC12! 1,C! 1,Be", "N": "1.2|0,Be 0,C! 1,B! 1,Ce", "O": "1.2|.5,B 0,B 0,C 1,C 1,B .5,B",
"P": "1.1|0,Be 0,C! 1,C 1,BC42 0,BC42", "Q": "1.2|.5,B 0,B 0,C 1,C 1,B .5,B|.62,BC28 1.08,D3", "R": "1.12|0,Be 0,C! 1,C 1,BC46 0,BC46|.5,BC46 1,Be",
"S": "1.1|.97,C 0,C 0,BC52 1,BC52 1,B .03,B", "T": "1.28|0,C 1,C|.5,C .5,Be", "U": "1.15|0,Ce 0,B 1,B 1,Ce", "V": "1.2|0,Ce .5,B! 1,Ce",
"W": "2.15|0,Ce .23,B! .5,C! .77,B! 1,Ce", "X": "1.15|0,Ce 1,Be|1,Ce 0,Be", "Y": "1.15|0,Ce .5,BC46! 1,Ce|.5,BC46 .5,Be", "Z": "1.08|0,C 1,C! 0,B! 1,B",
"0": "1.1|.5,B 0,B 0,C 1,C 1,B .5,B", "1": ".36|0,C 1,C! 1,Be", "2": "1.05|0,C 1,C 1,BC52 0,BC52 0,B! 1,B", "3": "1.05|0,C 1,C 1,B 0,B|.2,BC52 1,BC52",
"4": "1.08|.18,Ce 0,BC3! 1,BC3|.76,BC62 .76,Be", "5": "1.05|1,C 0,C! 0,BC56! 1,BC56 1,B 0,B", "6": "1.05|.92,C 0,C 0,B 1,B 1,BC55 0,BC55", "7": "1|0,C 1,C! .35,Be",
"8": "1.08|.5,B 0,B 0,C 1,C 1,B .5,B|0,BC52 1,BC52", "9": "1.05|.08,B 1,B 1,C 0,C 0,BC45 1,BC45",
".": "0|0,Be 0,Bd", ",": "0|0,Bd 0,Bt", ":": "0|0,Be 0,Bd|0,Xu 0,Xe", ";": "0|0,Bd 0,Bt|0,Xu 0,Xe", "!": "0|0,Be 0,Bd|0,BC34 0,Ce", "?": ".95|0,C 1,C 1,BC52 .5,BC52 .5,BC3|.5,Be .5,Bd",
"'": "0|0,Cq 0,Ce", "’": "0|0,Cq 0,Ce", "‘": "0|0,Cq 0,Ce", "“": ".32|0,Cq 0,Ce|1,Cq 1,Ce", "”": ".32|0,Cq 0,Ce|1,Cq 1,Ce", "\"": ".32|0,Cq 0,Ce|1,Cq 1,Ce",
"-": ".85|0,BX5 1,BX5", "−": ".9|0,BC5 1,BC5", "–": ".9|0,BX5 1,BX5", "—": "1.6|0,BX5 1,BX5", "+": ".95|0,BC5 1,BC5|.5,BC2 .5,BC8", "=": ".95|0,BC35 1,BC35|0,BC65 1,BC65",
"/": ".8|0,Bt 1,Ce", "(": ".35|1,Ce 0,BC75! 0,BC2! 1,Bt", ")": ".35|0,Ce 1,BC75! 1,BC2! 0,Bt", "%": "1.6|.12,Be .88,Ce|0,C .3,C .3,BC62 0,BC62 0,C .3,C|.7,BC38 1,BC38 1,B .7,B .7,BC38 1,BC38",
"·": "0|0,BC45 0,BC58", "×": ".8|0,BC25 1,BC75|0,BC75 1,BC25", "°": ".62|.5,C 0,C 0,BC6 1,BC6 1,C .5,C", "…": "1.5|0,Be 0,Bd|.5,Be .5,Bd|1,Be 1,Bd", "&": "1.2|1,Be .15,BC7! .15,C .7,C .7,BC64! 0,BC34! 0,B .8,B! 1.02,BC42",
"→": "1.3|0,BC45 1,BC45|.6,BC75 1,BC45! .6,BC15", "é": "", "à": "", "ó": "", "ç": "", ">": ".8|0,BC78 1,BC46! 0,BC14", "<": ".8|1,BC78 0,BC46! 1,BC14", "|": "0|0,Bt 0,Ce", "[": ".3|1,Ce 0,Ce! 0,Bt! 1,Bt", "]": ".3|0,Ce 1,Ce! 1,Bt! 0,Bt",
}
SLASHED = "1.05|.5,B 0,B 0,C 1,C 1,B .5,B|.22,BC22 .78,BC78"  # the zero of the figures


def level(name, s, cap, x, d):
    """Height of a line, for the middle of a stroke that lies on it; 'e' ends an upright one at the edge."""
    base = {"B": s / 2, "X": x - s / 2, "C": cap - s / 2, "D": d + s / 2}
    edge = {"Be": 0, "Xe": x, "Ce": cap, "De": d, "Bd": s * 1.15, "Bt": -s * .95, "Cd": cap - s * 1.05, "Xu": x - s * 1.15, "Cq": cap - s * 2, "D3": d * .3}
    if name in edge: return edge[name]
    if len(name) > 2:
        a, b = base[name[0]], base[name[1]]
        return a + (b - a) * float("." + name[2:])
    return base[name]


def outline(points, sharp, s, radius):
    """The two sides of a line of width s with round corners, as one closed shape."""
    path = [points[0]]
    for i in range(1, len(points) - 1):
        p, q, r = points[i - 1], points[i], points[i + 1]
        a, b = math.dist(p, q), math.dist(q, r)
        u, v = ((p[0] - q[0]) / a, (p[1] - q[1]) / a), ((r[0] - q[0]) / b, (r[1] - q[1]) / b)
        half = math.acos(max(-1, min(1, u[0] * v[0] + u[1] * v[1]))) / 2
        if sharp[i] or half > 1.5: path.append(q); continue
        cut = min(radius / math.tan(half), a * .5, b * .5); rad = cut * math.tan(half)
        m = (u[0] + v[0], u[1] + v[1]); k = math.hypot(*m); c = (q[0] + m[0] / k * rad / math.sin(half), q[1] + m[1] / k * rad / math.sin(half))
        a0, a1 = [math.atan2(q[1] + w[1] * cut - c[1], q[0] + w[0] * cut - c[0]) for w in (u, v)]
        turn = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
        path += [(c[0] + rad * math.cos(a0 + turn * t / 6), c[1] + rad * math.sin(a0 + turn * t / 6)) for t in range(7)]
    path.append(points[-1]); clean = [path[0]]
    for p in path[1:]:
        if math.dist(p, clean[-1]) > .5: clean.append(p)
    sides = ([], [])
    for i, p in enumerate(clean):
        n = []
        for a, b in ((i - 1, i), (i, i + 1)):
            if a >= 0 and b < len(clean):
                k = math.dist(clean[a], clean[b]); n.append((-(clean[b][1] - clean[a][1]) / k, (clean[b][0] - clean[a][0]) / k))
        m = (sum(v[0] for v in n) / len(n), sum(v[1] for v in n) / len(n)); k = m[0] ** 2 + m[1] ** 2
        for side, sign in zip(sides, (1, -1)): side.append((p[0] + sign * m[0] / k * s / 2, p[1] + sign * m[1] / k * s / 2))
    return sides[0] + sides[1][::-1]


def cut(shape, y, above):
    """Cuts a shape flat along a line of height y: the tips of A, M, V and the like."""
    out, inside = [], lambda p: p[1] <= y if above else p[1] >= y
    for p, q in zip(shape, shape[1:] + shape[:1]):
        if inside(p): out.append(p)
        if inside(p) != inside(q): out.append((p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]), y))
    return out


def build(name, cap, x, d, s, wide, gap, space, radius, narrow=1, step=None):
    """step: the width of every sign, for the figures; without it each letter has its own."""
    accents = {"é": ("e", "/"), "à": ("a", "\\"), "ó": ("o", "/"), "ç": ("c", ",")}
    order, outlines, metrics = [".notdef", "space"], {n: TTGlyphPen(None).glyph() for n in (".notdef", "space")}, {".notdef": (500, 0), "space": (step or space, 0)}
    for char, text in GLYPHS.items():
        body, mark = accents.get(char, (char, None)); width, *strokes = (SLASHED if step and body == "0" else GLYPHS[body]).split("|")
        across = float(width) * wide * (narrow if float(width) > 1.2 else 1); side = gap / 2
        if step: across = min(across, step - s - gap * .5); side = (step - across - s) / 2
        pen = TTGlyphPen(None); left = 1e9
        for stroke in strokes:
            pts, sharp = [], []
            for p in stroke.split():
                px, py = p.rstrip("!").split(","); pts.append((s / 2 + float(px) * across, level(py, s, cap, x, d))); sharp.append(p.endswith("!"))
            for end, near in ((0, 1), (-1, -2)):  # a slanted end goes past the line and is cut there
                k = math.dist(pts[end], pts[near]); dx, dy = pts[end][0] - pts[near][0], pts[end][1] - pts[near][1]
                if abs(dx) > 1 and abs(dy) > 1 and stroke.split()[end][-1] == "e": pts[end] = (pts[end][0] + dx / k * s, pts[end][1] + dy / k * s)
                elif abs(dy) < 1 and stroke.split()[end].split(",")[0] in ("0", "1"): pts[end] = (pts[end][0] + (s / 2 if dx > 0 else -s / 2), pts[end][1])  # a flat end reaches the edge
            top = cap if "C" in stroke else x; low = min(0, *(q[1] for q in pts)) - (s if "D" in stroke or "Bt" in stroke else 0)
            shape = [(round(a + side), round(b)) for a, b in cut(cut(outline(pts, sharp, s, radius), top, True), low if "D" in stroke or "Bt" in stroke else 0, False)]
            if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(shape, shape[1:] + shape[:1])) > 0: shape.reverse()
            left = min(left, min(a for a, _ in shape))
            pen.moveTo(shape[0]); [pen.lineTo(p) for p in shape[1:]]; pen.closePath()
        if mark:
            c, y = side + s / 2 + across / 2, x + s * .5
            shape = {"/": [(c - s * .5, y), (c + s * .2, y + s * 1.2), (c + s * 1.1, y + s * 1.2), (c + s * .2, y)], "\\": [(c - s * .2, y), (c - s * 1.1, y + s * 1.2), (c - s * .2, y + s * 1.2), (c + s * .5, y)], ",": [(c - s * .6, -s * 1.3), (c - s * .1, 0), (c + s * .8, 0), (c + s * .1, -s * 1.3)]}[mark]
            pen.moveTo(shape[0]); [pen.lineTo(p) for p in shape[1:]]; pen.closePath()
        g = "u%04X" % ord(char); order.append(g); outlines[g] = pen.glyph(round=round); metrics[g] = (step or round(across + s + gap * (.72 if char in "rtcfLT" else 1)), left)
        outlines[g].flags[0] |= 0x40  # the strokes of a letter overlap
    fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(order)
    fb.setupCharacterMap({32: "space", 160: "space", **{ord(c): "u%04X" % ord(c) for c in GLYPHS}})
    fb.setupGlyf(outlines); fb.setupHorizontalMetrics(metrics); fb.setupHorizontalHeader(ascent=850, descent=-250)
    fb.setupNameTable({"familyName": name, "styleName": "Regular"}); fb.setupOS2(sTypoAscender=850, sTypoDescender=-250, sTypoLineGap=0, usWinAscent=850, usWinDescent=250); fb.setupPost()
    fb.font.flavor = "woff"; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), name.lower().replace(" ", "-") + ".woff"); fb.save(out); print(out, os.path.getsize(out))


if __name__ == "__main__":
    build("Wheelhouse", 700, 520, -165, 98, 462, 94, 320, 200)
    build("Wheelhouse Figures", 700, 520, -165, 94, 450, 90, 320, 170, step=640)
