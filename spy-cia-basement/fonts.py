"""Writes fonts.css: a subset of one open face, embedded, so that the page asks nothing from the network. Not used by the page.

  python3 spy-cia-basement/fonts.py <dir>     needs fonttools and brotli

<dir> holds Quantico-Regular.ttf and Quantico-Bold.ttf, from https://github.com/google/fonts/tree/main/ofl/quantico (SIL Open Font License 1.1, see OFL.txt)."""
import base64, io, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont

TEXT = "".join(chr(c) for c in range(32, 127)) + "’“”‘–−·…"
css = "/* Made by fonts.py: a subset of Quantico (MADType), SIL Open Font License 1.1, OFL.txt. */\n"
for weight, name in ((400, "Regular"), (700, "Bold")):
    font = TTFont(os.path.join(sys.argv[1], f"Quantico-{name}.ttf"))
    s = subset.Subsetter(subset.Options(layout_features=["kern"], hinting=False, name_IDs=[1, 2, 13, 14]))
    s.populate(text=TEXT)
    s.subset(font)
    for r in font["name"].names:  # Quantico is a reserved name: a changed copy must have another one
        if r.nameID == 1:
            r.string = "Hearsay Sans"
    out = io.BytesIO()
    font.flavor = "woff2"
    font.save(out)
    data = base64.b64encode(out.getvalue()).decode()
    css += f'@font-face {{ font-family: "Hearsay Sans"; font-weight: {weight}; font-display: block; src: url(data:font/woff2;base64,{data}) format("woff2"); }}\n'
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts.css"), "w").write(css)
