"""Compiles scene.cpp, draws every picture of the tribute and packs them in ../pictures/.
python3 starship-titanic-pet/art/make.py [small]    (small: only the things and faces; needs g++ with OpenMP and Pillow; TMPDIR holds the work files)
"""
import os, pathlib, subprocess, sys, tempfile
from PIL import Image

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent / "pictures"
WORK = pathlib.Path(os.environ.get("TMPDIR", tempfile.gettempdir())) / "art"
OUT.mkdir(exist_ok=True); WORK.mkdir(parents=True, exist_ok=True)
subprocess.run(["g++", "-O3", "-march=native", "-ffast-math", "-fopenmp", "-o", WORK / "scene", HERE / "scene.cpp"], check=True)

W, H = 1200, 680
def draw(what, flags="", size=(W, H), box=None, n=2):
    box = box or (0, 0, *size); f = WORK / f"{what}_{flags}_{'_'.join(map(str, box))}_{size[0]}.ppm"
    subprocess.run([WORK / "scene", what, flags, f, *map(str, (*size, *box, n))], check=True)
    return Image.open(f).convert("RGB")
def save(im, name, q=84): im.save(OUT / f"{name}.webp", quality=q, method=6); print(name, im.size, (OUT / f"{name}.webp").stat().st_size, flush=True)

# Things, gadgets and portraits on black, first: they are quick.
SMALL = ["ticket", "sweet", "key", "spoon", "napkin", "tie", "chit", "lamp", "chair", "clock", "gramophone", "picture", "door", "tube1", "tube2", "tube3"]
strip = Image.new("RGB", (len(SMALL) * 128, 128))
for i, name in enumerate(SMALL): strip.paste(draw(name, "", (128, 128), n=3), (i * 128, 0))
save(strip, "things")
faces = Image.new("RGB", (3 * 128 + 6 * 96, 192))
for i, name in enumerate(["pomfret", "tansy", "barnaby"]):
    faces.paste(draw(name, "F", (128, 128), n=3), (i * 128, 0))
    for k, flags in enumerate(["", "T"]): faces.paste(draw(name, flags, (96, 192), n=3), (384 + (i * 2 + k) * 96, 0))
save(faces, "faces")
if sys.argv[1:] == ["small"]: sys.exit()

# The room: the start, the end, and the parts that change. Left part: who is there, and the chair. Small parts: a mouth that talks.
LEFT, FACE = (0, 80, 540, 680), (540, 170, 730, 350)
save(draw("room", "P"), "room")
save(draw("room", "O"), "supper")
for name, flags in {"tansy": "PA", "barnaby": "PB", "chair": "PC", "tansy-chair": "PAC", "barnaby-chair": "PBC", "supper-chair": "OC"}.items(): save(draw("room", flags, box=LEFT), f"left-{name}")
save(draw("room", "PR", box=(200, 92, 350, 278)), "picture-back")
save(draw("room", "PT", box=FACE), "talk-pomfret")
save(draw("room", "PX", box=FACE), "cross-pomfret")
for name, flags, box in [("tansy", "PAT", (180, 490, 260, 540)), ("barnaby", "PBT", (40, 310, 400, 480)), ("tansy-chair", "PACT", (330, 400, 430, 470)), ("barnaby-chair", "PBCT", (40, 310, 400, 480))]: save(draw("room", flags, box=box), f"talk-{name}")
