"""Draws "Detour", the lettering of the desktop, from strokes and writes fonts.css. Not used by the page.

  python3 uplink-os/lettering.py          needs fonttools

Wide, square letters with rounded corners and one stroke width, as the text in the frames. No letter was copied."""
import base64, io, math, os
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

# Middle of each stroke: baseline y 0, small letters up to 5, capitals up to 7. "z" closes, a lone point is a dot,
# "!" before a point keeps that corner sharp.
G = {
    "A": "0,0 0,7 5.8,7 5.8,0 / 0,2.8 5.8,2.8", "B": "!0,0 !0,7 5.2,7 5.2,3.6 !0,3.6 / 5,3.6 5.8,3.6 5.8,0 !0,0", "C": "5.6,7 0,7 0,0 5.6,0", "D": "!0,0 !0,7 5.8,7 5.8,0 z",
    "E": "5.4,7 0,7 0,0 5.4,0 / 0,3.6 4.8,3.6", "F": "5.4,7 0,7 0,0 / 0,3.4 4.8,3.4", "G": "5.6,7 0,7 0,0 5.8,0 5.8,3.4 3.2,3.4", "H": "0,0 0,7 / 5.8,0 5.8,7 / 0,3.6 5.8,3.6",
    "I": "0,0 0,7", "J": "4.6,7 4.6,0 0,0", "K": "0,0 0,7 / 5.4,7 1.4,3.6 0,3.6 / 1.4,3.6 5.6,0", "L": "0,7 0,0 5,0", "M": "0,0 !0,7 !3.7,2.6 !7.4,7 7.4,0", "N": "0,0 !0,7 !5.8,0 5.8,7",
    "O": "0,0 0,7 6,7 6,0 z", "P": "0,0 !0,7 5.8,7 5.8,2.8 0,2.8", "Q": "0,0 0,7 6,7 6,0 z / 3.6,1.8 6.4,-1", "R": "0,0 !0,7 5.6,7 5.6,3 0,3 / 3.2,3 5.8,0", "S": "5.4,7 0,7 0,3.6 5.6,3.6 5.6,0 .1,0",
    "T": "0,7 6,7 / 3,7 3,0", "U": "0,7 0,0 5.8,0 5.8,7", "V": "0,7 !2.9,0 5.8,7", "W": "0,7 0,0 7.6,0 7.6,7 / 3.8,0 3.8,5.6", "X": "0,0 5.6,7 / 0,7 5.6,0", "Y": "0,7 0,3.2 5.6,3.2 5.6,7 / 2.8,3.2 2.8,0", "Z": "0,7 !5.4,7 !0,0 5.6,0",
    "a": ".4,5 5,5 5,0 0,0 0,2.8 5,2.8", "b": "0,7.4 !0,0 5,0 5,5 0,5", "c": "4.7,5 0,5 0,0 4.7,0", "d": "5,7.4 !5,0 0,0 0,5 5,5", "e": "4.8,0 0,0 0,5 5,5 5,2.4 0,2.4",
    "f": "3.4,7.4 .9,7.4 .9,0 / 0,4.8 3.2,4.8", "g": "5,.2 0,.2 0,5 !5,5 5,-2 .4,-2", "h": "0,7.4 0,0 / 0,5 5,5 5,0", "i": "0,5 0,0 / 0,7.2", "j": "1.4,5 1.4,-2 0,-2 / 1.4,7.2", "k": "0,7.4 0,0 / 4.4,5 1.2,2.6 0,2.6 / 1.2,2.6 4.7,0",
    "l": "0,7.4 0,0", "m": "0,0 !0,5 7.6,5 7.6,0 / 3.8,5 3.8,0", "n": "0,0 !0,5 5,5 5,0", "o": "0,0 0,5 5.2,5 5.2,0 z", "p": "0,-2.2 !0,5 5,5 5,0 0,0", "q": "5,-2.2 !5,5 0,5 0,0 5,0", "r": "0,0 0,5 3.4,5",
    "s": "4.6,5 0,5 0,2.6 4.8,2.6 4.8,0 .1,0", "t": ".8,6.8 .8,0 3.6,0 / 0,4.8 3.4,4.8", "u": "0,5 0,0 !5,0 5,5", "v": "0,5 !2.5,0 5,5", "w": "0,5 0,0 7.4,0 7.4,5 / 3.7,0 3.7,4", "x": "0,0 4.8,5 / 0,5 4.8,0", "y": "0,5 0,.2 5,.2 / 5,5 5,-2 .4,-2", "z": "0,5 !4.6,5 !0,0 4.8,0",
    "0": "0,0 0,7 5.4,7 5.4,0 z", "1": "0,7 2,7 2,0", "2": "0,7 5.2,7 5.2,3.6 0,3.6 !0,0 5.3,0", "3": "0,7 5.2,7 5.2,0 0,0 / 1,3.6 5.2,3.6", "4": "0,7 0,2.6 5.4,2.6 / 4.2,5 4.2,0",
    "5": "5.1,7 !0,7 !0,3.8 5.3,3.8 5.3,0 0,0", "6": "4.8,7 0,7 0,0 5.3,0 5.3,3.8 0,3.8", "7": "0,7 5,7 5,4.8 2,0", "8": "0,0 0,7 5.4,7 5.4,0 z / 0,3.6 5.4,3.6", "9": ".5,0 5.3,0 5.3,7 0,7 0,3.2 5.3,3.2",
    ".": "0,.1", ",": ".5,.3 0,-1.5", ":": "0,.6 / 0,4.4", ";": ".5,4.4 / .5,.4 0,-1.4", "'": "0,7.4 0,5.6", "’": ".4,7.4 0,5.6", "“": "0,5.6 .4,7.4 / 2,5.6 2.4,7.4", "”": ".4,7.4 0,5.6 / 2.4,7.4 2,5.6", '"': "0,7.4 0,5.6 / 2,7.4 2,5.6",
    "-": "0,2.8 2.8,2.8", "–": "0,2.8 4.4,2.8", "—": "0,2.8 6,2.8", "_": "0,-1 5,-1", "/": "0,-.8 3.4,7.6", "+": "0,3 4,3 / 2,1 2,5", "=": "0,2 4,2 / 0,4 4,4", "*": "2,2.6 2,6.6 / .3,3.6 3.7,5.6 / .3,5.6 3.7,3.6",
    "%": "0,4.4 0,7 2.2,7 2.2,4.4 z / 4.2,0 4.2,2.6 6.4,2.6 6.4,0 z / .8,0 5.6,7", "$": "5,6.2 0,6.2 0,3.5 5.2,3.5 5.2,.8 .1,.8 / 2.6,7.8 2.6,-.8", "!": "0,7.2 0,2.2 / 0,.1", "?": "0,7 5,7 5,3.6 2.4,3.6 2.4,2 / 2.4,.1",
    "(": "1.6,7.8 0,7.8 0,-.8 1.6,-.8", ")": "0,7.8 1.6,7.8 1.6,-.8 0,-.8", "[": "1.6,7.8 !0,7.8 !0,-.8 1.6,-.8", "]": "0,7.8 !1.6,7.8 !1.6,-.8 0,-.8", "<": "3.6,5.4 !0,3 3.6,.6", ">": "0,5.4 !3.6,3 0,.6", "·": "0,3", "&": "6,0 .8,5 .8,7 4,7 4,4.6 0,2.6 0,0 4,0 5.8,3", "×": "0,1 4,5 / 0,5 4,1", "@": "5,1.6 2.4,1.6 2.4,4.6 5,4.6 5,.8 7.2,.8 7.2,7 0,7 0,-.8 6.4,-.8",
}
UNIT, WIDEN, WEIGHT, SIDE, ROUND = 92, 1.13, 98, 84, 1.05


