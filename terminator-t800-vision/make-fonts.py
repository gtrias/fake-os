#!/usr/bin/env python3
"""Draws the typefaces of CARMINE and writes them as woff2.

The film's typefaces are not identified (Gap in the dossier), so nothing is
copied: every glyph is drawn here from strokes. Only the proportions are
measured, on refs/terminator-t800-vision/he_00_13_6_menu_chosen.jpg
(cap height 114 px, upright stem 28 px, horizontal bar 13.5 px, letter 92 px,
pitch 110 px) and on he_00_30_0_compass_sight_equates.jpg (pitch 13.66 px,
line 24.2 px, slashed zero).

Not needed to serve the page: run it only to change a glyph.
  uv run --with fonttools --with brotli --with shapely make-fonts.py
"""
import os
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.affinity import scale, translate
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
CAP = 700


def big(V, H, track):
    """Square caps: V = upright stem, H = horizontal bar, track = extra bearing."""
    k, W, T = V / H, 565, CAP
    L, R, B, U = V / 2, W - V / 2, H / 2, T - H / 2   # centre lines
    thin = V * .5

    def st(*pts, close=False):
        """A pen that is V wide and H tall: buffer in a squeezed x axis."""
        p = [(x / k, y) for x, y in pts]
        if close:
            p = p + [p[0], p[1]]
        g = LineString(p).buffer(H / 2, cap_style="flat", join_style="round", quad_segs=6)
        return scale(g, k, 1, origin=(0, 0))

    P = lambda *pts: Polygon(pts)
    sq = lambda x0, y0, x1, y1: box(x0, y0, x1, y1)
    stem = lambda x: sq(x, 0, x + V, T)
    bar = lambda x0, x1, y: sq(x0, y - H / 2, x1, y + H / 2)
    U_ = lambda *g: unary_union(g)
    M, m = 380, 315   # middle bars: E/F/H/A and P/R
    O = st((L, B), (R, B), (R, U), (L, U), close=True)

    def shift(g, dx):
        return translate(g, dx, 0)

    S = st((R, 455), (R, U), (L, U), (L, 350), (R, 350), (R, B), (L, B), (L, 245))
    loops = U_(st((L, 350), (R - 12, 350), (R - 12, U), (L, U), close=True),
               st((L, B), (R, B), (R, 350), (L, 350), close=True))
    comma = lambda y: P((0, y + V), (V, y + V), (V, y + 40), (V * .55, y - 130), (V * .12, y - 130), (V * .3, y), (0, y))
    A = U_(P((0, 0), (thin, 0), (thin + 195, T), (205, T)),
           P((W - V + 15, 0), (W + 18, 0), (375, T), (205, T)), sq(110, 160, 470, 160 + H))
    g = {
        "A": (A, W + 18, 8, 8),
        "B": (U_(loops, sq(0, 0, V, T)), W, 55, 55),
        "C": (st((R, 455), (R, U), (L, U), (L, B), (R, B), (R, 240)), W, 55, 45),
        "D": (U_(O, sq(0, 0, V, T)), W, 55, 55),
        "E": (U_(stem(0), bar(0, 400, U), bar(0, 385, M), bar(0, 400, B)), 400, 55, 30),
        "F": (U_(stem(0), bar(0, 410, U), bar(0, 385, M)), 410, 55, 20),
        "G": (st((R, 490), (R, U), (L, U), (L, B), (R, B), (R, M - 25), (285, M - 25)), W, 55, 55),
        "H": (U_(stem(0), stem(W - V), bar(0, W, M)), W, 55, 55),
        "I": (stem(0), V, 55, 55),
        "J": (st((R, T), (R, B), (L, B), (L, 240)), W, 30, 55),
        "K": (U_(stem(0), P((V - 5, 215), (V - 5, 395), (400, T), (545, T)),
                 P((205, 300), (W - V - 5, 0), (W + 8, 0), (330, 430), (215, 330))), W + 5, 55, 5),
        "L": (U_(stem(0), bar(0, 405, B)), 405, 55, 25),
        "M": (U_(sq(0, 0, thin, T), P((0, T), (V + 15, T), (525, 0), (350, 0)),
                 P((425, 0), (525, 0), (885 - V + 40, T), (885 - V - 60, T)), sq(885 - V, 0, 885, T)), 885, 45, 55),
        "N": (U_(sq(0, 0, thin, T), P((0, T), (V + 20, T), (590, 0), (590 - V - 20, 0)), sq(590 - thin, 0, 590, T)), 590, 50, 50),
        "O": (O, W, 55, 55),
        "P": (U_(stem(0), st((L, m), (R, m), (R, U), (L, U), close=True)), W, 55, 35),
        "Q": (U_(O, P((300, 200), (440, 200), (W + 45, -70), (W - 110, -70))), W, 55, 55),
        "R": (U_(stem(0), st((L, m), (R - 12, m), (R - 12, U), (L, U), close=True),
                 st((L, m), (R, m), (R, 0))), W, 55, 50),
        "S": (S, W, 50, 50),
        "T": (U_(bar(0, 500, U), stem(250 - V / 2)), 500, 15, 15),
        "U": (st((L, T), (L, B), (R, B), (R, T)), W, 55, 55),
        "V": (P((0, T), (V + 10, T), (330, 190), (475, T), (W, T), (380, 0), (210, 0)), W, 5, 5),
        "W": (U_(st((L, T), (L, B), (1005 - V / 2, B), (1005 - V / 2, T)), stem(502 - V / 2)), 1005, 50, 50),
        "X": (U_(P((0, T), (V + 25, T), (W + 10, 0), (W - V - 15, 0)),
                 P((0, 0), (thin + 15, 0), (W, T), (W - thin - 15, T))), W + 10, 10, 10),
        "Y": (U_(P((0, T), (V + 10, T), (380, 330), (270, 200), (210, 300)),
                 P((W - thin - 5, T), (W + 10, T), (375, 330), (295, 300)),
                 sq(295 - V / 2, 0, 295 + V / 2, 335)), W + 10, 0, 0),
        "Z": (U_(bar(0, 520, U), bar(0, 520, B), P((0, H), (0, 0), (140, 0), (520, T - H), (520, T), (375, T))), 520, 30, 30),
        "zero": (O, W, 55, 55),
        "one": (U_(sq(95, 0, 95 + V, T), sq(0, T - H - 25, 100, T)), 95 + V, 30, 60),
        "two": (st((L, 480), (L, U), (R, U), (R, 350), (L, 350), (L, B), (W, B)), W, 50, 50),
        "three": (U_(st((L, 480), (L, U), (R - 12, U), (R - 12, 350), (150, 350)),
                     st((150, 350), (R, 350), (R, B), (L, B), (L, 220))), W, 50, 55),
        "four": (U_(st((L, T), (L, 230), (W + 20, 230)), sq(360 - V / 2 + 60, 0, 360 + V / 2 + 60, 470)), W + 20, 40, 20),
        "five": (U_(st((L, 330), (L, U), (W - 25, U)), st((L, 400), (R, 400), (R, B), (L, B), (L, 200))), W, 50, 50),
        "six": (st((R, 520), (R, U), (L, U), (L, B), (R, B), (R, 390), (L, 390)), W, 55, 55),
        "seven": (U_(bar(0, 520, U), P((520, T), (520, T - 130), (300, 0), (300 - V, 0), (520 - V, T - H))), 520, 25, 10),
        "eight": (U_(loops, st((L, 350), (L + 12, 350), (L + 12, U), (R - 12, U))), W, 55, 55),
        "nine": (st((L, 180), (L, B), (R, B), (R, U), (L, U), (L, 310), (R, 310)), W, 55, 55),
        "period": (sq(0, 0, V, V), V, 50, 50),
        "comma": (comma(0), V, 30, 20),
        "colon": (U_(sq(0, 0, V, V), sq(0, 225, V, 225 + V)), V, 50, 50),
        "hyphen": (sq(0, 250, 215, 250 + H * 1.3), 215, 45, 45),
        "slash": (P((0, 0), (75, 0), (375, T), (300, T)), 375, 15, 15),
        "quotesingle": (P((0, T), (V, T), (V, T - 90), (V * .6, 440), (V * .25, 440), (V * .35, T - 110), (0, T - 110)), V, 30, 30),
        "exclam": (U_(sq(0, 0, V, 130), sq(0, 200, V, T)), V, 50, 50),
        "question": (U_(st((L, 455), (L, U), (R, U), (R, 350), (300, 350), (300, 195)), sq(300 - V / 2, 0, 300 + V / 2, 150)), W, 40, 40),
        "space": (None, 190, 0, 0),
    }
    out = {}
    for name, (shape, w, l, r) in g.items():
        l, r = l + track, r + track
        if shape is not None:
            shape = shape.buffer(-24).buffer(34, quad_segs=3).buffer(-10)
            shape = translate(shape, l, 0)
        out[name] = (shape, round(l + w + r))
    return out


