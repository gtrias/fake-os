#!/usr/bin/env python3
"""Draws the lettering of CORDILL and writes cordill.ttf (needs fontTools).
Only for changing a letter: the page loads the finished file.

One cell is one stroke wide and half a stroke high. Ten rows stand on the baseline,
two more lie over it and four hang under it. The proportions (four strokes of
x-height, five of capitals, one between letters) were measured on the frames; the
shapes are our own: a lower-case f with its bar, straight tails, an open 2 and 3."""
import pathlib
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

UNIT = 100
# letter: (first row, counted from the top of the capitals, rows). A digit n repeats a row n times.
G = {
 "a": (2, "2#### 1...# 2#### 1#..# 2####"), "b": (0, "2#... 2#### 4#..# 2####"), "c": (2, "2#### 4#... 2####"),
 "d": (0, "2...# 2#### 4#..# 2####"), "e": (2, "2#### 1#..# 2#### 1#... 2####"), "f": (0, "2.## 1.#. 1.#. 2### 4.#."),
 "g": (2, "2#### 4#..# 2#### 1...# 2.###"), "h": (0, "2#... 2#### 6#..#"), "i": (0, "2# 1. 7#"),
 "j": (0, "2.# 1.. 8.# 2##"), "k": (0, "2#... 2#..# 1#.## 2###. 1#.## 2#..#"), "l": (0, "8#. 2##"),
 "m": (2, "2##### 6#.#.#"), "n": (2, "2#### 6#..#"), "o": (2, "2#### 4#..# 2####"), "p": (2, "2#### 4#..# 2#### 4#..."),
 "q": (2, "2#### 4#..# 2#### 4...#"), "r": (2, "2### 6#.."), "s": (2, "2#### 1#... 2#### 1...# 2####"),
 "t": (0, "2#.. 2### 4#.. 2###"), "u": (2, "6#..# 2####"), "v": (2, "5#..# 1##.# 2.##."), "w": (2, "6#.#.# 2#####"),
 "x": (2, "3#..# 2.##. 3#..#"), "y": (2, "6#..# 2#### 2...# 2.###"), "z": (2, "2#### 1..## 2.##. 1##.. 2####"),
 "A": (0, "2.##. 2#..# 2#### 4#..#"), "B": (0, "2###. 2#.#. 2#### 2#..# 2####"), "C": (0, "2#### 6#... 2####"),
 "D": (0, "2###. 1#.## 4#..# 1#.## 2###."), "E": (0, "2#### 2#... 2###. 2#... 2####"), "F": (0, "2#### 2#... 2###. 4#..."),
 "G": (0, "2#### 2#... 2#.## 2#..# 2####"), "H": (0, "4#..# 2#### 4#..#"), "I": (0, "2### 6.#. 2###"),
 "J": (0, "7...# 1#..# 2####"), "K": (0, "3#..# 1#.## 2###. 1#.## 3#..#"), "L": (0, "8#... 2####"),
 "M": (0, "2#...# 2##.## 2#.#.# 4#...#"), "N": (0, "2#..# 2##.# 2#.## 4#..#"), "O": (0, "2#### 6#..# 2####"),
 "P": (0, "2#### 2#..# 2#### 4#..."), "Q": (0, "2#### 5#..# 2#### 2..##"), "R": (0, "2#### 2#..# 2###. 1#.## 3#..#"),
 "S": (0, "2#### 2#... 2#### 2...# 2####"), "T": (0, "2##### 8..#.."), "U": (0, "8#..# 2####"), "V": (0, "6#..# 2##.# 2.##."),
 "W": (0, "4#...# 2#.#.# 2##.## 2#...#"), "X": (0, "4#..# 2.##. 4#..#"), "Y": (0, "3#..# 2#### 5.##."), "Z": (0, "2#### 2..## 2.##. 2##.. 2####"),
 "0": (0, "2### 6#.# 2###"), "1": (0, "2##. 6.#. 2###"), "2": (0, "2### 2..# 2### 2#.. 2###"),
 "3": (0, "2### 2..# 2.## 2..# 2###"), "4": (0, "4#.# 2### 4..#"), "5": (0, "2### 2#.. 2### 2..# 2###"),
 "6": (0, "2### 2#.. 2### 2#.# 2###"), "7": (0, "2### 3..# 5.#."), "8": (0, "2### 2#.# 2### 2#.# 2###"),
 "9": (0, "2### 2#.# 2### 2..# 2###"),
 ".": (8, "2#"), ",": (8, "4#"), ":": (3, "2# 3. 2#"), ";": (3, "2# 3. 4#"), "!": (0, "7# 1. 2#"),
 "?": (0, "2#### 2...# 2..## 1..#. 1.... 2..#."), "'": (0, "3#"), '"': (0, "3#.#"), "-": (5, "2###"), "–": (5, "2####"),
 "_": (10, "2####"), "/": (0, "2...# 2..## 2.##. 2##.. 2#..."), "(": (0, "2.# 8#. 2.#"), ")": (0, "2#. 8.# 2#."),
 "=": (3, "2### 2... 2###"), "+": (3, "2.#. 2### 2.#."), "*": (0, "2#.# 1.#. 2#.#"), "·": (5, "2#"), "&": (0, "2.##. 2.#.. 2##.# 2#.## 2####"),
 "’": (0, "3#"), "→": (3, "2..#. 2#### 2..#."), "@": (0, "2##### 2#...# 2#.### 2#.### 1#.... 2#####"), "é": (-3, "1...# 1..#. 1.... 2.... 2#### 1#..# 2#### 1#... 2####"), "%": (0, "2#..# 2..## 2.##. 2##.. 2#..#"),
}

