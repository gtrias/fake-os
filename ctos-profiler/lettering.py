"""Draws "Lamplighter Mono", the lettering of the labels, from strokes and writes fonts.css. Not used by the page.

  python3 ctos-profiler/lettering.py          needs fonttools

One width, square letters with small cut corners, as the labels in the frames. No letter was copied."""
import base64, io, math, os
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

# Strokes on a grid: x 0–4, baseline y 0, small letters up to 5, capitals up to 7. "z" closes, a lone point is a dot.
G = {
    "A": "0,0 0,5.5 1.5,7 2.5,7 4,5.5 4,0 / 0,3 4,3", "B": "0,0 0,7 3.4,7 4,6.4 4,4.2 3.4,3.7 0,3.7 / 3.4,3.7 4,3.1 4,.6 3.4,0 0,0",
    "C": "4,5.8 4,7 0,7 0,0 4,0 4,1.2", "D": "0,0 0,7 2.8,7 4,5.8 4,1.2 2.8,0 z", "E": "4,7 0,7 0,0 4,0 / 0,3.7 3.2,3.7", "F": "4,7 0,7 0,0 / 0,3.5 3.2,3.5",
    "G": "4,5.8 4,7 0,7 0,0 4,0 4,3.3 2.2,3.3", "H": "0,0 0,7 / 4,0 4,7 / 0,3.6 4,3.6", "I": ".6,7 3.4,7 / 2,7 2,0 / .6,0 3.4,0", "J": "1.4,7 4,7 4,0 0,0 0,1.6",
    "K": "0,0 0,7 / 4,7 .2,3.5 4,0", "L": "0,7 0,0 4,0", "M": "0,0 0,7 2,3.6 4,7 4,0", "N": "0,0 0,7 4,0 4,7", "O": "0,0 0,7 4,7 4,0 z", "P": "0,0 0,7 4,7 4,3.2 0,3.2",
    "Q": "0,0 0,7 4,7 4,0 z / 2.4,1.6 4.4,-.8", "R": "0,0 0,7 4,7 4,3.4 0,3.4 / 2,3.4 4,0", "S": "4,5.9 4,7 0,7 0,3.7 4,3.7 4,0 0,0 0,1.1", "T": "0,7 4,7 / 2,7 2,0",
    "U": "0,7 0,0 4,0 4,7", "V": "0,7 2,0 4,7", "W": "0,7 .8,0 2,4 3.2,0 4,7", "X": "0,0 4,7 / 0,7 4,0", "Y": "0,7 2,3.4 4,7 / 2,3.4 2,0", "Z": "0,7 4,7 0,0 4,0",
    "a": ".3,5 4,5 4,0 0,0 0,2.8 4,2.8", "b": "0,7.3 0,0 4,0 4,5 0,5", "c": "4,5 0,5 0,0 4,0", "d": "4,7.3 4,0 0,0 0,5 4,5", "e": "4,0 0,0 0,5 4,5 4,2.5 0,2.5",
    "f": "4,7.3 1.6,7.3 1.6,0 / 0,4.8 3.8,4.8", "g": "4,0 0,0 0,5 4,5 4,-2 .2,-2", "h": "0,7.3 0,0 / 0,5 4,5 4,0", "i": ".6,5 2,5 2,0 / .3,0 3.7,0 / 2,7",
    "j": "1,5 3,5 3,-2 .3,-2 / 3,7", "k": "0,7.3 0,0 / 3.8,5 .2,2.4 4,0", "l": ".5,7.3 2,7.3 2,0 / .3,0 3.7,0", "m": "0,0 0,5 4,5 4,0 / 2,5 2,0", "n": "0,0 0,5 4,5 4,0",
    "o": "0,0 0,5 4,5 4,0 z", "p": "0,-2 0,5 4,5 4,0 0,0", "q": "4,-2 4,5 0,5 0,0 4,0", "r": "0,5 1.2,5 1.2,0 / 1.2,4 2.2,5 4,5 / 0,0 2.8,0", "s": "4,5 0,5 0,2.5 4,2.5 4,0 0,0",
    "t": "1.4,7 1.4,0 4,0 / 0,5 3.8,5", "u": "0,5 0,0 4,0 4,5", "v": "0,5 2,0 4,5", "w": "0,5 .8,0 2,3.4 3.2,0 4,5", "x": "0,0 4,5 / 0,5 4,0", "y": "0,5 0,0 4,0 / 4,5 4,-2 .2,-2", "z": "0,5 4,5 0,0 4,0",
    "0": "0,0 0,7 4,7 4,0 z / 2,3 2,4", "1": ".4,5.8 2,7 2,0 / .3,0 3.7,0", "2": "0,5.9 0,7 4,7 4,3.8 0,3.8 0,0 4,0", "3": "0,7 4,7 4,0 0,0 / .8,3.7 4,3.7", "4": "0,7 0,2.4 4,2.4 / 3.2,5 3.2,0",
    "5": "4,7 0,7 0,3.9 4,3.9 4,0 0,0", "6": "4,7 0,7 0,0 4,0 4,3.9 0,3.9", "7": "0,7 4,7 4,5.6 1.6,0", "8": "0,0 0,7 4,7 4,0 z / 0,3.7 4,3.7", "9": "0,0 4,0 4,7 0,7 0,3.3 4,3.3",
    ".": "2,.1", ",": "2.3,.6 1.4,-1.4", ":": "2,1 / 2,4.2", "'": "2,7 2,5", "’": "2,7 2,5", "-": ".6,3 3.4,3", "–": "0,3 4,3", "_": "0,-.6 4,-.6", "/": "0,-1 4,8", "+": "0,3 4,3 / 2,1 2,5",
    "*": "2,2 2,6 / .3,3 3.7,5 / .3,5 3.7,3", "%": "0,7 1.3,7 1.3,5 0,5 z / 2.7,2 4,2 4,0 2.7,0 z / .2,0 3.8,7", "$": "4,6 0,6 0,3.5 4,3.5 4,1 0,1 / 2,7.4 2,-.4", "!": "2,7 2,2 / 2,.1",
    "?": "0,5.9 0,7 4,7 4,3.8 2,3.8 2,2 / 2,.1", "(": "3,8 1.4,6.6 1.4,.4 3,-1", ")": "1,8 2.6,6.6 2.6,.4 1,-1", "&": "4,0 .6,5.4 .6,7 3,7 3,5.4 0,2.4 0,0 2.6,0 4,2.4", "·": "2,3.1",
}
UNIT, WEIGHT, WIDE = 95, 78, 600


