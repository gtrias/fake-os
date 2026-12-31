#!/usr/bin/env python3
"""Frames of the game at the left, captures of the tribute at the right; for the metal and the displays, also close pairs.
Run: python3 journeyman-biochip/compare/build.py <folder of the captures>   (needs Pillow and refs/)"""
import sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).parent
REFS, CAPS = HERE.parent.parent / "refs/journeyman-biochip", Path(sys.argv[1])
PAIRS = {
    "compare_s1_jump": ("steam_ss11_jump", "s1-ferry"),
    "compare_s1_office": ("steam_ss5_jump_early", "s1-office"),
    "compare_s1b_rack": ("steam_ss3_rack", "s1b-rack"),
    "compare_s1c_map": ("steam_ss7_map", "s1c-map"),
    "compare_s1c_guard": ("steam_ss10_guard", "s1c-guard"),
    "compare_s1c_scan": ("steam_ss13_scan", "s1c-scan"),
    "compare_s1c_guide": ("steam_ss8_guide_b", "s1c-guide"),
    "compare_s2_call": ("steam_ss6_call", "s2-call"),
}
CLOSE = {
    "compare_close_frame": [("steam_ss11_jump", "s1-ferry", b) for b in [(0, 20, 330, 100), (310, 20, 640, 100), (0, 300, 330, 450), (310, 300, 640, 450)]],
    "compare_close_display": [("steam_ss11_jump", "s1-ferry", (170, 330, 470, 434)), ("steam_ss7_map", "s1c-map", (170, 330, 470, 434)), ("steam_ss10_guard", "s1c-guard", (170, 330, 470, 434)), ("steam_ss13_scan", "s1c-scan", (170, 330, 470, 434)), ("steam_ss8_guide_b", "s1c-guide", (170, 330, 470, 434)), ("steam_ss3_rack", "s1b-rack", (350, 185, 570, 330))],
}


def frame(name):
    return Image.open(REFS / f"{name}.jpg").convert("RGB")


def capture(name):
    """the page shows the frame of 640 x 480 from y 18 to y 450"""
    out = Image.new("RGB", (1280, 960))
    out.paste(Image.open(CAPS / f"{name}.png").convert("RGB").resize((1280, 864), Image.LANCZOS), (0, 36))
    return out


for name, (ref, cap) in PAIRS.items():
    out = Image.new("RGB", (1606, 540), "#ff00ff")
    for i, picture in enumerate((frame(ref).resize((1280, 960), Image.BICUBIC), capture(cap))):
        out.paste(picture.crop((0, 36, 1280, 900)).resize((800, 540), Image.LANCZOS), (i * 806, 0))
    out.save(HERE / f"{name}.jpg", quality=86)

out = Image.new("RGB", (1606, 906), "#ff00ff")
for i, (ref, cap) in enumerate([("steam_trailer_496_tunnel", "s3-way"), ("steam_trailer_502_net", "s3-net")]):
    out.paste(frame(ref).resize((800, 450), Image.BICUBIC), (0, i * 456))
    big = Image.open(CAPS / f"{cap}.png").convert("RGB")
    w, h = big.size
    out.paste(big.resize((800, round(800 * h / w)), Image.LANCZOS).crop((0, (round(800 * h / w) - 450) // 2, 800, (round(800 * h / w) + 450) // 2)), (806, i * 456))
out.save(HERE / "compare_s3_way.jpg", quality=86)

for name, rows in CLOSE.items():
    strips = []
    for ref, cap, (x0, y0, x1, y1) in rows:
        size = (700, round((y1 - y0) * 700 / (x1 - x0)))
        strips.append([p.crop([v * p.width // 640 for v in (x0, y0, x1, y1)]).resize(size, Image.BICUBIC) for p in (frame(ref), capture(cap))])
    out = Image.new("RGB", (1406, sum(a.height + 6 for a, _ in strips) - 6), "#ff00ff")
    y = 0
    for a, b in strips:
        out.paste(a, (0, y)), out.paste(b, (706, y))
        y += a.height + 6
    out.save(HERE / f"{name}.jpg", quality=88)
