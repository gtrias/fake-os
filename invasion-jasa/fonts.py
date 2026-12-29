"""Writes fonts.css: a subset of one open face, embedded, so that the page asks nothing from the network. Not used by the page.

  python3 invasion-jasa/fonts.py <dir>     needs fonttools and brotli

<dir> holds Jost[wght].ttf as Jost.ttf, from https://github.com/google/fonts/tree/main/ofl/jost (SIL Open Font License 1.1, see OFL.txt)."""
import base64, io, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

TEXT = "".join(chr(c) for c in range(32, 127)) + "’“”–−·×°←→↑↓é"
css = "/* Made by fonts.py: a subset of Jost (The Jost Project Authors), SIL Open Font License 1.1, OFL.txt. */\n"
for weight in (400, 500, 700):
    font = instancer.instantiateVariableFont(TTFont(os.path.join(sys.argv[1], "Jost.ttf")), {"wght": weight})
    s = subset.Subsetter(subset.Options(layout_features=["kern", "tnum"], hinting=False, name_IDs=[1, 2, 13, 14]))
    s.populate(text=TEXT)
    s.subset(font)
    out = io.BytesIO()
    font.flavor = "woff2"
    font.save(out)
    data = base64.b64encode(out.getvalue()).decode()
    css += f'@font-face {{ font-family: "Plume Sans"; font-weight: {weight}; font-display: block; src: url(data:font/woff2;base64,{data}) format("woff2"); }}\n'
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts.css"), "w").write(css)