def rows(text):
    out = []
    for part in text.split():
        n = int(part[0]) if part[0].isdigit() else 1
        out += [part.lstrip("0123456789")] * n
    return out

def glyph(top, lines):
    pen = TTGlyphPen(None)
    for r, line in enumerate(lines):
        c = 0
        while c < len(line):
            if line[c] != "#": c += 1; continue
            end = c
            while end < len(line) and line[end] == "#": end += 1
            # runs of equal rows become one rectangle
            same = lambda i: 0 <= i < len(lines) and lines[i][c:end] == "#" * (end - c) and (c == 0 or lines[i][c-1] != "#") and (end == len(line) or lines[i][end] != "#")
            if not same(r - 1):
                last = r
                while same(last + 1): last += 1
                x0, x1, y1, y0 = c * UNIT, end * UNIT, (10 - top - r) * UNIT // 2, (10 - top - last - 1) * UNIT // 2
                pen.moveTo((x0, y0)); pen.lineTo((x0, y1)); pen.lineTo((x1, y1)); pen.lineTo((x1, y0)); pen.closePath()
            c = end
    # and every column again as upright strokes, so that no seam shows between two rectangles
    for c in range(len(lines[0])):
        r = 0
        while r < len(lines):
            last = r
            while last < len(lines) and lines[last][c] == "#": last += 1
            if last > r + 1:
                x0, x1, y1, y0 = c * UNIT, (c + 1) * UNIT, (10 - top - r) * UNIT // 2, (10 - top - last) * UNIT // 2
                pen.moveTo((x0, y0)); pen.lineTo((x0, y1)); pen.lineTo((x1, y1)); pen.lineTo((x1, y0)); pen.closePath()
            r = max(last, r + 1)
    return pen.glyph()

names, cmap, glyphs, widths = [".notdef", "space"], {32: "space", 160: "space"}, {".notdef": TTGlyphPen(None).glyph(), "space": TTGlyphPen(None).glyph()}, {".notdef": (400, 0), "space": (300, 0)}
for ch, (top, text) in G.items():
    name, lines = f"u{ord(ch):04X}", rows(text)
    assert len({len(l) for l in lines}) == 1, ch
    names.append(name); cmap[ord(ch)] = name
    glyphs[name] = glyph(top, lines); widths[name] = ((len(lines[0]) + 1) * UNIT, 0)
fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(names); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics({n: (w, getattr(glyphs[n], "xMin", 0) or 0) for n, (w, _) in widths.items()})
fb.setupHorizontalHeader(ascent=700, descent=-250)
fb.setupNameTable({"familyName": "Cordill", "styleName": "Regular"})
fb.setupOS2(sTypoAscender=700, sTypoDescender=-250, sTypoLineGap=0, usWinAscent=700, usWinDescent=250, sxHeight=400, sCapHeight=500)
fb.setupPost()
fb.save(pathlib.Path(__file__).with_name("cordill.ttf"))
