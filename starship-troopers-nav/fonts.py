#!/usr/bin/env python3
"""Draws the lettering of RECKONING and writes reckoning-*.woff. Needs fontTools; the files are committed, so the page needs nothing.
Own strokes: a square monoline of the family that the frames show, not traced from any font.
"square" has a flat A, M and Y for signs; "plain" has pointed ones for the keys.
Usage: python3 starship-troopers-nav/fonts.py"""
import math
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

W, H, C = 46, 60, 7   # centre lines of a wide letter, and the cut corner

def box(l=0, t=0, r=W, b=H, tl=C, tr=C, br=C, bl=C):
    p = []
    p += [(l, t + tl), (l + tl, t)] if tl else [(l, t)]
    p += [(r - tr, t), (r, t + tr)] if tr else [(r, t)]
    p += [(r, b - br), (r - br, b)] if br else [(r, b)]
    p += [(l + bl, b), (l, b - bl)] if bl else [(l, b)]
    return ("o", p)

L = lambda *p: ("l", list(p))          # open line
D = lambda a, b, k=1.25: ("d", [a, b, k])  # diagonal, cut level at both ends

# glyph: (width between centre lines, strokes)
G = {
    "A": (W, [L((0, H), (0, C), (C, 0), (W, 0), (W, H)), L((0, 34), (W, 34))]),
    "B": (W, [box(tl=0, bl=0), L((0, 29), (W, 29))]),
    "C": (44, [L((44, 0), (C, 0), (0, C), (0, H - C), (C, H), (44, H))]),
    "D": (W, [box(tl=0, bl=0, tr=10, br=10)]),
    "E": (42, [L((42, 0), (0, 0), (0, H), (42, H)), L((0, 29), (38, 29))]),
    "F": (42, [L((42, 0), (0, 0), (0, H)), L((0, 30), (37, 30))]),
    "G": (W, [L((W, 0), (C, 0), (0, C), (0, H - C), (C, H), (W, H), (W, 31), (24, 31))]),
    "H": (W, [L((0, 0), (0, H)), L((W, 0), (W, H)), L((0, 30), (W, 30))]),
    "I": (0, [L((0, 0), (0, H))]),
    "J": (40, [L((40, 0), (40, H - C), (40 - C, H), (C, H), (0, H - C), (0, 42))]),
    "K": (44, [L((0, 0), (0, H)), L((0, 30), (16, 30)), D((44, 0), (15, 31)), D((15, 29), (44, H))]),
    "L": (40, [L((0, 0), (0, H), (40, H))]),
    "M": (54, [L((0, 0), (0, H)), L((54, 0), (54, H)), D((0, 0), (27, 36)), D((54, 0), (27, 36))]),
    "N": (W, [L((0, 0), (0, H)), L((W, 0), (W, H)), D((0, 0), (W, H))]),
    "O": (48, [box(r=48)]),
    "P": (44, [L((0, H), (0, 0), (44 - C, 0), (44, C), (44, 34 - C), (44 - C, 34), (0, 34))]),
    "Q": (48, [box(r=48), D((27, 42), (48, H + 6))]),
    "R": (W, [L((0, H), (0, 0), (W - C, 0), (W, C), (W, 33 - C), (W - C, 33), (0, 33)), D((24, 33), (W, H))]),
    "S": (44, [L((44, 0), (C, 0), (0, C), (0, 29 - 5), (5, 29), (39, 29), (44, 34), (44, H - C), (44 - C, H), (0, H))]),
    "T": (44, [L((0, 0), (44, 0)), L((22, 0), (22, H))]),
    "U": (W, [L((0, 0), (0, H - C), (C, H), (W - C, H), (W, H - C), (W, 0))]),
    "V": (W, [D((0, 0), (23, H)), D((W, 0), (23, H))]),
    "W": (62, [D((0, 0), (15, H)), D((31, 8), (15, H)), D((31, 8), (47, H)), D((62, 0), (47, H))]),
    "X": (W, [D((0, 0), (W, H)), D((W, 0), (0, H))]),
    "Y": (W, [L((0, 0), (0, 22), (C, 29), (W, 29)), L((W, 0), (W, H - C), (W - C, H), (4, H))]),
    "Z": (42, [L((0, 0), (42, 0)), L((0, H), (42, H)), D((42, 0), (0, H))]),
    "0": (44, [box(r=44)]),
    "1": (14, [L((0, 0), (14, 0), (14, H))]),
    "2": (42, [L((0, 0), (42 - C, 0), (42, C), (42, 24), (37, 29), (5, 29), (0, 34), (0, H), (42, H))]),
    "3": (42, [L((0, 0), (42 - C, 0), (42, C), (42, H - C), (42 - C, H), (0, H)), L((8, 29), (42, 29))]),
    "4": (44, [L((0, 0), (0, 40), (44, 40)), L((34, 14), (34, H))]),
    "5": (42, [L((42, 0), (0, 0), (0, 27), (42 - C, 27), (42, 27 + C), (42, H - C), (42 - C, H), (0, H))]),
    "6": (42, [L((40, 0), (C, 0), (0, C), (0, H - C), (C, H), (42 - C, H), (42, H - C), (42, 28 + C), (42 - C, 28), (0, 28))]),
    "7": (40, [L((0, 0), (40, 0), (40, 16)), D((40, 14), (17, H))]),
    "8": (44, [box(r=44), L((0, 29), (44, 29))]),
    "9": (42, [L((2, H), (42 - C, H), (42, H - C), (42, C), (42 - C, 0), (C, 0), (0, C), (0, 32 - C), (C, 32), (42, 32))]),
    "-": (22, [L((0, 31), (22, 31))]), "+": (30, [L((0, 31), (30, 31)), L((15, 16), (15, 46))]),
    "=": (28, [L((0, 22), (28, 22)), L((0, 40), (28, 40))]),
    ".": (0, [L((0, 59), (0, 61))]), ":": (0, [L((0, 18), (0, 20)), L((0, 47), (0, 49))]),
    ",": (6, [D((6, 54), (0, 72))]), "'": (0, [L((0, -5), (0, 12))]),
    "/": (26, [D((26, 0), (0, H))]), "!": (0, [L((0, 0), (0, 38)), L((0, 59), (0, 61))]),
    "?": (38, [L((0, 0), (31, 0), (38, C), (38, 26), (33, 31), (19, 31), (19, 42)), L((19, 59), (19, 61))]),
    "%": (52, [box(0, 0, 18, 22, 4, 4, 4, 4), box(34, 38, 52, 60, 4, 4, 4, 4), D((46, 0), (6, H))]),
    "(": (12, [L((12, -4), (0, 10), (0, 50), (12, 64))]), ")": (12, [L((0, -4), (12, 10), (12, 50), (0, 64))]),
    "°": (16, [box(0, 0, 16, 18, 4, 4, 4, 4)]),
    "<": (20, [D((20, 10), (0, 31)), D((0, 31), (20, 52))]), ">": (20, [D((0, 10), (20, 31)), D((20, 31), (0, 52))]),
    "s": (32, [L((32, 20), (5, 20), (0, 25), (0, 35), (5, 40), (27, 40), (32, 45), (32, 55), (27, H), (0, H))]),
    "r": (22, [L((0, 14), (0, H)), L((0, 27), (7, 20), (22, 20))]),
}
PLAIN = {
    "A": (50, [D((25, 0), (0, H)), D((25, 0), (50, H)), L((10, 41), (40, 41))]),
    "Y": (W, [D((0, 0), (23, 34)), D((W, 0), (23, 34)), L((23, 30), (23, H))]),
}