# Small face: strokes on a 4 x 6 grid (y grows upwards, descenders below 0).
# "x,y x,y ..." is a line; ";" separates lines.
SMALL = {
    "A": "0,0 0,3.6 2,6 4,3.6 4,0;0,2.2 4,2.2", "B": "0,0 0,6 3,6 4,5.2 4,3.9 3,3.2 0,3.2;3,3.2 4,2.4 4,.8 3,0 0,0",
    "C": "4,4.9 3,6 1,6 0,4.9 0,1.1 1,0 3,0 4,1.1", "D": "0,0 0,6 2.6,6 4,4.6 4,1.4 2.6,0 0,0",
    "E": "4,6 0,6 0,0 4,0;0,3.1 3.1,3.1", "F": "4,6 0,6 0,0;0,3.1 3.1,3.1",
    "G": "4,4.9 3,6 1,6 0,4.9 0,1.1 1,0 4,0 4,2.7 2.4,2.7", "H": "0,0 0,6;4,0 4,6;0,3.1 4,3.1",
    "I": "2,0 2,6;.8,6 3.2,6;.8,0 3.2,0", "J": "4,6 4,1.1 3,0 1,0 0,1.1 0,1.8",
    "K": "0,0 0,6;4,6 0,2.4;1.4,3.6 4,0", "L": "0,6 0,0 4,0", "M": "0,0 0,6 2,3.2 4,6 4,0", "N": "0,0 0,6 4,0 4,6",
    "O": "1,0 0,1.1 0,4.9 1,6 3,6 4,4.9 4,1.1 3,0 1,0", "P": "0,0 0,6 3,6 4,5.1 4,3.6 3,2.7 0,2.7",
    "Q": "1,0 0,1.1 0,4.9 1,6 3,6 4,4.9 4,1.1 3,0 1,0;2.4,1.6 4,-.4", "R": "0,0 0,6 3,6 4,5.1 4,3.7 3,2.8 0,2.8;2,2.8 4,0",
    "S": "4,5 3,6 1,6 0,5.1 0,4 1,3.2 3,2.9 4,2.1 4,.9 3,0 1,0 0,1", "T": "0,6 4,6;2,6 2,0",
    "U": "0,6 0,1.1 1,0 3,0 4,1.1 4,6", "V": "0,6 2,0 4,6", "W": "0,6 .7,0 2,3.4 3.3,0 4,6", "X": "0,0 4,6;0,6 4,0",
    "Y": "0,6 2,3 4,6;2,3 2,0", "Z": "0,6 4,6 0,0 4,0",
    "zero": "1,0 0,1.1 0,4.9 1,6 3,6 4,4.9 4,1.1 3,0 1,0;.2,.4 3.8,5.6", "one": ".7,4.8 2,6 2,0;.7,0 3.3,0",
    "two": "0,4.9 1,6 3,6 4,5 4,3.8 0,0 4,0", "three": "0,5.1 1,6 3,6 4,5.1 4,4 3,3.2 1.6,3.2;3,3.2 4,2.3 4,.9 3,0 1,0 0,.9",
    "four": "3,0 3,6 0,1.8 4,1.8", "five": "4,6 .3,6 .1,3.5 2.8,3.7 4,2.7 4,1 3,0 1,0 0,.9",
    "six": "3.7,6 1.6,5.4 0,2.8 0,1 1,0 3,0 4,1 4,2.4 3,3.4 1,3.4 0,2.4", "seven": "0,6 4,6 1.4,0",
    "eight": "1,3.2 0,4 0,5.2 1,6 3,6 4,5.2 4,4 3,3.2 1,3.2 0,2.3 0,.9 1,0 3,0 4,.9 4,2.3 3,3.2",
    "nine": ".3,0 2.4,.6 4,3.2 4,5 3,6 1,6 0,5 0,3.6 1,2.6 3,2.6 4,3.6",
    "a": ".5,4 3,4 3.8,3.3 3.8,0;3.8,2.4 1,2.4 0,1.7 0,.7 1,0 2.6,0 3.8,.9", "b": "0,6 0,0;0,3 1.4,4 3,4 4,3 4,1 3,0 1.4,0 0,1",
    "c": "4,3.4 3,4 1,4 0,3 0,1 1,0 3,0 4,.6", "d": "4,6 4,0;4,3 2.6,4 1,4 0,3 0,1 1,0 2.6,0 4,1",
    "e": "0,2.1 4,2.1 4,3 3,4 1,4 0,3 0,1 1,0 3.6,0", "f": "3.8,5.6 2.8,6 1.8,5.2 1.8,0;.4,3.7 3.4,3.7",
    "g": "4,4 4,-1 3,-2 .6,-2;4,3 2.6,4 1,4 0,3 0,1 1,0 2.6,0 4,1", "h": "0,6 0,0;0,2.9 1.4,4 3,4 4,3 4,0",
    "i": ".9,4 2,4 2,0;.7,0 3.3,0;2,5.8 2,5.9", "j": "1.4,4 3,4 3,-1 2,-2 .6,-2;3,5.8 3,5.9", "k": "0,6 0,0;3.6,4 0,1.5;1.4,2.4 4,0",
    "l": ".9,6 2,6 2,0;.7,0 3.3,0", "m": "0,0 0,4;0,3.4 .9,4 2,3.4 2,0;2,3.4 3,4 4,3.4 4,0", "n": "0,0 0,4;0,2.9 1.4,4 3,4 4,3 4,0",
    "o": "1,0 0,1 0,3 1,4 3,4 4,3 4,1 3,0 1,0", "p": "0,4 0,-2;0,3 1.4,4 3,4 4,3 4,1 3,0 1.4,0 0,1",
    "q": "4,4 4,-2;4,3 2.6,4 1,4 0,3 0,1 1,0 2.6,0 4,1", "r": ".4,0 .4,4;.4,2.7 1.8,4 3.2,4 4,3.4",
    "s": "3.8,3.5 3,4 1,4 .1,3.2 1,2.3 3,1.9 4,1 3,0 1,0 0,.6", "t": "1.6,5.6 1.6,.8 2.4,0 3.8,.4;.3,4 3.4,4",
    "u": "0,4 0,1 1,0 2.6,0 4,1;4,4 4,0", "v": "0,4 2,0 4,4", "w": "0,4 .8,0 2,2.6 3.2,0 4,4", "x": "0,0 4,4;0,4 4,0",
    "y": "0,4 2,.2;4,4 1.4,-2 .4,-2", "z": "0,4 4,4 0,0 4,0",
    "space": "", "period": "2,0 2,.15", "comma": "2.1,.5 2.1,0 1.4,-1.1", "colon": "2,.4 2,.6;2,3.4 2,3.6", "semicolon": "2,3.4 2,3.6;2.1,.6 2.1,0 1.4,-1.1",
    "hyphen": ".7,2.7 3.3,2.7", "underscore": "0,-1 4,-1", "equal": ".1,3.8 3.9,3.8;.1,2 3.9,2", "plus": "2,1 2,4.6;.2,2.8 3.8,2.8",
    "asterisk": "1.5,2.5 2.5,2.5 2.5,3.2 1.5,3.2 1.5,2.5", "slash": "0,-.2 4,6.2", "bar": "2,-1 2,6.6",
    "less": "3.6,5 .4,2.8 3.6,.6", "greater": ".4,5 3.6,2.8 .4,.6", "parenleft": "2.9,6.6 1.6,5 1.6,1 2.9,-.6", "parenright": "1.1,6.6 2.4,5 2.4,1 1.1,-.6",
    "bracketleft": "3,6.4 1.4,6.4 1.4,-.4 3,-.4", "bracketright": "1,6.4 2.6,6.4 2.6,-.4 1,-.4",
    "numbersign": "1,.6 1.9,5.4;2.3,.6 3.2,5.4;.3,2 3.7,2;.6,4 4,4", "dollar": "3.8,4.8 3,5.4 1,5.4 .2,4.6 .2,3.8 1,3.1 3,2.9 3.8,2.2 3.8,1.3 3,.6 1,.6 .1,1.3;2,6.6 2,-.6",
    "percent": "0,0 4,6;.4,5.2 .7,5.6;3.3,.4 3.6,.8", "quotesingle": "2,6 1.8,4.4", "quotedbl": "1.2,6 1.1,4.4;2.8,6 2.7,4.4",
    "exclam": "2,6 2,2;2,0 2,.1", "question": "0,5 1,6 3,6 4,5 4,4 2,2.8 2,1.9;2,0 2,.1", "ampersand": "4,0 1,4.4 1,5.2 1.7,6 2.5,5.4 2.4,4.4 0,2.2 0,.9 .9,0 2,0 4,2.2",
    "degree": "1,4.8 1.8,4.8 1.8,5.4 1,5.4 1,4.8",
}


