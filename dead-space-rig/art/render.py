"""Draws the pictures of WICK (wearer, things, rooms, caller) from distance functions: original art, no picture is read.
Needs numpy and pillow.   python render.py <out-dir> [name ...] [--draft]        The page uses the .webp files it writes."""
import sys, os
import numpy as np
from PIL import Image

F = np.float32
V = lambda *a: np.array(a, F)
L = lambda v: np.sqrt(np.einsum("ij,ij->i", v, v))
mix = lambda a, b, t: a + (b - a) * t
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---- shapes: p is N x 3, y goes up, z to the eye ----
def ball(p, c, r): return L(p - V(*c)) - r
def egg(p, c, r): q = p - V(*c); r = V(*r); k = L(q / r); return k * (k - 1) / np.maximum(L(q / (r * r)), 1e-6)
def rod(p, a, b, r, r2=None):
    a, b = V(*a), V(*b); d = b - a; q = p - a; t = np.clip(q @ d / (d @ d), 0, 1); return L(q - t[:, None] * d) - (r if r2 is None else r + (r2 - r) * t)
def box(p, c, h, r=.05): q = np.abs(p - V(*c)) - V(*h) + r; return L(np.maximum(q, 0)) + np.minimum(q.max(1), 0) - r
def drum(p, c, r, h, axis=1, e=.03):
    q = p - V(*c); o = [i for i in range(3) if i != axis]; d = np.stack([np.hypot(q[:, o[0]], q[:, o[1]]) - r + e, np.abs(q[:, axis]) - h + e], 1)
    return np.minimum(d.max(1), 0) + L(np.maximum(d, 0)) - e
def ring(p, c, R, r, axis=1): q = p - V(*c); o = [i for i in range(3) if i != axis]; return np.hypot(np.hypot(q[:, o[0]], q[:, o[1]]) - R, q[:, axis]) - r
def turn(p, c, axis, deg):
    a = np.radians(deg); q = p - V(*c); i, j = [k for k in range(3) if k != axis]; o = q.copy(); o[:, i] = q[:, i] * np.cos(a) - q[:, j] * np.sin(a); o[:, j] = q[:, i] * np.sin(a) + q[:, j] * np.cos(a); return o + V(*c)
def soft(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h)
cut = lambda a, b: np.maximum(a, -b)

def noise(p, s=1.0):
    """value noise, 3 octaves, about -1..1"""
    def one(q):
        i = np.floor(q); f = q - i; f = f * f * (3 - 2 * f); i = i.astype(np.int64)
        def h(o): n = (i[:, 0] + o[0]) * 374761393 + (i[:, 1] + o[1]) * 668265263 + (i[:, 2] + o[2]) * 1274126177; n = (n ^ (n >> 13)) * 1103515245 & 0x7FFFFFFF; return ((n ^ (n >> 16)) & 0xFFFF).astype(F) / 32768 - 1
        x = [mix(h((0, a, b)), h((1, a, b)), f[:, 0]) for b in (0, 1) for a in (0, 1)]; return mix(mix(x[0], x[1], f[:, 1]), mix(x[2], x[3], f[:, 1]), f[:, 2])
    q = p * s; return .57 * one(q) + .28 * one(q * 2.1 + 7) + .15 * one(q * 4.3 + 19)

class Set:
    """The nearest of many shapes, with the number of its material."""
    def __init__(s, p): s.d = np.full(len(p), 1e3, F); s.m = np.zeros(len(p), np.int8)
    def add(s, d, m): n = d < s.d; s.d = np.where(n, d, s.d).astype(F); s.m = np.where(n, m, s.m); return s

