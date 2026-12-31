"""Makes the bodies of the two cameras of LATENT: ../frame-a.webp and ../frame-b.webp, 1920 x 1080 with a clear window.
   Places and sizes are measured on the two reference stills; every ornament is drawn here: waves and kelp, a shell,
   a lantern flower. Needs Pillow, numpy and scipy. The page needs none of this.  python3 frames.py [--out DIR] [a|b]"""
import argparse, math, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.spatial import cKDTree

W, H, S = 1920, 1080, 2
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)
YY, XX = np.mgrid[0:H * S, 0:W * S].astype(np.float32) / S
hexa = lambda s: (np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255) ** 2.2


def noise(sx, sy=None, seed=0):
    """Smooth noise around 0, one is its usual size; sx, sy in px of the picture."""
    sy = sy or sx; r = np.random.default_rng(seed); k = max(1, int(min(sx, sy) * S / 2.5))
    a = r.standard_normal((H * S // k + 8, W * S // k + 8)).astype(np.float32); a = nd.gaussian_filter(a, (sy * S / k, sx * S / k)); a /= a.std()
    return a[:H * S, :W * S] if k == 1 else nd.zoom(a, k, order=1)[:H * S, :W * S]


def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


class Relief:
    def __init__(self): self.z = np.zeros((H * S, W * S), np.float32); self.c = np.zeros((H * S, W * S, 3), np.float32); self.line = np.zeros((H * S, W * S), np.float32)

    def mask(self, draw):
        im = Image.new("L", (W * S, H * S)); draw(Pen(ImageDraw.Draw(im))); return np.asarray(im) > 127

    def plate(self, m, z, colour, bevel=4, tex=None, dark=1.0, round_=False):
        """A flat piece at height z with a bevelled edge. tex: extra height; its light parts are worn."""
        ys, xs = np.nonzero(m)
        if not len(ys): return
        b = (slice(max(ys.min() - 4, 0), ys.max() + 5), slice(max(xs.min() - 4, 0), xs.max() + 5)); mm = m[b]
        d = nd.distance_transform_edt(np.pad(mm, 1, mode="edge"))[1:-1, 1:-1].astype(np.float32) / S; t = np.clip(d / bevel, 0, 1); h = np.sqrt(1 - (1 - t) ** 2) if round_ else t * t * (3 - 2 * t)
        zz = z + h * bevel * .8 + (tex[b] if tex is not None else 0); self.z[b][mm] = zz[mm]; col = colour[b] if isinstance(colour, np.ndarray) and colour.ndim == 3 else np.broadcast_to(colour, mm.shape + (3,)); self.c[b][mm] = (col * dark)[mm]
        self.line[b][mm] = 0; edge = np.exp(-(d / 1.3) ** 2); self.line[b][mm] = np.maximum(self.line[b], edge)[mm]

    def stroke(self, pts, wid, z, colour, thick=.9, grooves=(-.35, .05, .42)):
        """A rounded ribbon with engraved lines along it. pts: middle line; wid: half width at each point."""
        pts = np.asarray(pts, np.float32); wid = np.asarray(wid, np.float32); m = wid.max() + 3
        x0, x1 = max(int((pts[:, 0].min() - m) * S), 0), min(int((pts[:, 0].max() + m) * S), W * S); y0, y1 = max(int((pts[:, 1].min() - m) * S), 0), min(int((pts[:, 1].max() + m) * S), H * S)
        if x1 <= x0 or y1 <= y0: return
        b = (slice(y0, y1), slice(x0, x1)); g = np.stack([XX[b].ravel(), YY[b].ravel()], 1); d, i = cKDTree(pts).query(g, distance_upper_bound=m); ok = np.isfinite(d); i = np.where(ok, i, 0)
        t = np.gradient(pts, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-6; r = g - pts[i]; side = r[:, 0] * -t[i, 1] + r[:, 1] * t[i, 0]; w = wid[i]; u = np.where(ok, side / np.maximum(w, .3), 9); inside = (np.abs(d / np.maximum(w, .3)) < 1) & ok
        u = np.clip(u, -1, 1); s = i / len(pts); h = np.sqrt(np.maximum(0, 1 - u * u)) * np.minimum(w, 11) * thick
        for k, gr in enumerate(grooves): h -= np.minimum(w, 8) * .20 * np.exp(-((u - gr - .10 * np.sin(s * 9 + k * 2)) / .075) ** 2) * smooth(2.5, 6, w)
        lum = .70 + .30 * np.sin(u * 7 + s * 14 + np.sin(s * 31)) * .5 + .28 * (1 - np.abs(u)); shp = XX[b].shape; ins = inside.reshape(shp); self.z[b][ins] = (z + h).reshape(shp)[ins]; self.c[b][ins] = (np.asarray(colour)[None] * lum[:, None]).reshape(shp + (3,))[ins]; e = np.exp(-(((1 - np.abs(u)) * w) / 1.2) ** 2).reshape(shp); self.line[b][ins] = e[ins]


class Pen:
    def __init__(self, d): self.d = d
    def rect(self, x0, y0, x1, y1, r=0): self.d.rounded_rectangle([x0 * S, y0 * S, x1 * S - 1, y1 * S - 1], r * S, fill=255)
    def poly(self, p): self.d.polygon([(x * S, y * S) for x, y in p], fill=255)
    def disc(self, x, y, r, ry=None): ry = ry or r; self.d.ellipse([(x - r) * S, (y - ry) * S, (x + r) * S, (y + ry) * S], fill=255)
    def hole(self, x, y, r): self.d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=0)
    def hrect(self, x0, y0, x1, y1, r=0): self.d.rounded_rectangle([x0 * S, y0 * S, x1 * S - 1, y1 * S - 1], r * S, fill=0)


def ribbon(x, y, a, segs, w, tip=.12, tail=.25, step=1.0):
    """A line drawn like a wave: it leaves (x, y) at a degrees (0 right, 90 up), and each segment (length, turn per 100 px at
       its start and end, in degrees) bends it. Half width w in the middle, thin at the start (tail) and the end (tip)."""
    a = math.radians(a); p = [(x, y)]
    for l, k0, k1 in segs:
        n = max(2, int(l / step))
        for i in range(n): a += math.radians(k0 + (k1 - k0) * i / n) * l / n / 100; x += math.cos(a) * l / n; y -= math.sin(a) * l / n; p.append((x, y))
    t = np.linspace(0, 1, len(p)); wid = w * smooth(0, tail, t) ** .8 * (1 - smooth(1 - tip, 1, t) * .55) * (.82 + .18 * np.sin(t * 5)) + .5
    return np.array(p), wid


def smoothline(p, n=90):
    p = np.array(p, float); q = []; P = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n // (len(p) - 1), endpoint=False): q.append(.5 * ((2 * P[i]) + (-P[i - 1] + P[i + 1]) * t + (2 * P[i - 1] - 5 * P[i] + 4 * P[i + 1] - P[i + 2]) * t * t + (-P[i - 1] + 3 * P[i] - 3 * P[i + 1] + P[i + 2]) * t ** 3))
    return np.array(q)


def flip(p, about=959): q = np.array(p, float); q[:, 0] = 2 * about - q[:, 0]; return q


def hatch(angle, gap, seed, wave=6):
    """Engraved lines, like the grain of a board cut across. Height, about -1 to 0."""
    a = math.radians(angle); n = noise(46, 46, seed); u = XX * math.sin(a) + YY * math.cos(a) + wave * n + 14 * np.sin(XX * math.cos(a) / 60 + n); f = u / gap - np.floor(u / gap); k = noise(18, 18, seed + 1)
    return -np.exp(-((f - .5) / (.10 + .035 * k)) ** 2) * smooth(-1.2, .3, noise(30, 14, seed + 2))


def finish(R, window, keep, vignette, warm, light=(-.42, -.62, .66), gain=1.0, seed=3):
    z = nd.gaussian_filter(R.z, .7); gy, gx = np.gradient(z * S * .55); n = np.stack([-gx, -gy, np.ones_like(gx)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True); l = np.array(light); l = l / np.linalg.norm(l)
    dif = np.clip(n @ l, 0, 1); hv = l + np.array([0, 0, 1]); hv /= np.linalg.norm(hv); spec = np.clip(n @ hv, 0, 1) ** 26
    ao = np.ones_like(z)
    for s, k in ((3, .10), (9, .055), (24, .02)): ao -= k * np.clip(nd.gaussian_filter(z, s * S / 2) - z, 0, 14)
    ao = np.clip(ao, .12, 1.15); dirt = .78 + .20 * noise(26, 26, seed) + .13 * noise(5, 5, seed + 1); scratch = np.clip(noise(26, .8, seed + 2) - 1.9, 0, 1) * .35
    c = R.c * (((.30 + .95 * dif) * ao * np.clip(dirt, .3, 1.5) + scratch * .4) * (1 - .82 * R.line))[..., None] + (spec * ao * .16)[..., None] * np.array([1, .88, .68]) * (.4 + R.c.max(2, keepdims=True) * 2.2)
    speck = noise(1.1, 1.1, seed + 4); col = np.stack([noise(1.4, 1.4, seed + 5 + i) for i in range(3)], 2); c = c * (1 + .13 * speck[..., None] + .10 * col) * vignette[..., None] * np.array(warm) * gain
    c = np.clip(c, 0, 1) ** (1 / 2.2); c = np.clip(c + .55 * (c * c * (3 - 2 * c) - c) - .045, 0, 1); x0, y0, x1, y1, r = window
    a = R.mask(lambda p: (p.rect(0, 0, W, H), p.hrect(x0, y0, x1, y1, r))).astype(np.float32); a = np.maximum(a, keep); inside = nd.distance_transform_edt(a < .5) / S; a = np.maximum(a, np.where(a < .5, .85 * np.exp(-inside / 5) + .30 * np.exp(-inside / 26), 0))
    c = np.where((a < .999)[..., None], c * 0 + .004, c); im = np.dstack([c, np.clip(a, 0, 1)]); im = im.reshape(H, S, W, S, 4).mean((1, 3)); return Image.fromarray((im * 255 + .5).astype(np.uint8), "RGBA")


def edges(k=1.0): return (1 - .93 * smooth(300, 20, XX) * k) * (1 - .93 * smooth(1620, 1900, XX) * k) * (.45 + .55 * smooth(-60, 130, YY))


def lamp_a(R, x, y):
    iron, pale = hexa("#4c4238"), hexa("#8f7f66"); R.plate(R.mask(lambda p: p.poly([(x - 12, y + 60), (x + 12, y + 60), (x, y + 78)])), 6, iron, 3)
    R.plate(R.mask(lambda p: p.disc(x, y, 67)), 6, iron, 7, round_=True); R.plate(R.mask(lambda p: p.disc(x, y, 55)), 5, hexa("#060504"), 2)
    d = np.hypot(XX - x, YY - y); an = np.degrees(np.arctan2(YY - y, XX - x)); off = np.abs((an + 45) % 90 - 45)
    for r in (24, 35, 46): R.plate((np.abs(d - r) < 2.9) & (off < 34), 5, pale, 2.4, round_=True)
    for k in (45, 135): a = math.radians(k); R.plate((np.abs((XX - x) * math.sin(a) - (YY - y) * math.cos(a)) < 5) & (d < 56), 7, iron, 3, round_=True)
    R.plate(R.mask(lambda p: p.disc(x, y, 15)), 9, hexa("#6e6152"), 6, round_=True); R.plate(R.mask(lambda p: p.disc(x, y, 4)), 10, iron, 2)


def ring(R, x, y, ro, ri, z=8, col="#3a312a"):
    R.plate(R.mask(lambda p: (p.disc(x, y, ro), p.hole(x, y, ri))), z, hexa(col), 6, round_=True); R.plate(R.mask(lambda p: p.disc(x, y, ri)), 1, hexa("#0a0807"), 2)


def frame_a():
    R = Relief(); mid = 959; both = lambda f: (f(lambda v: v), f(lambda v: 2 * mid - v))
    box = lambda p, g, x0, y0, x1, y1, r=0: p.rect(min(g(x0), g(x1)), y0, max(g(x0), g(x1)), y1, r)
    oak, bark, bronze, pale, brown = hexa("#6d6350"), hexa("#4a3f31"), hexa("#a08d6e"), hexa("#b3a78b"), hexa("#66533a")
    h1, h2, h3 = hatch(28, 19, 11), hatch(-24, 17, 14), hatch(24, 14, 17); grain = noise(40, 1.6, 21) * .35
    R.plate(np.ones_like(R.z, bool), -6, hexa("#1b1510"), 4, noise(60, 60, 5) * 1.2)
    R.plate(R.mask(lambda p: p.rect(118, -20, 1800, 1100, 30)), 0, bark, 6, grain)
    for g, h, k in ((lambda v: v, h1, h2), (lambda v: 2 * mid - v, h1[:, ::-1], h2[:, ::-1])):
        R.plate(R.mask(lambda p: box(p, g, 119, 474, 199, 1100, 5)), 2, oak * .72, 5, h * 2.6 + grain); R.plate(R.mask(lambda p: box(p, g, 201, 474, 326, 1100, 5)), 3, oak, 5, k * 2.8 + grain)
        # recess of the waves, and its raised lip
        R.plate(R.mask(lambda p: (p.poly([(g(x), y) for x, y in ((130, 130), (165, 96), (332, 96), (332, 560), (300, 520), (258, 500), (212, 470), (150, 474), (130, 440))]))), -5, hexa("#231c14"), 4, noise(16, 16, 31) * .8)
        R.plate(R.mask(lambda p: p.poly([(g(x), y) for x, y in ((332, 540), (300, 500), (326, 590), (330, 600))])), 2, oak, 3)
    # top board and its inlays
    R.plate(R.mask(lambda p: p.rect(330, -20, 2 * mid - 330, 118)), 2, brown * 1.15, 4, grain * 1.3)
    R.plate(R.mask(lambda p: p.rect(440, 21, 2 * mid - 440, 48, 13)), 0, hexa("#5d5348"), 5, h3 * 2.2, round_=True); R.plate(R.mask(lambda p: p.rect(362, 65, 2 * mid - 362, 109, 7)), 1, hexa("#6b5c4c"), 5, h3 * 2.4 + grain, round_=True)
    for x0, y0, y1 in ((735, -20, 27), (780, 41, 69), (715, 81, 111)): R.plate(R.mask(lambda p: p.rect(x0, y0, 2 * mid - x0, y1, 13)), 5, pale * 1.0, 6, noise(3, 3, 41) * .22 - np.clip(noise(8, 8, 42) - 1.3, 0, 1) * 1.5, round_=True)
    for x in (846, 1072): R.plate(R.mask(lambda p: p.rect(min(x, x), 88, x + 1, 90)), 5, bark, 1)
    # bottom board
    R.plate(R.mask(lambda p: p.rect(326, 958, 2 * mid - 326, 1044, 4)), 1, oak, 4, h1 * 2.6 + grain); R.plate(R.mask(lambda p: p.rect(326, 1046, 2 * mid - 326, 1062, 3)), 3, brown * .8, 4, grain); R.plate(R.mask(lambda p: p.rect(326, 1064, 2 * mid - 326, 1100, 3)), 1, brown * .6, 4, grain)
    # lip and black rim around the glass
    R.plate(R.mask(lambda p: p.rect(319, 108, 2 * mid - 319, 969, 20)), 5, hexa("#8c7d63"), 5, grain, round_=True); R.plate(R.mask(lambda p: p.rect(329, 117, 2 * mid - 329, 960, 16)), 0, hexa("#030201"), 5, noise(3, 3, 51) * .15); R.plate(R.mask(lambda p: p.rect(357, 137, 2 * mid - 357, 941, 11)), 2, hexa("#6a5a40"), 1.5)

    # waves and kelp at the sides
    def wave(*a, z=4, col=bronze, **k):
        p, w = ribbon(*a, **k); R.stroke(p, w, z, col); R.stroke(flip(p), w, z, col)
    dim = bronze * .55
    def kelp(pts, w, z=5, col=bronze, tip=.42):
        """A frond through these points, from its foot to its head."""
        p = smoothline(pts, 320); t = np.linspace(0, 1, len(p)); ww = w * (.10 + .90 * smooth(0, .55, t)) * (1 - (1 - tip) * smooth(.62, 1, t)) + .4; R.stroke(p, ww, z, col); R.stroke(flip(p), ww, z, col)
    kelp([(150, 462), (138, 400), (133, 330), (138, 260), (150, 196), (152, 150)], 6, 1, dim, .1); kelp([(322, 452), (329, 392), (318, 338), (326, 288), (318, 214), (328, 152), (322, 108)], 6, 1, dim, .1); kelp([(232, 470), (206, 420), (222, 360), (206, 300), (238, 252), (246, 196), (270, 150), (262, 108)], 7, 1, dim, .1)
    kelp([(272, 300), (252, 262), (262, 222), (288, 190), (296, 150), (282, 106)], 9, 3, bronze * .85, .05); kelp([(196, 338), (214, 300), (246, 268), (256, 236), (246, 206)], 8, 3, bronze * .8, .05); kelp([(300, 300), (312, 262), (306, 224), (318, 186), (314, 146)], 6, 3, bronze * .8, .05)
    kelp([(330, 596), (316, 508), (286, 462), (244, 446), (200, 458), (164, 440), (148, 402), (166, 368), (200, 366), (214, 392), (196, 412), (180, 396)], 14)
    kelp([(326, 540), (304, 470), (268, 420), (238, 372), (244, 322), (280, 298), (314, 316), (312, 350), (286, 358), (276, 336)], 14)
    kelp([(236, 372), (212, 338), (172, 306), (148, 256), (148, 194), (176, 146), (222, 136), (252, 166), (242, 204), (210, 206), (202, 180)], 16)
    kelp([(318, 480), (322, 440), (306, 404), (318, 376)], 6, 4, bronze * .9, .1); kelp([(176, 300), (190, 262), (180, 230)], 6, 6, bronze * .9, .1)
    for x, y, r in ((286, 390, 8), (184, 336, 7), (300, 420, 5), (226, 236, 6), (166, 460, 6), (270, 268, 6), (226, 418, 6)):
        for q in (x, 2 * mid - x): R.plate(R.mask(lambda p: p.disc(q, y, r)), 6, bronze, r, round_=True)  # the small bladders of the weed
    # corner over the waves
    wave(388, 96, 176, [(90, -30, -60), (70, -120, -240), (46, -330, -620)], 9, z=5, col=brown * 1.3); wave(330, 110, 150, [(80, -20, 60), (60, 90, 190)], 9, z=5, col=brown * 1.25); wave(210, 60, 60, [(60, -100, -260), (50, -330, -700)], 7, z=4, col=brown * .8); wave(230, 24, 20, [(90, -20, 60), (90, 20, -90)], 7, z=4, col=brown); wave(372, 8, 250, [(60, 90, 160), (60, 190, 260)], 6, z=4, col=brown)
    # small wave half way, and the one that holds the lens
    wave(320, 830, 108, [(50, 60, 120), (56, 160, 60), (60, -60, -90), (30, -60, 20)], 11, z=5); wave(316, 818, 140, [(44, 10, 90), (56, 60, -60), (54, -30, 20)], 8, z=6); wave(306, 800, 118, [(40, 120, 220), (34, 260, 380)], 6, z=6)
    for a in ((360, 1040, 196, [(60, -60, -90), (50, -40, 60), (54, 40, 20)]), (352, 1046, 172, [(54, -90, -120), (50, 40, 90), (30, 20, 0)])):
        p, w = ribbon(*a, 13); R.stroke(p, w, 5, bronze); R.stroke(flip(p), w * .8, 5, bronze * .55)
    arc = np.array([(409 + 68 * math.cos(t), 968 + 68 * math.sin(t)) for t in np.linspace(.2, 2.5, 80)]); R.stroke(arc, 5 + 2 * np.sin(np.linspace(0, 3.1, 80)), 5, bronze * .8)
    # faint outer waves in the dark
    wave(40, 930, 80, [(110, 60, -90), (110, -120, 100), (90, 120, 240)], 16, z=0, col=dim); wave(96, 700, 110, [(90, -40, 100), (90, 60, -200), (60, -300, -500)], 13, z=0, col=dim)

    # the shell at the bottom
    for s in (1, -1):
        m = lambda q: q if s > 0 else flip(q)
        for a, w in (((800, 1078, 118, [(60, -60, -120), (60, -160, -300), (50, -400, -760)]), 15), ((850, 1084, 112, [(60, -40, -160), (56, -210, -420), (44, -520, -900)]), 13), ((748, 1086, 80, [(40, -30, -140), (50, -240, -460), (36, -560, -900)]), 13), ((872, 1000, 128, [(40, -60, -240), (44, -340, -760)]), 9), ((900, 962, 160, [(30, 60, 200), (34, 320, 700)]), 7), ((786, 1032, 60, [(40, 20, -130), (40, -260, -620)]), 9)):
            p, ww = ribbon(*a, w); R.stroke(m(p), ww, 6, bronze * (1.05 if w > 10 else .85))
    shell = smoothline([(858, 1068), (846, 1022), (872, 976), (918, 954), (959, 948), (1000, 954), (1046, 976), (1072, 1022), (1060, 1068)], 200); R.plate(R.mask(lambda p: p.poly([(x, y) for x, y in shell] + [(1010, 1078), (908, 1078)])), 9, hexa("#7b5e40") * .42, 14, round_=True)
    ang = np.arctan2(959 - XX, 1092 - YY); rr = np.hypot(XX - 959, YY - 1092); m = R.mask(lambda p: p.poly([(959 + (x - 959) * .86, 1078 + (y - 1078) * .88) for x, y in shell] + [(1000, 1078), (918, 1078)])); rib = np.abs(np.sin(ang * 9.5)); R.plate(m, 13, hexa("#8a6a48") * .42, 6, rib * 7 * smooth(25, 110, rr) + np.sin(rr / 5.5) * .5); R.plate(R.mask(lambda p: p.disc(959, 1088, 34)), 20, bronze, 12, round_=True)

    for x, y in ((174, 496), (219, 490), (314, 607), (311, 966)): 
        for q in (x, 2 * mid - x): R.plate(R.mask(lambda p: p.disc(q, y, 6)), 0, hexa("#15100c"), 2)
    lamp_a(R, 958, 72); ring(R, 408.7, 968.5, 63, 49)
    # sign of the film
    tag = lambda k: [(1247 + k, 998), (1262 + k, 986 + k * .6), (1282 + k * .5, 981 + k * .6), (1290, 973 + k), (1514, 973 + k), (1522 - k * .5, 981 + k * .6), (1544 - k, 986 + k * .6), (1559 - k, 998), (1544 - k, 1011 - k * .6), (1522 - k * .5, 1016 - k * .6), (1514, 1024 - k), (1290, 1024 - k), (1282 + k * .5, 1016 - k * .6), (1262 + k, 1011 - k * .6)]
    R.plate(R.mask(lambda p: p.poly(tag(0))), 5, hexa("#7d5a3c"), 2.5); R.plate(R.mask(lambda p: p.poly(tag(3))), 4, hexa("#0d0a08"), 2)
    R.plate(R.mask(lambda p: p.poly([(1286, 987), (1322, 983), (1322, 1012), (1284, 1015)])), 5, hexa("#77726a"), 2, noise(5, 5, 61) * .4)
    return finish(R, (360, 139, 2 * mid - 360, 938, 9), R.mask(lambda p: (p.disc(958, 72, 67), p.poly([(946, 132), (970, 132), (958, 150)]), p.disc(408.7, 968.5, 63))).astype(np.float32), edges(), (1.03, 1.07, 1.18), gain=1.0)


def frame_b():
    R = Relief(); mid = 960; steel, wood, slate = hexa("#8d8069") * .52, hexa("#43382b") * .34, hexa("#4e4e4d")
    worm = np.tanh((nd.gaussian_filter(rng.standard_normal((H * S, W * S)).astype(np.float32), 3.9 * S / 2) * 13.5 - nd.gaussian_filter(rng.standard_normal((H * S, W * S)).astype(np.float32), 7.5) * 9) * 1.0); worm = np.abs(nd.gaussian_filter(worm, .8)) * 4.6
    ribs = hatch(48, 23, 71, 14) * 3.4; ribs2 = ribs[:, ::-1]; grain = noise(1.6, 40, 72) * .3; blot = .74 + .34 * noise(34, 34, 73)
    R.plate(np.ones_like(R.z, bool), -8, hexa("#14110d"), 4, noise(60, 60, 5) * 1.2)
    both = (lambda v: v, lambda v: 2 * mid - v); box = lambda p, g, x0, y0, x1, y1, r=0: p.rect(min(g(x0), g(x1)), y0, max(g(x0), g(x1)), y1, r); poly = lambda p, g, q: p.poly([(g(x), y) for x, y in q])
    for g, rb in zip(both, (ribs, ribs2)):
        R.plate(R.mask(lambda p: box(p, g, 74, 30, 150, 470, 6)), -4, steel * .10, 5, worm * .7); R.plate(R.mask(lambda p: box(p, g, 146, 20, 306, 1100, 4)), -2, wood, 5, rb); R.plate(R.mask(lambda p: box(p, g, 150, 20, 158, 1100)), 0, slate * .4, 2)
    R.plate(R.mask(lambda p: p.rect(300, -20, 2 * mid - 300, 30)), 0, slate * .35, 4, noise(40, 2, 74) * .4); R.plate(R.mask(lambda p: p.rect(300, 30, 2 * mid - 300, 86)), -4, wood * .8, 5, np.where(XX < mid, ribs, ribs2)); R.plate(R.mask(lambda p: p.rect(300, 960, 2 * mid - 300, 1100)), -2, wood * .85, 5, np.where(XX < mid, ribs2, ribs)); R.plate(R.mask(lambda p: p.rect(486, 1038, 2 * mid - 486, 1046, 2)), 2, slate * .8, 3); R.plate(R.mask(lambda p: p.rect(486, 964, 2 * mid - 486, 971, 2)), 2, slate * .7, 3)
    for x0, y0, x1, y1, z, c in ((300, 92, 1620, 986, 1, slate * .16), (309, 100, 1611, 978, 2, slate * .22), (344, 118, 1576, 962, -2, hexa("#0b0a09")), (352, 128, 1568, 950, 0, hexa("#5c4526")), (355, 131, 1565, 947, -3, hexa("#0a0908"))): R.plate(R.mask(lambda p: p.rect(x0, y0, x1, y1, 4)), z, c, 3, grain + noise(30, 30, 75) * .25)
    R.plate(R.mask(lambda p: p.rect(330, 97, 2 * mid - 330, 114, 2)), 3, slate * 1.7, 3, grain); R.plate(R.mask(lambda p: p.rect(361, 141, 2 * mid - 361, 940, 3)), 0, hexa("#94702f"), 1.2)
    # beaten metal at the corners, torn like a coast
    r = np.random.default_rng(5)
    def coast(pts, amp=5):
        q = []
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(2, int(math.hypot(x1 - x0, y1 - y0) / 13))
            for i in range(n): t = i / n; q.append((x0 + (x1 - x0) * t + r.normal(0, amp * .4), y0 + (y1 - y0) * t + r.normal(0, amp * .4)))
        return smoothline(q, len(q) * 6)
    corner = coast([(152, 520), (150, 400), (150, 180), (146, 60), (110, 10), (120, -30)], 3).tolist() + [(120, -30), (716, -30)] + coast([(716, -30), (708, 22), (690, 34), (694, 60), (668, 72), (656, 88), (640, 82), (622, 108), (520, 112), (360, 112), (310, 116), (300, 150), (300, 300), (298, 420), (296, 444), (276, 438), (268, 462), (262, 500), (238, 516), (214, 500), (196, 462), (182, 440), (168, 456)], 4).tolist()
    for g in both:
        col = (steel[None, None] * np.clip(blot, .35, 1.4)[..., None] * (.62 + .13 * worm[..., None])); m = R.mask(lambda p: poly(p, g, corner)); R.plate(m, 4, col, 4, worm)
        for x, y in ((174, 478), (700, 14), (226, 500)): R.plate(R.mask(lambda p: p.disc(g(x), y, 5)), 6, wood * .4, 2)
        # four leaves on a pin at the corner of the glass
        for a in (45, 135, 225, 315): t = math.radians(a - 45); c, s = math.cos(t), math.sin(t); R.plate(R.mask(lambda p: poly(p, g, [(296 + c * u - s * w, 118 + s * u + c * w) for u, w in ((6, 0), (18, 7), (34, 5), (46, 0), (34, -5), (18, -7))])), 9, hexa("#26221d"), 4, round_=True)
        R.plate(R.mask(lambda p: p.disc(g(296), 118, 8)), 12, hexa("#4b4133"), 6, round_=True)
        rail = smoothline([(158, 818), (166, 840), (170, 900), (170, 1000), (182, 1048), (214, 1060), (372, 1062)], 160); rail[:, 0] = [g(x) for x in rail[:, 0]]; R.stroke(rail, np.full(len(rail), 2.2), 2, hexa("#8d6c3c"), grooves=()); arc = smoothline([(80, 1060), (84, 980), (112, 912), (158, 880)], 120); arc[:, 0] = [g(x) for x in arc[:, 0]]; R.stroke(arc, 3 + 4 * np.sin(np.linspace(0, 3.1, len(arc))), 1, hexa("#4a3a26"), grooves=())
    metal = steel[None, None] * np.clip(blot, .4, 1.3)[..., None] * (.60 + .13 * worm[..., None])
    # the lantern flower: a crest without a face
    half = [(0, -30), (74, -30), (84, 6), (106, 44), (106, 66), (78, 62), (74, 98), (52, 118), (34, 130), (26, 158), (0, 170)]; crest = coast([(960 + x, y) for x, y in half], 2).tolist(); crest += [(1920 - x, y) for x, y in reversed(crest)]; R.plate(R.mask(lambda p: p.poly(crest)), 6, metal, 6, worm * .8)
    for a, l, w in ((-62, 60, 17), (62, 60, 17), (-24, 66, 15), (24, 66, 15), (0, 72, 13)):
        t = math.radians(a); u = np.linspace(0, 1, 60); p = np.stack([960 + np.sin(t) * u * l * (1 + .15 * u), 84 + (np.cos(t) * u - .18 * u * u * abs(math.sin(t))) * l], 1); R.stroke(p, 1.5 + w * np.sin(np.pi * u ** 1.25) * .72, 7, hexa("#221e1a"), grooves=(-.6, -.3, 0, .3, .6))
    R.plate(R.mask(lambda p: p.disc(960, 84, 6)), 13, steel, 5, round_=True); R.plate(R.mask(lambda p: p.disc(961, 171, 13)), 9, hexa("#4a3420"), 5, round_=True)
    # mound at the bottom
    hm = [(0, 916), (16, 918), (22, 934), (52, 940), (76, 958), (84, 984), (116, 990), (128, 1010), (134, 1036), (172, 1044), (180, 1062), (170, 1100)]; mound = coast([(960 + x, y) for x, y in hm], 2).tolist(); mound += [(1920 - x, y) for x, y in reversed(mound)]; R.plate(R.mask(lambda p: p.poly(mound)), 7, metal, 7, worm); R.plate(R.mask(lambda p: p.rect(938, 914, 982, 928, 6)), 10, hexa("#2a241c"), 5, round_=True)
    for x in (796, 1124): R.plate(R.mask(lambda p: p.disc(x, 1058, 9)), 8, wood * .35, 3)
    # tube for the light at the top left
    R.plate(R.mask(lambda p: p.rect(352, 78, 622, 97, 8)), 5, hexa("#3a3026"), 5, round_=True)
    for x, d in ((361, -1), (612, 1)):
        for i in range(3): R.plate(R.mask(lambda p: p.rect(x + d * (4 + i * 8) - 3, 75, x + d * (4 + i * 8) + 3, 100, 2)), 8, hexa("#6d5730"), 3, round_=True)
        R.plate(R.mask(lambda p: p.poly([(x + d * 26, 78), (x + d * 26, 97), (x + d * 40, 87.5)])), 8, hexa("#8a6a34"), 4)
    for x, y in ((301, 849), (301, 941.5)): ring(R, x, y, 42, 33, 7, "#2f2a25")
    ring(R, 402, 989, 63, 49, 8, "#3b312b"); R.plate(R.mask(lambda p: p.poly([(498, 994), (690, 994), (690, 1040), (520, 1040), (508, 1026)])), 0, hexa("#141210"), 3)
    # sign of the film
    R.plate(R.mask(lambda p: p.rect(1253, 978, 1553, 1031, 22)), 5, hexa("#8b7454"), 3); R.plate(R.mask(lambda p: p.rect(1257, 982, 1549, 1027, 19)), 5, hexa("#6d5b49") * .62, 5, noise(24, 5, 81) * .3); R.plate(R.mask(lambda p: p.poly([(1292, 989), (1330, 988), (1332, 1018), (1289, 1019)])), 5, hexa("#5a5852"), 2, noise(5, 5, 61) * .4)
    keep = R.mask(lambda p: (p.poly(crest), p.disc(961, 171, 13), p.poly(mound), p.rect(938, 914, 982, 928, 6), p.disc(402, 989, 63))).astype(np.float32)
    return finish(R, (363, 143, 2 * mid - 363, 938, 3), keep, edges(.95), (1.04, .97, .86), gain=1.0)


ap = argparse.ArgumentParser(); ap.add_argument("--out", default=os.path.join(HERE, "..")); ap.add_argument("which", nargs="*", default=["a", "b"]); o = ap.parse_args()
for k in o.which:
    im = {"a": frame_a, "b": frame_b}[k](); name = os.path.join(o.out, f"frame-{k}.webp"); im.save(name, quality=80, method=6, alpha_quality=90); print(name, os.path.getsize(name) // 1024, "KB")
