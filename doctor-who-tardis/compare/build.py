"""Photographs with their perspective corrected, beside captures of the tribute.
   python3 doctor-who-tardis/compare/build.py <folder with the captures of capture.js>   (needs numpy and Pillow, from the root of the repo)"""
import sys
import numpy as np
from PIL import Image, ImageOps, ImageDraw

caps, refs, here = sys.argv[1], "refs/doctor-who-tardis/", "doctor-who-tardis/compare/"

def warp(name, quad, size, bounds):
    """quad: the corners of the glass in the photograph; size: units of the glass; bounds: left, top, width, height around it."""
    w, h = size; dst = [(0, 0), (w, 0), (w, h), (0, h)]; rows, right = [], []
    for (u, v), (x, y) in zip(dst, quad):
        rows += [[u, v, 1, 0, 0, 0, -x * u, -x * v], [0, 0, 0, u, v, 1, -y * u, -y * v]]; right += [x, y]
    m = np.append(np.linalg.solve(np.array(rows, float), np.array(right, float)), 1).reshape(3, 3) @ np.array([[1, 0, -bounds[0]], [0, 1, -bounds[1]], [0, 0, 1]])
    m /= m[2, 2]; photo = ImageOps.exif_transpose(Image.open(refs + name)).convert("RGB")
    return photo.transform(bounds[2:], Image.PERSPECTIVE, tuple(m.flatten()[:8]), Image.BICUBIC)

S1, S2 = (184, 140, 1360, 1256), (176, 76, 1632, 912)
sharp = [(1698, 1037), (2701, 1053), (2679, 1898), (1722, 1818)]
blue = [(415.5, 919), (584, 919), (584, 1056.2), (415.2, 1057.5)]
deep = [(1071.2, 1993.2), (1288.8, 1984.8), (1288, 2290), (1078.4, 2268.8)]
wide = [(1990.8, 913.3), (2901.7, 899.2), (2880, 1443.3), (1990.8, 1413.3)]

def row(out, *images, h=620):
    images = [i.convert("RGB").resize((round(i.width * h / i.height), h), Image.LANCZOS) for i in images]
    sheet = Image.new("RGB", (sum(i.width for i in images) + 10 * (len(images) - 1), h)); x = 0
    for i in images: sheet.paste(i, (x, 0)); x += i.width + 10
    sheet.save(here + out, quality=88)

cap = lambda n, size: Image.open(f"{caps}/{n}.png").convert("RGB").resize(size, Image.LANCZOS)
glass = lambda im, b, w, h: im.crop((b[0], b[1], b[0] + w, b[1] + h))
one, two = cap("s1-rest", S1[2:]), cap("s2-rest", S2[2:])
row("compare_s1_monitor.jpg", warp("s1_cw25.jpg", sharp, (1000, 800), S1), one)
row("compare_s1_blue.jpg", warp("s1_cw17.jpg", deep, (1000, 800), (0, 0, 1000, 800)), glass(one, S1, 1000, 800), warp("s1_cw15.jpg", blue, (1000, 800), (0, 0, 1000, 800)), h=480)
photo = warp("s1_cw25.jpg", sharp, (1000, 800), (0, 0, 1000, 800)); lines = np.maximum(np.asarray(photo).astype(int) - 40, 0) * np.array([1.5, .25, .2]); ours = np.maximum(np.asarray(glass(one, S1, 1000, 800)).astype(int) - np.array([70, 110, 170]), 0) * np.array([.1, 1.6, 2.4])
row("overlay_s1.jpg", Image.fromarray(np.clip(lines + ours, 0, 255).astype("uint8")), h=800)
row("compare_s2_monitor.jpg", warp("s2_cw35.jpg", wide, (1280, 720), S2), two, h=460)
row("compare_s2_places.jpg", two, cap("s2-way", S2[2:]), cap("s2-bench", S2[2:]), h=360)
for n, im in (("photo", warp("s2_cw35.jpg", wide, (1280, 720), (0, 0, 1280, 720))), ("ours", glass(two, S2, 1280, 720))):
    a = np.asarray(im).astype(int); print("s2", n, "burnt", (a.min(2) > 235).mean().round(3), "cyan", ((a[..., 2] - a[..., 0] > 60) & (a[..., 1] > 110)).mean().round(3), "mean", a.mean((0, 1)).round())
for n, im in (("deep", warp("s1_cw17.jpg", deep, (1000, 800), (0, 0, 1000, 800))), ("light", warp("s1_cw15.jpg", blue, (1000, 800), (0, 0, 1000, 800))), ("ours", glass(one, S1, 1000, 800))):
    a = np.asarray(im); m = lambda x, y: "#%02x%02x%02x" % tuple(np.median(a[y - 12:y + 12, x - 12:x + 12].reshape(-1, 3), 0).astype(int)); print("s1", n, "median #%02x%02x%02x" % tuple(np.median(a.reshape(-1, 3), 0).astype(int)), "top left", m(40, 40), "beside", m(345, 330), "low", m(420, 740), "hexagon", m(640, 660), "piece", m(400, 250))
