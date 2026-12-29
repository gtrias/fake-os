"""Puts the states made by capture.js next to the frames of refs/xwing-cockpit/. Needs Pillow.
   python3 xwing-cockpit/compare/compare.py <folder of capture.js>"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

here = Path(__file__).parent
refs = here.parent.parent / "refs/xwing-cockpit"
caps = Path(sys.argv[1])
SIZE = (960, 720)  # 4:3, as the trailer; the two stills are 1600 x 1080 between black bars


def frame(name):
    im = Image.open(refs / name).convert("RGB")
    im = im.crop((160, 0, 1760, 1080)) if im.width == 1920 else im.crop((160, 0, 1120, 720))
    return im.resize(SIZE, Image.LANCZOS)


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


def tribute(name):
    return Image.open(caps / f"state_{name}.png").convert("RGB").resize(SIZE, Image.LANCZOS)


for out, ref, cap in (("s1_cockpit", "steam_ss4.jpg", "card"), ("s1_tally", "steam_ss1.jpg", "tally"), ("s2_green", "trailer_18.4s.jpg", "green"), ("s2_yellow", "trailer_19.6s.jpg", "yellow"), ("s1_jump", "trailer_25s.jpg", "jump")):
    pair(out, frame(ref), tribute(cap))
a, b = frame("steam_ss4.jpg"), tribute("card")
pair("s1_panel", a, b, (250, 375, 730, 690), 2)
pair("s3_radars", a, b, (0, 0, 480, 150), 2)
a, b = frame("steam_ss1.jpg"), tribute("tally")
pair("s4_message", a, b, (0, 670, 480, 720), 2)
