"""Makes the three faces of the panel: speckled stone, brushed silver and red wood. Our own noise, set to the colours measured on the frames.
python3 starship-titanic-pet/art/face.py            (needs numpy and Pillow)
"""
import pathlib
import numpy as np
from PIL import Image, ImageFilter

OUT = pathlib.Path(__file__).parent.parent / "pictures"; OUT.mkdir(exist_ok=True)
W, H = 1200, 218
rnd = np.random.default_rng(1998)

def cloud(w, h):
    """Noise of w by h spots, smoothly enlarged to the whole face, between -1 and 1."""
    a = Image.fromarray((rnd.random((h, w)) * 255).astype("uint8")).resize((W, H), Image.BICUBIC); return np.asarray(a, float) / 127.5 - 1
def save(rgb, name): Image.fromarray(np.clip(rgb, 0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(.4)).save(OUT / f"{name}.webp", quality=72, method=6)
def paint(colour, light): return np.array(colour, float)[None, None] * (1 + light[..., None])

grain = cloud(W // 2, H // 2)
stone = paint((0x98, 0x82, 0x6f), .05 * cloud(9, 3) + .10 * grain + .05 * cloud(W, H)); pits = cloud(W // 2, H // 2) > .8
stone[pits] *= .66; stone[np.roll(pits, 2, 0) & ~pits] *= 1.13
save(stone, "stone")
save(paint((0xbc, 0xb0, 0xb5), .07 * cloud(7, 2) + .07 * cloud(40, H // 2) + .09 * cloud(110, H)), "silver")
y = np.linspace(0, 1, H)[:, None]; bend = cloud(5, 3) * .05 + cloud(16, 5) * .012
rings = np.sin((y + bend) * 95) * .5 + np.sin((y + bend * 1.6) * 41) * .5
save(paint((0x82, 0x22, 0x0e), .13 * rings + .17 * cloud(22, H // 2) + .16 * cloud(120, H) + .10 * cloud(6, 2)), "wood")