def render(scene, mats, w, h, view, lights, bump=None, ambient=(.10, .12, .11), persp=None, steps=110, far=40, fog=None, back=None, ao=1.0, shadow=True):
    """view = (x0, top, x1, z of the eye plane) for a flat view; persp = (eye, look, field) for a room. Returns RGBA, 0..1."""
    X, Y = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h); n = w * h
    if persp:
        eye, look, fov = V(*persp[0]), V(*persp[1]), persp[2]; f = look - eye; f /= np.linalg.norm(f); r = np.cross(f, V(0, 1, 0)); r /= np.linalg.norm(r); u = np.cross(r, f); k = np.tan(np.radians(fov / 2))
        D = (f + ((X.ravel() * 2 - 1) * k)[:, None] * r + ((1 - Y.ravel() * 2) * k * h / w)[:, None] * u).astype(F); D /= L(D)[:, None]; O = np.repeat(eye[None], n, 0)
    else:
        x0, top, x1, z = view; s = (x1 - x0) / w; O = np.stack([x0 + X.ravel() * w * s, top - Y.ravel() * h * s, np.full(n, z)], 1).astype(F); D = np.repeat(V(0, 0, -1)[None], n, 0)
    t = np.zeros(n, F); live = np.arange(n); hit = np.zeros(n, bool)
    for _ in range(steps):
        d = scene(O[live] + D[live] * t[live, None]).d; t[live] += d * .82; done = d < .004 + .0004 * t[live]; hit[live[done]] = True; live = live[~done & (t[live] < far)]
        if not len(live): break
    H = np.flatnonzero(hit); out = np.zeros((n, 4), F)
    if back is not None: out[:, :3] = back; out[:, 3] = 1
    P = O[H] + D[H] * t[H, None]; S = scene(P); e = .006
    field = (lambda q: scene(q).d - (bump(q, S.m) if bump else 0))
    N = np.stack([field(P + V(*(e if i == a else 0 for i in range(3)))) - field(P - V(*(e if i == a else 0 for i in range(3)))) for a in range(3)], 1); N /= np.maximum(L(N), 1e-6)[:, None]
    base = np.zeros((len(H), 3), F); gloss = np.zeros(len(H), F); glow = np.zeros((len(H), 3), F)
    for i, m in mats.items():
        k = S.m == i
        if k.any(): c = m[0](P[k]) if callable(m[0]) else V(*m[0]); base[k] = c; gloss[k] = m[1]; glow[k] = m[2] if len(m) > 2 else 0
    occ = np.ones(len(H), F)
    for q in (.06, .18, .42): occ -= ao * np.clip(q - scene(P + N * q).d, 0, None) / q * .3
    col = base * V(*ambient) * (.6 + .4 * N[:, 1:2]) * np.clip(occ, 0, 1)[:, None]
    for pos, c, reach in lights:
        v = V(*pos) - P; dist = L(v); l = v / dist[:, None]; ndl = np.clip(np.einsum("ij,ij->i", N, l), 0, 1); sh = np.ones(len(H), F)
        if shadow:
            g = np.flatnonzero(ndl > 0); s = np.full(len(g), .05, F); a = np.ones(len(g), F)
            for _ in range(22): dd = scene(P[g] + N[g] * .02 + l[g] * s[:, None]).d; a = np.minimum(a, np.clip(9 * dd / s, 0, 1)); s = np.minimum(s + np.clip(dd, .05, .9), dist[g] * .98)
            sh[g] = a
        half = l - D[H]; half /= L(half)[:, None]; spec = np.clip(np.einsum("ij,ij->i", N, half), 0, 1) ** (12 + 60 * gloss) * gloss; fall = 1 / (1 + (dist / reach) ** 2)
        col += ((base * ndl[:, None] + spec[:, None] * mix(np.ones(3, F), base, .4)) * V(*c)) * (sh * fall * np.clip(occ * .5 + .5, 0, 1))[:, None]
    col += glow
    if fog: k = 1 - np.exp(-t[H] * fog[1]); col = mix(col, V(*fog[0]), k[:, None])
    out[H, :3] = col; out[H, 3] = 1; return out.reshape(h, w, 4)

def tone(c): c = np.clip(c, 0, None); c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); return np.clip(c, 0, 1) ** (1 / 2.2)
def save(a, path, size, quality=80, alpha=True):
    k = a[..., 3:]; rgb = tone(a[..., :3]); im = Image.fromarray((np.concatenate([rgb * k, k], 2) * 255).astype("u1"), "RGBa").resize(size, Image.LANCZOS).convert("RGBA")
    (im if alpha else im.convert("RGB")).save(path, quality=quality, method=6); print(path, os.path.getsize(path))

