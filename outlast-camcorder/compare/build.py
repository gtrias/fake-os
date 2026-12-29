#!/usr/bin/env python3
"""Frames of the game above, captures of the tribute below; and close pairs of the writing, the frame at the left.
Run: python3 outlast-camcorder/compare/build.py <folder of the captures>   (needs Pillow and refs/)"""
import sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).parent
REFS, CAPS = HERE.parent.parent / "refs/outlast-camcorder", Path(sys.argv[1])
PAIRS = {
    "compare_s1_finder": ("steam_ss10_forest", "moon"),
    "compare_s1_zoom": ("steam_ss7_tunnel", "otters"),
    "compare_s1_near": ("steam_ss5_sewer", "owl"),
    "compare_s1_dark": ("steam_launch_0234_dark", "dark"),
    "compare_s2_no_night_view": ("steam_launch_0355_indicators", "moonlight"),
    "compare_s3_camera": ("steam_t1_1166_flip_screen", "camera"),
}
# parts of a picture of 1728 x 1080
CLOSE = [(60, 50, 310, 110), (735, 50, 985, 100), (1450, 50, 1650, 130), (80, 910, 200, 1040), (740, 440, 990, 640)]


def frame(name):
    return Image.open(REFS / f"{name}.jpg").convert("RGB")


def capture(name):
    return Image.open(CAPS / f"{name}.png").convert("RGB")


for name, (ref, cap) in PAIRS.items():
    rows = [p.resize((1152, round(1152 * p.height / p.width)), Image.LANCZOS) for p in (frame(ref), capture(cap))]
    out = Image.new("RGB", (1152, rows[0].height + rows[1].height + 6), "#ff00ff")
    out.paste(rows[0], (0, 0)), out.paste(rows[1], (0, rows[0].height + 6))
    out.save(HERE / f"{name}.jpg", quality=84)

pair = frame("steam_ss10_forest"), capture("mill").resize((1728, 1080), Image.LANCZOS)
strips = [[p.crop(b).resize((700, round((b[3] - b[1]) * 700 / (b[2] - b[0]))), Image.BICUBIC) for p in pair] for b in CLOSE]
out = Image.new("RGB", (1406, sum(a.height + 6 for a, _ in strips) - 6), "#ff00ff")
y = 0
for a, b in strips:
    out.paste(a, (0, y)), out.paste(b, (706, y))
    y += a.height + 6
out.save(HERE / "compare_close_writing.jpg", quality=88)
