"use strict";
/* The head of the bed, seen from above: a band of tiles around the patient with signs of light on it.
   The tiles are one regular grid in the frame (39.2 px apart, turned 14 degrees); outline and signs are measured on it. */
(function (root) {
  const GL = root.GL || require("./gl.js"), GLYPHS = root.GLYPHS || require("./glyphs.js"), WALL = root.WALL || require("./wall.js");
  const GAP = 39.2, TILT = -14 * Math.PI / 180, START = [522, 359], VIEW = [-240, -330, 2400, 1460], BAND = { l: 320, t: -20, w: 1180, h: 740 };
  const OUTER = [[392, 704], [373, 624], [358, 550], [346, 469], [342, 408], [354, 346], [387, 281], [436, 216], [509, 146], [591, 87], [680, 46], [800, 12], [930, -2], [1012, 3], [1127, 30], [1207, 63], [1273, 107], [1330, 160], [1383, 240], [1420, 327], [1462, 434]];
  const INNER = [[1462, 434], [1333, 420], [1257, 387], [1190, 340], [1147, 290], [1100, 240], [1060, 190], [990, 145], [880, 122], [780, 142], [722, 179], [681, 204], [656, 248], [644, 306], [638, 387], [630, 444], [611, 501], [575, 559], [526, 608], [465, 660], [392, 704]];
  const RING = [...OUTER, ...INNER.slice(1, -1)];
  const holds = (pts, x, y) => { let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [c, d] = pts[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; };
  const off = (pts, x, y) => { let m = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [c, d] = pts[j], t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); m = Math.min(m, Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t)); } return m; };
  const A = [GAP * Math.cos(TILT), GAP * Math.sin(TILT)], B = [GAP * Math.cos(TILT + Math.PI / 3), GAP * Math.sin(TILT + Math.PI / 3)];
  const TILES = []; for (let i = -30; i <= 40; i++) for (let j = -30; j <= 30; j++) { const x = START[0] + A[0] * i + B[0] * j, y = START[1] + A[1] * i + B[1] * j; if (holds(RING, x, y) && off(RING, x, y) > 19) TILES.push([x, y]); }
  /* The five hexagons with an outline: three of them are the questions. [x, y, half height] */
  const KEYS = [[1159, 121, 35, "how"], [1105, 138, 29, ""], [1143, 171, 26, "who"], [1180, 204, 29, "where"], [1217, 160, 17, ""], [1226, 216, 17, ""]];

  const CYAN = "#5fd3e4", PALE = "#a8f0fa", CLAY = "#c9a894";
  function paint(b, s, r) {
    const { x, line, text } = b; b.clear(); const ring = (u, v, q, t) => { line(Array.from({ length: 41 }, (_, i) => [u + Math.cos(i / 40 * 6.283) * q, v + Math.sin(i / 40 * 6.283) * q]), 5.2, CYAN, 7); line(Array.from({ length: 28 }, (_, i) => [u + 1.5 + Math.cos(i / 27 * 4.6 + t) * (q + 4.4), v + Math.sin(i / 27 * 4.6 + t) * (q + 4.4)]), 1.1, CYAN, 3); text("o9", u - 7, v - 5, 9, { read: r, weight: .16, colour: CYAN }); };
    const T = s.calm ? 0 : s.clock, tag = (u, v, a) => { text("listening", u, v, 6, { turn: a, colour: CLAY, read: r, weight: .18, glow: 2 }); };
    ring(516, 206, 15.5, T * .5); ring(568, 220, 15.5, -T * .4); ring(1254, 146, 13, T * .6); ring(1251, 185, 14, -T * .5); ring(452, 589, 24, T * .35);
    /* breath: the big ring opens and closes with her chest */
    const br = s.calm ? .5 : .5 + .5 * Math.sin(s.clock * 1.5); x.save(); x.strokeStyle = CLAY; x.shadowColor = CLAY; x.shadowBlur = 4; x.lineWidth = 5; x.setLineDash([2.1, 1.5]); x.beginPath(); x.arc(478, 281, 36, 0, 7); x.stroke(); x.restore(); line(Array.from({ length: 41 }, (_, i) => [478 + Math.cos(i / 40 * 6.283) * (17 + 10 * br), 281 + Math.sin(i / 40 * 6.283) * (17 + 10 * br)]), 1.2, "#48a9c4", 3); line(Array.from({ length: 41 }, (_, i) => [478 + Math.cos(i / 40 * 6.283) * 39.5, 281 + Math.sin(i / 40 * 6.283) * 39.5]), .8, CLAY, 1); text("air", 474, 291, 11, { turn: -1.4, read: r, weight: .2, colour: PALE });
    text("nela orsin", 526, 314, 8, { turn: -1.42, read: r, weight: .2, colour: CYAN }); text("awake", 548, 311, 7.5, { turn: -1.42, read: r, colour: CYAN });
    for (const [u, v, a] of [[599, 216, 0], [584, 243, 0], [581, 253, 0], [563, 316, 1.6], [588, 334, 0], [588, 356, 1.6], [659, 166, 1.2]]) { const c = Math.cos(a), q = Math.sin(a); line([[u - 5 * c, v - 5 * q], [u, v], [u - 4 * q, v + 6 * c]], 1.7, CYAN, 3); }
    text("s", 432, 372, 30, { turn: -1.55, read: r, weight: .16, colour: PALE, glow: 6 }); text("warm", 453, 373, 10.5, { turn: -1.53, read: r, weight: .2, colour: CYAN }); text("skin", 413, 376, 5, { turn: -1.53, read: r, colour: CYAN }); line([[401, 340], [410, 339], [412, 378], [403, 379]], 1.2, CYAN, 2, true); line([[404, 345], [409, 345], [410, 354]], 1, CYAN, 1);
    text("she can move", 471, 400, 7, { turn: 1.42, read: r, colour: CYAN, weight: .16 }); line(Array.from({ length: 24 }, (_, i) => [487 + i * .5 + (i % 2) * 3.5, 460 + i * 1.9]), 1.1, CYAN, 2); line([[494, 398], [496, 404]], 2, CYAN, 2); line([[511, 450], [527, 526], [523, 527], [508, 451]], 1.3, CLAY, 2, true);
    line([[410, 463], [428, 561], [484, 549]], 2.4, CYAN, 4); text("left", 442, 548, 19, { turn: -1.55, read: r, weight: .15, colour: CYAN }); text("leg", 464, 540, 16, { turn: -1.55, read: r, weight: .15, colour: CYAN }); text("yes", 494, 516, 10, { turn: 1.5, read: r, weight: .16, colour: CYAN }); line([[500, 560], [506, 582]], 5, CYAN, 3); line([[487, 567], [491, 587]], 5, CYAN, 3);
    /* rays of text around the crown */
    const words = ["no pain now", "hears you", "sees light", "warm hands", "slept", "nine hours", "one night"]; words.forEach((w, i) => { const a = [.62, .68, .78, .92, 1.9, 2.05, 2.2][i], [u, v] = [[566, 102], [611, 100], [650, 88], [694, 80], [970, 28], [1000, 32], [1028, 22]][i]; line(Array.from({ length: 13 }, (_, k) => [u + Math.cos(k / 6 * 3.1416) * 4.4, v + Math.sin(k / 6 * 3.1416) * 4.4]), 1.3, CYAN, 2); text(w, u + Math.cos(a) * 12 + 3, v + Math.sin(a) * 12 - 3, 7, { turn: a, read: r, weight: .16, colour: CYAN }); });
    tag(535, 153, -.62); tag(453, 208, -1.05); tag(690, 60, -.3); tag(1066, 36, .22); tag(1131, 56, .24); tag(862, 14, .02); line([[505, 167], [642, 222]], 1, CLAY, 2); line([[587, 186], [659, 212], [657, 216], [586, 190]], 1.3, CLAY, 2, true); line([[1050, 121], [1097, 77], [1100, 79], [1053, 124]], 1.4, CLAY, 2, true);
    text("ask her", 1006, 84, 9, { turn: .52, read: r, weight: .18, colour: CYAN });
    for (const [u, v, q, k] of KEYS) { const hot = k && s.keys.includes(k), old = k && s.asked.includes(k), pts = (e) => Array.from({ length: 6 }, (_, i) => [u + Math.cos(TILT + Math.PI / 6 + i * Math.PI / 3) * e, v + Math.sin(TILT + Math.PI / 6 + i * Math.PI / 3) * e]); if (hot) { x.fillStyle = s.over === k ? "rgba(255,200,150,.42)" : "rgba(240,168,120,.16)"; b.go(pts(q), true); x.fill(); } line(pts(q), hot ? 2.2 : 1.5, hot ? "#ffb98c" : CLAY, hot ? 6 : 2, true); if (q > 27) line(pts(q * .78), 1.2, hot ? "#ffb98c" : CLAY, 2, true); text(k ? k[k === "how" ? 2 : k === "who" ? 1 : 0] : "x", u - q * .26, v - q * .40, q * .8, { read: r, weight: .13, colour: old ? "#4c8fa3" : PALE, glow: 4 }); }
    for (const [u, v] of [[1105, 170], [1213, 192], [1236, 276]]) line(Array.from({ length: 13 }, (_, k) => [u + Math.cos(k / 6 * 3.1416) * 3.4, v + Math.sin(k / 6 * 3.1416) * 3.4]), 1.5, CYAN, 3);
    line([[1241, 289], [1264, 356], [1267, 355], [1244, 288]], 1.6, CYAN, 3, true); line([[1290, 241], [1311, 296]], 1.8, CYAN, 3); text("feels", 1279, 246, 7, { turn: 1.2, read: r, colour: CYAN, weight: .16 });
    for (const q of [0, Math.PI]) line(Array.from({ length: 30 }, (_, i) => { const t = i / 29; return [1314 + 24 * t + Math.sin(t * 15 + q + T * .8) * 6 * Math.cos(.38), 264 + 58 * t - Math.sin(t * 15 + q + T * .8) * 6 * Math.sin(.38)]; }), 1.5, CYAN, 3);
    line([[1271, 372], [1338, 356], [1339, 359], [1272, 375]], 1.5, CYAN, 3, true); text("whole", 1306, 350, 15, { turn: -1.75, read: r, weight: .14, colour: CYAN }); text("rest", 1303, 381, 7, { turn: -.2, read: r, colour: CLAY, weight: .2 });
  }

  const VS = `layout(location=0) in vec2 at; uniform vec4 rect, box; out vec2 t, f; void main() { t = at; f = box.xy + at * box.zw; vec2 q = (f - rect.xy) / rect.zw * 2. - 1.; gl_Position = vec4(q.x, -q.y, 0., 1.); }`;
  const FS = `in vec2 t, f; uniform sampler2D a, b, c; uniform float eyes, up, dim, breath; uniform vec4 box; out vec4 o; void main() { vec2 u = t; u.y -= breath * smoothstep(640., 900., f.y) / box.w; o = mix(mix(texture(a, u), texture(b, u), eyes), texture(c, u), up); o = vec4(o.rgb * dim, 1.); }`;
  const BASEVS = `layout(location=0) in vec2 at; uniform vec4 rect; out vec2 f; void main() { f = at; vec2 q = (f - rect.xy) / rect.zw * 2. - 1.; gl_Position = vec4(q.x, -q.y, 0., 1.); }`;
  const MASK = `uniform sampler2D a, b, c; uniform float eyes, up; uniform vec4 box; float who(vec2 f) { vec2 u = (f - box.xy) / box.zw; float m = mix(mix(texture(a, u).a, texture(b, u).a, eyes), texture(c, u).a, up); return smoothstep(.55, .95, m); }`;
  const BASEFS = `in vec2 f; uniform sampler2D plate; uniform vec4 band; uniform float dim; ${MASK} out vec4 o; void main() { vec4 c = texture(plate, (f - band.xy) / band.zw); float k = 1. - who(f); o = vec4(c.rgb * dim, c.a) * k; }`;
  const TVS = `layout(location=0) in vec2 at; layout(location=1) in vec2 pos; layout(location=2) in vec2 move; uniform vec4 rect; uniform float shade; out vec2 h, f, base; out float side; void main() { float c = cos(move.x); vec2 ax = vec2(${Math.cos(TILT).toFixed(5)}, ${Math.sin(TILT).toFixed(5)}), ay = vec2(-ax.y, ax.x); vec2 p = at * ${(GAP / 2 / .866).toFixed(4)} * .965; h = at; side = c; base = pos + ax * p.x + ay * p.y; f = pos + ax * p.x * c + ay * (p.y + sin(move.x) * p.x * .25) + shade * vec2(1.6, 3.2) + vec2(0., -abs(sin(move.x)) * 5.); vec2 q = (f - rect.xy) / rect.zw * 2. - 1.; gl_Position = vec4(q.x, -q.y, 0., 1.); }`;
  const TFS = `in vec2 h, f, base; in float side; uniform sampler2D signs; uniform vec4 band; uniform float shade, dim, power; ${MASK} out vec4 o;
void main() { float k = 1. - who(f); if (k < .01) discard; if (shade > .5) { o = vec4(0., .02, .04, .62) * k; return; }
  vec2 q = abs(h); float e = .866 - max(q.x, q.x * .5 + q.y * .866); vec3 c = mix(vec3(.205, .375, .490), vec3(.275, .455, .570), smoothstep(400., 1400., base.x) * .6 + .3 * smoothstep(.9, -.9, h.y)); c = mix(c * 1.18, c, smoothstep(.02, .07, e)); c = mix(c * .55, c, smoothstep(.07, .10, abs(e - .09) + .06)); c = mix(c * .5, c, smoothstep(0., .03, e));
  float l = .72 + .28 * abs(side); if (side < 0.) l *= .82; c *= l; vec4 s = texture(signs, (base - band.xy) / band.zw); if (side > 0.) c = c * (1. - s.a * power) + s.rgb * power * (.35 + .65 * side); o = vec4(c * dim, 1.) * k; }`;

  function make(gl, doc, px = 1) {
    const quad = GL.mesh(gl, [[0, 2, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])]]), back = GL.program(gl, VS, FS), base = GL.program(gl, BASEVS, BASEFS), tile = GL.program(gl, TVS, TFS);
    const plane = GL.mesh(gl, [[0, 2, new Float32Array([BAND.l, BAND.t, BAND.l + BAND.w, BAND.t, BAND.l, BAND.t + BAND.h, BAND.l + BAND.w, BAND.t + BAND.h])]]);
    const six = Array.from({ length: 6 }, (_, i) => [Math.cos(Math.PI / 6 + i * Math.PI / 3), Math.sin(Math.PI / 6 + i * Math.PI / 3)]), tri = []; six.forEach((p, i) => tri.push(0, 0, ...p, ...six[(i + 1) % 6])); const n = TILES.length, move = new Float32Array(n * 2), tiles = GL.mesh(gl, [[0, 2, new Float32Array(tri)], [1, 2, new Float32Array(TILES.flat()), 1], [2, 2, move, 1]]);
    const plate = WALL.brush(doc, BAND, 1); { const { x } = plate, soft = () => { x.beginPath(); const P = RING; P.forEach(([a, b], i) => { const [c, d] = P[(i + 1) % P.length]; i ? x.quadraticCurveTo(a, b, (a + c) / 2, (b + d) / 2) : x.moveTo((a + c) / 2, (b + d) / 2); }); x.closePath(); }; soft(); x.fillStyle = "#4a7690"; x.fill(); x.lineWidth = 11; x.strokeStyle = "#5e8aa2"; x.stroke(); x.lineWidth = 3; x.strokeStyle = "#1d3444"; soft(); x.stroke(); x.save(); x.translate(0, -5); x.lineWidth = 1.6; x.strokeStyle = "rgba(150,190,208,.5)"; soft(); x.stroke(); x.restore(); }
    const signs = WALL.brush(doc, BAND, 2 * Math.max(.12, px)), tx = { plate: GL.texture(gl, plate.c), signs: GL.texture(gl), a: GL.texture(gl, null, { straight: true }), b: GL.texture(gl, null, { straight: true }), c: GL.texture(gl, null, { straight: true }) }; let last = "";
    function frame(rect, s) {
      const k = [Math.round(s.read * 12), s.keys, s.asked, s.over, s.calm ? 0 : Math.round(s.clock * 15)].join(); if (k !== last) { last = k; paint(signs, s, Math.round(s.read * 12) / 12); tx.signs.set(signs.c); }
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); const pic = { a: tx.a, b: tx.b, c: tx.c, eyes: s.eyes, up: s.lift, box: VIEW, rect, dim: s.dim }; back.use({ ...pic, breath: s.calm ? 0 : Math.sin(s.clock * 1.5) * 1.6 }); quad.draw(gl.TRIANGLE_STRIP);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const band = [BAND.l, BAND.t, BAND.w, BAND.h]; base.use({ ...pic, plate: tx.plate, band }); plane.draw(gl.TRIANGLE_STRIP);
      /* the tiles turn over from her head to the ends when she sits up */
      TILES.forEach(([x, y], i) => { const d = Math.hypot(x - 930, y - 330) / 620, q = Math.min(1, Math.max(0, (s.turned * 1.75 - d) / .5)), e = q * q * (3 - 2 * q); move[i * 2] = s.calm ? (q > .5 ? Math.PI : 0) : e * Math.PI; }); tiles.set(2, move);
      for (const shade of [1, 0]) { tile.use({ ...pic, signs: tx.signs, band, shade, power: s.power }); tiles.draw(gl.TRIANGLES, n); }
    }
    return { frame, picture(name, img) { tx[{ "bed-asleep": "a", "bed-awake": "b", "bed-up": "c" }[name]].set(img); } };
  }
  const api = { make, TILES, KEYS, RING, holds };
  if (typeof module !== "undefined") module.exports = api; else root.BED = api;
})(typeof window !== "undefined" ? window : globalThis);
