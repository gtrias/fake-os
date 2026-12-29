"""Draws the two pictures of the tribute from noise and erosion. No photograph
is read: the coast, the ridges and the rivers come from the seed below.
Run: uv run --with numpy,numba,pillow oblivion-tower-desk/terrain.py
Writes terrain.webp (the map) and ground.webp (what the drone sees)."""

from pathlib import Path

import numpy as np
from numba import njit
from PIL import Image, ImageFilter

HERE = Path(__file__).parent
rng = np.random.default_rng(31)
# The map covers 52 x 34 blocks of the table grid.
W, H = 52 * 12, 34 * 12


def noise(w, h, cell, octaves, ridged=False, gain=0.5, warp=0.0):
    """Gradient noise, 0..1. Each octave is turned, so no lattice shows."""
    x, y = np.meshgrid(np.arange(w, dtype=float), np.arange(h, dtype=float))
    if warp:
        x, y = x + warp * (noise(w, h, cell * 0.8, 4) - 0.5), y + warp * (noise(w, h, cell * 0.8, 4) - 0.5)
    out, amp, total = np.zeros((h, w)), 1.0, 0.0
    for _ in range(octaves):
        a, ox, oy = rng.random(3) * (6.283, 512, 512)
        u, v = (x * np.cos(a) - y * np.sin(a)) / cell + ox, (x * np.sin(a) + y * np.cos(a)) / cell + oy
        turn = rng.random((512, 512)) * 6.283
        i, j = np.floor(u).astype(int), np.floor(v).astype(int)
        fu, fv = u - i, v - j

        def corner(di, dj):
            t = turn[(j + dj) % 512, (i + di) % 512]
            return np.cos(t) * (fu - di) + np.sin(t) * (fv - dj)

        su, sv = fu ** 3 * (fu * (fu * 6 - 15) + 10), fv ** 3 * (fv * (fv * 6 - 15) + 10)
        n = (corner(0, 0) * (1 - su) + corner(1, 0) * su) * (1 - sv) + (corner(0, 1) * (1 - su) + corner(1, 1) * su) * sv
        out += amp * ((1 - np.minimum(abs(n) * 2.2, 1)) ** 2 if ridged else np.clip(n * 0.8 + 0.5, 0, 1))
        total += amp
        amp *= gain
        cell = max(cell / 2, 1)
    return out / total


