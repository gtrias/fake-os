"""Draws the lettering of CARETAKER: python3 observation-sam/fonts.py   (needs fontTools; only to change a letter)

A letter is a few strokes on a grid of 4 columns and 7 rows, 0,0 at the bottom left, lower case 5 rows high.
"x,y" is a corner, "x,y~r" a round one, "z" closes the stroke. Every letter is as wide as the others.
Drawn for this tribute: narrow and square with round corners, as the letters in the frames, but not traced."""
import math
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

O = "0,0~1.6 4,0~1.6 4,7~1.6 0,7~1.6 z"
LETTERS = {
    "A": "0,0 0,3.6 1.3,7 2.7,7 4,3.6 4,0|0,2.2 4,2.2", "B": "0,0 0,7 3.6,7~1.4 3.6,3.8~1.4 0,3.8|2,3.8 4,3.8~1.5 4,0~1.5 0,0",
    "C": "4,5 4,7~1.6 0,7~1.6 0,0~1.6 4,0~1.6 4,2", "D": "0,0 0,7 4,7~2 4,0~2 z", "E": "4,7 0,7 0,0 4,0|0,3.6 3.3,3.6",
    "F": "4,7 0,7 0,0|0,3.5 3.3,3.5", "G": "4,5.2 4,7~1.6 0,7~1.6 0,0~1.6 4,0~1.6 4,3.4 2.2,3.4", "H": "0,0 0,7|4,0 4,7|0,3.6 4,3.6",
    "I": "2,0 2,7|.4,0 3.6,0|.4,7 3.6,7", "J": "1.4,7 4,7 4,0~1.7 0,0~1.7 0,2", "K": "0,0 0,7|4,7 .3,3.3|1.5,4.3 4,0", "L": "0,7 0,0 4,0",
    "M": "0,0 0,7 2,3.2 4,7 4,0", "N": "0,0 0,7 4,0 4,7", "O": O, "P": "0,0 0,7 4,7~1.7 4,3.1~1.7 0,3.1", "Q": O + "|2.3,1.6 4.3,-.7",
    "R": "0,0 0,7 4,7~1.7 4,3.3~1.7 0,3.3|2.2,3.3 4,0", "S": "4,5.4 4,7~1.7 0,7~1.7 0,3.8~1.7 4,3.4~1.7 4,0~1.7 0,0~1.7 0,1.6",
    "T": "0,7 4,7|2,7 2,0", "U": "0,7 0,0~1.7 4,0~1.7 4,7", "V": "0,7 0,4.2 1.7,0 2.3,0 4,4.2 4,7", "W": "0,7 .6,0 2,4.4 3.4,0 4,7",
    "X": "0,0 0,.7 4,6.3 4,7|0,7 0,6.3 4,.7 4,0", "Y": "0,7 0,6.2 2,3.2 4,6.2 4,7|2,3.2 2,0", "Z": "0,7 4,7 4,6 0,1 0,0 4,0",
    "0": O, "1": ".3,5.9 2.1,7 2.1,0|.2,0 4,0", "2": "0,5.3 0,7~1.7 4,7~1.7 4,4 0,.7 0,0 4,0", "3": "0,7 4,7 4,6.4 1.8,3.9 4,3.9~1.5 4,0~1.7 0,0~1.7 0,1.5",
    "4": "2.4,7 0,2.2 0,1.6 4,1.6|3,3.6 3,0", "5": "3.8,7 .3,7 .1,3.9 4,4.2~1.7 4,0~1.7 0,0~1.7 0,1.4", "6": "2.9,7 .5,3.6 0,2.4 0,0~1.7 4,0~1.7 4,4.1~1.7 .7,4.1",
    "7": "0,5.8 0,7 4,7 4,6.3 1.5,0", "8": ".25,3.7~1.4 .25,7~1.4 3.75,7~1.4 3.75,3.7~1.4 z|0,3.7~1.5 4,3.7~1.5 4,0~1.6 0,0~1.6 z", "9": "1.1,0 3.5,3.4 4,4.6 4,7~1.7 0,7~1.7 0,2.9~1.7 3.3,2.9",
    "a": ".3,5 4,5~1.6 4,0|4,3 0,3~1.3 0,0~1.3 4,0~1.3 4,1.4", "b": "0,7 0,0|0,1.6 0,0~1.6 4,0~1.6 4,5~1.6 0,5~1.6 0,3.4", "c": "4,3.7 4,5~1.6 0,5~1.6 0,0~1.6 4,0~1.6 4,1.3",
    "d": "4,7 4,0|4,1.6 4,0~1.6 0,0~1.6 0,5~1.6 4,5~1.6 4,3.4", "e": "0,2.4 4,2.4 4,5~1.7 0,5~1.7 0,0~1.7 3.7,0", "f": "4,7 1.6,7~1.4 1.6,0|0,4.7 3.8,4.7",
    "g": "3.4,1.5~1.2 3.4,5~1.4 0,5~1.4 0,1.5~1.2 z|2,5 4.2,5|.8,1.5 .2,.1 4,.1~.8 4,-2.1~1 0,-2.1~1 0,.1", "h": "0,7 0,0|0,3.2 0,5~1.7 4,5~1.7 4,0", "i": ".4,5 2.1,5 2.1,0|.2,0 4,0|2.05,6.5 2.05,7.5",
    "j": ".8,5 3,5 3,-2~1.6 .2,-2|2.95,6.5 2.95,7.5", "k": "0,7 0,0|3.8,5 .3,2|1.5,3 4,0", "l": ".3,7 2,7 2,0~1.4 4,0", "m": "0,5 0,0|0,4 0,5~1 2,5~1 2,0|2,4 2,5~1 4,5~1 4,0",
    "n": "0,5 0,0|0,3.2 0,5~1.7 4,5~1.7 4,0", "o": "0,0~1.6 4,0~1.6 4,5~1.6 0,5~1.6 z", "p": "0,5 0,-2.2|0,1.6 0,0~1.6 4,0~1.6 4,5~1.6 0,5~1.6 0,3.4", "q": "4,5 4,-2.2|4,1.6 4,0~1.6 0,0~1.6 0,5~1.6 4,5~1.6 4,3.4",
    "r": ".2,5 1.2,5 1.2,0|0,0 3,0|1.2,3.2 1.2,5~1.6 4,5~1.4 4,3.8", "s": "3.8,4.1 3.8,5~1.3 .2,5~1.3 .2,2.7~1.3 4,2.4~1.3 4,0~1.3 0,0~1.3 0,1", "t": "1.5,6.8 1.5,0~1.5 4,0|0,4.8 3.8,4.8", "u": "0,5 0,0~1.7 4,0~1.7 4,1.8|4,5 4,0",
    "v": "0,5 0,3.6 1.7,0 2.3,0 4,3.6 4,5", "w": "0,5 .7,0 2,3.4 3.3,0 4,5", "x": "0,0 4,5|0,5 4,0", "y": "0,5 0,3.8 2,0|4,5 4,3.8 1.6,-2.1 .3,-2.1", "z": "0,5 4,5 4,4.4 0,.6 0,0 4,0",
    ".": "1.5,.45 2.5,.45", ",": "2.3,1 2.1,0 1.3,-1.4", ":": "1.5,.9 2.5,.9|1.5,4.1 2.5,4.1", ";": "1.6,4.1 2.6,4.1|2.3,1 2.1,0 1.3,-1.4", "-": ".6,3.3 3.4,3.3", "–": "0,3.3 4,3.3", "—": "-.6,3.3 4.6,3.3", "_": "-.4,-.9 4.4,-.9", "/": ".2,-.8 3.8,7.8", "\\": ".2,7.8 3.8,-.8",
    "(": "3.2,8 1.4,6~2 1.4,1~2 3.2,-1", ")": ".8,8 2.6,6~2 2.6,1~2 .8,-1", "[": "3.2,8 1.2,8 1.2,-1 3.2,-1", "]": ".8,8 2.8,8 2.8,-1 .8,-1", "'": "2,7.2 2,5", "’": "2.4,7.3 1.8,5", "‘": "1.7,7.3 2.3,5", '"': "1.1,7.2 1.1,5|2.9,7.2 2.9,5", "“": ".8,7.3 1.4,5|2.4,7.3 3,5", "”": "1.6,7.3 1,5|3.2,7.3 2.6,5",
    "!": "2,7 2,2.2|1.6,.45 2.4,.45", "?": "0,5.6 0,7~1.7 4,7~1.7 4,4 2,3.2 2,2|1.6,.45 2.4,.45", "+": "2,1 2,5.6|-.2,3.3 4.2,3.3", "−": "-.2,3.3 4.2,3.3", "=": "0,2.2 4,2.2|0,4.4 4,4.4", "×": ".4,1.4 3.6,5|.4,5 3.6,1.4", "%": "0,0 4,7|0,7 1,7 1,5.6 0,5.6 z|3,1.4 4,1.4 4,0 3,0 z", "#": "1.2,0 1.6,7|2.8,0 3.2,7|0,2.2 4,2.2|.2,4.8 4.2,4.8",
    "<": "3.6,6 .4,3.3 3.6,.6", ">": ".4,6 3.6,3.3 .4,.6", "°": "1,7 3,7 3,5 1,5 z", "·": "1.5,3.3 2.5,3.3", "…": "0,.45 .8,.45|1.6,.45 2.4,.45|3.2,.45 4,.45", "→": "-.6,3.5 4.6,3.5|2,6.3 4.6,3.5 2,.7", "←": "4.6,3.5 -.6,3.5|2,6.3 -.6,3.5 2,.7", "↑": "2,0 2,7|-.6,4.2 2,7 4.6,4.2", "↓": "2,7 2,0|-.6,2.8 2,0 4.6,2.8",
}
CAP, ADV = 700, 512