# ---- the wearer, from behind: units of 100 px of the measured picture, 1568 wide ----
def wearer(p):
    s = Set(p); x, y, z = p.T
    # coat: a wide padded back, lower part a skirt, right arm forward, left arm cut by the edge
    body = soft(egg(p, (2.35, -7.3, 0), (2.55, 3.6, 1.55)), egg(p, (2.5, -11.0, 0), (2.5, 3.2, 1.7)), .8)
    body = soft(body, rod(p, (.6, -5.55, -.1), (3.9, -5.0, -.1), .95), .7)
    s.add(body, 1)
    s.add(soft(rod(p, (4.15, -5.6, -.1), (4.75, -8.2, .1), .92, .74), rod(p, (4.75, -8.2, .1), (5.3, -10.6, -1.6), .74, .6), .2), 1)
    s.add(rod(p, (.35, -5.9, -.1), (-.75, -8.6, .1), .95, .8), 1)
    # rolled collar and the lamp-shaped hood
    c = turn(p, (3.35, -4.15, 0), 2, -13)
    s.add(np.minimum(ring(c, (3.35, -4.3, 0), 1.18, .37), ring(c, (3.35, -4.75, 0), 1.42, .4)), 2)
    h = turn(p, (3.62, -2.45, 0), 2, -8); hood = soft(egg(h, (3.62, -2.25, 0), (1.5, 1.62, 1.5)), drum(h, (3.62, -3.2, 0), 1.3, .55, 1, .2), .35)
    s.add(hood, 3)
    s.add(ring(h, (3.62, -3.42, 0), 1.34, .13), 4); s.add(ring(h, (3.62, -1.95, 0), 1.5, .07), 4)
    s.add(np.maximum(ring(h, (3.62, -2.3, 0), 1.6, .1, 2), h[:, 1] * -1 - 3.4), 4)
    s.add(drum(h, (3.62, -.62, 0), .34, .2, 1, .06), 4); s.add(ring(h, (3.62, -.33, 0), .2, .05, 2), 4)
    s.add(drum(h, (4.95, -2.5, .1), .86, .17, 0, .06), 4); s.add(ring(h, (5.12, -2.5, .1), .78, .09, 0), 5); s.add(drum(h, (5.12, -2.5, .1), .7, .07, 0, .05), 7)
    # harness: rail of the tube, belts, gauge on the shoulder
    P = [(1.62, -4.35), (1.24, -5.45), (.99, -6.5), (.88, -7.8), (.95, -9.2)]
    zb = lambda i: (1.12, 1.52, 1.62, 1.6, 1.55)[i]
    for i in range(4): s.add(rod(p, (*P[i], zb(i) - .1), (*P[i + 1], zb(i + 1) - .1), .27), 5)
    for (a, b, zz, tilt) in ((1.42, -4.93, 1.34, 20), (1.1, -6.03, 1.6, 13), (.92, -7.12, 1.66, 5), (.9, -8.05, 1.62, 0)): s.add(box(turn(p, (a, b, zz), 2, tilt), (a, b, zz), (.36, .1, .22), .05), 4)
    s.add(rod(p, (1.72, -4.2, 1.0), (1.95, -3.75, .7), .3), 4)
    for (a, b, r) in (((1.0, -6.6, 1.6), (4.5, -6.5, 1.0), .15), ((.95, -7.9, 1.55), (4.5, -9.6, 1.05), .19), ((.95, -7.9, 1.55), (-.9, -9.0, .8), .19), ((1.3, -5.2, 1.35), (-.2, -4.75, .7), .16)):
        m = np.array(a) * .5 + np.array(b) * .5; m[2] += .35; s.add(np.minimum(rod(p, a, m, r), rod(p, m, b, r)) , 5)
    g = turn(p, (1.92, -5.8, 1.5), 1, 0); s.add(drum(g, (1.92, -5.8, 1.45), .62, .25, 2, .07), 5); s.add(ring(g, (1.92, -5.8, 1.7), .6, .06, 2), 4); s.add(egg(g, (1.92, -5.8, 1.68), (.27, .27, .22)), 6)
    s.add(box(turn(p, (3.3, -8.0, 1.5), 2, -10), (3.3, -8.0, 1.42), (.62, .72, .25), .12), 2); s.add(box(turn(p, (3.3, -7.55, 1.72), 2, -10), (3.3, -7.55, 1.7), (.66, .2, .08), .05), 5); s.add(ball(p, (3.25, -7.78, 1.8), .07), 4)
    s.add(box(turn(p, (4.95, -7.0, .85), 2, 13), (4.95, -7.0, .82), (.38, .5, .16), .1), 2)
    return s
def cloth(p, m):
    x, y, z = p.T; a, b = x * .92 + y * .62, x * .92 - y * .62; q = np.minimum(np.abs(a / .62 - np.round(a / .62)), np.abs(b / .62 - np.round(b / .62))); n = noise(p, 2.2)
    return np.where(m == 1, .085 * np.minimum(q * 3, .8) + .05 * n + .012 * noise(p, 14), np.where(m == 2, .035 * n + .012 * np.sin(x * 26 + y * 6), np.where(m == 3, .012 * n, np.where(m == 5, .02 * noise(p, 7), .012 * noise(p, 5))))).astype(F)
