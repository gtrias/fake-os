"""Puts the states made by capture.js next to the frames of refs/ghostbusters-frozen-empire/. Needs Pillow and numpy.
   python3 ghostbusters-frozen-empire/compare/compare.py <folder of capture.js>
   Frame at the left: made straight by the places below, its contrast raised (film frames are dark). Tribute at the right."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageOps

here = Path(__file__).parent
refs = here.parent.parent / "refs/ghostbusters-frozen-empire"
caps = Path(sys.argv[1])
FILM, DESIGN = "Ghostbusters-Frozen-Empire-Final-Frame-{}.jpg", "{}_Ghostbusters-Frozen-Empire-Beauty-Frame.jpg"
CORNERS = [(0, 0), (1200, 0), (1200, 900), (0, 900)]
F03 = [(648, 207), (1441, 256), (1378, 945), (593, 840)]


def fit(flat, seen):
    """The homography that takes units of the straight frame to pixels of the photograph."""
    a, b = [], []
    for (x, y), (u, v) in zip(flat, seen):
        a += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        b += [u, v]
    return np.append(np.linalg.lstsq(np.array(a, float), np.array(b, float), rcond=None)[0], 1).reshape(3, 3)


def straight(im, h, box, scale):
    """Pillow takes the same eight numbers, for pixels of the result."""
    x, y, w, hh = box
    m = h @ np.array([[1 / scale, 0, x], [0, 1 / scale, y], [0, 0, 1]])
    m = m / m[2, 2]
    return im.transform((round(w * scale), round(hh * scale)), Image.PERSPECTIVE, m.ravel()[:8], Image.BICUBIC)


CROSS_X = [113, 228, 343, 458, 755, 870, 985, 1093]
D0 = fit([(x, 263) for x in CROSS_X] + [(x, 626) for x in CROSS_X] + [(113, 385), (113, 504), (1093, 385), (1093, 504)],
         [(290, 290), (485, 298), (669, 305), (849, 313), (1277, 331), (1435, 338), (1588, 344), (1734, 350),
          (260, 893), (462, 890), (658, 887), (845, 883), (1289, 876), (1453, 872), (1613, 871), (1764, 868),
          (280, 485), (271, 686), (1745, 519), (1755, 691)])
D2 = fit([(573, 230), (629, 230), (573, 724), (629, 724), (343, 263), (458, 263), (343, 626), (458, 626), (814, 650), (1031, 650), (-20, 755)],
         [(847, 203), (927, 199), (847, 881), (927, 883), (553, 257), (699, 252), (554, 738), (699, 742), (1179, 795), (1512, 805), (128, 890)])
START = fit([(573, 230), (629, 230), (573, 724), (629, 724), (365, 146), (838, 146), (1200, 0), (0, 900), (1200, 900)],
            [(1056, 281), (1084, 284), (1036.5, 506.5), (1062.5, 510), (976.5, 240), (1189, 251), (1372.5, 192.5), (811, 554), (1339, 612.5)])
DONE = fit(CORNERS, [(647, 205), (1437, 254), (1375, 942), (597, 838)])
FULL, WIDE = (-40, -40, 1280, 980), (-20, 60, 1240, 690)
PAIRS = {  # out: frame, places, part of the glass in units, state, raise the contrast
    "s1_warm": (FILM.format("011"), START, FULL, "warm", True),
    "s1_listen": (FILM.format("00"), fit(CORNERS, F03), FULL, "find", True),
    "s1_ball": (FILM.format("05"), fit(CORNERS, F03), FULL, "ball", True),
    "s1_coax": (FILM.format("03"), fit(CORNERS, F03), FULL, "coax", True),
    "s1_out": (FILM.format("015"), DONE, FULL, "out", True),
    "s1_too_much": (DESIGN.format("0000"), D0, WIDE, "fright", False),
    "s1_gone_back": (DESIGN.format("0002"), D2, (-20, 200, 1240, 700), "gone", False),
}


def sheet(name, a, b):
    s = Image.new("RGB", (a.width + b.width + 12, max(a.height, b.height) + 22), "#303030")
    s.paste(a, (0, 22))
    s.paste(b, (a.width + 12, 22))
    d = ImageDraw.Draw(s)
    d.text((6, 5), "frame", "#ffffff")
    d.text((a.width + 18, 5), "tribute", "#ffffff")
    s.save(here / f"compare_{name}.jpg", quality=86)


W = 960
for out, (file, h, box, state, raise_it) in PAIRS.items():
    im = Image.open(refs / file).convert("RGB")
    if raise_it:
        im = im.point([min(255, round(v * 1.75)) for v in range(256)] * 3)
    a = straight(im, h, box, W / box[2])
    c = Image.open(caps / f"state_{state}.png").convert("RGB")  # the glass from -75, -46, one pixel for each unit
    x, y, w, hh = box
    b = c.crop((x + 75, y + 46, x + 75 + w, y + 46 + hh)).resize(a.size, Image.LANCZOS)
    sheet(out, a, b)
# the whole monitor, the photograph as it is
im = Image.open(refs / FILM.format("015")).convert("RGB").crop((360, 130, 1740, 950))
im = im.point([min(255, round(v * 1.75)) for v in range(256)] * 3)
c = Image.open(caps / "case_out.png").convert("RGB")
sheet("s1_monitor", im.resize((W, round(im.height * W / im.width)), Image.LANCZOS), c.resize((W, round(c.height * W / c.width)), Image.LANCZOS))
