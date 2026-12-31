"""Puts each frame next to the capture of the same state: python3 compare.py <folder with the captures of capture.js>"""
import pathlib, sys
from PIL import Image

HERE = pathlib.Path(__file__).parent; REFS = HERE.parent.parent / "refs" / "starship-titanic-pet"; CAPS = pathlib.Path(sys.argv[1])
# state, frame, and the box of the 600 by 470 stage inside it
FULL, GOG = (20, 10, 620, 480), (22, 11, 688, 533)
PAIRS = [("talk-stone", "steam_ss1_stone_talk", FULL), ("talk-silver", "gog_g3_silver_talk", GOG), ("talk-wood", "gog_g4_wood_talk", GOG), ("pockets-stone", "gog_g1_stone_bag", GOG), ("pockets-wood", "gog_g7_wood_bag", GOG), ("meddler-stone", "gog_g11_stone_wand", GOG), ("meddler-silver", "gog_g9_silver_wand", GOG)]
for state, frame, box in PAIRS:
    if not (CAPS / f"{state}.png").exists(): continue
    a = Image.open(REFS / f"{frame}.jpg").convert("RGB").crop(box).resize((1200, 940), Image.LANCZOS); b = Image.open(CAPS / f"{state}.png").convert("RGB").resize((1200, 940), Image.LANCZOS)
    whole = Image.new("RGB", (1220, 478)); whole.paste(a.resize((600, 470), Image.LANCZOS), (0, 4)); whole.paste(b.resize((600, 470), Image.LANCZOS), (620, 4)); whole.save(HERE / f"compare_{state}.jpg", quality=88)
    panel = Image.new("RGB", (1200, 540)); panel.paste(a.crop((0, 675, 1200, 940)), (0, 0)); panel.paste(b.crop((0, 675, 1200, 940)), (0, 275)); panel.save(HERE / f"panel_{state}.jpg", quality=90)