def rounded(pts, sharp, closed):
    """The middle line with an arc at every corner that is not sharp."""
    n, out = len(pts), []
    for i, p in enumerate(pts):
        if not closed and i in (0, n - 1) or sharp[i]:
            out.append(p); continue
        a, b = pts[i - 1], pts[(i + 1) % n]
        r = min(ROUND, math.dist(a, p) / 2, math.dist(p, b) / 2)
        s = [p[k] + (a[k] - p[k]) * r / math.dist(a, p) for k in (0, 1)]
        e = [p[k] + (b[k] - p[k]) * r / math.dist(b, p) for k in (0, 1)]
        out += [tuple((1 - t) ** 2 * s[k] + 2 * t * (1 - t) * p[k] + t * t * e[k] for k in (0, 1)) for t in (0, .25, .5, .75, 1)]
    return [q for i, q in enumerate(out) if not i or math.dist(q, out[i - 1]) > 1e-6]


def side(pts, closed, r):
    """The line moved r to its left, with mitred corners."""
    n, out = len(pts), []
    unit = lambda a, b: ((b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b))
    for i, p in enumerate(pts):
        before = unit(pts[i - 1], p) if closed or i else None
        after = unit(p, pts[(i + 1) % n]) if closed or i < n - 1 else None
        u, v = before or after, after or before
        x, y = -u[1] - v[1], u[0] + v[0]
        k = max(1 + u[0] * v[0] + u[1] * v[1], .35)
        out.append((p[0] + x * r / k, p[1] + y * r / k))
    return out