def worn(a, b, s=1.7, cutoff=(-.15, .4)): return lambda p: mix(V(*a), V(*b), sm(*cutoff, noise(p, s))[:, None] if len(p) else 0)
WEARER = {1: (worn((.17, .145, .075), (.085, .085, .05)), .06), 2: (worn((.23, .15, .075), (.13, .085, .05)), .05), 3: (worn((.42, .27, .13), (.17, .15, .10), 1.3, (-.3, .35)), .35), 4: (worn((.62, .36, .15), (.28, .15, .07), 3), .6), 5: (worn((.27, .125, .05), (.14, .07, .035), 3), .18), 6: ((.20, .22, .20), .9), 7: ((.3, .42, .38), .9, (.30, .55, .46))}

# ---- the things: each one fills -1..1 ----
def warmer(p, c=(0, 0, 0), k=1.0):
    q = (p - V(*c)) / k; b = soft(drum(q, (0, -.18, 0), .3, .52, 1, .12), ball(q, (0, .3, 0), .24), .1); b = cut(b, ring(q, (0, .02, 0), .31, .035)); b = cut(b, ring(q, (0, -.46, 0), .31, .035))
    return b * k, np.minimum(drum(q, (0, .58, 0), .19, .1, 1, .03), ring(q, (0, .8, 0), .13, .035, 2)) * k
def thing(kind):
    def f(p):
        s = Set(p); q = turn(turn(p, (0, 0, 0), 1, 28), (0, 0, 0), 0, 0)
        def put(c, k): b, t = warmer(q, c, k); s.add(b, 1); s.add(t, 2)
        if kind == "warm1": put((0, -.05, 0), 1.0)
        if kind == "warm2":
            put((-.36, -.02, .1), .88); put((.38, .1, -.1), .88); s.add(box(q, (0, -.62, 0), (.8, .05, .3), .03), 3)
        if kind == "warm3":
            for i in (-1, 0, 1): put((i * .58, .2, -.1), .78)
            s.add(cut(box(q, (0, -.32, 0), (.95, .4, .42), .04), box(q, (0, -.1, -.02), (.88, .5, .34), .02)), 3); s.add(box(q, (0, -.35, .43), (.3, .12, .02), .01), 2)
        if kind == "solder":
            r = turn(turn(p, (0, 0, 0), 0, 38), (0, 0, 0), 2, 32)
            r = turn(r, (0, 0, 0), 1, 12); s.add(cut(box(r, (0, -.03, 0), (.86, .34, .13), .06), box(r, (0, -.03, .16), (.66, .2, .07), .04)), 4); s.add(box(r, (0, -.03, .09), (.5, .035, .03), .01), 5)
            for a in (-.76, .76): s.add(box(r, (a, .36, 0), (.1, .07, .1), .03), 4)
        if kind == "hold": s.add(ball(q, (0, 0, 0), .42), 6); [s.add(ring(q, (0, 0, 0), .56, .06, a), 1) for a in (0, 1, 2)]; [s.add(drum(q, (0, y, 0), .22, .1, 1), 2) for y in (-.62, .62)]
        if kind == "glass": s.add(np.abs(drum(q, (0, 0, 0), .42, .62, 1, .02)) - .03, 6); [s.add(drum(q, (0, y, 0), .5, .1, 1, .03), 4) for y in (-.68, .68)]; [s.add(rod(q, (np.cos(a) * .47, -.6, np.sin(a) * .47), (np.cos(a) * .47, .6, np.sin(a) * .47), .035), 4) for a in (.4, 2.5, 4.6)]
        if kind == "belt":
            r = turn(p, (0, 0, 0), 2, 28); x = np.clip(r[:, 0], -.42, .42); d = np.hypot(r[:, 0] - x, r[:, 1]) - .42; a = np.arctan2(r[:, 1], r[:, 0] - x) * 5 + r[:, 0] * 14; s.add(np.maximum(np.abs(d) - .07 - .025 * np.sign(np.sin(a)) * (d < 0), np.abs(turn(r, (0, 0, 0), 0, 0)[:, 2]) - .2) * .8, 5)
        if kind == "lead":
            for i, r in enumerate((.56, .47, .39)): s.add(ring(turn(p, (0, 0, 0), 0, 24), (0, .05, i * .1 - .1), r, .065, 2), 5)
            s.add(rod(p, (.44, -.32, 0), (.72, -.6, .15), .07), 5); s.add(rod(p, (.62, -.5, .12), (.86, -.74, .2), .13), 4); s.add(rod(p, (-.44, -.32, 0), (-.7, -.62, .1), .07), 5); s.add(rod(p, (-.62, -.52, .1), (-.82, -.76, .14), .13), 4)
        if kind == "lining":
            b = soft(egg(q, (0, -.1, 0), (.62, .72, .3)), rod(q, (-.5, .42, 0), (.5, .42, 0), .22), .16); s.add(cut(b, egg(q, (0, .72, .1), (.24, .3, .5))), 7); s.add(ring(turn(q, (0, 0, 0), 0, 20), (0, .5, 0), .26, .08), 5); s.add(box(q, (0, -.1, .3), (.04, .5, .04), .02), 2)
        if kind == "spanner":
            r = turn(turn(p, (0, 0, 0), 2, -38), (0, 0, 0), 1, 25); s.add(rod(r, (0, -.85, 0), (0, .2, 0), .11), 8); s.add(box(r, (-.06, .5, 0), (.12, .4, .13), .04), 8); s.add(box(r, (.16, .82, 0), (.3, .12, .13), .04), 8); s.add(box(r, (.2, .4, 0), (.26, .1, .13), .04), 4); s.add(drum(r, (.1, .16, 0), .17, .1, 1), 2)
        if kind == "seal": r = turn(p, (0, 0, 0), 0, -52); s.add(cut(drum(r, (0, 0, 0), .8, .26, 1, .08), drum(r, (0, .2, 0), .5, .2, 1, .02)), 4); s.add(drum(r, (0, .02, 0), .22, .12, 1, .02), 2)
        if kind == "chit": r = turn(turn(p, (0, 0, 0), 0, -48), (0, 0, 0), 1, 34); s.add(cut(box(r, (0, 0, 0), (.95, .05, .42), .03), drum(r, (.72, 0, 0), .1, .3, 1, .01)), 4); s.add(box(r, (-.3, .05, 0), (.35, .02, .2), .01), 2)
        return s
    return f
