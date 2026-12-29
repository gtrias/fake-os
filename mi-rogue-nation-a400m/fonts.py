"""Writes fonts.css: a subset of one open face, embedded, so that the page asks nothing from the network. Not used by the page.

  python3 mi-rogue-nation-a400m/fonts.py <dir>     needs fonttools and brotli

<dir> holds D-DIN.ttf and D-DIN-Bold.ttf, from https://github.com/amcchord/datto-d-din (Datto Inc., SIL Open Font License 1.1, see OFL.txt).
A changed font may not keep its reserved name, so here it is called Hand."""
import base64, io, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont

TEXT = "".join(chr(c) for c in range(32, 127)) + "’“”–−·×°←→…"
css = "/* Made by fonts.py: a subset of a DIN face by Datto Inc., SIL Open Font License 1.1, OFL.txt. */\n"
for weight, name in ((400, "D-DIN.ttf"), (700, "D-DIN-Bold.ttf")):
    font = TTFont(os.path.join(sys.argv[1], name))
    s = subset.Subsetter(subset.Options(layout_features=["kern"], hinting=False, name_IDs=[0, 13, 14]))
    s.populate(text=TEXT)
    s.subset(font)
    out = io.BytesIO()
    font.flavor = "woff2"
    font.save(out)
    css += f'@font-face {{ font-family: "Hand"; font-weight: {weight}; font-display: block; src: url(data:font/woff2;base64,{base64.b64encode(out.getvalue()).decode()}) format("woff2"); }}\n'
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts.css"), "w").write(css)
