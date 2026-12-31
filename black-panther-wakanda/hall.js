"use strict";
/* The passage between two walls of glass, full of signs that float in layers. In the end the names of the people are on it.
   The panes are measured on the frame of the passage: each wall has its own vanishing point, in pixels of the frame. */
(function (root) {
  const GL = root.GL || require("./gl.js"), GLYPHS = root.GLYPHS || require("./glyphs.js");
  const K = 1920 / 1568, F = 1283;
  /* wall: vanishing point, side (-1 left, 1 right), slope of the upper and the lower edge; panes as [near x, far x] */
  const WALLS = [
    { van: [1134 * K, 217 * K], side: -1, top: .257, low: .434, panes: [[-620, 98], [116, 404], [411, 687], [727, 794], [797, 820]] },
    { van: [982 * K, 245 * K], side: 1, top: .41, low: .657, panes: [[1880, 1412], [1406, 1278], [1274, 1186]] },
  ];
  const BACK = [820, 165, 1186, 320].map((v) => v * K);
  const LETTERS = Object.keys(GLYPHS.strokes);

  function atlas(doc, wide) { const c = doc.createElement("canvas"); c.width = c.height = wide; const x = c.getContext("2d"), n = 6, s = wide / n; LETTERS.forEach((k, i) => { x.save(); x.translate((i % n) * s, Math.floor(i / n) * s); x.shadowColor = "#fff"; x.shadowBlur = 16; GLYPHS.write(x, k, s * .5 - .31 * s * .62, s * .19, s * .62, { colour: "#fff", weight: .13 }); x.restore(); }); return c; }

  /* Room without the light: ceiling with ribs, beams, floor, a dark end. Pixels of the frame. */
  function room(doc) {
    const c = doc.createElement("canvas"), l = -700, t = -500, w = 3300, h = 2000; c.width = w / 2; c.height = h / 2; const x = c.getContext("2d"); x.scale(.5, .5); x.translate(-l, -t); x.fillStyle = "#0b0f13"; x.fillRect(l, t, w, h);
    const P = (pts, f) => { x.fillStyle = f; x.beginPath(); pts.forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](a * K, b * K)); x.closePath(); x.fill(); }, V = [1040, 232];
    P([[-560, -400], [2100, -400], [1190, 160], [820, 165]], "#262726"); for (let i = 0; i < 46; i++) { const k = 1 - Math.pow(i / 46, .55), a = (p) => [V[0] + (p[0] - V[0]) * (.12 + k), V[1] + (p[1] - V[1]) * (.12 + k)]; const [p, q] = [a([-560, -330]), a([2100, -330])]; x.strokeStyle = i % 2 ? "rgba(96,98,96,.35)" : "rgba(4,6,8,.55)"; x.lineWidth = 1 + 12 * k; x.beginPath(); x.moveTo(p[0] * K, p[1] * K); x.lineTo(q[0] * K, q[1] * K); x.stroke(); }
    P([[-560, 40], [290, -52], [687, 100], [820, 160], [820, 140], [800, 96], [500, -60], [-560, -400]], "#1d1b18"); P([[1190, 158], [1568, 0], [2100, -230], [2100, -400], [1600, -160], [1200, 126]], "#1d1b18");
    for (let i = 0; i < 26; i++) { x.strokeStyle = i % 2 ? "rgba(98,88,74,.35)" : "rgba(5,5,5,.5)"; x.lineWidth = 3; x.beginPath(); x.moveTo((290 + i * 9) * K, (-52 - i * 4) * K); x.lineTo((820 - i) * K, (160 - i * 2) * K); x.stroke(); x.beginPath(); x.moveTo((1568 + i * 12) * K, (0 - i * 8) * K); x.lineTo((1190 + i) * K, (158 - i * 2) * K); x.stroke(); }
    x.save(); x.shadowColor = "#e8f4fb"; x.shadowBlur = 40; P([[962, -90], [1000, -90], [1036, 92], [1008, 92]], "#f2f8fb"); P([[1000, 88], [1038, 88], [1040, 99], [1002, 99]], "#fff"); for (const [u, v, q] of [[766, 31, 7], [790, 47, 5], [816, 63, 4], [1276, 12, 9], [1245, 42, 8], [1222, 64, 7], [1205, 82, 5]]) P([[u - q, v - 3], [u + q, v - 3], [u + q, v + 3], [u - q, v + 3]], "#fff"); x.restore();
    P([[820, 120], [1190, 120], [1190, 165], [820, 165]], "#171a1c"); P([[820, 318], [1190, 318], [1200, 392], [830, 392]], "#14181b");
    /* floor: pale plates in perspective, dark beams under the glass */
    const g = x.createLinearGradient(0, 385 * K, 0, 760 * K); g.addColorStop(0, "#cdd3d3"); g.addColorStop(.45, "#8b989f"); g.addColorStop(1, "#36454f"); P([[690, 388], [1200, 388], [1980, 1000], [-300, 1000]], g); x.save(); x.beginPath(); [[690, 388], [1200, 388], [1980, 1000], [-300, 1000]].forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](a * K, b * K)); x.clip(); x.strokeStyle = "rgba(40,54,64,.6)"; for (let i = -14; i <= 14; i++) { x.lineWidth = 3; x.beginPath(); x.moveTo((1040 + i * 32) * K, 372 * K); x.lineTo((1040 + i * 190) * K, 1000 * K); x.stroke(); } for (let i = 0; i < 12; i++) { const y = 372 + 640 / (1 + i * .55); x.lineWidth = 5 / (1 + i * .3); x.beginPath(); x.moveTo(-400 * K, y * K); x.lineTo(2100 * K, y * K); x.stroke(); } x.restore();
    P([[-560, 960], [130, 653], [687, 411], [822, 352], [822, 392], [690, 452], [-560, 1150]], "#12171a"); P([[1190, 380], [1568, 632], [2100, 982], [2100, 1170], [1560, 760], [1190, 440]], "#12171a");
    const o = doc.createElement("canvas"); o.width = c.width; o.height = c.height; const y = o.getContext("2d"); y.filter = "blur(1.2px)"; y.drawImage(c, 0, 0); return { c: o, box: [l, t, w, h] };
  }

  const VS = `layout(location=0) in vec2 at; uniform vec4 rect, box; out vec2 t, f; void main() { t = at; f = box.xy + at * box.zw; vec2 q = (f - rect.xy) / rect.zw * 2. - 1.; gl_Position = vec4(q.x, -q.y, 0., 1.); }`;
  const FS = `in vec2 t, f; uniform sampler2D map; uniform float dim; out vec4 o; void main() { o = vec4(texture(map, t).rgb * dim, 1.); }`;
  /* A pane: p is the place on the glass (along, high). Layers behind it are seen through the same ray. */
  const PVS = `layout(location=0) in vec2 at; uniform vec4 rect, wall, pane; out vec2 f; void main() { float x = mix(pane.x, pane.y, at.x), d = abs(x - wall.x); f = vec2(x, wall.y + d * mix(-wall.z, wall.w, at.y)); if (pane.z > .5) f = vec2(mix(pane.x, pane.y, at.x), mix(wall.z, wall.w, at.y)); vec2 q = (f - rect.xy) / rect.zw * 2. - 1.; gl_Position = vec4(q.x, -q.y, 0., 1.); }`;
  const PFS = `in vec2 f; uniform sampler2D atlas, names; uniform vec4 wall, pane; uniform vec4 sheet; uniform float time, dim, show, eye; out vec4 o;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() { float d = max(1., abs(f.x - wall.x)); vec2 g = pane.z > .5 ? vec2((f.x - 1230.) / 260., (f.y - 300.) / 260.) * 1.9 : vec2(${F.toFixed(1)} / d, (f.y - wall.y) / d);   // s along, y high, with the glass 1 from the eye
  float edge = pane.z > .5 ? min(min(f.x - pane.x, pane.y - f.x), min(f.y - wall.z, wall.w - f.y)) : min(min(abs(f.x - pane.x), abs(pane.y - f.x)), min(g.y + wall.z, wall.w - g.y) * d);
  float high = pane.z > .5 ? (f.y - wall.z) / (wall.w - wall.z) : (g.y + wall.z) / (wall.z + wall.w);
  vec3 col = mix(vec3(.028, .125, .26), vec3(.12, .32, .50), smoothstep(.1, .95, high)); float a = mix(.90, .40, smoothstep(.55, 1., high));
  float px = 1. / d; float calm = 0.; vec4 nm = vec4(0.); if (sheet.z > 0.) { vec2 u = (vec2(log(g.x), g.y) - sheet.xy) / sheet.zw; if (all(greaterThan(u, vec2(0.))) && all(lessThan(u, vec2(1.)))) { nm = texture(names, u) * show; vec2 e = smoothstep(vec2(0.), vec2(.06, .16), u) * smoothstep(vec2(0.), vec2(.06, .16), 1. - u); calm = .78 * show * e.x * e.y; } }
  for (int k = 0; k < 8; k++) { float z = 1.02 + float(k) * .11; vec2 q = g * z; q.x = (pane.z > .5 ? q.x * .8 : q.x * 1.15) + float(k) * 7.3; q.y += float(k) * 3.7 + time * (.010 + .006 * float(k % 3)) * (k % 2 == 0 ? 1. : -1.); float c = .088 + .030 * float((k * 5) % 4); if (k == 2) c = .20; if (k == 6) c = .27; q.x /= 1.; vec2 id = floor(q / c), r = fract(q / c) - .5; float h = hash(id + float(k) * 17.), h2 = hash(id.yx + 5. + float(k)), h3 = hash(id + 91. + float(k)); if (h3 < .22) continue;
    float s = mix(1.0, 1.7, h2); r = r * s + vec2(h - .5, h3 - .5) * .22 * s; if (h2 > .72) r = vec2(-r.y, r.x); if (max(abs(r.x), abs(r.y)) > .47) continue; float n = floor(fract(h * 7.7 + floor(time * .12 + h2 * 9.) * .37) * 36.); vec2 u = (vec2(mod(n, 6.), floor(n / 6.)) + r + .5) / 6.; float foc = abs(float(k) - 1.5); float m = textureLod(atlas, u, max(0., log2(px * s / c * 170.) ) + foc * .55).a;
    float bright = (.25 + .95 * h * h) * (1. - calm); vec3 ink = mix(vec3(.06, .46, .78), vec3(.62, .93, 1.), h2 * h + .4 * step(.82, h)); col += ink * m * bright * (k == 2 || k == 6 ? .75 : .95); a = min(1., a + m * bright * .5); }
  col = col * (1. - nm.a) + nm.rgb; a = max(a, nm.a); float w = pane.z > .5 ? 3. : clamp(d * .013, 1.5, 24.); if (pane.w > .5) w *= .55; col += vec3(.42, .86, 1.) * (smoothstep(w, w * .55, edge) + .35 * exp(-edge / (w * 1.6))); a = max(a, smoothstep(w * 1.5, w * .5, edge)); o = vec4(col * a * dim, a); }`;

  function make(gl, doc, px = 1) {
    const quad = GL.mesh(gl, [[0, 2, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])]]), back = GL.program(gl, VS, FS), pane = GL.program(gl, PVS, PFS), r = room(doc), tx = { room: GL.texture(gl, r.c), atlas: GL.texture(gl, atlas(doc, px < 1 ? 256 : 1024)), names: GL.texture(gl) };
    const sheet = doc.createElement("canvas"); const fine = px < 1 ? .25 : 1; sheet.width = 2048 * fine; sheet.height = 1024 * fine; sheet.getContext("2d").scale(fine, fine); let last = "";
    /* The list of names lies on the near panes of the left wall. Along the wall it is spaced by log, so that far lines do not shrink twice. */
    function names(list, you, read) { const k = [list, you, read].join("|"); if (k === last) return; last = k; const x = sheet.getContext("2d"); x.clearRect(0, 0, 2048, 1024); x.shadowColor = "#5fd3ff"; x.shadowBlur = 14; const put = (s, a, b, h, w, c) => { const full = GLYPHS.width(s, h); x.save(); x.translate(a, b); if (full > w) x.scale(w / full, 1); GLYPHS.write(x, s, 0, 0, h, { read, weight: .13, colour: c }); x.restore(); };
      list.forEach((n, i) => put(n, i % 2 ? 890 : 70, 60 + Math.floor(i / 2) * 150, 84, i % 2 ? 560 : 730, "#d9f8ff")); if (you) put(you, 1500, 380, 170, 480, "#ffd2a6"); /* the gap between two panes is at 850 */ tx.names.set(sheet); }
    function frame(rect, s) { names(s.names, s.you, Math.round(s.read * 12) / 12); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); back.use({ rect, box: r.box, map: tx.room, dim: s.dim }); quad.draw(gl.TRIANGLE_STRIP); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const base = { rect, atlas: tx.atlas, names: tx.names, time: s.calm ? 0 : s.clock, dim: s.dim, show: s.show };
      pane.use({ ...base, wall: [0, 0, BACK[1], BACK[3]], pane: [BACK[0], BACK[2], 1, 0], sheet: [0, 0, 0, 0] }); quad.draw(gl.TRIANGLE_STRIP);
      for (const w of WALLS) [...w.panes].reverse().forEach((p) => { const near = p[0] === 116 || p[0] === 411; pane.use({ ...base, wall: [...w.van, w.top, w.low], pane: [p[0] * K, p[1] * K, 0, 0], sheet: near ? [Math.log(F / ((1134 - 118) * K)), -.235, Math.log((1134 - 118) / (1134 - 684)), .58] : [0, 0, 0, 0] }); quad.draw(gl.TRIANGLE_STRIP); }); }
    return { frame };
  }
  const api = { make, WALLS, BACK };
  if (typeof module !== "undefined") module.exports = api; else root.HALL = api;
})(typeof window !== "undefined" ? window : globalThis);
