"""Writes fonts.css: subsets of two open faces, embedded, so that the page asks nothing from the network. Not used by the page.

  python3 the-batman/fonts.py <dir>     needs fonttools and brotli

<dir> holds the faces, from https://github.com/google/fonts (both SIL Open Font License 1.1):
  BaiJamjuree-Regular.ttf, -Medium.ttf, -SemiBold.ttf    the desktop and the mail: squared round letters, cut brackets
  NotoSansMono[wdth,wght].ttf                            the page of clips"""
import base64, io, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

TEXT = "".join(chr(c) for c in range(32, 127)) + "’“”–…›·×▸▾"


def embedded(font, family, weight):
    options = subset.Options(flavor="woff2", layout_features=["kern"], hinting=False)
    s = subset.Subsetter(options)
    s.populate(text=TEXT)
    s.subset(font)
    out = io.BytesIO()
    font.flavor = "woff2"
    font.save(out)
    data = base64.b64encode(out.getvalue()).decode()
    return f'@font-face {{ font-family: "{family}"; font-weight: {weight}; font-display: block; src: url(data:font/woff2;base64,{data}) format("woff2"); }}\n'


folder = sys.argv[1]
css = "/* Made by fonts.py. Bai Jamjuree (Cadson Demak) and Noto Sans Mono (Google), SIL Open Font License 1.1. */\n"
for name, weight in [("Regular", 400), ("Medium", 500), ("SemiBold", 600)]:
    css += embedded(TTFont(os.path.join(folder, f"BaiJamjuree-{name}.ttf")), "Desk Sans", weight)
for weight in (400, 600):
    face = TTFont(os.path.join(folder, "NotoSansMono[wdth,wght].ttf"))
    css += embedded(instancer.instantiateVariableFont(face, {"wdth": 92, "wght": weight}), "Desk Mono", weight)
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts.css"), "w").write(css)