THING = {1: (worn((.20, .30, .26), (.11, .17, .15), 4), .5), 2: ((.33, .62, .55), .7), 3: ((.10, .15, .14), .4), 4: (worn((.45, .33, .15), (.24, .19, .11), 4), .7), 5: (worn((.16, .15, .14), (.09, .085, .08), 5), .2), 6: ((.22, .50, .55), 1.0, (.03, .13, .14)), 7: (worn((.30, .22, .12), (.18, .13, .08), 5), .08), 8: (worn((.42, .15, .06), (.18, .09, .06), 4), .4)}
SOLDER = {**THING, 4: (worn((.50, .38, .35), (.34, .25, .23), 5), .8), 5: ((.22, .16, .15), .3)}
def stitch(p, m): a, b = p[:, 0] + p[:, 1], p[:, 0] - p[:, 1]; q = np.minimum(np.abs(a * 4 - np.round(a * 4)), np.abs(b * 4 - np.round(b * 4))); return np.where(m == 7, .05 * np.minimum(q * 3, 1), .006 * noise(p, 8)).astype(F)

# ---- the rooms of the station: one wall system, one thing in each ----
def room(kind):
    def f(p):
        s = Set(p); x, y, z = p.T
        s.add(y + 1.6 + .02 * (np.abs(np.mod(x, .5) - .25) < .02) + .02 * (np.abs(np.mod(z, .5) - .25) < .02), 1)
        s.add(z + 3.0, 2); s.add(3.1 - y, 2); s.add(x + 6.5, 2); s.add(6.8 - x, 2)
        r = p.copy(); r[:, 0] = np.mod(x + .75, 1.5) - .75; s.add(box(r, (0, 1, -2.9), (.14, 3, .28), .05), 3)
        r[:, 0] = np.mod(x, 1.5) - .75; s.add(box(r, (0, 1.75, -2.96), (.5, .75, .1), .06), 2); s.add(box(r, (0, -.75, -2.96), (.5, .5, .1), .06), 2)
        for (yy, rad, zz) in ((2.55, .2, -2.45), (2.15, .11, -2.5), (.42, .13, -2.55), (.15, .07, -2.5)): s.add(np.hypot(y - yy, z - zz) - rad, 4)
        r[:, 0] = np.mod(x + 1.1, 2.2) - 1.1; s.add(np.maximum(np.minimum(np.hypot(y - 2.55, z + 2.45) - .27, np.hypot(y - .42, z + 2.55) - .19), np.abs(r[:, 0]) - .07), 5)
        s.add(np.hypot(x + 3.4, z + 2.2) - .3, 4); s.add(np.maximum(np.hypot(x + 3.4, z + 2.2) - .38, np.abs(np.mod(y, 1.4) - .7) - .08), 5)
        if kind == "lock":
            for yy in (-.35, .75): s.add(box(p, (2.3, yy, -2.5), (1.5, .05, .5), .02), 3)
            for xx in (.8, 3.8): s.add(box(p, (xx, .3, -2.5), (.06, 1.9, .5), .02), 3)
            s.add(box(p, (3.2, -.05, -2.45), (.4, .26, .32), .05), 5); s.add(drum(p, (2.5, 1.05, -2.45), .16, .26, 1, .04), 7); s.add(drum(p, (2.95, 1.0, -2.45), .16, .2, 1, .04), 5); s.add(drum(p, (1.6, .02, -2.3), .13, .28, 1, .03), 7)
            s.add(ring(p, (-1.2, 1.2, -2.7), .72, .13, 2), 5); s.add(drum(p, (-1.2, 1.2, -2.8), .66, .06, 2), 8)
        if kind == "supply":
            s.add(cut(box(p, (2.2, .55, -2.3), (1.7, 2.1, .7), .15), box(p, (2.2, .9, -1.6), (1.35, 1.15, .4), .1)), 3); s.add(box(p, (2.2, .9, -2.02), (1.3, 1.1, .04), .02), 8); s.add(box(p, (2.2, -.75, -1.6), (1.1, .22, .16), .05), 5); s.add(box(p, (2.2, 2.45, -1.65), (1.3, .16, .1), .05), 6)
            for xx in (.65, 3.75): s.add(rod(p, (xx, -1.4, -1.62), (xx, 2.4, -1.62), .09), 5)
        if kind == "fan":
            c = (2.35, .55, -2.6); q = drum(p, c, 1.75, .75, 2, .1); s.d = np.maximum(s.d, -drum(p, (2.35, .55, -2.9), 1.45, 1.0, 2, .02)); s.add(cut(q, drum(p, c, 1.46, 2, 2, .02)), 3); s.add(ring(p, (2.35, .55, -1.86), 1.6, .1, 2), 5); s.add(z + 5.2, 2)
            for a in range(8): t = a * np.pi / 4 + .2; s.add(ball(p, (2.35 + 1.62 * np.cos(t), .55 + 1.62 * np.sin(t), -1.8), .08), 7)
            s.add(box(p, (-1.3, .8, -2.6), (.5, .8, .3), .08), 5); s.add(drum(p, (-1.3, 1.1, -2.28), .28, .06, 2), 9)
        if kind == "boiler":
            s.add(soft(egg(p, (2.35, .5, -2.4), (2.05, 1.85, 1.3)), drum(p, (2.35, .5, -2.4), 1.9, 1.3, 1, .4), .3), 5); s.add(ring(p, (2.35, .1, -.42), .78, .13, 2), 4); s.add(drum(p, (2.35, .1, -.55), .74, .16, 2, .03), 6 if LIT[0] else 8)
            for yy in (-.75, 1.55): s.add(np.maximum(np.abs(np.hypot((x - 2.35), (z + 2.4) * 1.45) - 2.0) - .07, np.abs(y - yy) - .1), 7)
            for i in (-1, 0, 1): s.add(ring(p, (2.35 + i * .8, 1.3, -.68 - abs(i) * .12), .2, .08, 2), 7)
            s.add(rod(p, (2.35, 2.2, -2.4), (2.35, 4, -2.4), .5), 4)
        return s
    return f
