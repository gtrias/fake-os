"""Puts each frame beside the same state of the tribute: python3 gattaca-gate/compare/build.py <folder of capture.js>     (needs numpy and Pillow, and the frames in refs/gattaca-gate/)"""
import sys, pathlib, numpy as np
from PIL import Image
HERE = pathlib.Path(__file__).parent; REFS = HERE.parents[1] / "refs/gattaca-gate"; CAPS = pathlib.Path(sys.argv[1]); H = 480
ref = lambda n: Image.open(REFS / f"{n}.jpg").convert("RGB"); cap = lambda n: Image.open(CAPS / f"{n}.png").convert("RGB")
def flat(im, corners, w, h):
    """the part of a frame between four corners, seen from the front"""
    rows, right = [], []
    for (x, y), (u, v) in zip([(0, 0), (w, 0), (w, h), (0, h)], corners): rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; right += [u, v]
    return im.transform((w, h), Image.PERSPECTIVE, tuple(np.linalg.solve(np.array(rows, float), np.array(right, float))), Image.BICUBIC)
def pair(name, *ims):
    ims = [i.resize((round(i.width * H / i.height), H), Image.LANCZOS) for i in ims]; out = Image.new("RGB", (sum(i.width for i in ims) + 10 * (len(ims) - 1), H), "#777"); x = 0
    for i in ims: out.paste(i, (x, 0)); x += i.width + 10
    out.save(HERE / f"compare_{name}.jpg", quality=84)
wide = lambda im: im.crop((0, im.height * 138 // 1080, im.width, im.height * 942 // 1080)); SCREEN = (248, 97, 853, 550)  # the screen in the captures s1-card and roll-*
near = [(403, 235), (1201.5, 240), (1172, 894), (354, 845)]; front = [(433, 210), (842, 210), (844, 516), (430, 518)]
pair("s1_monitor", wide(ref("06lJhEc7zIo_9_025")), cap("s1-card")); pair("s1_card", flat(ref("IwuTa-jy63E_398_027"), near, 1000, 750), cap("s1-card").crop(SCREEN)); pair("s1_registry", ref("NIIZ2P-fiyI_104_030"), cap("s1-registry")); pair("s1_search", ref("NIIZ2P-fiyI_104_015"), cap("s1-search"))
for i, (a, b) in enumerate((("013", "roll-10"), ("014", "roll-14"), ("019", "roll-35"))): pair(f"s1_arrival_{i + 1}", flat(ref("06lJhEc7zIo_9_" + a), front, 800, 600), cap(b).crop(SCREEN))
pair("s1_reader", flat(ref("NIIZ2P-fiyI_80_003"), [(338, 260), (1290, 95), (1500, 860), (560, 1050)], 1000, 860), cap("s1-wand").crop((150, 60, 1090, 720))); pair("s1_reader_whole", ref("NIIZ2P-fiyI_104_004"), cap("s1-wand-whole"))
pair("s2_gate", wide(ref("IwuTa-jy63E_239_005")), cap("s2-gate")); pair("s2_gate_idle", wide(ref("IwuTa-jy63E_239_002")), cap("s2-idle")); pair("s2_needle", wide(ref("IwuTa-jy63E_239_010")), cap("s2-needle"))
pair("s3_deck", wide(ref("IwuTa-jy63E_398_010")), cap("s3-deck")); pair("s3_front", wide(ref("IwuTa-jy63E_398_023")), cap("s3-pan")); pair("s4_desk", wide(ref("IwuTa-jy63E_262_027")), cap("s4-desk")); pair("s4_keys", wide(ref("IwuTa-jy63E_262_040")), cap("s4-sweep"))
