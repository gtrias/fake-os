"""Puts the reference frames beside the captures of ../capture.js. The stills are frontal, so nothing has to be corrected.
   node ../capture.js DIR && python3 build.py DIR"""
import os, sys
import numpy as np
from PIL import Image, ImageChops, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); REFS = os.path.join(HERE, "..", "..", "refs", "fatal-frame-camera-obscura"); CAP = sys.argv[1]
ref = lambda n: Image.open(os.path.join(REFS, n + ".jpg")).convert("RGB").resize((1920, 1080))
cap = lambda n: Image.open(os.path.join(CAP, n + ".png")).convert("RGB").resize((1920, 1080))


def beside(out, *ims, width=960):
    ims = [i.resize((width, round(i.height * width / i.width)), Image.LANCZOS) for i in ims]; sheet = Image.new("RGB", (sum(i.width for i in ims) + 8 * (len(ims) - 1), max(i.height for i in ims)), "#777"); x = 0
    for i in ims: sheet.paste(i, (x, 0)); x += i.width + 8
    sheet.save(os.path.join(HERE, out), quality=86); print(out, sheet.size)


def lines(im):
    g = im.convert("L").filter(ImageFilter.GaussianBlur(2)); a = np.asarray(g).astype(float); gy, gx = np.gradient(a); e = np.hypot(gx, gy); return np.clip(e / (np.percentile(e, 97) + 1e-6), 0, 1)


def overlay(out, r, c):
    a, b = lines(r), lines(c); m = 1 - np.clip(np.stack([b * .9, (a + b) * .55, a * .9], 2), 0, 1); Image.fromarray((m * 255).astype(np.uint8)).resize((1440, 810), Image.LANCZOS).save(os.path.join(HERE, out), quality=88); print(out)


beside("compare_s1_beads.jpg", ref("steam_m3"), cap("s1-beads"))
beside("compare_s1_gold.jpg", ref("steam_m11"), cap("s1-gold"))
overlay("overlay_s1_beads.jpg", ref("steam_m3"), cap("s1-beads")); overlay("overlay_s1_gold.jpg", ref("steam_m11"), cap("s1-gold"))
beside("compare_s0_lamp.jpg", ref("trailer_67.75s"), cap("s0-left"))
beside("compare_s1b_flash.jpg", ref("trailer_75.5s"), cap("s1b-flash"))
beside("compare_s1b_print.jpg", ref("trailer_88.5s"), cap("s1b-kettle"))
