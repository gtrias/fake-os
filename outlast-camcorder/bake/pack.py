#!/usr/bin/env python3
"""The layers of meadow.c as pictures for the page: python3 pack.py <folder of the .pgm files> (needs Pillow)."""
import sys
from pathlib import Path
from PIL import Image

SRC, OUT = Path(sys.argv[1]), Path(__file__).parent.parent / "layers"
OUT.mkdir(exist_ok=True)


def save(im, name, quality):
    im.convert("RGB").save(OUT / f"{name}.webp", quality=quality, method=6)
    print(name, im.size, (OUT / f"{name}.webp").stat().st_size // 1024, "KB")


pano = Image.open(SRC / "pano.pgm")
w, h = pano.width, pano.height // 2
save(pano.crop((0, 0, w, h)), "moon", 40)
save(pano.crop((0, h, w, 2 * h)), "lamp", 34)
for name, quality, keep, scale in (("owl", 60, 1, 1), ("hedgehog", 42, 1, 1), ("deer", 58, 1, 1), ("punt", 40, 462 / 572, .8)):
    # keep: the upper part that stays (under the punt there is only grass); scale: against the rendered size
    frames = []
    for i in range(6):
        f = Image.open(SRC / f"{name}-{i}.pgm")
        fw, fh = f.width, f.height // 2
        size = (round(fw * scale), round(fh * keep * scale))
        two = Image.new("L", (size[0], 2 * size[1]))
        for layer in (0, 1):
            part = f.crop((0, layer * fh, fw, layer * fh + round(fh * keep)))
            two.paste(part.resize(size, Image.LANCZOS) if scale != 1 else part, (0, layer * size[1]))
        frames.append(two)
    sheet = Image.new("L", (frames[0].width * 6, frames[0].height))
    for i, f in enumerate(frames):
        sheet.paste(f, (i * f.width, 0))
    save(sheet, name, quality)
