"""Writes fonts.css: two open faces, embedded, so that the page asks nothing from the network. Not used by the page.

  python3 dispatch-sdn/fonts.py <folder>     needs fonttools and brotli

The folder holds Rajdhani-Medium.ttf, Rajdhani-SemiBold.ttf, Rajdhani-Bold.ttf (Indian Type Foundry) and Orbitron[wght].ttf
(Matt McInerney), all SIL Open Font License 1.1, from https://github.com/google/fonts/tree/main/ofl"""
import base64, io, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

TEXT = "".join(chr(c) for c in range(32, 127)) + "’“”–—…·×←→↑↓°%"
css = "/* Made by fonts.py. Rajdhani (Indian Type Foundry) and Orbitron (Matt McInerney), SIL Open Font License 1.1. */\n"
for name, file, weight in [("Board", "Rajdhani-Medium.ttf", 500), ("Board", "Rajdhani-SemiBold.ttf", 600), ("Board", "Rajdhani-Bold.ttf", 700), ("Heading", "Orbitron[wght].ttf", 600)]:
    font = TTFont(os.path.join(sys.argv[1], file))
    if "fvar" in font: font = instancer.instantiateVariableFont(font, {"wght": weight})
    s = subset.Subsetter(subset.Options(layout_features=["kern"], hinting=False))
    s.populate(text=TEXT)
    s.subset(font)
    out = io.BytesIO()
    font.flavor = "woff2"
    font.save(out)
    css += f'@font-face {{ font-family: "{name}"; font-weight: {weight}; font-display: block; src: url(data:font/woff2;base64,{base64.b64encode(out.getvalue()).decode()}) format("woff2"); }}\n'
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts.css"), "w").write(css)
