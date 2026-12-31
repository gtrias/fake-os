"""Film frame at the left, WARMER at the right: python3 predator-thermal/compare/build.py <folder of capture.js>"""
import pathlib
import sys

from PIL import Image

here = pathlib.Path(__file__).parent
frames, shots = here.parent.parent / "refs" / "predator-thermal", pathlib.Path(sys.argv[1])
PAIRS = {
    "s1_face": ("80EaBRgGylo_22_008", "s1-face"), "s1_side": ("80EaBRgGylo_22_026", "s1-side"),
    "s1_pair": ("tsTkUZ8eNeU_10_003", "s1-pair"), "s1_faces": ("tsTkUZ8eNeU_10_011", "s1-faces"),
    "s1_no_heat": ("mGLXbK2XWMY_46_009", "s1-no-heat"), "s1_leaves": ("mGLXbK2XWMY_46_004", "s1-forest"),
    "s2_first_bars": ("tsTkUZ8eNeU_52_009", "s2-first"), "s2_all_bars": ("tsTkUZ8eNeU_52_016", "s2-four"),
    "s2_closed": ("tsTkUZ8eNeU_52_019", "s2-closed"), "s2_line": ("tsTkUZ8eNeU_52_022", "s2-line"),
    "s3_shut": ("xEvb7B4O698_56_007", "s3-shut"), "s3_open": ("xEvb7B4O698_56_009", "s3-open"),
    "s3_lit": ("xEvb7B4O698_56_034", "s3-lit"), "s3_near": ("xEvb7B4O698_56_053", "s3-near"),
}
W, H = 760, 411
for name, (frame, shot) in PAIRS.items():
    a = Image.open(frames / f"{frame}.jpg").convert("RGB")
    b = Image.open(shots / f"{shot}.png").convert("RGB")
    cut = round((a.height - a.width / 1.85) / 2)  # the black bands above and below the film picture
    a = a.crop((0, cut, a.width, a.height - cut))
    sheet = Image.new("RGB", (W * 2 + 12, H), (120, 120, 120))
    sheet.paste(a.resize((W, H), Image.LANCZOS), (0, 0))
    sheet.paste(b.resize((W, H), Image.LANCZOS), (W + 12, 0))
    sheet.save(here / f"compare_{name}.jpg", quality=86)