def small(pen=136, adv=600):
    out = {}
    cx, cy, ox = (adv - 105 - pen) / 4, (CAP - pen) / 6, (105 + pen) / 2
    for name, src in SMALL.items():
        lines = [[tuple(map(float, p.split(","))) for p in l.split()] for l in src.split(";") if l]
        parts = [LineString([(ox + x * cx, pen / 2 + y * cy) for x, y in l]).buffer(pen / 2, quad_segs=3) for l in lines]
        out[name] = (unary_union(parts) if parts else None, adv)
    return out


def hand(pen=62):
    """Handwriting for the address book: the same skeletons, smoothed and slanted."""
    out = {}
    for name, src in SMALL.items():
        parts = []
        for l in filter(None, src.split(";")):
            p = [tuple(map(float, q.split(","))) for q in l.split()]
            for _ in range(3):   # Chaikin corner cutting
                q = [p[0]]
                for (ax, ay), (bx, by) in zip(p, p[1:]):
                    q += [(ax * .75 + bx * .25, ay * .75 + by * .25), (ax * .25 + bx * .75, ay * .25 + by * .75)]
                p = q + [p[-1]]
            low = name.islower() and len(name) == 1
            w = 72 if low else 96
            parts.append(LineString([(60 + x * w + y * 28 + (10 if y < .2 else 0), pen / 2 + y * 104) for x, y in p]).buffer(pen / 2, quad_segs=2))
        out[name] = (unary_union(parts) if parts else None, 240 if name in ("space", "quotesingle") else 395 if len(name) == 1 and name.islower() else 490)
    return out


