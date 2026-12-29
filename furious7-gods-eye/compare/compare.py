"""Puts the captures of SKYGLASS next to the frames:
    node furious7-gods-eye/capture.js <dir> && python3 furious7-gods-eye/compare/compare.py <dir>
Needs Pillow. The monitor of f7_f20 was filmed at an angle: one homography, fitted to the corners of its five panels
(rms 0.64 px), brings all of them back to rectangles."""
import sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).parent
REFS = HERE.parent.parent / "refs" / "furious7-gods-eye"
CAPS = Path(sys.argv[1])
# picture -> flat screen, row by row
H20 = [1.048744755789377, -0.07159293353534928, 2.54322058139479, 0.012640600250853822, 0.9848983895469605, -1.3244145260179097, 5.6987884842643765e-05, -7.420469166340593e-05, 1.0]


def inverse(m):
    a, b, c, d, e, f, g, h, i = m
    q = [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d]
    return [v / q[8] for v in q[:8]]


def frame(name):
    im = Image.open(REFS / f"{name}.webp").convert("RGB")
    return im.transform(im.size, Image.PERSPECTIVE, inverse(H20), Image.BICUBIC) if name == "f7_f20" else im


def cap(name):
    return Image.open(CAPS / f"{name}.png").convert("RGB")


def pair(out, ref, build, box=None, across=False):
    a, b = frame(ref), cap(build).resize((1440, 600), Image.LANCZOS)
    if box:
        a, b = a.crop(box), b.crop(box)
        k = (700 if across else 1200) / a.width
        a, b = (i.resize((round(i.width * k), round(i.height * k)), Image.LANCZOS) for i in (a, b))
    w, h = a.size
    sheet = Image.new("RGB", (w * 2 + 8, h) if across else (w, h * 2 + 8), (90, 90, 90))
    sheet.paste(a, (0, 0))
    sheet.paste(b, (w + 8, 0) if across else (0, h + 8))
    sheet.save(HERE / f"{out}.jpg", quality=84)


pair("compare_01_match", "f7_f4", "film-match")
pair("compare_02_match_face", "f7_f4", "film-match", (205, 20, 750, 475), True)
pair("compare_03_match_cameras", "f7_f4", "film-match", (740, 0, 1440, 600), True)
pair("compare_04_circle", "f7_f7", "film-fix")
pair("compare_05_circle_face", "f7_f7", "film-fix", (85, 20, 680, 590), True)
pair("compare_06_search", "f7_f9", "film-search")
pair("compare_07_search_mosaic", "f7_f9", "film-search", (545, 60, 1305, 585), True)
pair("compare_08_head", "f7_f20", "film-head")
pair("compare_09_town", "f7_f8", "film-town")
pair("compare_10_square", "f7_f17", "film-square")
pair("compare_11_globe", "f7_f23", "film-globe")
pair("compare_12_columns", "f7_f10", "film-wipe")
for name in ["page-ask", "page-wrong", "page-dark", "page-her", "page-trace", "page-tell", "page-off", "page-low"]:
    cap(name).save(HERE / f"cap_{name.replace('-', '_')}.jpg", quality=80)
for name in ["phone-ask", "phone-mark", "phone-head", "phone-trace", "phone-feed"]:
    im = cap(name)
    im.resize((360, round(im.height * 360 / im.width)), Image.LANCZOS).save(HERE / f"cap_{name.replace('-', '_')}.jpg", quality=84)
