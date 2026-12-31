"""Writes fonts.css: two weights of one open face, embedded, so that the page asks nothing from the network. Not used by the page.

  python3 watchmen-owlship/fonts.py <Saira[wdth,wght].ttf>     needs fonttools and brotli

The face is Saira (Omnibus-Type), SIL Open Font License 1.1, from https://github.com/google/fonts/tree/main/ofl/saira"""
import base64, io, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

TEXT = "".join(chr(c) for c in range(32, 127)) + "’“”–…·×←→↑↓°"
css = "/* Made by fonts.py. Saira (Omnibus-Type), SIL Open Font License 1.1. */\n"
for name, width, weight in [("Deck", 100, 400), ("Deck", 100, 540), ("Deck", 100, 640)]:
    font = instancer.instantiateVariableFont(TTFont(sys.argv[1]), {"wdth": width, "wght": weight})
    s = subset.Subsetter(subset.Options(layout_features=["kern"], hinting=False))
    s.populate(text=TEXT)
    s.subset(font)
    out = io.BytesIO()
    font.flavor = "woff2"
    font.save(out)
    data = base64.b64encode(out.getvalue()).decode()
    css += f'@font-face {{ font-family: "{name}"; font-weight: {round(weight, -2)}; font-display: block; src: url(data:font/woff2;base64,{data}) format("woff2"); }}\n'
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts.css"), "w").write(css)