def bar(a, b):
    """One straight stroke with square ends, always turned the same way, so that strokes may cross."""
    n = math.dist(a, b) or 1
    ux, uy = ((b[0] - a[0]) / n, (b[1] - a[1]) / n) if a != b else (1, 0)
    r = WEIGHT / 2
    k = r if ux == 0 or uy == 0 else r * .55
    a, b = (a[0] - ux * k, a[1] - uy * k), (b[0] + ux * k, b[1] + uy * k)
    return [(a[0] - uy * r, a[1] + ux * r), (b[0] - uy * r, b[1] + ux * r), (b[0] + uy * r, b[1] - ux * r), (a[0] + uy * r, a[1] - ux * r)]


def face():
    order, cmap = [".notdef", "space"], {32: "space"}
    drawn = {k: TTGlyphPen(None).glyph() for k in order}
    metrics = {k: (WIDE, 0) for k in order}
    for ch, text in G.items():
        pen, left = TTGlyphPen(None), WIDE
        for stroke in text.split("/"):
            words = stroke.split()
            pts = [(float(x) * UNIT + (WIDE - 4 * UNIT) / 2, float(y) * UNIT + WEIGHT / 2) for x, y in (w.split(",") for w in words if w != "z")]
            if words[-1] == "z":
                pts.append(pts[0])
            if len(pts) == 1:
                pts.append(pts[0])
            for a, b in zip(pts, pts[1:]):
                box = [(round(x), round(y)) for x, y in bar(a, b)]
                left = min(left, *(x for x, _ in box))
                pen.moveTo(box[0])
                for p in box[1:]:
                    pen.lineTo(p)
                pen.closePath()
        name = f"u{ord(ch):04X}"
        order.append(name); cmap[ord(ch)] = name; drawn[name] = pen.glyph(); metrics[name] = (WIDE, left)
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(drawn)
    fb.setupHorizontalMetrics(metrics); fb.setupHorizontalHeader(ascent=880, descent=-240)
    fb.setupNameTable({"familyName": "Lamplighter Mono", "styleName": "Regular"})
    fb.setupOS2(sTypoAscender=880, sTypoDescender=-240, usWinAscent=880, usWinDescent=240, sCapHeight=743, sxHeight=553)
    fb.setupPost()
    out = io.BytesIO(); fb.font.flavor = "woff"; fb.font.save(out)
    return out.getvalue()


data = face()
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts.css"), "w") as f:
    f.write('/* "Lamplighter Mono", drawn for this tribute by lettering.py. */\n')
    f.write(f'@font-face {{ font-family: "Lamplighter Mono"; src: url(data:font/woff;base64,{base64.b64encode(data).decode()}) format("woff"); }}\n')
print(len(G), "letters,", len(data), "bytes")