def write(glyphs, family, path):
    from fontTools.agl import toUnicode
    order = [".notdef"] + list(glyphs)
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({ord(toUnicode(n)): n for n in glyphs})
    table, metrics = {".notdef": TTGlyphPen(None).glyph()}, {".notdef": (500, 0)}
    for name, (shape, adv) in glyphs.items():
        pen = TTGlyphPen(None)
        polys = [] if shape is None else list(getattr(shape, "geoms", [shape]))
        for poly in polys:
            for ring, ccw in [(poly.exterior, False)] + [(r, True) for r in poly.interiors]:
                pts = list(ring.simplify(.8).coords)[:-1]
                if ring.is_ccw != ccw:
                    pts.reverse()
                pen.moveTo(tuple(map(round, pts[0])))
                for p in pts[1:]:
                    pen.lineTo(tuple(map(round, p)))
                pen.closePath()
        table[name] = pen.glyph()
        metrics[name] = (adv, 0)
    fb.setupGlyf(table)
    glyf = fb.font["glyf"]
    fb.setupHorizontalMetrics({n: (a, getattr(glyf[n], "xMin", 0) or 0) for n, (a, _) in metrics.items()})
    fb.setupHorizontalHeader(ascent=850, descent=-250)
    fb.setupNameTable({"familyName": family, "styleName": "Regular"})
    fb.setupOS2(sTypoAscender=850, sTypoDescender=-250, usWinAscent=850, usWinDescent=250, sCapHeight=CAP)
    fb.setupPost()
    fb.font.flavor = "woff2"
    fb.save(path)
    print(path, os.path.getsize(path))


if __name__ == "__main__":
    write(big(172, 83, 0), "Carmine Block", os.path.join(HERE, "block.woff2"))
    write(big(128, 70, 22), "Carmine Block Light", os.path.join(HERE, "block-light.woff2"))
    write(small(), "Carmine Line", os.path.join(HERE, "line.woff2"))
    write(hand(), "Carmine Hand", os.path.join(HERE, "hand.woff2"))
