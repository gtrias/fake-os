"""Montages of DRIFTVISOR against the reference frames.
   node ready-player-one-oasis/capture.js <dir> && python3 ready-player-one-oasis/compare/compare.py <dir>"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE, CAPS = Path(__file__).parent, Path(sys.argv[1])
REFS = HERE / "../../refs/ready-player-one-oasis"
FONT = ImageFont.load_default(20)
PAIRS = [  # name, frame, capture, part of the frame
    ("01_visor_cyan", "GSSDev_008", "film-cyan", None),
    ("02_visor_cyan_detail", "GSSDev_008", "film-cyan", (400, 0, 1200, 340)),
    ("03_thick_arrow", "GSSDev_008", "film-cyan", (230, 240, 630, 460)),
    ("04_lens_message", "HeroVisors_003", "film-lens", (260, 90, 1340, 590)),
    ("05_visor_red", "GSSDev_007", "film-red", None),
    ("06_visor_menus", "GSSDev_009", "film-menu", None),
    ("07_round_view", "Huds_001", "film-scan", None),
] + [(f"{i:02}_tunnel_{n}", f"TunnelSeq_{n}", f"film-tunnel-{n}", None) for i, n in enumerate(["002", "004", "005", "006", "008", "009", "010"], 8)]

for name, frame, cap, part in PAIRS:
    a, b = Image.open(REFS / f"{frame}.jpg").convert("RGB"), Image.open(CAPS / f"{cap}.png").convert("RGB")
    assert a.size == b.size, (name, a.size, b.size)
    if part:
        a, b = a.crop(part), b.crop(part)
    w = 1200
    h = round(a.height * w / a.width)
    out = Image.new("RGB", (w, 2 * h + 64), "#e8e8e8")
    draw = ImageDraw.Draw(out)
    for i, (im, text) in enumerate([(a, f"reference: {frame}"), (b, "tribute")]):
        out.paste(im.resize((w, h), Image.LANCZOS), (0, i * (h + 32) + 32))
        draw.text((8, i * (h + 32) + 4), text, fill="#111", font=FONT)
    out.save(HERE / f"compare_{name}.jpg", quality=86)
for cap in ["page-look", "page-message", "page-scan", "page-towers", "page-up", "page-done", "page-low", "phone-message", "phone-look", "phone-scan"]:
    Image.open(CAPS / f"{cap}.png").convert("RGB").save(HERE / f"cap_{cap.replace('-', '_')}.jpg", quality=84)
