"""Writes fonts.css: subsets of two open faces, embedded, so that the page asks nothing from the network. Not used by the page.

  python3 silo-legacy/fonts.py <dir>     needs fonttools and brotli

<dir> holds the faces, from https://github.com/google/fonts (both SIL Open Font License 1.1, see OFL.txt):
  SourceCodePro[wght].ttf, SourceCodePro-Italic[wght].ttf    labels, lists, circles, the sheet
  SpaceMono-Regular.ttf                                      the slip
The subsets have names of their own, as the licence of the first one asks."""
import base64, io, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

TEXT = "".join(chr(c) for c in range(32, 127)) + "’“”–·×‹›−←→↑↓"


def face(file, family, weight, style="normal", axis=None):
    font = TTFont(os.path.join(sys.argv[1], file))
    if axis:
        font = instancer.instantiateVariableFont(font, {"wght": axis})
    options = subset.Options(flavor="woff2", layout_features=[], hinting=False, name_IDs=[1, 2, 13, 14])
    s = subset.Subsetter(options)
    s.populate(text=TEXT)
    s.subset(font)
    for record in font["name"].names:
        if record.nameID == 1:
            record.string = family
    out = io.BytesIO()
    font.flavor = "woff2"
    font.save(out)
    data = base64.b64encode(out.getvalue()).decode()
    return f'@font-face {{ font-family: "{family}"; font-weight: {weight}; font-style: {style}; font-display: block; src: url(data:font/woff2;base64,{data}) format("woff2"); }}\n'


css = "/* Made by fonts.py: subsets of Source Code Pro (Adobe) and Space Mono (Colophon Foundry), SIL Open Font License 1.1, OFL.txt. */\n"
css += face("SourceCodePro[wght].ttf", "Slate Mono", 500, axis=500)
css += face("SourceCodePro[wght].ttf", "Slate Mono", 700, axis=700)
css += face("SourceCodePro-Italic[wght].ttf", "Slate Mono", 500, "italic", 500)
css += face("SpaceMono-Regular.ttf", "Slip Mono", 400)
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts.css"), "w").write(css)
