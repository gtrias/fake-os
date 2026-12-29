"""Projects the coastline of Natural Earth (public domain) as the map in the frame and writes land.js. Not used by the page.

  python3 uplink-os/worldmap.py ne_110m_land.geojson

The projection was found by laying the coastline over the frame: Robinson, with the numbers in FIT. Units: pixels of a map
594 wide and 315 high, the size it has in a frame of 640 x 480."""
import json, math, os, sys

FIT = dict(x=284.6, y=186.5, across=1.755, down=169.6, middle=-2.5)
X = [1, .9986, .9954, .99, .9822, .973, .96, .9427, .9216, .8962, .8679, .835, .7986, .7597, .7186, .6732, .6213, .5722, .5322]
Y = [0, .062, .124, .186, .248, .31, .372, .434, .4958, .5571, .6176, .6769, .7346, .7903, .8435, .8936, .9394, .9761, 1]


def project(lon, lat):
    u = min(abs(lat), 90) / 5
    i = min(int(u), 17); f = u - i
    at = lambda t: t[i] + (t[i + 1] - t[i]) * f
    return FIT["x"] + FIT["across"] * (lon - FIT["middle"]) * at(X), FIT["y"] - math.copysign(FIT["down"] * at(Y), lat)


def thin(p, tol):
    """Douglas-Peucker."""
    if len(p) < 3:
        return p
    a, b = p[0], p[-1]
    d = math.dist(a, b)
    far = [abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / d if d else math.dist(a, q) for q in p[1:-1]]
    i = max(range(len(far)), key=far.__getitem__)
    return [a, b] if far[i] <= tol else thin(p[:i + 2], tol)[:-1] + thin(p[i + 1:], tol)


CITIES = dict(
    home=(-.4, 39.5), errand=(-63.6, 44.6), directory=(10.7, 63), trams=(24, 45), harbour=(-37, -9), seeds=(36.8, -1.3), radio=(135.5, 34.7),
    lighthouse=(-70.5, -51), tides=(146, -41.5), chess=(83, 58), kites=(80, 8), ferries=(-122, 50), bees=(20, -31), maps=(-100, 21), baths=(-42, 70),
    music=(-88, 38), photo=(118, -29), nurses=(56, 27), bank=(-58, -31), collector=(108, 62),
)
if __name__ == "__main__":
    out = []
    for f in json.load(open(sys.argv[1]))["features"]:
        g = f["geometry"]
        for poly in [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]:
            ring = poly[0]
            if max(q[1] for q in ring) < -60:
                continue
            p = thin([project(*q) for q in ring], .45)
            if abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:]))) / 2 > 5:
                out.append("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in p[:-1]) + "Z")
    places = {k: [round(v) for v in project(*c)] for k, c in CITIES.items()}
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "land.js"), "w") as f:
        f.write("/* Coastline: Natural Earth, public domain. Written by worldmap.py. */\n")
        f.write(f'const LAND = "{"".join(out)}";\nconst PLACES = {json.dumps(places)};\nif (typeof module === "object") module.exports = {{ LAND, PLACES }};\n')
    print(len(out), "coasts", sum(map(len, out)), "bytes", places)
