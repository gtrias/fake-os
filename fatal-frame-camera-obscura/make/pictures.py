"""Makes the pictures of LATENT: ../rooms/*.webp from rooms.c. Needs gcc, Pillow and numpy. The page needs none of this.
   python3 pictures.py [--width 2640] [--samples 64] [--threads 6] [--out DIR] [room ...]"""
import argparse, os, subprocess, tempfile
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOMS = ["kitchen", "hall", "parlour", "toproom"]
# Exposure and tone of each picture. NOW is cold and dark, THEN is amber: the two scenes of the reference stills.
LIGHT = {"now": dict(gain=3.0, tint=(.84, 1.0, 1.06), black=.003, sat=.85, bend=.75), "then": dict(gain=1.25, tint=(1.10, .98, .74), black=.0, sat=.95, bend=.35)}
GAIN = {("kitchen", "now"): 1.15, ("hall", "now"): 1.25, ("parlour", "now"): 1.1, ("toproom", "now"): .8, ("toproom", "then"): .8}


def tone(a, state, gain):
    p = LIGHT[state]
    a = np.maximum(a * p["gain"] * gain * np.array(p["tint"]) - p["black"], 0)
    grey = (a @ np.array([.3, .6, .1]))[..., None]
    a = grey + (a - grey) * p["sat"]
    a = np.clip(a * (1 + a / 9) / (1 + a), 0, 1) ** (1 / 2.2)  # soft shoulder
    return a + p["bend"] * (a * a * (3 - 2 * a) - a)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--width", type=int, default=2640); ap.add_argument("--samples", type=int, default=64)
    ap.add_argument("--threads", type=int, default=6); ap.add_argument("--out", default=os.path.join(HERE, "..", "rooms"))
    ap.add_argument("--keep"); ap.add_argument("--states", default="now,then"); ap.add_argument("rooms", nargs="*", default=ROOMS)
    o = ap.parse_args(); os.makedirs(o.out, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        exe = os.path.join(tmp, "rooms")
        subprocess.run(["gcc", "-O3", "-march=native", "-ffast-math", "-o", exe, os.path.join(HERE, "rooms.c"), "-lm", "-lpthread"], check=True)
        for room in o.rooms:
            for state in o.states.split(","):
                w, h = o.width, round(o.width * 860 / 2640)
                raw = os.path.join(o.keep or tmp, f"{room}-{state}-{w}.pfm")
                if not (o.keep and os.path.exists(raw)):
                    subprocess.run([exe, str(ROOMS.index(room)), state, str(w), str(h), str(o.samples), str(o.threads), raw], check=True)
                with open(raw, "rb") as f:
                    for _ in range(3): f.readline()
                    a = np.frombuffer(f.read(), np.float32).reshape(h, w, 3)
                im = Image.fromarray((tone(a, state, GAIN.get((room, state), 1)) * 255 + .5).astype(np.uint8))
                name = os.path.join(o.out, f"{room}-{state}.webp"); im.save(name, quality=74, method=6)
                print(name, os.path.getsize(name) // 1024, "KB", "median", np.median(np.asarray(im), axis=(0, 1)))


main()