LIT = [False]
def wall(p, m): x, y, z = p.T; return (.012 * noise(p, 3) + np.where(m == 2, .01 * np.sign(np.sin(y * 24)) * (np.abs(np.mod(y, 1.9) - .5) < .3), 0) + np.where(m == 1, .02 * np.maximum(np.sin(x * 40) * np.sin(z * 40), 0), 0)).astype(F)
ROOM = {1: (worn((.10, .10, .08), (.05, .055, .045)), .25), 2: (worn((.13, .14, .10), (.07, .075, .055)), .12), 3: (worn((.12, .11, .07), (.06, .055, .04)), .25), 4: (worn((.16, .15, .10), (.09, .07, .045)), .35), 5: (worn((.20, .13, .06), (.10, .065, .04)), .3), 6: ((.3, .3, .2), .5, (1.0, .5, .12)), 7: ((.35, .24, .1), .6), 8: ((.03, .07, .07), .9, (.004, .02, .02)), 9: ((.1, .3, .4), .9, (.05, .3, .5))}
SEEN = ((0, .5, 5.6), (0, .35, -3), 62)

def blades(p):
    s = Set(p); a = np.arctan2(p[:, 1], p[:, 0]); r = np.hypot(p[:, 0], p[:, 1]); k = 2 * np.pi / 6; q = np.mod(a + .35 * r + k / 2, k) - k / 2; tilt = p[:, 2] + q * r * .55
    s.add(np.maximum(np.maximum(np.abs(q) * r - .13 - .16 * r, np.abs(tilt) - .03), np.maximum(r - .93, .12 - r)) * .6, 1); s.add(egg(p, (0, 0, .05), (.2, .2, .16)), 2); return s

