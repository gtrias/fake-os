"""Makes the letters of the desktop. Not used by the page.

  python3 the-operator-fbi/lettering.py <folder with SourceSans3-{Regular,Semibold,Bold,Black}.otf>    needs fonttools

plumb-mono.woff is drawn here, stroke by stroke, after the round pixel letters of the fields and the terminal in the frames.
plumb-400/600/700/900.woff are Source Sans 3 cut down to the letters in use, small capitals included, and renamed as its
licence (OFL.txt) asks."""
import math, os, sys
from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
# Middle of each stroke, 4 wide: baseline 0, small letters up to 5, capitals up to 7. "z" closes, a lone point is a dot,
# "!" keeps a corner sharp.
G = {
    "A": "0,0 0,7 4,7 4,0 / 0,3 4,3", "B": "!0,0 !0,7 3.6,7 3.6,3.7 !0,3.7 / 3,3.7 4,3.7 4,0 !0,0", "C": "4,5.8 4,7 0,7 0,0 4,0 4,1.2", "D": "!0,0 !0,7 4,7 4,0 z", "E": "4,7 !0,7 !0,0 4,0 / 0,3.7 3.2,3.7",
    "F": "4,7 !0,7 0,0 / 0,3.7 3.2,3.7", "G": "4,5.8 4,7 0,7 0,0 4,0 4,3.4 2.2,3.4", "H": "0,0 0,7 / 4,0 4,7 / 0,3.7 4,3.7", "I": ".6,7 3.4,7 / 2,7 2,0 / .6,0 3.4,0", "J": "4,7 4,0 0,0 0,1.6",
    "K": "0,0 0,7 / 4,7 1.4,3.7 4,0 / 0,3.7 1.4,3.7", "L": "0,7 !0,0 4,0", "M": "0,0 !0,7 !2,4.4 !4,7 4,0", "N": "0,0 !0,7 !4,0 4,7", "O": "0,0 0,7 4,7 4,0 z", "P": "0,0 !0,7 4,7 4,3.2 0,3.2",
    "Q": "0,0 0,7 4,7 4,0 z / 2.4,1.8 4.4,-.8", "R": "0,0 !0,7 4,7 4,3.4 0,3.4 / 2.6,3.4 4,2.6 4,0", "S": "4,6 4,7 0,7 0,3.7 4,3.7 4,0 0,0 0,1", "T": "0,7 4,7 / 2,7 2,0", "U": "0,7 0,0 4,0 4,7", "V": "0,7 0,3.4 !2,0 4,3.4 4,7",
    "W": "0,7 !0,0 !2,2.6 !4,0 4,7", "X": "0,0 4,7 / 0,7 4,0", "Y": "0,7 0,3.6 4,3.6 4,7 / 2,3.6 2,0", "Z": "0,7 !4,7 !0,0 4,0",
    "a": ".3,5 4,5 !4,0 0,0 0,2.8 4,2.8", "b": "0,7.4 !0,0 4,0 4,5 0,5", "c": "4,4.2 4,5 0,5 0,0 4,0 4,.8", "d": "4,7.4 !4,0 0,0 0,5 4,5", "e": "3.8,0 0,0 0,5 4,5 4,2.5 0,2.5", "f": "3.8,7.4 1.5,7.4 1.5,0 / .2,4.7 3.4,4.7",
    "g": "4,0 0,0 0,5 !4,5 4,-2.2 .3,-2.2", "h": "0,7.4 0,0 / 0,5 4,5 4,0", "i": ".6,5 2,5 2,0 / .4,0 3.6,0 / 2,7", "j": "1.2,5 2.8,5 2.8,-2.2 .4,-2.2 / 2.8,7", "k": "0,7.4 0,0 / 3.8,5 1.2,2.6 3.9,0 / 0,2.6 1.2,2.6",
    "l": ".6,7.4 2,7.4 2,0 3.6,0", "m": "0,0 !0,5 4,5 4,0 / 2,5 2,.4", "n": "0,0 !0,5 4,5 4,0", "o": "0,0 0,5 4,5 4,0 z", "p": "0,-2.2 !0,5 4,5 4,0 0,0", "q": "4,-2.2 !4,5 0,5 0,0 4,0", "r": "0,0 !0,5 3.8,5 3.8,4",
    "s": "3.9,5 0,5 0,2.6 4,2.6 4,0 .1,0", "t": "1.2,6.8 1.2,0 3.8,0 / 0,4.7 3.6,4.7", "u": "0,5 0,0 !4,0 4,5", "v": "0,5 0,2.6 !2,0 4,2.6 4,5", "w": "0,5 0,0 4,0 4,5 / 2,4.4 2,0", "x": "0,0 4,5 / 0,5 4,0", "y": "0,5 0,0 4,0 / 4,5 4,-2.2 .4,-2.2", "z": "0,5 !4,5 !0,0 4,0",
    "0": "0,0 0,7 4,7 4,0 z / .9,1.8 3.1,5.2", "1": ".4,5.6 !2,7 2,0 / .4,0 3.6,0", "2": "0,6 0,7 4,7 4,3.8 !0,0 4,0", "3": "0,7 4,7 4,0 0,0 / 1,3.7 4,3.7", "4": "0,7 0,2.4 4,2.4 / 3,5 3,0", "5": "3.8,7 !0,7 !0,4 4,4 4,0 0,0",
    "6": "3.8,7 0,7 0,0 4,0 4,3.8 0,3.8", "7": "0,7 4,7 4,5 1.6,0", "8": "0,0 0,7 4,7 4,0 z / 0,3.7 4,3.7", "9": ".2,0 4,0 4,7 0,7 0,3.2 4,3.2",
    ".": "2,.1", ",": "2.3,.5 1.6,-1.3", ":": "2,.7 / 2,4.3", ";": "2,4.3 / 2.3,.7 1.6,-1.1", "'": "2,7.4 2,5.4", "’": "2.3,7.4 1.7,5.4", '"': "1.2,7.4 1.2,5.4 / 2.8,7.4 2.8,5.4", "“": "1,5.4 1.6,7.4 / 2.6,5.4 3.2,7.4", "”": "1.4,7.4 .8,5.4 / 3,7.4 2.4,5.4",
    "-": ".3,3 3.7,3", "–": "0,3 4,3", "—": "-.6,3 4.6,3", "_": "-.4,-.8 4.4,-.8", "/": ".2,-.6 3.8,7.6", "\\": ".2,7.6 3.8,-.6", "|": "2,8 2,-1.4", "+": ".2,3 3.8,3 / 2,1 2,5", "=": ".2,2 3.8,2 / .2,4 3.8,4", "*": "2,2 2,5.6 / .4,2.9 3.6,4.7 / .4,4.7 3.6,2.9",
    "%": "0,5 0,7 1.4,7 1.4,5 z / 2.6,0 2.6,2 4,2 4,0 z / .2,0 3.8,7", "$": "4,6 0,6 0,3.5 4,3.5 4,1 0,1 / 2,7.6 2,-.6", "#": "1.2,.4 1.2,6.6 / 2.8,.4 2.8,6.6 / 0,2.2 4,2.2 / 0,4.8 4,4.8", "!": "2,7.2 2,2.2 / 2,.1", "?": "0,6 0,7 4,7 4,3.8 2,3.8 2,2 / 2,.1",
    "(": "3,7.8 1.6,6.4 1.6,.6 3,-.8", ")": "1,7.8 2.4,6.4 2.4,.6 1,-.8", "[": "3.2,7.8 !1.4,7.8 !1.4,-.8 3.2,-.8", "]": ".8,7.8 !2.6,7.8 !2.6,-.8 .8,-.8", "<": "3.6,5.6 !.6,3 3.6,.4", ">": ".4,5.6 !3.4,3 .4,.4", "×": ".6,1.4 3.4,4.4 / .6,4.4 3.4,1.4", "·": "2,3", "…": ".1,.1 / 2,.1 / 3.9,.1", "&": "4,0 .8,5 .8,7 3,7 3,4.6 0,2.6 0,0 2.6,0 4,2.4",
}
FIGURES = "zero one two three four five six seven eight nine".split()
UX, UY, WEIGHT, WIDTH, ROUND = 88, 78, 94, 530, 1.15


