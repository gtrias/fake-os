#!/usr/bin/env python3
"""Frames of the game above, captures of the tribute below; for the visor, also close pairs of the writing.
Run: python3 hardspace-shipbreaker-visor/compare/build.py <folder of the captures>   (needs Pillow and refs/)"""
import sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).parent
REFS, CAPS = HERE.parent.parent / "refs/hardspace-shipbreaker-visor", Path(sys.argv[1])
PAIRS = {
    "compare_s1_visor": ("steam_ss1_visor", "visor"),
    "compare_s1_target": ("steam_ss6_target", "aim"),
    "compare_s1_cutting": ("steam_ss2_cutting", "cutting"),
    "compare_s2_lines": ("steam_ss3_scanner", "sounder-lines"),
    "compare_s2_frame": ("steam_go_0605_structure", "sounder-frame"),
    "compare_s2_loose": ("steam_go_0795_objects", "sounder-loose"),
    "compare_s2_card": ("steam_go_2070_generator", "sounder-card"),
}
CLOSE = {
    "compare_close_visor": [("steam_ss1_visor", "visor", b) for b in [(560, 10, 960, 125), (960, 10, 1360, 125), (360, 950, 760, 1035), (740, 950, 1180, 1035), (1290, 920, 1650, 1040)]]
    + [("steam_ss6_target", "aim", b) for b in [(740, 500, 1180, 790), (20, 740, 240, 860), (1600, 740, 1880, 840)]],
    "compare_close_sounder": [("steam_ss3_scanner", "sounder-lines", b) for b in [(270, 20, 830, 200), (820, 20, 1380, 200), (1360, 20, 1920, 200)]],
}


def frame(name):
    return Image.open(REFS / f"{name}.jpg").convert("RGB")


def capture(name):
    return Image.open(CAPS / f"{name}.png").convert("RGB").resize((1920, 1080), Image.LANCZOS)


for name, (ref, cap) in PAIRS.items():
    out = Image.new("RGB", (1280, 1446), "#ff00ff")
    for i, picture in enumerate((frame(ref), capture(cap))):
        out.paste(picture.resize((1280, 720), Image.LANCZOS), (0, i * 726))
    out.save(HERE / f"{name}.jpg", quality=84)

for name, rows in CLOSE.items():
    strips = []
    for ref, cap, box in rows:
        size = (700, round((box[3] - box[1]) * 700 / (box[2] - box[0])))
        strips.append([p.crop(box).resize(size, Image.BICUBIC) for p in (frame(ref), capture(cap))])
    out = Image.new("RGB", (1406, sum(a.height + 6 for a, _ in strips) - 6), "#ff00ff")
    y = 0
    for a, b in strips:
        out.paste(a, (0, y)), out.paste(b, (706, y))
        y += a.height + 6
    out.save(HERE / f"{name}.jpg", quality=88)
