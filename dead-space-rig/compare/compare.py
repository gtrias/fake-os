"""Frame at the left, WICK at the right. Needs numpy and pillow.
    node dead-space-rig/capture.js <dir>
    python3 dead-space-rig/compare/compare.py <dir>
The flat pictures have their perspective corrected on both sides, with the corners measured in the frames."""
import sys, os
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); REF = os.path.join(HERE, "..", "..", "refs", "dead-space-rig"); CAP = sys.argv[1]
ref = lambda n: Image.open(os.path.join(REF, n + ".jpg")).convert("RGB"); cap = lambda n: Image.open(os.path.join(CAP, n + ".png")).convert("RGB")
F = 1920 / 1568; DOWN = 50 * F      # the display of the tribute hangs 50 units lower, so that its tabs are whole
def pair(name, a, b, h=620):
    a, b = (i.resize((round(i.width * h / i.height), h), Image.LANCZOS) for i in (a, b)); o = Image.new("RGB", (a.width + b.width + 12, h), (120, 120, 120)); o.paste(a, (0, 0)); o.paste(b, (a.width + 12, 0)); o.save(os.path.join(HERE, f"compare_{name}.jpg"), quality=82)
def box(i, x, y, w, h): return i.crop((round(x), round(y), round(x + w), round(y + h)))
def flat(i, down=0, size=(950, 740), at=(530, 0)):
    """display plane -> picture: the plane is smaller by .000154 per unit below y = 112 (measured on ds_6_0_022)"""
    X, Y = np.meshgrid(at[0] + np.arange(size[0]), at[1] + np.arange(size[1])); w = 1 + .000154 * (Y - 112); x, y = (783 + (X - 783) / w) * F, (112 + (Y - 112) / w) * F + down; a = np.asarray(i); xi, yi = np.rint(x).astype(int), np.rint(y).astype(int); o = a[np.clip(yi, 0, a.shape[0] - 1), np.clip(xi, 0, a.shape[1] - 1)]; o[(yi < 0) | (yi >= a.shape[0]) | (xi >= a.shape[1])] = 0; return Image.fromarray(o)
def shop(i, down):
    M = np.array([[.9603139, .0942957, 393.900156], [-.0647502, 1.1907797, 189.407176], [-.000193738, .0000959, 1]]); X, Y = np.meshgrid(np.arange(-20, 935), np.arange(-115, 655)); q = M @ np.stack([X.ravel(), Y.ravel(), np.ones(X.size)]); x, y = np.rint(q[0] / q[2]).astype(int).reshape(X.shape), np.rint(q[1] / q[2] + down).astype(int).reshape(X.shape); a = np.asarray(i); o = a[np.clip(y, 0, a.shape[0] - 1), np.clip(x, 0, a.shape[1] - 1)]; o[(y < 0) | (y >= a.shape[0])] = 0; return Image.fromarray(o)

pair("s1_inventory", ref("ds_6_0_022"), cap("inventory"))
pair("s1_inventory_flat", flat(ref("ds_6_0_022")), flat(cap("inventory"), DOWN))
pair("s1_menu", ref("ds_4_0_017"), cap("menu"))
pair("s1_map_flat", flat(ref("ds_6_0_012")), flat(cap("map"), DOWN)); pair("s1_map", ref("ds_4_0_011"), cap("map"))
pair("s1_tasks_flat", flat(ref("ds_6_0_014")), flat(cap("tasks"), DOWN))
pair("s1_records_flat", flat(ref("ds_6_0_017")), flat(cap("records"), DOWN))
pair("s1_reader", ref("ds_3_0_024"), cap("reader"))
pair("s1_opening", ref("ds_4_0_007"), cap("hexagon"))
pair("s2_back", box(ref("ds_6_0_022"), 0, 60, 760, 1020), box(cap("inventory"), 0, 60, 760, 1020))
pair("s2_ring", box(ref("ds_7_0_013"), 850, 330, 460, 460), box(cap("inventory"), 60, 520, 330, 330), 460)
pair("s3_call", ref("ds_5_0_017"), cap("call")); pair("s3_window", box(ref("ds_5_0_017"), 750, 280, 400, 380), box(cap("call"), 750, 230, 420, 399), 480)
pair("s4_supply", ref("ds_7_0_001"), cap("supply")); pair("s4_supply_flat", shop(ref("ds_7_0_001"), 0), shop(cap("supply"), DOWN))
pair("s6_card", ref("ds_6_0_029"), cap("card")); pair("s6_flag", ref("ds_3_0_001"), cap("flag"))