# ---- the caller: a man of 58 at a desk, in one colour ----
def caller(mouth, nod):
    def f(p):
        s = Set(p); q = turn(turn(p, (0, -.4, 0), 2, 4 + nod), (0, 0, 0), 1, 14)
        head = soft(egg(q, (0, .15, 0), (.56, .72, .64)), egg(q, (0, -.32, .1), (.42, .42, .5)), .2); head = soft(head, egg(q, (0, .02, .62), (.1, .2, .17)), .08); head = soft(head, egg(q, (0, .3, .5), (.42, .07, .14)), .1)
        for i in (-1, 1): head = soft(head, egg(q, (i * .27, -.1, .4), (.2, .16, .2)), .1); head = cut(head, egg(q, (i * .22, .14, .66), (.1, .05, .1))); s.add(egg(q, (i * .22, .14, .56), (.1, .07, .085)), 4); s.add(ball(q, (i * .2, .14, .635), .036), 5); s.add(rod(q, (i * .12, .3, .67), (i * .33, .3, .58), .035), 2); s.add(egg(q, (i * .57, .08, 0), (.07, .17, .11)), 1); s.add(ring(q, (i * .22, .15, .68), .155, .018, 2), 5)
        s.add(rod(q, (-.06, .17, .72), (.06, .17, .72), .016), 5); s.add(head, 1)
        beard = soft(egg(q, (0, -.42, .16), (.46, .38, .46)), egg(q, (0, -.17, .56), (.25, .07, .12)), .06); s.add(cut(beard, egg(q, (0, -.3, .62), (.13, .02 + mouth, .16))), 2)
        s.add(np.maximum(egg(q, (0, .32, -.02), (.63, .68, .7)), .42 - q[:, 1]), 3); s.add(ring(q, (0, .46, -.02), .6, .075), 3); s.add(ball(q, (0, 1.05, -.02), .13), 3)
        s.add(egg(p, (0, -1.85, -.25), (1.35, .95, .62)), 6); s.add(ring(turn(p, (0, 0, 0), 0, 14), (0, -1.0, -.1), .46, .16), 3); s.add(rod(p, (0, -.9, -.2), (0, -1.4, -.2), .36), 1)
        s.add(ring(q, (0, .15, .0), .66, .035, 2), 5); s.add(drum(q, (.62, .05, .02), .17, .06, 0), 5); s.add(rod(q, (.62, -.08, .1), (.3, -.45, .72), .025), 5); s.add(ball(q, (.28, -.46, .74), .05), 5)
        s.add(p[:, 2] + 2.4, 7); r = p.copy(); r[:, 0] = np.mod(p[:, 0] + .5, 1.0) - .5
        for yy in (.2, 1.0): s.add(box(r, (0, yy, -2.1), (.6, .03, .3), .01), 7); s.add(box(r, (.1, yy + .22, -2.1), (.22, .2, .14), .03), 8)
        s.add(rod(p, (1.35, -.6, -1.4), (1.35, .75, -1.4), .04), 5); s.add(ball(p, (1.35, .75, -1.4), .2), 9); return s
    return f
