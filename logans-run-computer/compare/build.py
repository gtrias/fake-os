"""Puts the reference frames beside the captures of ../capture.js. The frames are frontal: nothing has to be corrected.
   node ../capture.js DIR && python3 build.py DIR
   The trailer of Arrow comes out grey and dark. For the rooms and the boards the frame is made lighter with one curve, (value / 200) ^ (1 / 1.5); the screen is left as it is."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); REFS = os.path.join(HERE, "..", "..", "refs", "logans-run-computer"); CAP = sys.argv[1]
def arrow(n, light=True):
    a = np.asarray(Image.open(os.path.join(REFS, f"5jmuBjgvnuQ_{n}.jpg")).convert("RGB").crop((0, 138, 1920, 940))).astype(float)
    return Image.fromarray((np.clip(a / 200, 0, 1) ** (1 / 1.5) * 255 if light else a).astype(np.uint8))
def wb(n): return Image.open(os.path.join(REFS, f"JPauhZFMXo8_{n}.jpg")).convert("RGB").resize((1426, 802), Image.LANCZOS)
def cap(n, wide=True):
    i = Image.open(os.path.join(CAP, n + ".png")).convert("RGB").resize((1920, 802)); return i if wide else i.crop((247, 0, 1673, 802))


def beside(out, *ims, width=960):
    ims = [i.resize((width, round(i.height * width / i.width)), Image.LANCZOS) for i in ims]; sheet = Image.new("RGB", (sum(i.width for i in ims) + 8 * (len(ims) - 1), max(i.height for i in ims)), "#777"); x = 0
    for i in ims: sheet.paste(i, (x, 0)); x += i.width + 8
    sheet.save(os.path.join(HERE, out), quality=86); print(out, sheet.size)


def lines(im):
    a = np.asarray(im.convert("L").filter(ImageFilter.GaussianBlur(2))).astype(float); gy, gx = np.gradient(a); e = np.hypot(gx, gy); return np.clip(e / (np.percentile(e, 97) + 1e-6), 0, 1)
def overlay(out, r, c):
    a, b = lines(r), lines(c); m = 1 - np.clip(np.stack([b * .9, (a + b) * .55, a * .9], 2), 0, 1); Image.fromarray((m * 255).astype(np.uint8)).resize((1440, 602), Image.LANCZOS).save(os.path.join(HERE, out), quality=88); print(out)


for name, frame, state, light in (("tray", "49_008", "tray", True), ("hall", "60_009", "hall", True), ("screen", "60_015", "screen", False), ("boards", "80_013", "surge-a", True)):
    beside(f"compare_s1_{name}.jpg", arrow(frame, light), cap(state)); overlay(f"overlay_s1_{name}.jpg", arrow(frame, light), cap(state))
beside("compare_s1_boards_colour.jpg", wb("128_019"), cap("surge-a", False), wb("128_023"), cap("surge-b", False), width=640)
beside("compare_s1_red.jpg", wb("128_004"), cap("scan-red", False)); beside("compare_s1_green.jpg", wb("72_016"), cap("scan-green", False))
beside("compare_s2_cloud.jpg", wb("50_004"), cap("link-cloud", False)); beside("compare_s2_person.jpg", wb("50_013"), cap("link-0", False))
