"""Puts each design frame next to the capture of the same screen.
Usage, from the root of the repo: node ex-machina-bluebook/capture.js <dir> && python3 ex-machina-bluebook/compare/compare.py <dir>"""
import pathlib, sys
import numpy as np
from PIL import Image, ImageDraw

here, caps, refs = pathlib.Path(__file__).parent, pathlib.Path(sys.argv[1]), pathlib.Path("refs/ex-machina-bluebook")
frame = lambda n: Image.open(refs / f"Films_Ex_Machina_{n}.jpg").convert("RGB").resize((1200, 675))
cap = lambda n: Image.open(caps / f"{n}.png").convert("RGB")

def flat(im, quad, size):
    """The part of a slanted picture inside four corners (from the top left, clockwise), seen from the front."""
    w, h = size
    rows, right = [], []
    for (x, y), (u, v) in zip([(0, 0), (w, 0), (w, h), (0, h)], quad):
        rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        right += [u, v]
    return im.transform(size, Image.PERSPECTIVE, np.linalg.solve(np.array(rows, float), np.array(right, float)), Image.BICUBIC)

def pair(name, a, b):
    out = Image.new("RGB", (a.width + b.width + 12, max(a.height, b.height) + 22), "#777")
    out.paste(a, (0, 22)); out.paste(b, (a.width + 12, 22))
    d = ImageDraw.Draw(out); d.text((6, 5), "design frame", fill="white"); d.text((a.width + 18, 5), "tribute", fill="white")
    out.save(here / f"compare_{name}.jpg", quality=86)

def crop(im, box, k):
    s = im.width / 1200
    return im.crop([round(c * s) for c in box]).resize((round((box[2] - box[0]) * k), round((box[3] - box[1]) * k)), Image.LANCZOS)

home, falls, mail = cap("home"), cap("falls"), cap("mail")
s1, s2 = frame("M_001"), frame("M_020")
pair("s1_desk", s1, crop(home, (0, 0, 1200, 675), 1))
pair("s1_browser_top", crop(s1, (390, 0, 1110, 80), 1.6), crop(home, (390, 0, 1110, 80), 1.6))
pair("s1_search", crop(s1, (420, 340, 1110, 615), 1.6), crop(home, (420, 340, 1110, 615), 1.6))
pair("s1_editors", crop(s1, (0, 150, 420, 665), 2), crop(home, (0, 150, 420, 665), 2))
pair("s2_desk", s2, crop(falls, (0, 0, 1200, 675), 1))
pair("s2_windows", crop(s2, (80, 50, 700, 300), 1.8), crop(falls, (80, 50, 700, 300), 1.8))
pair("s2_prompt", crop(s2, (440, 220, 1080, 600), 1.8), crop(falls, (440, 220, 1080, 600), 1.8))
# the list of the mail: corners of its title band and of the red line under the first message
pair("s4_list", flat(frame("M_007"), [(543, 181), (888, 283), (795, 614), (470, 484)], (620, 476)), crop(mail, (567, 231, 745, 367.6), 3.483))
# half and half: the frame and the tribute, each at half strength, to see that the edges fall on each other
Image.blend(s1, crop(home, (0, 0, 1200, 675), 1), .5).save(here / "overlay_s1.jpg", quality=84)
Image.blend(s2, crop(falls, (0, 0, 1200, 675), 1), .5).save(here / "overlay_s2.jpg", quality=84)
