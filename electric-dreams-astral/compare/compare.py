"""Puts the screens made by capture.js next to the frames of refs/electric-dreams-astral/. Needs Pillow.
   python3 electric-dreams-astral/compare/compare.py <folder of capture.js>"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

here = Path(__file__).parent
refs = here.parent.parent / "refs/electric-dreams-astral"
caps = Path(sys.argv[1])
# out: frame, state, part of the frame. The page shows x 40-1560, y 30-895 of the frame, under a bar of 45 px.
WIDE, SHORT = (40, 30, 1560, 895), (200, 0, 1400, 900)
PAIRS = {
    "s1_menu": ("L_0013", "menu", WIDE), "s1_route": ("L_007", "route", WIDE), "s1_approach": ("L_0026", "tour", WIDE),
    "s1_call": ("L_0019", "call", WIDE), "s1_window": ("L_0018", "window", WIDE), "s1_welcome": ("L_0027", "welcome", SHORT), "s1_atlas": ("L_0029", "atlas", SHORT),
}
for out, (ref, cap, box) in PAIRS.items():
    a = Image.open(refs / f"{ref}.jpg").convert("RGB").crop(box)
    b = Image.open(caps / f"state_{cap}.png").convert("RGB")
    b = b.crop((0, 45, b.width, b.height))
    h = 620
    a, b = (im.resize((round(im.width * h / im.height), h), Image.LANCZOS) for im in (a, b))
    sheet = Image.new("RGB", (a.width + b.width + 12, h + 22), "#303030")
    sheet.paste(a, (0, 22))
    sheet.paste(b, (a.width + 12, 22))
    d = ImageDraw.Draw(sheet)
    d.text((6, 5), "frame", "#ffffff")
    d.text((a.width + 18, 5), "tribute", "#ffffff")
    sheet.save(here / f"compare_{out}.jpg", quality=86)