@njit
def erode(z, sea, steps):
    """Stream power: water runs to the lowest neighbour and cuts the bed."""
    h, w = z.shape
    flow = np.ones((h, w))
    for _ in range(steps):
        order = np.argsort(-z.ravel())
        flow[:] = 1.0
        to = np.full(h * w, -1)
        for k in order:
            y, x = k // w, k % w
            best, drop = -1, 0.0
            for dy in range(-1, 2):
                for dx in range(-1, 2):
                    yy, xx = y + dy, x + dx
                    if (dy or dx) and 0 <= yy < h and 0 <= xx < w:
                        d = (z[y, x] - z[yy, xx]) / (dy * dy + dx * dx) ** 0.5
                        if d > drop:
                            best, drop = yy * w + xx, d
            to[k] = best
            if best >= 0:
                flow[best // w, best % w] += flow[y, x]
        for k in order[::-1]:
            y, x = k // w, k % w
            if to[k] >= 0 and z[y, x] > sea:
                b = z[to[k] // w, to[k] % w]
                a = 0.045 * flow[y, x] ** 0.45
                z[y, x] = (z[y, x] + a * b) / (1 + a)
        z[1:-1, 1:-1] += 0.03 * (z[:-2, 1:-1] + z[2:, 1:-1] + z[1:-1, :-2] + z[1:-1, 2:] - 4 * z[1:-1, 1:-1])
    return flow


def up(a, k, how=Image.BICUBIC):
    return np.asarray(Image.fromarray(a.astype(np.float32)).resize((a.shape[1] * k, a.shape[0] * k), how))


def blur(a, r):
    lo, hi = a.min(), a.max()
    im = Image.fromarray(((a - lo) / (hi - lo) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))
    return np.asarray(im) / 255 * (hi - lo) + lo


def mix(a, b, t):
    return a + (np.asarray(b, float) - a) * t[..., None]


def the_map():
    x, y = np.meshgrid(np.arange(W) / 12, np.arange(H) / 12)
    # Coast: a gulf in the lower right, two capes and an island.
    shore = 1.05 * (x - 23) + 1.7 * (y - 27.5) + 26 * (noise(W, H, 130, 7, gain=0.58, warp=60) - 0.5)
    shore -= 13 * np.exp(-(((x - 39.5) / 3.2) ** 2 + ((y - 15.5) / 5.5) ** 2))
    shore -= 27 * np.exp(-(((x - 43) / 2.6) ** 2 + ((y - 26) / 1.5) ** 2))
    shore += 12 * np.exp(-(((x - 29) / 2.6) ** 2 + ((y - 21) / 3.6) ** 2))
    land = 1 / (1 + np.exp(shore * 0.8))
    range_ = np.clip(noise(W, H, 170, 4, warp=120) * 4.6 - 1.95, 0, 1)      # where the mountains are
    z = land * (0.2 + (0.05 + 0.95 * range_) * 0.6 * noise(W, H, 95, 7, True, 0.56, warp=70) + 0.22 * noise(W, H, 70, 6))
    sea = 0.15
    flow = erode(z, sea, 34)
    k = 3
    big, water = up(z, k), up(np.log(flow), k)
    range_ = up(range_, k)
    big = big + (0.003 + 0.016 * range_) * (noise(W * k, H * k, 22, 5, True, 0.6, warp=16) - 0.5) * (big > sea)
    gy, gx = np.gradient(blur(big, 0.7) * 200)
    light = np.clip((0.66 * -gx + 0.5 * -gy + 0.62) / np.sqrt(gx * gx + gy * gy + 1), 0, 1)
    wet = np.clip((sea + 0.004 - blur(big, 0.8)) / 0.014, 0, 1)
    patch = noise(W * k, H * k, 260, 6, gain=0.6, warp=160)
    fields = noise(W * k, H * k, 60, 6, gain=0.65, warp=70)
    rgb = np.empty(big.shape + (3,))
    rgb[:] = (22, 36, 39)
    rgb = mix(rgb, (86, 112, 112), light ** 1.3 * (0.2 + 0.75 * patch))
    rgb = mix(rgb, (70, 80, 76), np.clip((fields - 0.52) * 4, 0, 0.6) * (1 - range_))
    rgb = mix(rgb, (12, 22, 26), np.clip((0.45 - fields) * 5, 0, 0.55))
    rgb = mix(rgb, (104, 128, 126), np.clip((patch - 0.56) * 4, 0, 0.45))
    scars = np.clip((noise(W * k, H * k, 46, 6, True, 0.7, warp=60) - 0.42) * 4, 0, 1)
    rgb = mix(rgb, (190, 214, 212), np.clip((light - 0.62) * 3, 0, 1) * scars * (0.08 + 0.8 * range_))
    rgb = mix(rgb, (150, 178, 176), np.clip((water - 5.6) / 3, 0, 1) * 0.55 * (big > sea + 0.01))
    blue = mix(np.broadcast_to((22, 45, 56), rgb.shape).astype(float), (33, 70, 86), np.clip(noise(W * k, H * k, 420, 6) * 2 - 0.5, 0, 1))
    shelf = np.clip(1 - (sea - blur(big, 12)) / 0.15, 0, 1) ** 3
    blue = mix(blue, (56, 92, 100), shelf * (0.25 + 0.7 * fields))
    rgb = rgb * (1 - wet[..., None]) + blue * wet[..., None]
    rgb += rng.normal(0, 3.5, big.shape)[..., None]
    Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).resize((1560, 1020), Image.LANCZOS).save(HERE / "terrain.webp", quality=72, method=6)


def the_ground():
    w, h = 1280, 536
    n, fine = noise(w, h, 120, 7, gain=0.62), noise(w, h, 9, 4, gain=0.75)
    strip = np.repeat(noise(w // 5, h, 24, 5, gain=0.65), 5, axis=1)
    v = np.clip(0.5 + (0.4 * n + 0.3 * strip + 0.3 * fine - 0.5) * 2.7, 0, 1)
    x, y = np.meshgrid((np.arange(w) - w / 2) / (w / 2), (np.arange(h) - h / 2) / (h / 2))
    v *= np.clip(1.2 - 0.42 * np.abs(x) ** 3 - 0.18 * y ** 2, 0, 1)
    stops = np.array([0, 0.25, 0.5, 0.75, 1.0])
    ramp = np.array([(70, 4, 0), (130, 22, 0), (176, 48, 2), (210, 78, 8), (238, 124, 34)], float)
    rgb = np.stack([np.interp(v, stops, ramp[:, c]) for c in range(3)], -1)
    Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(HERE / "ground.webp", quality=66, method=6)


the_map()
the_ground()
