#!/usr/bin/env python3
"""Draws the pictures of HINDSIGHT with render.c: one strip for each room, and one sheet with the parts that change.
Run: python3 journeyman-biochip/scenes/bake.py <work folder> [samples] [room …]     (gcc and Pillow; about an hour of processor time)
Writes scenes/<room>.webp, scenes/<room>-bits.webp and scenes/scenes.js. The site needs only those."""
import json, math, subprocess, sys
from pathlib import Path
from PIL import Image

HERE, WORK = Path(__file__).parent, Path(sys.argv[1])
SAMPLES, ONLY = int(sys.argv[2]) if len(sys.argv) > 2 else 36, sys.argv[3:]
W, H, HOR, RAD = 1935, 512, 184, 652


def at(x, y, z):
    return (math.degrees(math.atan2(x, z)) + 85) / 170 * W, HOR - RAD * (y - 1.55) / math.hypot(x, z)


def around(p, w, h):
    """w and h in pixels around a point of the room"""
    x, y = at(*p)
    x0, y0, x1, y1 = max(0, round(x - w / 2)), max(0, round(y - h / 2)), min(W, round(x + w / 2)), min(H, round(y + h / 2))
    return x0, y0, x1 - x0, y1 - y0


HUT, MARIT, ANTON, IFE = (560, 150, 680, 362), (1270, 70, 420, 442), (1190, 60, 410, 452), (1290, 110, 330, 402)
WINDOW, JAR = around((-.33, 1.7, 4.09), 96, 130), around((1.42, 1.6, 3.98), 130, 130)
SHELF = (720, 105, 480, 215)
ROOMS = {
    "ferry": (0, (0, 0, W, H), {"window-cork": (4, WINDOW), "window-none": (8, WINDOW), "stand": (16, around((-3.245, 1.23, 1.57), 90, 120)), "jar-open": (32, JAR), "jar-less": (96, JAR), "stir": (1, MARIT), "look": (2, MARIT)}),
    "hut": (1, (0, 0, W, H), {"off-heater": (4, HUT), "off-free": (20, HUT), "off-tape": (52, HUT), "stowed-free": (28, HUT), "stowed-tape": (60, HUT), "off-reels": (116, HUT), "stowed-reels": (124, HUT), "stir": (1, ANTON), "look": (2, ANTON), "dark": (4, ANTON), "dark-stir": (5, ANTON), "dark-look": (6, ANTON)}),
    "station": (2, (0, 0, W, H), {"open": (4, (560, 70, 200, 270)), "tapes": (8, SHELF), "stir": (1, IFE), "look": (2, IFE)}),
    "office": (3, (0, 0, W, H), {f"plate{i}": (1 << i, around(p, 220, 190)) for i, p in enumerate([(-2.61, 1.42, 1.67), (-2.05, 1.42, 2.65), (-1.37, 1.42, 3.65)])}),
    "odile": (4, (0, 0, 640, 512), {"talk": (4, (230, 300, 150, 110)), "blink": (8, (215, 235, 170, 90))}),
    "things": (5, (0, 0, 320, 320), {n: (i + 1, (0, 0, 320, 320)) for i, n in enumerate(["thread", "cork", "sheet", "tape"])}),
}


def draw(room, state, box, samples):
    out = WORK / f"bake-{room}-{state}.pam"
    subprocess.run([WORK / "render", str(room), str(state), str(samples), out, *map(str, box)], check=True)
    b = out.read_bytes()
    i = b.index(b"ENDHDR\n") + 7
    out.unlink()
    return Image.frombytes("RGBA", (box[2], box[3]), b[i:])


def soften(im, box, edge=14):
    """the border of a part fades, except where it is the border of the room"""
    x, y, w, h = box
    a = Image.new("L", (w, h))
    px = a.load()
    for v in range(h):
        for u in range(w):
            d = min(u if x else 99, v if y else 99, w - 1 - u if x + w < W else 99, h - 1 - v if y + h < H else 99)
            px[u, v] = min(255, round(255 * d / edge))
    im.putalpha(a)
    return im


subprocess.run(["gcc", "-O3", "-march=native", "-ffast-math", "-fno-finite-math-only", "-fopenmp", HERE / "render.c", "-o", WORK / "render", "-lm"], check=True)
index = HERE / "scenes.js"
data = json.loads(index.read_text().split("=", 1)[1].rstrip(";\n")) if index.exists() else {}
for name, (room, whole, bits) in ROOMS.items():
    if ONLY and name not in ONLY:
        continue
    if name != "things":
        draw(room, 0, whole, SAMPLES).convert("RGB").save(HERE / f"{name}.webp", quality=84, method=6)
    parts, x, y, row, where = {}, 0, 0, 0, {}
    for key, (state, box) in bits.items():
        im = draw(room, state, box, SAMPLES)
        parts[key] = im.resize((160, 160), Image.LANCZOS) if name == "things" else soften(im, box)
    for key in sorted(parts, key=lambda k: -parts[k].height):
        im = parts[key]
        if x + im.width > 2040:
            x, y, row = 0, y + row, 0
        where[key] = [*bits[key][1], x, y]
        parts[key] = (im, x, y)
        x, row = x + im.width, max(row, im.height)
    sheet = Image.new("RGBA", (max(p[1] + p[0].width for p in parts.values()), y + row))
    for im, u, v in parts.values():
        sheet.paste(im, (u, v))
    sheet.save(HERE / f"{name}-bits.webp", quality=84, method=6)
    data[name] = {"size": whole[2:], "bits": where}
    index.write_text("/* made by bake.py: where every changing part lies in its room and on its sheet: x, y, w, h, then x, y on the sheet */\nconst SCENES = " + json.dumps(data) + ";\n")
    print(name, sheet.size, flush=True)