def rounded(pts, sharp, closed):
    n, out = len(pts), []
    for i, p in enumerate(pts):
        if not closed and i in (0, n - 1) or sharp[i]:
            out.append(p); continue
        a, b = pts[i - 1], pts[(i + 1) % n]
        r = min(ROUND * UY, math.dist(a, p) / 2, math.dist(p, b) / 2)
        s = [p[k] + (a[k] - p[k]) * r / math.dist(a, p) for k in (0, 1)]
        e = [p[k] + (b[k] - p[k]) * r / math.dist(b, p) for k in (0, 1)]
        out += [tuple((1 - t) ** 2 * s[k] + 2 * t * (1 - t) * p[k] + t * t * e[k] for k in (0, 1)) for t in (0, .25, .5, .75, 1)]
    out = [q for i, q in enumerate(out) if not i or math.dist(q, out[i - 1]) > 1e-6]
    return out[:-1] if closed and math.dist(out[0], out[-1]) < 1e-6 else out


def side(pts, closed, r):
    n, out = len(pts), []
    unit = lambda a, b: ((b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b))
    for i, p in enumerate(pts):
        before = unit(pts[i - 1], p) if closed or i else None
        after = unit(p, pts[(i + 1) % n]) if closed or i < n - 1 else None
        u, v = before or after, after or before
        k = max(1 + u[0] * v[0] + u[1] * v[1], .4)
        out.append((p[0] + (-u[1] - v[1]) * r / k, p[1] + (u[0] + v[0]) * r / k))
    return out