def path(text, width):
    """Points of a stroke in font units, with the round corners cut into short lines."""
    side = (ADV - 372) / 2 + width / 2
    sx, sy = (ADV - 2 * side) / 4, (CAP - width) / 7
    items = text.split()
    closed = items[-1] == "z"
    pts = []
    for it in items[: -1 if closed else None]:
        xy, _, r = it.partition("~")
        x, y = map(float, xy.split(","))
        pts.append((side + x * sx, width / 2 + y * sy, float(r or 0) * sx))
    out, n = [], len(pts)
    for i, (x, y, r) in enumerate(pts):
        if not r or (not closed and i in (0, n - 1)):
            out.append((x, y))
            continue
        a, b = pts[i - 1], pts[(i + 1) % n]
        da, db = math.hypot(a[0] - x, a[1] - y), math.hypot(b[0] - x, b[1] - y)
        ra, rb = (min(r, d / (2 if p[2] else 1)) for d, p in ((da, a), (db, b)))
        p, q = (x + (a[0] - x) * ra / da, y + (a[1] - y) * ra / da), (x + (b[0] - x) * rb / db, y + (b[1] - y) * rb / db)
        k = .45  # nearly a quarter of a circle
        c, d = (p[0] + (x - p[0]) * (1 - k), p[1] + (y - p[1]) * (1 - k)), (q[0] + (x - q[0]) * (1 - k), q[1] + (y - q[1]) * (1 - k))
        for s in range(6):
            t = s / 5
            w = ((1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3)
            out.append(tuple(sum(v * m[j] for v, m in zip(w, (p, c, d, q))) for j in (0, 1)))
    clean = [out[0]]
    for p in out[1:]:
        if math.dist(p, clean[-1]) > 1: clean.append(p)
    if closed and math.dist(clean[0], clean[-1]) < 1: clean.pop()
    return clean, closed

def outline(pts, closed, width):
    """The stroke as closed outlines: mitres at the corners, cut when they get long."""
    def rail(points, sign):
        n, rail_pts = len(points), []
        for i, (x, y) in enumerate(points):
            dirs = []
            for j, k in ((i - 1, i), (i, i + 1)):
                if closed or 0 <= j and k < n:
                    a, b = points[j % n], points[k % n]
                    d = math.dist(a, b)
                    dirs.append(((b[0] - a[0]) / d, (b[1] - a[1]) / d))
            norm = [(-d[1] * sign, d[0] * sign) for d in dirs]
            if len(norm) == 1: norm *= 2
            mx, my = norm[0][0] + norm[1][0], norm[0][1] + norm[1][1]
            m = mx * mx + my * my
            if m > 1.1: rail_pts.append((x + mx * width / m, y + my * width / m))
            else: rail_pts += [(x + v[0] * width / 2, y + v[1] * width / 2) for v in norm]
        return rail_pts
    left, right = rail(pts, 1), rail(pts, -1)
    return [left, right[::-1]] if closed else [left + right[::-1]]

def area(c): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(c, c[1:] + c[:1]))

