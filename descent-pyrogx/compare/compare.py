"""Puts the states made by capture.js next to the frames of refs/descent-pyrogx/. Needs Pillow.
   python3 descent-pyrogx/compare/compare.py <folder of capture.js>"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

here = Path(__file__).parent
refs = here.parent.parent / "refs/descent-pyrogx"
caps = Path(sys.argv[1])
SIZE = (960, 600)  # 320 x 200, three times


def frame(name):
    im = Image.open(refs / name).convert("RGB")
    if im.height == 480:  # the trailer has a black bar of 40 above and below
        im = im.crop((0, 40, 640, 440))
    return im.resize(SIZE, Image.NEAREST if im.size == (640, 400) and "steam" in name else Image.LANCZOS)


def tribute(name):
    return Image.open(caps / f"state_{name}.png").convert("RGB").resize(SIZE, Image.NEAREST)


def pair(out, a, b, box=None, zoom=1):
    if box:
        a, b = (i.crop(box).resize(((box[2] - box[0]) * zoom, (box[3] - box[1]) * zoom), Image.NEAREST) for i in (a, b))
    sheet = Image.new("RGB", (a.width * 2 + 12, a.height + 22), "#303030")
    sheet.paste(a, (0, 22))
    sheet.paste(b, (a.width + 12, 22))
    d = ImageDraw.Draw(sheet)
    d.text((6, 5), "frame", "#ffffff")
    d.text((a.width + 18, 5), "tribute", "#ffffff")
    sheet.save(here / f"compare_{out}.jpg", quality=86)


for out, ref, cap in (
    ("s1_cockpit", "steam_ss5.jpg", "ember"), ("s1_slate", "steam_ss1.jpg", "slate"), ("s1_low_energy", "steam_ss0.jpg", "low_energy"), ("s1_low_field", "steam_ss8.jpg", "low_field"),
    ("s1_passes", "trailer_39.0s.jpg", "passes"), ("s2_red", "trailer_35.0s.jpg", "hit"), ("s2_violet", "trailer_21.2s.jpg", "field"), ("s2_yellow", "trailer_93.3s.jpg", "cells"),
    ("s3_call", "steam_ss4.jpg", "call"), ("s3_report", "steam_ss6.jpg", "report"), ("s4_sheet", "trailer_47.0s.jpg", "sheet"),
):
    pair(out, frame(ref), tribute(cap))
a, b = frame("steam_ss5.jpg"), tribute("ember")
pair("s1_left", a, b, (0, 380, 400, 600), 2)
pair("s1_middle", a, b, (380, 380, 600, 600), 3)
pair("s1_right", a, b, (560, 380, 960, 600), 2)
