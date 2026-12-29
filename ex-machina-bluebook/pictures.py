"""Turns the .ppm files of pictures.mjs into the .webp files of this folder: python3 pictures.py <dir>"""
import sys, pathlib
from PIL import Image
here = pathlib.Path(__file__).parent
for name, quality in (("city", 66), ("falls", 58), ("mountain", 72)):
    ppm = pathlib.Path(sys.argv[1]) / (name + ".ppm")
    if ppm.exists():
        Image.open(ppm).save(here / (name + ".webp"), quality=quality, method=6)
        print(name, (here / (name + ".webp")).stat().st_size // 1024, "kB")
