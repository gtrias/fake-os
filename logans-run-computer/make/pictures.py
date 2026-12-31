"""Compiles room.c and people.c, runs them and writes the pictures of the page. Needs gcc, numpy, scipy and Pillow.
   python3 make/pictures.py [work folder with .f32 files that are already there]
   The lamp groups are saved as steps: each file adds what its group adds to the ones before, so that all of them together are exact."""
import os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "pictures")
work = sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp(); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(1)


def render(tool, name, *args):
    raw = os.path.join(work, name + ".f32")
    if not os.path.exists(raw):
        exe = os.path.join(work, tool)
        subprocess.check_call(["gcc", "-O3", "-march=native", "-ffast-math", "-fopenmp", "-o", exe, os.path.join(HERE, tool + ".c"), "-lm"])
        subprocess.check_call([exe, *map(str, args), raw])
    return np.fromfile(raw, np.float32)


def tone(x): return np.clip(x, 0, 1.15) ** (1 / 2.2) / 1.15 ** (1 / 2.2)


def save(name, a, quality=84): Image.fromarray((np.clip(a + (rng.random(a.shape) - .5) / 255, 0, 1) * 255 + .5).astype("uint8")).save(os.path.join(OUT, name + ".webp"), quality=quality, method=6)


W, H = 1920, 802
for name in ("hall", "tray"):
    a = render("room", name, name, W, 48).reshape(H, W, 7, 3).astype(np.float64); a[:, :, 0] += a[:, :, 1]
    # light spreads a little in the film: a soft edge around what shines
    for g in (0, 2, 3, 4, 5, 6): a[:, :, g] = a[:, :, g] * .94 + .045 * gaussian_filter(a[:, :, g], (5, 5, 0)) + .02 * gaussian_filter(a[:, :, g], (28, 28, 0))
    total = np.zeros((H, W, 3))
    for g, part in ((0, "house"), (2, "white"), (3, "amber"), (4, "cyan"), (5, "red"), (6, "day")):
        before = tone(total); total = total + a[:, :, g]
        if part == "day" and name == "tray": continue
        save(f"{name}-{part}", tone(total) - before if g else tone(total))

# the scanned head: once in green with red above and blue below, once in red from the side
w, h = 1000, 802
def head(side):
    a = render("people", side, side, w, h, 3).reshape(h, w, 4); hair = np.clip(1 - abs(a[..., 2] * 4 - 2), 0, 1) * a[..., 3]
    return a[..., 0] * (1 - .95 * hair) + a[..., 1] * .10, a[..., 3]
y, x = np.mgrid[0:h, 0:w]
def spot(cx, cy, rx, ry): return np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) ** 2)
l, cover = head("front")
dark = 1 - .80 * (spot(410, 337, 19, 13) + spot(546, 337, 19, 13)) - .5 * (spot(405, 297, 48, 9) + spot(552, 297, 48, 9)) - .35 * spot(478, 478, 58, 8)
l = gaussian_filter(np.clip(l * dark, 0, 1) ** .60, 5); fade = gaussian_filter(cover, 10)
red = np.clip((250 - y) / 130, 0, 1); blue = np.clip((y - 560) / 90, 0, 1); green = (1 - red) * (1 - blue)
rgb = np.stack([l * (.30 * green + .20 * red * cover), l * (.90 * green + .40 * blue), l * (.10 * green + 1.05 * blue)], 2) + np.stack([red * fade * .12, 0 * x, blue * fade * .10], 2)
save("scan-green", rgb * np.clip((h - 30 - y) / 90, 0, 1)[..., None], 86)
l, cover = head("side"); dark = 1 - .75 * spot(327, 338, 14, 13) - .45 * spot(322, 300, 34, 9)
l = gaussian_filter(np.clip(l * dark, 0, 1) ** .85, 2.2); near = np.clip(1.25 - (x - 250) / 420, .10, 1)
l = l * near; save("scan-red", np.stack([l * .98, l * l * .22, l * l * .10], 2) * np.clip((h - 20 - y) / 120, 0, 1)[..., None], 86)

# the callers: coat, skin, hair, trousers
COATS = [(.62, .74, .60), (.72, .58, .70), (.50, .62, .74), (.76, .66, .46)]; SKIN = [(.62, .40, .28), (.86, .64, .52), (.80, .58, .45), (.40, .26, .18)]; HAIR = [(.07, .05, .05), (.62, .60, .58), (.30, .16, .08), (.10, .09, .09)]
for k in range(4):
    a = render("people", str(k), k, 400, 720, 3).reshape(720, 400, 4); m = np.rint(a[..., 2] * 4 / np.maximum(a[..., 3], .01)); c = np.zeros((720, 400, 3))
    for i, col in ((1, SKIN[k]), (2, HAIR[k]), (3, COATS[k]), (4, (.12, .12, .14))): c[m == i] = np.array(col) ** 2.2
    v = (np.clip(c * (a[..., 0] * 1.5)[..., None] + a[..., 1][..., None] * .05, 0, 1)) ** (1 / 2.2) ; v = gaussian_filter(v, (.8, .8, 0))
    Image.fromarray((np.dstack([np.clip(v, 0, 1), np.clip(gaussian_filter(a[..., 3], .7), 0, 1)]) * 255).astype("uint8")).save(os.path.join(OUT, f"caller-{k}.webp"), quality=84, method=6)