def wool(p, m): return np.where(m == 3, .03 * np.sin(p[:, 0] * 40) * np.sin(p[:, 1] * 40), np.where(m == 2, .05 * noise(p * V(3, 1, 3), 7), np.where(m == 6, .02 * noise(p, 6), np.where(m == 1, .012 * noise(p, 6), 0)))).astype(F)
CALLER = {1: ((.42, .42, .42), .25), 2: ((.62, .62, .62), .05), 3: ((.2, .2, .2), .02), 4: ((.8, .8, .8), .5), 5: ((.05, .08, .08), .6), 6: ((.3, .3, .3), .03), 7: ((.08, .08, .08), .1), 8: ((.2, .2, .2), .1), 9: ((1, 1, 1), .2, (1.6, 1.6, 1.6))}

def main(out, names, k):
    os.makedirs(out, exist_ok=True); want = lambda n: not names or n in names; at = lambda n: os.path.join(out, n + ".webp")
    if want("wearer"):
        w, h = int(620 * k), int(900 * k); a = render(wearer, WEARER, w, h, (-.2, -.1, 6.0, 6), [((9, 1.5, 6), (3.0, 2.75, 2.1), 9), ((-5, -2, 7), (.55, .75, .5), 8), ((8, -6, -3), (.5, 1.3, .9), 9)], cloth, (.05, .06, .045)); save(a, at("wearer"), (int(620 * 1.35), int(900 * 1.35)), 82)
    for n in ("warm1", "warm2", "warm3", "solder", "hold", "glass", "belt", "lead", "lining", "spanner", "seal", "chit"):
        if want(n): save(render(thing(n), SOLDER if n == "solder" else THING, int(220 * k), int(220 * k), (-1.05, 1.05, 1.05, 4), [((3, 4, 5), (1.05, 1.2, 1.12), 7), ((-4, 1, 3), (.25, .4, .4), 6)], stitch, (.2, .26, .25)), at(n), (176, 176), 84)
    for n in ("lock", "supply", "fan", "boiler", "boiler-lit"):
        if want(n):
            LIT[0] = n == "boiler-lit"; amber = (2.3, .8, .1); L0 = {"lock": [((-1.2, 1.3, -1.6), (.5, 1.0, 1.0), 1.6)], "supply": [((2.2, 1.1, -.6), (.6, 1.7, 1.5), 1.6)], "fan": [((2.35, .6, -4.2), (1.0, 2.6, 2.6), 1.5), ((-1.3, 1.1, -1.6), (.2, .9, 1.4), 1.0)], "boiler": [((4.6, 2.2, .4), (1.4, .7, .25), 2.2)], "boiler-lit": [((2.35, .1, 1.3), (4.2, 1.9, .45), 2.6), ((-2, 2.4, 1), (3, 1.9, .9), 4)]}[n]
            a = render(room(n.split("-")[0]), ROOM, int(1568 * min(k, 1.25) * .8), int(932 * min(k, 1.25) * .8), None, L0 + [((-3, 2.6, 1.5), (1.5, 1.35, .62), 2.6), ((4.5, 2.8, 2), (.75, .8, .4), 2.6)], wall, (.05, .06, .045), SEEN, 130, 22, ((.004, .006, .004), .03)); save(a, at(n), (1254, 746), 62, False)
    if want("blades"): save(render(blades, {1: (worn((.22, .2, .13), (.12, .1, .06), 3), .4), 2: ((.45, .3, .12), .6)}, int(460 * k), int(460 * k), (-1, 1, 1, 3), [((2, 3, 4), (1.3, 1.2, .8), 6), ((-2, -1, -3), (.5, 1.6, 1.5), 4)], lambda p, m: .006 * noise(p, 6), (.08, .1, .09)), at("blades"), (460, 460), 80)
    for i, (m, nod) in enumerate(((.0, 0), (.055, -2), (.1, 2))):
        if want("caller"):
            a = render(caller(m, nod), CALLER, int(340 * k), int(290 * k), (-1.45, 1.35, 1.45, 5), [((-2, 1.2, 5), (2.6, 2.6, 2.6), 6), ((3, 1, 1), (1.2, 1.2, 1.2), 3)], wool, (.2, .2, .2)); g = tone(a[..., :3].mean(-1, keepdims=True)); c = mix(V(.012, .06, .08), V(.62, .92, .95), g ** 1.5)
            im = Image.fromarray((np.clip(c, 0, 1) * 255).astype("u1")).resize((340, 290), Image.LANCZOS); im.save(at(f"caller{i}"), quality=70, method=6); print(at(f"caller{i}"))

if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; main(a[0], a[1:], .5 if "--draft" in sys.argv else 1.6)
