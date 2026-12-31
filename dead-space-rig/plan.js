"use strict";
/* The plan of Low Tarn: boxes on a floor, turned and drawn from far to near. Own building; tilt, size and greys are those of the measured map. */
(function (root) {
  // x, z, width, depth, height, floor, tone (0 dark, 1 grey, 2 bright)
  const B = [
    [-46, -46, 5, 48, 3, 0, 2], [-32, -46, 5, 48, 3, 0, 2],                                  // the two feed pipes from the lake
    [-52, 2, 32, 13, 8, 0, 1], [-86, 6, 34, 5, 4, 0, 1], [-20, 5, 40, 5, 4, 0, 1], [-104, 0, 18, 34, 6, 0, 0], [-112, 4, 8, 8, 5, 0, 1],
    [-84, -10, 16, 12, 6, 0, 1], [-88, 18, 30, 26, 5, 0, 0], [-56, 22, 26, 22, 9, 0, 0], [-82, 50, 60, 8, 4, 0, 0], [-78, 24, 9, 14, 7, 0, 0], [-50, 50, 6, 14, 4, 0, 0],
    [20, -4, 22, 16, 9, 0, 1], [8, -18, 8, 14, 5, 0, 0], [42, -24, 5, 40, 4, 0, 0], [22, -46, 5, 36, 4, 0, 0], [26, 16, 46, 30, 4, -2, 0], [62, -28, 10, 7, 6, 0, 0], [64, -21, 5, 38, 3, 0, 0],
    [-8, 20, 12, 12, 6, 0, 0], [6, 14, 5, 12, 4, 0, 0],
  ];
  const HERE = [[-14, 34, 20, 13, 7], [8, 30, 14, 9, 6], [14, 42, 20, 12, 7], [-40, 60, 26, 15, 8]]; // the four rooms of the shift
  const MARKS = [["hatch", -4, 40], ["supply", 15, 34], ["hold", 24, 48], ["burn", -27, 67], ["bench", -108, 8], ["hatch", -72, 30], ["hold", 16, -20], ["bench", -66, 54]];
  const mid = (r) => [r[0] + r[2] / 2, r[1] + r[3] / 2];

  /** Returns the inside of an SVG of 834 × 430. v = { yaw, tilt, zoom }, in degrees and times. */
  function plan(v, at, to, paths, icon) {
    const a = v.yaw * Math.PI / 180, b = v.tilt * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), k = 4.1 * v.zoom;
    const see = (x, y, z) => { x += 18; z -= 14; const X = x * ca - z * sa, Z = x * sa + z * ca, depth = Z * sb - y * cb, s = k * 420 / (420 - Z * cb * .55 - y * sb); return [417 + X * s, 205 + depth * s, Z * cb + y * sb]; };
    const faces = [], face = (pts, tone, light) => { const q = pts.map((p) => see(...p)); let area = 0; q.forEach((p, i) => { const n = q[(i + 1) % 4]; area += p[0] * n[1] - n[0] * p[1]; }); if (area > 0) faces.push({ z: q.reduce((n, p) => n + p[2], 0) / 4, d: "M" + q.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z", tone, light }); };
    const boxed = ([x, z, w, d, h, y = 0], tone) => { const X = x + w, Y = y + h, Z = z + d; face([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], tone, 0); face([[x, Y, Z], [X, Y, Z], [X, y, Z], [x, y, Z]], tone, 1); face([[X, Y, Z], [X, Y, z], [X, y, z], [X, y, Z]], tone, 2); face([[X, Y, z], [x, Y, z], [x, y, z], [X, y, z]], tone, 1); face([[x, Y, z], [x, Y, Z], [x, y, Z], [x, y, z]], tone, 2); };
    B.forEach((r) => boxed(r, r[6])); HERE.forEach((r, i) => boxed([...r, 0], i === at ? 4 : 3)); faces.sort((p, q) => p.z - q.z);
    let out = faces.map((f) => `<path class="t${f.tone} l${f.light}" d="${f.d}"/>`).join("");
    const spot = (i, y = 9) => see(mid(HERE[i])[0], y, mid(HERE[i])[1]), goal = spot(to, 0);
    out += `<g class="aim" transform="translate(${goal[0].toFixed(1)} ${goal[1].toFixed(1)})"><circle r="25"/><circle r="17" class="thin"/><circle r="3" class="dot"/></g>`;
    if (paths && at !== to) { const step = Math.sign(to - at), way = []; for (let i = at; i !== to + step; i += step) { const p = spot(i, 0), last = way.at(-1); if (last) way.push([p[0], last[1]]); way.push(p); } out += `<path class="way" d="M${way.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L")}"/>`; }
    for (const [name, x, z] of MARKS) { const p = see(x, 8, z); out += `<g transform="translate(${(p[0] - 14).toFixed(1)} ${(p[1] - 14).toFixed(1)}) scale(.7)">${icon(name)}</g>`; }
    const me = spot(at, 12); return out + `<path class="me" transform="translate(${me[0].toFixed(1)} ${me[1].toFixed(1)})" d="M0-36 13-17 8-14H6V-2H-6V-14H-8L-13-17Z"/>`;
  }
  root.PLAN = { plan, start: () => ({ yaw: -9, tilt: 52, zoom: 1 }) };
})(window);
