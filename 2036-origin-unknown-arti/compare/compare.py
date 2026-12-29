"""Puts the poses made by capture.js next to the frames of refs/2036-origin-unknown-arti/. Needs Pillow.
   python3 2036-origin-unknown-arti/compare/compare.py <folder of capture.js>"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

here = Path(__file__).parent
refs = here.parent.parent / "refs/2036-origin-unknown-arti"
caps = Path(sys.argv[1])
PAIRS = {  # out: frame, state, part of the picture (left, top, right, bottom)
    "s1_pink": ("render_0019", "wrong", None),
    "s1_lime": ("render_0018", "open", None),
    "s1_amber": ("render_0017", "weigh", (60, 250, 580, 730)),
    "s1_amber_side": ("render_0017", "weigh_side", (1060, 300, 1500, 710)),
    "s1_cyan": ("render_0012", "asks", None),
    "s1_dots": ("film_20", "rest", None),
    "s1_dots_side": ("film_22", "rest_side", None),
    "s1_dots_blue": ("film_23", "rest_space", None),
}
for out, (ref, cap, box) in PAIRS.items():
    pair = []
    for file in (refs / f"{ref}.jpg", caps / f"state_{cap}.png"):
        im = Image.open(file).convert("RGB")
        if box:
            im = im.crop(box)
        pair.append(im.resize((960, round(im.height * 960 / im.width)), Image.LANCZOS))
    a, b = pair
    sheet = Image.new("RGB", (a.width * 2 + 12, a.height + 22), "#303030")
    sheet.paste(a, (0, 22))
    sheet.paste(b, (a.width + 12, 22))
    d = ImageDraw.Draw(sheet)
    d.text((6, 5), "frame", "#ffffff")
    d.text((a.width + 18, 5), "tribute", "#ffffff")
    sheet.save(here / f"compare_{out}.jpg", quality=86)
