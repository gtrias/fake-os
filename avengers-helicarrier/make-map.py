"""Makes map.webp, the red map of the glass, from public domain data.

    python3 make-map.py <earth-blue-marble.jpg> <land-50m.json> <map.webp>

The light of the land is NASA's Blue Marble (4096 x 2048, equirectangular); the coasts are Natural Earth, 1:50m,
in TopoJSON (world-atlas). Measured on the rectified film frame: a plain equirectangular map, 4.87 px for each degree
on a glass 1600 px wide, with longitude 0 at x = 711 and latitude 0 at y = 668. Needs numpy, scipy and Pillow.
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, zoom

K, X0, Y0, DEG = 1.25, 711, 668, 4.87          # pixels of the picture for each px of the glass, and the scale of the map
TOP, BOTTOM = 288, 888                          # what the picture covers, in px of the glass
W, H = int(1600 * K), int((BOTTOM - TOP) * K)
marble, land, out = sys.argv[1:4]

x = (np.arange(W) / K - X0) / DEG
y = (Y0 - (np.arange(H) / K + TOP)) / DEG
src = np.asarray(Image.open(marble).convert("RGB")).astype(float) / 255
rows = np.clip(((90 - y) / 180 * src.shape[0]).astype(int), 0, src.shape[0] - 1)
cols = (((x + 180) / 360 * src.shape[1]).astype(int)) % src.shape[1]
light = src[rows][:, cols].mean(axis=2)

topo = json.load(open(land)); s, t = topo["transform"]["scale"], topo["transform"]["translate"]
arcs = [np.cumsum(np.array(a), axis=0) * s + t for a in topo["arcs"]]
mask = Image.new("L", (W, H)); draw = ImageDraw.Draw(mask)
line = Image.new("L", (W, H)); pen = ImageDraw.Draw(line)
def ring(ids):
    p = np.concatenate([arcs[i] if i >= 0 else arcs[~i][::-1] for i in ids])
    a = np.rad2deg(np.unwrap(np.deg2rad(p[:, 0])))                                          # a coast that crosses 180 degrees goes on
    return [[((u + turn) * DEG * K + X0 * K, (Y0 - b * DEG - TOP) * K) for u, b in zip(a, p[:, 1])] for turn in (-360, 0, 360)]
for g in topo["objects"]["land"]["geometries"]:
    for poly in (g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]):
        for i, r in enumerate(poly):
            for p in ring(r):
                if p[0][0] != p[-1][0] and abs(p[0][0] - p[-1][0]) > 300: p = p + [(p[-1][0], H * 3), (p[0][0], H * 3)]   # the far south goes all round
                draw.polygon(p, fill=0 if i else 255); pen.line(p, fill=255, width=2)
m = gaussian_filter(np.asarray(mask) / 255., .7); edge = np.asarray(line) / 255.

rng = np.random.default_rng(12)
def cloud(size, a=1.):
    n = rng.random((H // size + 3, W // size + 3)); z = zoom(n, size, order=3)[:H, :W]
    return a * (z - .5)
yy = np.linspace(TOP, BOTTOM, H)[:, None]; xx = np.linspace(0, 1600, W)[None, :]
haze = np.clip(1.05 - (yy - 300) / 330, 0, 1) ** 1.2                                         # the north is a red sea
haze = haze * (.8 + cloud(90, .5) + cloud(200, .5)) + .2 + .12 * np.clip((yy - 600) / 200, 0, 1)
haze += .55 * np.exp(-((xx - 1225) / 26) ** 2) * np.clip((yy - 560) / 160, 0, 1) * np.clip((885 - yy) / 60, 0, 1)   # upright bar of light
haze += .30 * np.exp(-((xx - 960) / 60) ** 2) * np.clip((yy - 640) / 160, 0, 1)
band = np.exp(-((yy - 296) / 9) ** 2) * .35 + np.exp(-((yy - 322) / 5) ** 2) * .22
haze += band
sea = np.clip(haze, 0, 1.25)
l = np.clip((light - .16) / .62, 0, 1.2) ** .95
l *= 1 - .5 * np.clip((x[None, :] - 15) / 30, 0, 1) * np.clip((420 - yy) / 60, 0, 1)                              # the far north-east is darker in the film
ground = l * (1.0 + .5 * cloud(9, 1) + .5 * cloud(4, 1)) + .10 + .12 * cloud(40, 1) + band * .6
ground *= .84 - .16 * np.clip((400 - yy) / 60, 0, 1)
n = np.clip((430 - yy) / 60, 0, 1); ground = np.clip(ground, 0, 2); ground = ground * (1 - n) + ground ** 1.9 * n                # the north is spots of light with dark between them
ground = np.clip(ground + gaussian_filter(edge, 14 * K) * .35 * (yy > 620), 0, 1.25)
v = sea * .5 * (1 - m) + ground * m
v += gaussian_filter(edge, .9) * .42 + gaussian_filter(edge, 3.4) * .55
v *= .93 + .07 * ((np.arange(H) // 2) % 2)[:, None]                                          # the weave of a screen
v = np.clip(v, 0, 1.3)
stops = np.array([0, .12, .35, .6, .82, 1.05, 1.3])
ramp = np.array([[13, 17, 24], [34, 15, 24], [98, 18, 36], [160, 24, 46], [204, 62, 84], [232, 140, 152], [250, 214, 218]])
rgb = np.stack([np.interp(v, stops, ramp[:, c]) for c in range(3)], axis=2)
Image.fromarray(rgb.round().astype("uint8")).save(out, quality=74, method=6)