area = lambda c: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(c, c[1:] + c[:1]))


def outlines(text):
    r = WEIGHT / 2
    for stroke in text.split("/"):
        words = stroke.split(); closed = words[-1] == "z"; words = [w for w in words if w != "z"]
        sharp = [w[0] == "!" for w in words]
        pts = [(float(x) * UX, float(y) * UY) for x, y in (w.lstrip("!").split(",") for w in words)]
        if len(pts) == 1:
            (x, y), q = pts[0], r * 1.12
            yield [(x - q, y - q), (x - q, y + q), (x + q, y + q), (x + q, y - q)]; continue
        line = rounded(pts, sharp, closed); a, b = side(line, closed, r), side(line, closed, -r)
        if closed:
            big, small = (a, b) if abs(area(a)) > abs(area(b)) else (b, a)
            yield big if area(big) < 0 else big[::-1]
            yield small if area(small) > 0 else small[::-1]
        else:
            c = a + b[::-1]; yield c if area(c) < 0 else c[::-1]


def mono():
    order, cmap = [".notdef", "space"], {32: "space", 160: "space"}
    drawn = {k: TTGlyphPen(None).glyph() for k in order}; metrics = {k: (WIDTH, 0) for k in order}
    for ch, text in G.items():
        pen, xs = TTGlyphPen(None), []
        for c in outlines(text):
            c = [(round(x + (WIDTH - 4 * UX) / 2), round(y + WEIGHT / 2)) for x, y in c]; xs += [x for x, _ in c]
            pen.moveTo(c[0]); [pen.lineTo(p) for p in c[1:]]; pen.closePath()
        name = f"u{ord(ch):04X}"; order.append(name); cmap[ord(ch)] = name; drawn[name] = pen.glyph(); metrics[name] = (WIDTH, min(xs))
    fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(drawn); fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=900, descent=-260); fb.setupNameTable({"familyName": "Plumb Mono", "styleName": "Regular"})
    fb.setupOS2(sTypoAscender=900, sTypoDescender=-260, usWinAscent=900, usWinDescent=260, sCapHeight=7 * UY + WEIGHT, sxHeight=5 * UY + WEIGHT); fb.setupPost(isFixedPitch=1)
    fb.font.flavor = "woff"; fb.font.save(os.path.join(HERE, "plumb-mono.woff")); print("plumb-mono", len(G), "letters")


def sans(folder):
    text = "".join(map(chr, range(32, 127))) + "—–…“”‘’·×÷°é"
    for name, weight in (("Regular", 400), ("Semibold", 600), ("Bold", 700), ("Black", 900)):
        font = TTFont(os.path.join(folder, f"SourceSans3-{name}.otf"))
        o = subset.Options(); o.layout_features = ["kern", "smcp", "mark", "liga"]; o.name_IDs = [0, 13, 14]; o.hinting = False; o.desubroutinize = True
        s = subset.Subsetter(o); s.populate(text=text); s.subset(font)
        for look in font["GSUB"].table.LookupList.Lookup:  # figures keep their height among small capitals, as in the frames
            for t in look.SubTable:
                if hasattr(t, "mapping"): t.mapping = {k: v for k, v in t.mapping.items() if k not in FIGURES}
        for k, v in ((1, "Plumb Sans"), (2, name), (4, f"Plumb Sans {name}"), (6, f"PlumbSans-{name}")): font["name"].setName(v, k, 3, 1, 0x409)
        top = font["CFF "].cff.topDictIndex[0]; font["CFF "].cff.fontNames = [f"PlumbSans-{name}"]
        for k in ("FamilyName", "FullName", "Notice", "Copyright"):
            if hasattr(top, k): setattr(top, k, "Plumb Sans" if "Name" in k else "See OFL.txt")
        font.flavor = "woff"; out = os.path.join(HERE, f"plumb-{weight}.woff"); font.save(out); print(out, os.path.getsize(out))


mono()
if len(sys.argv) > 1: sans(sys.argv[1])
