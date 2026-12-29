"""Puts each frame next to the capture of the tribute. From the root of the repo, with Pillow and numpy:
  node tacoma-ar/capture.js <dir>
  python3 tacoma-ar/compare/compare.py <dir>
Left: the frame. Right: the tribute. The flat panels have their perspective corrected in both pictures, with the
corners below (px of the 1920 x 1080 frame, and of the 1568 x 882 capture); the scenes are shown as they are."""
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REFS = os.path.join(HERE, "..", "..", "refs", "tacoma-ar")
WHOLE = (0, 0, 1920, 1080)


def flat(im, corners, size):
    """Four corners of a panel, from the top left clockwise, to a flat picture."""
    w, h = size
    a, b = [], []
    for (x, y), (u, v) in zip([(0, 0), (w, 0), (w, h), (0, h)], corners):
        a += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        b += [u, v]
    return im.transform(size, Image.PERSPECTIVE, tuple(np.linalg.solve(np.array(a, float), np.array(b, float))), Image.BICUBIC)


def far(x, y):  # points read on a crop of td_0034 that starts at 500, 60
    return 500 + x, 60 + y


K = 1920 / 1568
# name: frame, capture, crop of the frame (px of 1920) for scenes; or corners in the frame, corners in the capture, size
SCENES = {
    "s1_door": ("tg_crew_discussion", "door", WHOLE), "s1_counter": ("ss4_kitchen", "counter", WHOLE), "s1_bar": ("tg_observation_dome", "door", (640, 930, 1300, 1080)), "s1_label": ("tg_observation_dome", "door", (780, 0, 1180, 110)),
    "s1_held": ("td_0436_paused", "held", WHOLE), "s1_back": ("td_0431_rewinding", "back", WHOLE), "s1_found": ("td_0155_found", "found", WHOLE), "s1_blocks": ("td_0163_blocks", "noise", WHOLE), "s1_end": ("td_0594_end", "end", WHOLE),
    "s2_frame": ("td_0349_frame", "frame", WHOLE), "s2_desktop": ("td_0354_desktop", "desk", WHOLE), "s2_mail": ("td_0484_mail", "file", WHOLE), "s2_chat": ("td_0563_chat", "chat", WHOLE),
    "s3_map": ("td_0145_own_map", "map", WHOLE), "s4_helper": ("tg_pool_table", "helper", WHOLE), "s5_door": ("ld_0012_open", "lampdoor", WHOLE), "s5_signs": ("tg_hub", "hall", WHOLE), "s5_warning": ("td_0073_warning", "found", WHOLE), "s5_field": ("td_0042_sign_in", "sign", WHOLE),
}
FLAT = {
    "s5_sign_in": ("td_0034_sign_in_far", [far(62, 44), far(1021, 30), far(912, 889), far(136, 856)], "sign", (960, 860)),
    "s4_alert": ("td_0572_alert", [(609, 136), (1369, 128), (1451, 1068), (536, 1068)], "alertflat", (800, 900)),
    "s4_chart": ("ld_0038_chart", [(771, 97), (1587, 93), (1616, 940), (771, 960)], "chartflat", (800, 800)),
    "s3_card": ("ss1_card", [(219, 38), (1826, 20), (1893, 1048), (156, 1033)], "pass", (1000, 640)),
}


if __name__ == "__main__":
    shots, wanted = sys.argv[1], sys.argv[2:]
    places = {}
    for line in open(os.path.join(shots, "places.txt")):  # capture.js writes where the panels are in its pictures
        name, *n = line.split()
        n = [float(q) for q in n]
        places[name] = [(n[0], n[1]), (n[2], n[1]), (n[2], n[3]), (n[0], n[3])]
    for name in wanted or [*SCENES, *FLAT]:
        if name in SCENES:
            ref, shot, (x0, y0, x1, y1) = SCENES[name]
            a = Image.open(os.path.join(REFS, ref + ".jpg")).convert("RGB").crop((x0, y0, x1, y1))
            b = Image.open(os.path.join(shots, f"cap_{shot}.png")).convert("RGB").crop([round(q / K) for q in (x0, y0, x1, y1)])
        else:
            ref, corners, shot, size = FLAT[name]
            a = flat(Image.open(os.path.join(REFS, ref + ".jpg")).convert("RGB"), corners, size)
            b = flat(Image.open(os.path.join(shots, f"cap_{shot}.png")).convert("RGB"), places[shot], size)
        w = 800
        a, b = (i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) for i in (a, b))
        out = Image.new("RGB", (w * 2 + 12, max(a.height, b.height)), "white")
        out.paste(a, (0, 0))
        out.paste(b, (w + 12, 0))
        out.save(os.path.join(HERE, f"compare_{name}.jpg"), quality=80)
        print(name)
