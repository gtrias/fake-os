"""The people of STRANDLINE. Nobody here exists: every face is a relief computed from the numbers in PEOPLE,
lit from the left, with hair drawn hair by hair. No photograph and no picture generator is used.
    python3 -I gattaca-gate/faces/make.py            (needs numpy, scipy and Pillow)
writes <id>.webp beside this file, grey with a transparent ground; the page gives them their colour."""
import sys, pathlib, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
from scipy.interpolate import PchipInterpolator

OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent)
W, H, S = 960, 1320, 240            # pixels of the drawing, and pixels of one unit
CX, CY = W / 2, 660
X, Y = np.meshgrid((np.arange(W) - CX) / S, (np.arange(H) - CY) / S)
# y: -1.35 hairline region, -0.32 brows, -0.08 eyes, 0.56 tip of the nose, 0.88 mouth, 1.5 chin
BASE = dict(jaw=1., cheek=1., chin=1., width=1., nose=1., nosew=1., lips=1., mouthw=1., eye=1., eyey=0., brow=1., browy=0., browtilt=0., smile=0., age=.5,
            skin=.80, hair=.12, style="short", hairline=-1.02, beard=0., stubble=0., glasses=False, freckles=0., lidded=.0, seed=1, ears=1.)
PEOPLE = {
    "tobias": dict(jaw=1.04, width=1.0, skin=.86, hair=.55, style="swept", beard=.85, brow=1.15, nose=1.1, nosew=1.06, age=.75, browtilt=.1, seed=4),
    "wren": dict(jaw=.88, chin=.92, width=.95, skin=.80, hair=.16, style="curls", glasses=True, lips=1.2, nose=.86, nosew=.92, age=.55, smile=.7, freckles=.8, brow=.8, seed=9, hairline=-.98),
    "ada": dict(jaw=.92, width=.97, skin=.42, hair=.06, style="crop", lips=1.45, nose=.86, nosew=1.25, age=.45, seed=12, brow=.85, smile=.25, hairline=-1.0),
    "jonas": dict(jaw=1.1, width=1.04, skin=.88, hair=.75, style="bald", brow=.8, stubble=.35, nose=1.14, nosew=1.1, age=1.1, seed=21, hairline=-1.22),
    "mei": dict(jaw=.92, cheek=1.05, width=1.0, skin=.84, hair=.07, style="parted", lips=1.05, nose=.78, nosew=1.0, age=.5, seed=33, lidded=.5, brow=.85),
    "rafiq": dict(jaw=1.0, width=.98, skin=.62, hair=.07, style="short", brow=1.35, stubble=.8, nose=1.12, nosew=1.05, age=.7, seed=41, browtilt=.05),
}

def bump(x, y, sx, sy, a=0.):
    dx, dy = X - x, Y - y
    if a: c, s = np.cos(a), np.sin(a); dx, dy = dx * c + dy * s, -dx * s + dy * c
    return np.exp(-(dx / sx) ** 2 - (dy / sy) ** 2)