def unit(a, b):
    d = math.hypot(b[0] - a[0], b[1] - a[1])
    return ((b[0] - a[0]) / d, (b[1] - a[1]) / d)

def side(p, h, closed):
    """The line p moved h to its left, with mitred corners."""
    out, n = [], len(p)
    for i, q in enumerate(p):
        a = unit(p[i - 1], q) if closed or i else None
        b = unit(q, p[(i + 1) % n]) if closed or i < n - 1 else None
        if a is None or b is None:   # an end, with a square cap
            d, s = (b, -1) if a is None else (a, 1)
            out.append((q[0] + d[1] * h + d[0] * abs(h) * s, q[1] - d[0] * h + d[1] * abs(h) * s))
        else:
            na, nb = (a[1], -a[0]), (b[1], -b[0])
            k = h / (1 + na[0] * nb[0] + na[1] * nb[1])
            out.append((q[0] + (na[0] + nb[0]) * k, q[1] + (na[1] + nb[1]) * k))
    return out

def contours(strokes, s):
    h = s / 2
    for kind, p in strokes:
        if kind == "o":
            a, b = side(p, h, True), side(p, -h, True)
            yield a, True
            yield b, False
        elif kind == "l":
            yield side(p, h, False) + side(p, -h, False)[::-1], True
        else:
            (x1, y1), (x2, y2), k = p
            if y1 > y2: x1, y1, x2, y2 = x2, y2, x1, y1
            y1, y2, w = y1 - h, y2 + h, h * k
            yield [(x1 - w, y1), (x1 + w, y1), (x2 + w, y2), (x2 - w, y2)], True

area = lambda p: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))

def build(name, glyphs, stroke):
    order, cmap, shapes, metrics = [".notdef", "space"], {32: "space", 160: "space"}, {}, {}
    for n in order: shapes[n] = TTGlyphPen(None).glyph()
    metrics[".notdef"] = metrics["space"] = (420, 0)
    gap = 11
    for ch, (w, strokes) in glyphs.items():
        n = "u%04X" % ord(ch)
        pen = TTGlyphPen(None)
        for p, solid in contours(strokes, stroke):
            q = [(round((x + gap / 2 + stroke / 2) * 10), round((H - y + stroke / 2) * 10)) for x, y in p]
            if (area(q) < 0) != solid: q.reverse()   # outlines clockwise, holes the other way
            pen.moveTo(q[0])
            for pt in q[1:]: pen.lineTo(pt)
            pen.closePath()
        order.append(n); cmap[ord(ch)] = n; shapes[n] = pen.glyph(); metrics[n] = (round((w + gap + stroke) * 10), 0)
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(shapes)
    for g in fb.font["glyf"].glyphs.values():
        if g.numberOfContours > 0: g.flags[0] |= 0x40   # contours overlap
    fb.setupHorizontalMetrics({k: (a, getattr(shapes[k], "xMin", 0) if shapes[k].numberOfContours else 0) for k, (a, _) in metrics.items()})
    fb.setupHorizontalHeader(ascent=850, descent=-150)
    fb.setupNameTable({"familyName": "Reckoning", "styleName": name})
    fb.setupOS2(sTypoAscender=850, sTypoDescender=-150, usWinAscent=850, usWinDescent=150)
    fb.setupPost()
    fb.font.flavor = "woff"
    fb.save(Path(__file__).parent / f"reckoning-{name}.woff")

if __name__ == "__main__":
    build("square", G, 9.5)
    build("square-bold", G, 12.5)
    build("plain", {**G, **PLAIN}, 8.5)
