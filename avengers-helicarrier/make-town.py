"""Makes town.webp, the harbour town seen from straight above: no photograph, every roof is a random rectangle.

    python3 make-town.py <town.webp>

Three things can hum: the tide gate (T.gate), the tall chimney (T.stack) and the lifting bridge (T.bridge). core.js has
their places, as parts of the width and height of the picture. Needs numpy, scipy and Pillow.
"""
import math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, zoom
from scipy.spatial import cKDTree

W, H, S = 1500, 1200, 2
rng = np.random.default_rng(41)
def cloud(size, w=W * S, h=H * S):
    return zoom(rng.random((h // size + 4, w // size + 4)), size, order=1)[:h, :w]

def river(y): return 640 + 190 * np.sin(y / 260 + .6) + (y - 600) * .22          # its middle line, x for each y
def width(y): return 34 + 70 * np.clip((y - 500) / 500, 0, 1) ** 2
def shore(x): return 985 + 60 * np.sin(x / 210) + 26 * np.sin(x / 71 + 2) - (x - 700) * .10   # the sea lies below this line
def wet(x, y): return abs(x - river(y)) < width(y) or y > shore(x)

yy, xx = np.mgrid[0:H * S, 0:W * S] / S
water = (np.abs(xx - river(yy)) < width(yy)) | (yy > shore(xx))
soft = gaussian_filter(water.astype(float), 2)
land = 24 + 26 * cloud(160) + 20 * cloud(30) + 12 * cloud(8)
img = Image.fromarray(np.clip(land, 0, 255).astype("uint8")); d = ImageDraw.Draw(img)

seeds = np.column_stack([rng.uniform(-60, W + 60, 110), rng.uniform(-60, H + 60, 110)])
angle = rng.choice([.32, -.12, .8, .55, -.4], 110) + rng.normal(0, .06, 110)
dense = np.clip(1.35 - np.hypot((seeds[:, 0] - 690) / 640, (seeds[:, 1] - 640) / 480) + rng.normal(0, .3, 110), 0, 1)
tree = cKDTree(seeds)
def quad(x, y, a, w, h, v, dx=0, dy=0):
    c, s = math.cos(a), math.sin(a)
    d.polygon([((x + dx + c * u - s * t) * S, (y + dy + s * u + c * t) * S) for u, t in ((-w, -h), (w, -h), (w, h), (-w, h))], fill=int(np.clip(v, 0, 255)))

for i, (sx, sy) in enumerate(seeds):                                             # fields first, then streets and roofs
    if dense[i] < .3:
        for k in range(9):
            x, y = sx + rng.normal(0, 60), sy + rng.normal(0, 60)
            if not wet(x, y): quad(x, y, angle[i], rng.uniform(14, 48), rng.uniform(10, 30), 34 + rng.random() * 46)
for i, (sx, sy) in enumerate(seeds):
    if dense[i] < .3: continue
    c, s = math.cos(angle[i]), math.sin(angle[i]); bw, bh = rng.uniform(26, 44), rng.uniform(17, 26)
    big = rng.random() < .16
    for gx in np.arange(-190, 190, bw):
        for gy in np.arange(-190, 190, bh):
            x, y = sx + c * gx - s * gy, sy + s * gx + c * gy
            if wet(x, y) or wet(x + 12, y + 8) or wet(x - 12, y - 8) or tree.query((x, y))[1] != i or rng.random() > .35 + dense[i] * .65: continue
            quad(x, y, angle[i], bw / 2 - 3, bh / 2 - 2.4, 52 + rng.random() * 16)
            if big and rng.random() < .5:
                w, h = bw / 2 - 5, bh / 2 - 4; quad(x, y, angle[i], w, h, 8, 3, 3); quad(x, y, angle[i], w, h, 90 + rng.random() * 80)
                for t in np.arange(-w + 3, w, 5): quad(x + c * t, y + s * t, angle[i], .7, h, 70)
                continue
            for u in np.arange(-bw / 2 + 6, bw / 2 - 3, rng.uniform(6, 9)):
                for t in (-1, 1):
                    if rng.random() < .16: continue
                    hx, hy = x + c * u - s * t * bh * .2, y + s * u + c * t * bh * .2; w, h = rng.uniform(2, 3.3), rng.uniform(2, 3.6)
                    v = 70 + 170 * rng.random() ** 2.2
                    quad(hx, hy, angle[i], w, h, 12, 1.8, 1.8); quad(hx, hy, angle[i], w, h, v); quad(hx, hy, angle[i], w, h / 2, v * .72, -s * h * .5, c * h * .5)
def way(points, w, v): d.line([(x * S, y * S) for x, y in points], fill=v, width=int(w * S), joint="curve")
way([(-20, 260), (260, 330), (560, 420), (900, 380), (1240, 250), (1520, 230)], 5, 104)   # the big road, the railway, the quay road
way([(1100, -20), (1010, 300), (1040, 640), (1180, 900), (1300, 960)], 4, 96)
way([(170, -20), (240, 330), (330, 640), (430, 950)], 3.4, 84)
for _ in range(2600):                                                            # trees
    x, y = rng.uniform(0, W), rng.uniform(0, H); r = rng.uniform(1.2, 4)
    d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=int(rng.uniform(14, 34)))
a = np.asarray(img).astype(float)
sea = 9 + 9 * cloud(70) + 5 * cloud(6) + 8 * np.clip((xx * .4 + yy - 1200) / 400, 0, 1)
img = Image.fromarray(np.clip(a * (1 - soft) + sea * soft, 0, 255).astype("uint8")); d = ImageDraw.Draw(img)

rim = [(x, shore(x) - 1) for x in range(430, 1330, 6) if abs(x - river(shore(x))) > width(shore(x)) + 3]
for p, q in zip(rim, rim[1:]):
    if q[0] - p[0] < 8: way([p, q], 2.4, 128)
way([(1010, 880), (1066, 1010), (1040, 1090), (950, 1126)], 6, 122); way([(1010, 880), (1066, 1010), (1040, 1090), (950, 1126)], 2, 180)   # moles
way([(648, 940), (640, 1060), (720, 1120)], 6, 118); way([(648, 940), (640, 1060), (720, 1120)], 2, 172)
for i in range(5): way([(874 + i * 24, 915), (882 + i * 24, 1030)], 2, 120)
for _ in range(120):
    x, y = rng.uniform(870, 1020), rng.uniform(985, 1050); quad(x, y, 1.4 + rng.normal(0, .2), 2.6, .9, 150 + rng.random() * 100)
for _ in range(26):
    x, y = rng.uniform(480, 1300), rng.uniform(1030, 1190); quad(x, y, rng.random() * 3, rng.uniform(3, 7), 1.6, 160 + rng.random() * 80)

gy = 800; gx = float(river(gy)); w = float(width(gy)); lean = -.12                # the tide gate: nine piers and eight steel gates
P = [(gx + (k / 8 - .5) * 2 * (w + 4), gy + (k / 8 - .5) * 2 * (w + 4) * lean) for k in range(9)]
way([P[0], P[-1]], 4, 150)
for k, (x, y) in enumerate(P): quad(x, y, lean, 2.4, 9, 214); quad(x, y, lean, 1.2, 9, 120, 2.4, 0)
for k in range(8):
    (x, y), (u, v) = P[k], P[k + 1]; tip = 5 if k == 5 else 0                      # one of them hangs loose
    way([(x + 2, y - 5 + tip), (u - 2, v - 5 - tip)], 1.6, 236 if k == 5 else 176)
by = 430; bx = float(river(by)); w = float(width(by))                            # the lifting bridge, half open
way([(bx - w - 34, by + 6), (bx - w + 6, by)], 6, 168); way([(bx + w + 34, by - 8), (bx + w - 6, by - 2)], 6, 168)
way([(bx - w + 6, by), (bx - 4, by - 16)], 6, 224); way([(bx + w - 6, by - 2), (bx + 6, by - 18)], 6, 224)
for x in (bx - w + 2, bx + w - 2): quad(x, by, 0, 5, 7, 236); quad(x, by, 0, 5, 7, 10, 7, 7)
sx, sy = 1130, 560                                                               # the chimney, with its long shadow
quad(sx + 6, sy + 4, .32, 46, 30, 74); quad(sx - 22, sy + 16, .32, 13, 9, 150); quad(sx + 30, sy - 8, .32, 11, 14, 132)
way([(sx, sy), (sx + 58, sy + 58)], 5.5, 9)
for r, v in ((7, 238), (4.4, 40)): d.ellipse([(sx - r) * S, (sy - r) * S, (sx + r) * S, (sy + r) * S], fill=v)

img = img.resize((W, H), Image.LANCZOS)
a = np.asarray(img).astype(float); a = a + rng.normal(0, 4, a.shape); glow = gaussian_filter(np.clip(a - 110, 0, 255), 5)
a = np.clip((a + glow * .5) / 255, 0, 1); a = a * (.52 + .48 * np.clip((a - .16) / .3, 0, 1))      # dark ground, light roofs
rgb = np.stack([a * 238 + 9, a * 242 + 12, a * 250 + 18], axis=2)
Image.fromarray(np.clip(rgb, 0, 255).astype("uint8")).save(sys.argv[1], quality=62, method=6)
print("gate", gx / W, gy / H, "stack", sx / W, sy / H, "bridge", bx / W, by / H)
