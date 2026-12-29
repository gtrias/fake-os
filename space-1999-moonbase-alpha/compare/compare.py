"""Puts each frame, with its perspective corrected, next to the capture of the tribute.
From the root of the repo, with Pillow and numpy:
  node space-1999-moonbase-alpha/capture.js <dir> frames
  python3 space-1999-moonbase-alpha/compare/compare.py <dir>
Left: the frame. Right: the tribute. The points of each frame are the ones that every measure of the tribute comes from."""
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REFS = os.path.join(HERE, "..", "..", "refs", "space-1999-moonbase-alpha")


def homography(src, dst):
    """Least squares, for four points or more."""
    a, b = [], []
    for (x, y), (u, v) in zip(src, dst):
        a += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        b += [u, v]
    return np.append(np.linalg.lstsq(np.array(a, float), np.array(b, float), rcond=None)[0], 1).reshape(3, 3)


def rect(x, y, w, h):
    return [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]


def hand(x, y):  # points read on a crop at 3.6 times its size
    return 640 + x / 3.6, 330 + y / 3.6


GLASSES = [(916, 225), (1235, 155), (1250, 440), (935, 487), (912, 770), (1240, 740), (1270, 1055), (945, 1040), (903, 555), (1290, 505),
           (1292, 660), (903, 695), (318, 385), (750, 283), (776, 788), (338, 820)]
GROUP = [(895, 275), (1190, 275), (1190, 497), (895, 497), (885, 707), (1180, 707), (1180, 935), (887, 935), (867, 540), (1203, 542),
         (1203, 657), (867, 657), (210, 305), (765, 305), (765, 725), (210, 725)]
# name: frame, points in the frame, the same points on the flat drawing, crop of the drawing as x, y, w, h
PAIRS = {
    "s1_wall": ("spb3137", [(248, 184), (1183, 178), (1205, 888), (230, 892)], rect(243, 184, 954, 706), (20, 20, 1390, 1035)),
    "s2_keys": ("spmolad2439", [(177, 341), (545, 317), (545, 720), (170, 742)], rect(200, 200, 399, 399), (0, 0, 760, 700)),
    "s2_slip": ("spmolad2439", [(912, 258), (1435, 215), (1435, 763), (912, 772)], rect(100, 100, 540, 514), (0, 0, 640, 760)),
    "s2_printer": ("spbs1390", [(335, 17), (972, 108), (966, 565), (345, 601)], rect(100, 100, 950, 514), (60, 20, 1480, 760)),
    "s2_wall": ("spbs3035", [(335, 228), (547, 240), (551, 682), (341, 692)], rect(60, 60, 440, 880), (0, 20, 520, 960)),
    "s3_hand": ("spb0648", [hand(192, 150), hand(1018, 185), hand(985, 925), hand(157, 915)], rect(270, 200, 830, 752), (60, 60, 1320, 1080)),
    "s4_sign": ("spmolad0309", GLASSES, GROUP, (0, 20, 1240, 950)),
    "s4_clock": ("spvr1741", rect(0, 0, 1440, 1080), rect(0, 0, 1440, 1080), (0, 0, 1430, 1070)),
    "s5_desk": ("spjtw1692", [(316, 88), (958, 42), (945, 835), (330, 995)], rect(400, 80, 680, 850), (105, 30, 1290, 910)),
    "s5_lamps": ("spjtw0216", [(345, 232), (716, 275), (712, 880), (335, 918)], rect(600, 150, 560, 800), (190, 20, 780, 960)),
    # Not corrected: a long shot, next to the whole wall of the tribute, and the yard.
    "s2_whole": ("spbs3035", None, None, (0, 0, 1440, 1080)),
    "s1_outside": ("spb2560", [(289, 77), (757, 106), (760, 453), (277, 434)], rect(243, 184, 954, 706), (20, 20, 1390, 1035)),
}


def frame(name):
    ref, src, dst, (x, y, w, h) = PAIRS[name]
    im = Image.open(os.path.join(REFS, ref + ".jpg")).convert("RGB")
    if src:
        m = homography(dst, src)
        # from the crop at 1440 px wide to the drawing, then to the frame
        k = w / 1440
        m = m @ np.array([[k, 0, x], [0, k, y], [0, 0, 1]])
        im = im.transform((1440, round(1440 * h / w)), Image.PERSPECTIVE, tuple((m / m[2, 2]).ravel()[:8]), Image.BICUBIC)
    return im


if __name__ == "__main__":
    shots, wanted = sys.argv[1], sys.argv[2:] or PAIRS
    for name in wanted:
        a, b = frame(name), Image.open(os.path.join(shots, name + ".png")).convert("RGB")
        w = 800
        a, b = (i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) for i in (a, b))
        out = Image.new("RGB", (w * 2 + 12, max(a.height, b.height)), "white")
        out.paste(a, (0, 0))
        out.paste(b, (w + 12, 0))
        out.save(os.path.join(HERE, f"compare_{name}.jpg"), quality=86)
        print(name)
