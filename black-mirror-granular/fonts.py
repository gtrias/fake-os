"""Writes fonts.css: three open faces, embedded, so that the page asks nothing from the network. Not used by the page.

  python3 black-mirror-granular/fonts.py <folder>     needs fonttools and brotli

The folder holds ShareTechMono-Regular.ttf (Carrois Apostrophe), VT323-Regular.ttf (Peter Hull), Montserrat[wght].ttf and
Montserrat-Italic[wght].ttf (Julieta Ulanovsky and others), all SIL Open Font License 1.1, from
https://github.com/google/fonts/tree/main/ofl"""
import base64, io, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ASCII = "".join(chr(c) for c in range(32, 127))
MORE = "’“”–—…·×←→↑↓°"
CAPS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 /:.#"
css = "/* Made by fonts.py. Share Tech Mono, VT323 and Montserrat, SIL Open Font License 1.1. */\n"
for name, file, weight, style, text in [
    ("Desk", "ShareTechMono-Regular.ttf", 400, "normal", ASCII + MORE),
    ("Tube", "VT323-Regular.ttf", 400, "normal", ASCII + MORE),
    ("Menu", "Montserrat[wght].ttf", 500, "normal", CAPS),
    ("Menu", "Montserrat-Italic[wght].ttf", 900, "italic", CAPS),
]:
    font = TTFont(os.path.join(sys.argv[1], file))
    if "fvar" in font:
        font = instancer.instantiateVariableFont(font, {"wght": weight})
    s = subset.Subsetter(subset.Options(layout_features=["kern"], hinting=False))
    s.populate(text=text)
    s.subset(font)
    out = io.BytesIO()
    font.flavor = "woff2"
    font.save(out)
    data = base64.b64encode(out.getvalue()).decode()
    css += f'@font-face {{ font-family: "{name}"; font-weight: {weight}; font-style: {style}; font-display: block; src: url(data:font/woff2;base64,{data}) format("woff2"); }}\n'
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts.css"), "w").write(css)
