"""Puts each capture beside its frame, and one over the other: python3 watchmen-owlship/compare/compare.py <dir of capture.js>
Needs Pillow and refs/watchmen-owlship/. All frames are flat designs seen from the front: no perspective to correct."""
import os, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__)); REFS = os.path.join(HERE, "../../refs/watchmen-owlship")
FLIGHT, ATTACK, HUD = "Owl_SW_Flight_Mode_Generic_Loop_v001.gif", "Owl_SW_Attack_Mode_Generic_Loop_v001.gif", "Owl_HUD_Attack_Mode_Generic_Intro_prores_v064-2.gif"
# capture: file, picture of the loop, crop x y w h in 1920 x 1080
LIST = {
    "s1_flight": (FLIGHT, 0, (386, 217, 1148, 646)), "s1_scan": (ATTACK, 0, (386, 217, 1148, 646)), "s1_scan_dim": (ATTACK, 6, (386, 217, 1148, 646)),
    "s2_hud_f12": (HUD, 12, (420, 210, 1080, 660)), "s2_hud_f16": (HUD, 16, (420, 210, 1080, 660)), "s2_hud_f20": (HUD, 20, (420, 210, 1080, 660)), "s2_hud": (HUD, 30, (420, 210, 1080, 660)),
    "s3_loupe": ("Screen_C_Loop_v001.gif", 0, (324, 99, 1271, 882)), "s3_chart": ("Screen_G_Loop_v002.gif", 0, (323, 129, 1271, 882)), "s3_dials": ("Screen_H_v001.gif", 0, (316, 98, 1271, 882)),
    "s3_fans": ("Screen_E_Damaged_prores_v001.gif", 0, (316, 133, 1271, 882)), "s3_tools": ("Screen_I_Loop_prores_v001.gif", 0, (321, 100, 1271, 882)),
}
only = sys.argv[2:]
for name, (file, n, (x, y, w, h)) in LIST.items():
    if only and name not in only:
        continue
    im = Image.open(os.path.join(REFS, file)); im.seek(n); im = im.convert("RGB")
    if im.width == 960:
        im = im.resize((1920, 1080), Image.LANCZOS)
    ref = im.crop((x, y, x + w, y + h)); ours = Image.open(os.path.join(sys.argv[1], name + ".png")).convert("RGB").resize((w, h))
    both = Image.new("RGB", (w * 2 + 8, h + 26), "#222"); both.paste(ref, (0, 26)); both.paste(ours, (w + 8, 26))
    d = ImageDraw.Draw(both); d.text((8, 6), f"design by Territory Studio, picture {n} of the loop", fill="#ddd"); d.text((w + 16, 6), "NIGHTJAR", fill="#ddd")
    both.save(os.path.join(HERE, f"compare_{name}.jpg"), quality=85)
    Image.merge("RGB", (ref.convert("L"), ours.convert("L"), ours.convert("L"))).save(os.path.join(HERE, f"overlay_{name}.jpg"), quality=85)