def smooth(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def both(f): return f(-1) + f(1)

def outline(p):
    ys = [-1.75, -1.72, -1.62, -1.45, -1.2, -.9, -.45, 0, .3, .65, .95, 1.2, 1.38, 1.48, 1.54, 1.565]
    ws = [.02, .22, .46, .67, .84, .925, .95, .95 * p["cheek"], .94 * p["cheek"], .87 * p["jaw"], .76 * p["jaw"], .60 * p["jaw"] * p["chin"] ** .5, .455 * p["chin"], .335 * p["chin"], .20 * p["chin"], .02]
    return PchipInterpolator(ys, np.array(ws) * p["width"], extrapolate=False)

def strands(rng, n, root, flow, length, width, tone, spread=.12):
    """n hairs. root(k) gives a point, flow(x, y, t, k) a direction; both in units of the face. Gives tone and cover."""
    k = 2; t = Image.new("L", (W * k // 2, H * k // 2), 0); a = Image.new("L", t.size, 0); dt, da = ImageDraw.Draw(t), ImageDraw.Draw(a); f = S * k / 2
    for i in range(n):
        x, y = root(i); g = np.clip(tone + rng.normal(0, spread), .02, 1); pts = [(x, y)]; L = length * rng.uniform(.6, 1.25); j = rng.normal(0, .16)
        for s in range(12):
            d = flow(x, y, s / 12, i) + j; x += np.cos(d) * L / 12; y += np.sin(d) * L / 12; pts.append((x, y))
        q = [((u * S + CX) * k / 2, (v * S + CY) * k / 2) for u, v in pts]; w = max(1, int(round(width * f * rng.uniform(.6, 1.3))))
        dt.line(q, fill=int(255 * g), width=w, joint="curve"); da.line(q, fill=255, width=w, joint="curve")
    to = lambda im: np.asarray(im.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7)), float) / 255
    a = to(a); return to(t) / np.maximum(a, .05), np.clip(a, 0, 1)

def face(p):
    rng = np.random.default_rng(p["seed"]); w = outline(p)(Y); inside = np.isfinite(w); w = np.where(inside, w, 1e-3); u = np.clip(np.abs(X) / w, 0, 1)
    # the head
    z = .95 * np.sqrt(np.clip(1 - u ** 2.5, 0, 1)) * np.where(Y < -.6, np.sqrt(np.clip(1 - ((Y + .6) / 1.32) ** 2, .02, 1)), 1) * np.where(Y > .9, np.sqrt(np.clip(1 - ((Y - .9) / .72) ** 2, .02, 1)) * .25 + .75, 1)
    z = gaussian_filter(z, 7); ey = -.07 + p["eyey"]; ex = .40 * p["width"]; b = p["brow"]; by = -.30 + p["browy"]
    z += .085 * b * both(lambda s: bump(s * .36, by, .30, .10, s * .12)) - .15 * both(lambda s: bump(s * .38, ey, .25, .135)) - .055 * both(lambda s: bump(s * .15, ey - .05, .09, .14))
    n = p["nose"]; nw = p["nosew"]; ridge = smooth(-.34, .5, Y)
    z += (.06 + .27 * ridge) * n * np.exp(-(np.abs(X) / (.085 + .085 * ridge * nw)) ** 2.4) * smooth(-.42, -.2, Y) * (1 - smooth(.44, .64, Y)) + .10 * n * bump(0, .47, .115 * nw, .10) + .105 * both(lambda s: bump(s * .165 * nw, .505, .07, .075)) - .06 * both(lambda s: bump(s * .235 * nw, .48, .035, .09))
    z += .10 * p["cheek"] * both(lambda s: bump(s * .60, .24, .26, .20, s * -.35)) - .07 * both(lambda s: bump(s * .60, .74, .20, .27)) * (1.1 - .3 * p["age"])
    sm = p["smile"]; my = .855 - .02 * sm; mw = .325 * p["mouthw"] * (1 + .12 * sm); curve = my - .09 * sm * (X / mw) ** 2 + .016 * np.cos(X * 21) * np.exp(-(X / .14) ** 2)
    z -= (.030 + .035 * p["age"] + .03 * sm) * both(lambda s: bump(s * (.385 + .03 * sm), .70, .038, .20, s * -.42))
    z += .075 * np.exp(-(X / .36) ** 2 - ((Y - .85) / .25) ** 2)
    taper = np.clip(1 - np.abs(X / mw) ** 2.2, 0, 1); lu, ll = .070 * p["lips"], .095 * p["lips"]; up = np.exp(-((Y - curve + lu * .55) / (lu * .75)) ** 2) * taper; lo = np.exp(-((Y - curve - ll * .62) / (ll * .72)) ** 2) * taper ** .8
    z += .052 * up + .065 * lo - .05 * np.exp(-((Y - curve) / .014) ** 2) * np.exp(-(np.abs(X) / (mw * 1.02)) ** 8) - .045 * bump(0, 1.075, .23, .055) + .10 * bump(0, 1.27, .20 * p["chin"], .15) - .018 * bump(0, .68, .035, .09) - .03 * both(lambda s: bump(s * mw * 1.04, my - .07 * sm, .05, .05))
    z -= .008 * p["age"] * (bump(-.05, -.36, .014, .08) + bump(.05, -.36, .014, .08)) + .006 * p["age"] * sum(np.exp(-((Y + h + .03 * np.cos(X * 3)) / .012) ** 2) * np.exp(-(X / .5) ** 4) for h in (.62, .76, .90))
    z -= .022 * p["age"] * both(lambda s: bump(s * .36, ey + .155, .20, .022, s * .22)) + .010 * p["age"] * both(lambda s: bump(s * .73, ey + .02, .07, .010, s * -.3) + bump(s * .73, ey + .07, .07, .010, s * .2))
    # eyes: a ball between two lids
    alb = np.full_like(X, p["skin"]); wet = np.zeros_like(X); lid = np.zeros_like(X); open_ = np.zeros_like(X)
    for s in (-1, 1):
        x = (X - s * ex) * s; h = .195 * p["eye"]; t = np.clip(1 - (x / h) ** 2, 0, 1); tilt = -.10 * x; top = ey + tilt - (.082 - .028 * p["lidded"] - .012 * sm) * t ** .62; bot = ey + tilt + (.052 - .012 * sm) * t ** .75; hole = smooth(0, .011, Y - top) * smooth(0, .011, bot - Y) * (t > 0)
        z += .085 * np.exp(-(x / .20) ** 2 - ((Y - ey) / .125) ** 2); r = np.hypot(X - s * ex + .012, Y - ey + .012); iris = smooth(.083, .074, r); pupil = smooth(.036, .030, r); ring = np.exp(-((r - .077) / .010) ** 2)
        ball = .93 - .75 * (r / .2) ** 2 * .35; ball = ball * (1 - iris) + iris * (.30 + .22 * np.clip((Y - ey) / .07, -1, 1)); ball = ball * (1 - .7 * ring) * (1 - .93 * pupil); ball *= .42 + .58 * smooth(.0, .06, Y - top); ball += .95 * np.exp(-(np.hypot(X - s * ex + .042, Y - ey + .040) / .014) ** 2)
        wet = wet * (1 - hole) + ball * hole; open_ = np.maximum(open_, hole); lash = np.exp(-((Y - top + .004) / .013) ** 2) * smooth(-.02, .12, t); lid += .92 * lash + .40 * np.exp(-((Y - bot - .003) / .009) ** 2) * smooth(-.02, .2, t) + (.50 - .35 * p["lidded"]) * np.exp(-((Y - top + .052) / .012) ** 2) * smooth(.05, .6, t)
    alb *= 1 - np.clip(lid, 0, 1) * .78
    lipm = np.clip(smooth(.25, .7, up) + smooth(.25, .7, lo), 0, 1); alb *= 1 - lipm * (.26 + .05 * p["lips"]); alb *= 1 - .80 * np.exp(-((Y - curve) / .013) ** 2) * np.exp(-(np.abs(X) / mw) ** 8); alb *= 1 - .75 * both(lambda s: bump(s * .092 * nw, .572, .042, .017, s * -.35))
    rough = gaussian_filter(rng.normal(0, 1, X.shape), 1.2) * 1.1 + gaussian_filter(rng.normal(0, 1, X.shape), 9) * 6; alb *= 1 + .018 * rough
    if p["freckles"]:
        dots = np.zeros_like(X)
        for _ in range(170): dots += bump(rng.normal(0, .42), rng.normal(.24, .16), *(rng.uniform(.006, .013),) * 2) * rng.uniform(.3, 1)
        alb *= 1 - .22 * p["freckles"] * np.clip(dots, 0, 1)
    if p["stubble"]:
        zone = smooth(.62, .95, Y + .28 * np.abs(X) ** 2) * (1 - .8 * bump(0, .84, .38, .13)); zone = np.maximum(zone, .9 * bump(0, .73, .30, .055)); alb *= 1 - p["stubble"] * zone * (.26 + .18 * (gaussian_filter(rng.random(X.shape), .9) > .52))
    # light: a key from the upper left, a little from the front; then the dark of the folds
    gy, gx = np.gradient(gaussian_filter(z, 1.6) * S); N = np.stack([-gx, -gy, np.ones_like(gx)]) / np.sqrt(gx ** 2 + gy ** 2 + 1); L = np.array([-.52, -.50, .69]); F = np.array([.35, -.1, .93])
    key = np.clip(np.tensordot(L / np.linalg.norm(L), N, 1) * .9 + .1, 0, 1); fill = np.clip(np.tensordot(F / np.linalg.norm(F), N, 1), 0, 1); half = np.array([-.28, -.27, .92]); spec = np.clip(np.tensordot(half / np.linalg.norm(half), N, 1), 0, 1) ** 26
    fold = np.clip(1 + 3.4 * (gaussian_filter(z, 3) - gaussian_filter(z, 26)), .48, 1.15); lit = (.13 + .70 * key + .15 * fill) * fold
    grey = alb * lit + .10 * spec * (1 - lipm * .2); grey = grey * (1 - open_) + open_ * wet * np.clip(.35 + .75 * lit, 0, 1.05)
    A = smooth(0, .035, w - np.abs(X)) * inside
    # ears, behind the head
    if p["ears"]:
        for s in (-1, 1):
            ax = s * (.985 * p["width"] * p["cheek"]); e = ((X - ax) * s / .165) ** 2 + ((Y - .06 + .55 * (X - ax) * s) / .37) ** 2; full = smooth(1.0, .86, e); m_ = full * (1 - A); inner = np.exp(-(((X - ax) * s - .015) / .06) ** 2 - ((Y - .03) / .20) ** 2); rim = np.exp(-((np.sqrt(e) - .80) / .10) ** 2)
            tone = p["skin"] * (.98 if s < 0 else .56) * (.80 - .52 * inner + .22 * rim); grey = grey * (1 - m_) + tone * m_; A = A + m_
    def over(t, a, k=1.): nonlocal grey, A; a = np.clip(a * k, 0, 1); grey = grey * (1 - a) + t * a; A = np.maximum(A, a)
    def light(t): return t * (1.10 - .42 * smooth(-.7, .9, X)) + .10 * np.exp(-((X + .35) / .30) ** 2 - ((Y + 1.35) / .22) ** 2)
    h = p["hair"]; tone = h
    # brows
    for s in (-1, 1):
        def root(i): v = rng.random(); return s * (.135 + .50 * v), by - .035 - .105 * np.sin(v * 2.3) + .05 * v + s * 0 + p["browtilt"] * (.5 - v) * .6 + rng.normal(0, .020 * b * (1.15 - .7 * v))
        def flow(x, y, t, i): v = (abs(x) - .135) / .5; a = -.75 + 1.05 * v; return a if s > 0 else np.pi - a
        over(*strands(rng, int(330 * b), root, flow, .105, .0085, min(h, .42) * .8, .05), .88)
    # beard
    if p["beard"]:
        wf = outline(p)
        def root(i):
            while True:
                x, y = rng.uniform(-.95, .95), rng.uniform(.18, 1.58); ww = wf(y)
                if not np.isfinite(ww) or abs(x) > ww * 1.01: continue
                edge = .98 - .62 * smooth(.45, .92, np.float64(abs(x)) / .92); lipz = (x / .33) ** 2 + ((y - .865) / .105) ** 2 < 1; stache = abs(x) < .40 and .625 + .16 * abs(x) < y < .79 + .1 * abs(x)
                if (y > edge and not lipz) or stache: return x, y
        def flow(x, y, t, i): return np.pi / 2 + (-.75 * x if y > .8 else -np.sign(x) * .95) + .25 * np.sin(i)
        for g, m in ((tone * .55, 5200), (tone * .92, 3600), (min(1, tone * 1.35), 1300)): over(*strands(rng, m, root, flow, .13, .0072, g, .10), p["beard"])
    st = p["style"]; hl = p["hairline"]
    skull = outline({**p, "cheek": 1})
    def ontop(i, lo=-1.62, dy=0.):
        while True:
            x, y = rng.uniform(-1.02, 1.02), rng.uniform(lo - .2, .12); ww = skull(max(y, -1.74)); edge = hl + dy + .10 * np.cos(x * 4.2) + .50 * smooth(.55, .80, np.float64(abs(x) / p["width"])) + (.62 + .3 * rng.random()) * smooth(.84, .93, np.float64(abs(x) / p["width"]))
            if np.isfinite(ww) and abs(x) < ww * 1.05 + .03 and y < edge: return x, y
    lit3 = lambda n, root, flow, length, wd=.009: [over(light(t), a, .95) for t, a in (strands(rng, int(n * q), root, flow, length, wd, tone * g + ad, .05 + .10 * tone) for q, g, ad in ((1, .45, 0), (.8, .85, .01), (.32, 1.35, .10)))]
    if st == "short": lit3(5200, ontop, lambda x, y, t, i: -np.pi / 2 + .9 * x + .5 * t + .35 * np.sin(i * 1.7), .20)
    if st == "swept": lit3(5200, ontop, lambda x, y, t, i: -np.pi / 2 + .55 + .9 * x + 1.0 * t + .25 * np.sin(i), .36)
    if st == "crop": lit3(9500, ontop, lambda x, y, t, i: i * 2.4 + t * 5, .055, .010)
    if st == "bald":
        def sides(i):
            while True:
                x, y = ontop(i, -1.3, .75)
                if abs(x) > .84 * p["width"] - .10 * rng.random() and -.95 + .2 * rng.random() < y < -.05: return x, y
        lit3(1100, sides, lambda x, y, t, i: np.pi / 2 - .5 * np.sign(x), .11, .008)
    if st == "parted":
        def flow(x, y, t, i): d = 1 if x > -.22 else -1; return -.10 + .5 * abs(x) + 1.35 * t + .35 * (y + 1.6) if d > 0 else np.pi + .10 - .5 * abs(x) - 1.35 * t
        lit3(5200, lambda i: ontop(i, dy=-.10), flow, .75, .0085)
        def side(i): s = -1 if rng.random() < .5 else 1; return s * rng.uniform(.86, 1.05), rng.uniform(-1.05, .55)
        lit3(2600, side, lambda x, y, t, i: np.pi / 2 - np.sign(x) * (.10 - .5 * t * (y > .6)), .75, .0085)
    if st == "curls":
        c = [(x, y, rng.uniform(.10, .19), rng.uniform(0, 6)) for x, y in ([ontop(i, dy=-.06) for i in range(75)] + [(s * rng.uniform(.88, 1.16), rng.uniform(-1.15, .42)) for s in (-1, 1) for _ in range(30)] + [(1.06 * np.cos(a) * rng.uniform(.9, 1.06), -.72 + 1.13 * np.sin(a) * rng.uniform(.9, 1.06)) for a in np.linspace(-np.pi, 0, 46)])]
        def root(i): x, y, r, a = c[i % len(c)]; a += rng.uniform(-.5, .5); r *= rng.uniform(.55, 1.1); return x + r * np.cos(a), y + r * np.sin(a)
        lit3(8200, root, lambda x, y, t, i: c[i % len(c)][3] + np.pi / 2 + (4.6 if i % 2 else -4.6) * t, .42, .0082)
    if p["glasses"]:
        g = np.zeros_like(X); glare = np.zeros_like(X)
        for s in (-1, 1): r = np.sqrt(((X - s * .415) / .285) ** 2 + ((Y - ey - .035) / .255) ** 2); g = np.maximum(g, np.exp(-((r - 1) / .052) ** 4)); glare += smooth(1, .9, r) * (.07 + .10 * smooth(.02, .0, np.abs(X - s * .415 + (Y - ey) * .5 + .11) - .035)); g = np.maximum(g, np.exp(-((Y - ey + .03 - .03 * (np.abs(X) - .7)) / .017) ** 4) * ((X * s > .69) & (X * s < 1.0)))
        g = np.maximum(g, np.exp(-((Y - ey + .055 + .05 * np.cos(X * 11)) / .020) ** 4) * (np.abs(X) < .145)); sh = np.roll(np.roll(gaussian_filter(g, 4), 9, 0), 5, 1); grey *= 1 - .30 * sh * (1 - g); grey = grey + glare; grey = grey * (1 - g) + g * (.12 + .55 * np.exp(-((X + .2 * np.sign(X) + .45) / .10) ** 2)); A = np.maximum(A, g)
    grey = np.clip(grey, 0, 1.1); grey = np.clip(1.06 * grey ** 1.06, 0, 1); grain = gaussian_filter(rng.normal(0, 1, X.shape), .8); grey = np.clip(grey + .012 * grain, 0, 1)
    im = Image.fromarray(np.dstack([(grey * 255).astype(np.uint8), (np.clip(A, 0, 1) * 255).astype(np.uint8)]), "LA").convert("RGBA"); return im

def work(k): face({**BASE, **PEOPLE[k]}).resize((W // 2, H // 2), Image.LANCZOS).save(OUT / f"{k}.webp", quality=82, method=6)

if __name__ == "__main__":
    only = sys.argv[2:]
    from multiprocessing import Pool
    with Pool(6) as pool: pool.map(work, [k for k in PEOPLE if not only or k in only])
