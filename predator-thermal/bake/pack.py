"""Packs the plates of plates.js as WebP: python3 predator-thermal/bake/pack.py <dir>"""
import pathlib
import sys

from PIL import Image

source, out = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent.parent / "layers"
for name in ("ground", "panel", "lid", "inside"):
    picture = Image.open(source / f"{name}.ppm").convert("RGB")
    if name != "ground":
        picture.putalpha(Image.open(source / f"{name}.pgm").convert("L"))
    picture.save(out / f"{name}.webp", quality=62 if name == "ground" else 78, method=6)
