"""Makes the pictures of MAINSPRING: builds rooms.c, draws every room and state, grades them like the feed of an old
camera, and writes rooms/*.webp and rooms.js (where each clock is in its picture). The page does not need this file.
Needs gcc, ffmpeg, numpy and Pillow. Usage: python3 rooms.py [work folder] [room:state ...]
A raw picture that is in the work folder already is not drawn again, unless it is named."""
import json, os, subprocess, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "work")
ROOMS = [(r, s) for r in range(1, 12) for s in ((0, 1, 2) if r in (3, 6, 7, 9, 11) else (0, 1))]
SIDE = 520                                   # width of the pictures of one side of the office, in px of 1600
OFFICE = [(12, 0), (12, 11)] + [(12, s) for s in range(1, 11)]
wanted = [tuple(map(int, a.split(":"))) for a in sys.argv[2:]]
os.makedirs(WORK, exist_ok=True); os.makedirs(os.path.join(HERE, "rooms"), exist_ok=True)
subprocess.run(["gcc", "-O3", "-march=native", "-ffast-math", "-fopenmp", "-o", f"{WORK}/rooms", f"{HERE}/rooms.c", "-lm"], check=True)


def draw(room, state):
    out, (w, h, n) = f"{WORK}/{room}_{state}.ppm", (1600, 720, 32) if room == 12 else (960, 540, 40)
    part = [] if state in (0, 11) or room < 12 else ["0", str(SIDE)] if state < 6 else [str(1600 - SIDE), "1600"]
    if os.path.exists(out) and (room, state) not in wanted: return out, part
    subprocess.run(["nice", "-n", "5", f"{WORK}/rooms", str(room), str(state), str(w), str(h), str(n), out] + part, check=True, capture_output=True, text=True)
    return out, part


def clean(path):
    """Lonely bright points go, then the grain."""
    if os.path.exists(path + ".n.png") and os.path.getmtime(path + ".n.png") > os.path.getmtime(path):
        return np.asarray(Image.open(path + ".n.png").convert("RGB")).astype(np.float32) / 255
    a = np.asarray(Image.open(path)).astype(np.float32); l = a.mean(2)
    near = np.stack([np.roll(l, (dy, dx), (0, 1)) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx]); mid = np.median(near, 0)
    bad = l > mid * 1.25 + 5; b = np.stack([np.median(np.stack([np.roll(a[..., c], (dy, dx), (0, 1)) for dy in (-1, 0, 1) for dx in (-1, 0, 1)]), 0) for c in range(3)], 2)
    a[bad] = b[bad]; Image.fromarray(a.astype(np.uint8)).save(path + ".png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path + ".png", "-vf", "nlmeans=s=4:p=5:r=11", path + ".n.png"], check=True)
    return np.asarray(Image.open(path + ".n.png").convert("RGB")).astype(np.float32) / 255


def grade(a, office, level=1):
    l = a @ np.array([.30, .59, .11], np.float32); keep, power, gain = (1.15, 1.75, 1.45) if office else (.45, 1.34, 1.08 * level)
    a = l[..., None] + (a - l[..., None]) * keep; return np.clip(np.clip(a, 0, 1) ** power * gain - .02, 0, 1)


clocks = {}
for room, state in ROOMS + OFFICE:
    if state == 0:
        clocks[room] = json.loads(subprocess.run([f"{WORK}/rooms", str(room), "0", "960", "540", "1", "-"], check=True, capture_output=True, text=True).stdout)
    path, part = draw(room, state); raw = clean(path)
    if state == 0: level = float(np.clip(30 / 255 / grade(raw, room == 12).mean(), .75, 1.3))    # every camera about as dark as the stills
    a = grade(raw, room == 12, level)
    if part: a = a[:, int(part[0]):int(part[1])]
    name = f"rooms/{room}-{state}.webp"; Image.fromarray((a * 255 + .5).astype(np.uint8)).save(os.path.join(HERE, name), quality=72, method=6)
    print(name, os.path.getsize(os.path.join(HERE, name)), flush=True)

data = {f"{r}{s}": {k: c[s + k] for k in ("dial", "dx", "dy", "pivot", "bob", "bx")} for r, c in clocks.items() for s in ("", "L", "R") if s + "dial" in c}
with open(os.path.join(HERE, "rooms.js"), "w") as f:
    f.write('"use strict";\n/* Where the clock of each room is, in px of a picture 1280 wide. The office, 12, is 1600 wide, and has one more at each side. Made by rooms.py. */\nconst CLOCKS = ' + json.dumps(data).replace('}, "', '},\n  "') + ';\nif (typeof module !== "undefined") module.exports = CLOCKS;\n')