def build(name, width, file):
    glyphs, cmap, metrics = {}, {}, {}
    def add(glyph, contours):
        pen = TTGlyphPen(None)
        for c in contours:
            pen.moveTo(tuple(map(round, c[0])))
            for p in c[1:]: pen.lineTo(tuple(map(round, p)))
            pen.closePath()
        glyphs[glyph], metrics[glyph] = pen.glyph(), (ADV, 0)
    add(".notdef", []); add("space", []); cmap[32] = cmap[0xA0] = "space"
    for ch, text in LETTERS.items():
        contours = []
        for stroke in text.split("|"):
            pts, closed = path(stroke, width)
            out = outline(pts, closed, width)
            if closed:  # the larger ring one way, the hole the other
                out.sort(key=lambda c: -abs(area(c)))
                out = [out[0] if area(out[0]) < 0 else out[0][::-1], out[1] if area(out[1]) > 0 else out[1][::-1]]
            else: out = [out[0] if area(out[0]) < 0 else out[0][::-1]]
            contours += out
        cmap[ord(ch)] = f"u{ord(ch):04X}"
        add(cmap[ord(ch)], contours)
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(list(glyphs)); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({g: (ADV, getattr(fb.font["glyf"][g], "xMin", 0)) for g in glyphs})
    fb.setupHorizontalHeader(ascent=900, descent=-300)
    fb.setupNameTable({"familyName": "Caretaker", "styleName": name}); fb.setupOS2(sTypoAscender=900, sTypoDescender=-300, usWinAscent=900, usWinDescent=300, sCapHeight=700, sxHeight=520); fb.setupPost(isFixedPitch=1)
    fb.font.flavor = "woff"
    fb.save(Path(__file__).with_name(file))

build("Regular", 82, "caretaker.woff")
build("Bold", 112, "caretaker-bold.woff")