def area(c):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(c, c[1:] + c[:1]))


def outlines(text):
    r = WEIGHT / UNIT / 2
    for stroke in text.split("/"):
        words = stroke.split()
        closed = words[-1] == "z"
        words = [w for w in words if w != "z"]
        sharp = [w[0] == "!" for w in words]
        pts = [tuple(float(v) for v in w.lstrip("!").split(",")) for w in words]
        if len(pts) == 1:
            (x, y), q = pts[0], r * 1.1
            yield [(x - q, y - q), (x - q, y + q), (x + q, y + q), (x + q, y - q)]; continue
        if not closed:  # square ends
            for i, j in ((0, 1), (-1, -2)):
                if pts[i][0] == pts[j][0] or pts[i][1] == pts[j][1]:
                    continue
                d = math.dist(pts[i], pts[j]); pts[i] = tuple(pts[i][k] + (pts[i][k] - pts[j][k]) * r * .5 / d for k in (0, 1))
        line = rounded(pts, sharp, closed)
        a, b = side(line, closed, r), side(line, closed, -r)
        if closed:
            big, small = (a, b) if abs(area(a)) > abs(area(b)) else (b, a)
            yield big if area(big) < 0 else big[::-1]
            yield small if area(small) > 0 else small[::-1]
        else:
            c = a + b[::-1]
            yield c if area(c) < 0 else c[::-1]


def wider(text):
    """The letters of the frames are wider than high; the strokes keep their width."""
    return " / ".join(" ".join(w if w == "z" else ("!" if w[0] == "!" else "") + f"{float(w.lstrip('!').split(',')[0]) * WIDEN},{w.split(',')[1]}" for w in s.split()) for s in text.split("/"))


def face():
    order, cmap = [".notdef", "space"], {32: "space"}
    drawn = {k: TTGlyphPen(None).glyph() for k in order}
    metrics = {".notdef": (500, 0), "space": (330, 0)}
    for ch, text in G.items():
        pen, all_x = TTGlyphPen(None), []
        shapes = [[(x * UNIT, y * UNIT + WEIGHT / 2) for x, y in c] for c in outlines(wider(text))]
        left = min(x for c in shapes for x, _ in c)
        for c in shapes:
            c = [(round(x - left + SIDE * .75), round(y)) for x, y in c]
            all_x += [x for x, _ in c]
            pen.moveTo(c[0])
            for p in c[1:]:
                pen.lineTo(p)
            pen.closePath()
        name = f"u{ord(ch):04X}"
        order.append(name); cmap[ord(ch)] = name; drawn[name] = pen.glyph()
        metrics[name] = (max(all_x) + round(SIDE * .75), min(all_x))
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(drawn)
    fb.setupHorizontalMetrics(metrics); fb.setupHorizontalHeader(ascent=960, descent=-200)
    fb.setupNameTable({"familyName": "Detour", "styleName": "Regular"})
    fb.setupOS2(sTypoAscender=960, sTypoDescender=-200, usWinAscent=960, usWinDescent=260, sCapHeight=738, sxHeight=554)
    fb.setupPost()
    out = io.BytesIO(); fb.font.flavor = "woff"; fb.font.save(out)
    return out.getvalue()


data = face()
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts.css"), "w") as f:
    f.write('/* "Detour", drawn for this tribute by lettering.py. */\n')
    f.write(f'@font-face {{ font-family: "Detour"; src: url(data:font/woff;base64,{base64.b64encode(data).decode()}) format("woff"); }}\n')
print(len(G), "letters,", len(data), "bytes")
