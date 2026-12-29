/* SIXBAY — the picture of the case. The pictures on its plates are drawn once into an atlas; the triangles come from
   shapes.js. It draws only when told to. The scale starts small and grows while pictures are quick; one picture above
   400 ms lowers it at once. */
"use strict";

const SCENE = (() => {
  const { mul, move, turn, C } = SHAPES;
  /* Signs of the stamps, on a field of 100 by 100: our own drawings. */
  const SIGN = {
    kettle: "M26 44H74L80 78Q80 84 74 84H26Q20 84 20 78ZM36 44Q38 32 50 32T64 44M50 32V26M46 26H54M78 58L92 44L95 50L82 72M30 40Q30 12 50 12T70 40",
    oar: "M22 88L64 34M56 38Q58 14 82 10Q86 30 68 44ZM16 82L28 93",
    wren: "M12 62Q24 40 44 44Q50 28 64 32Q74 34 74 44L88 46L74 52Q72 74 50 76Q32 76 26 62L10 34M46 76L42 92M56 75L58 92M34 56Q46 66 58 54M65 41V41.1",
    key: "M30 14A17 17 0 1 0 30.1 14ZM42 42L82 82M66 66L56 76M76 76L66 86M30 26A5 5 0 1 0 30.1 26Z",
  };
  const PILOT = { amber: "#ff8a10", white: "#f2f6e6", blue: "#3f8cff", out: "#4a4d55" };

  /* ---- pictures ---- */
  function pictures(charge) {
    const size = 2048, canvas = document.createElement("canvas"), pic = {}; canvas.width = canvas.height = size;
    const c = canvas.getContext("2d"), all = [], put = (name, w, h, paint) => all.push([name, w, h, paint]);
    const text = (...a) => LETTERS.draw(c, ...a), fill = (color, w, h) => { c.fillStyle = color; c.fillRect(0, 0, w, h); };
    const { serial, stamp } = charge.facts;
    put("serial", 712, 332, (w, h) => {
      fill("#e3e4d6", w, h); fill("#b3261c", w, 104); text("SERIAL PLATE", w / 2, 30, 46, { color: "#f4efe0", align: .5, weight: 1.5 });
      text(serial, w / 2, 146, 126, { color: "#17191d", align: .5, weight: 1.6 }); text("HALDEN ORDNANCE WORKS", w / 2, 300, 18, { color: "#5a5d5a", align: .5 });
    });
    put("care", 448, 228, (w, h) => { fill("#20262f", w, h); text("TRAINING CHARGE", w / 2, 34, 40, { color: "#ecd000", align: .5, weight: 1.5 }); text("LOAD: 40 G OF PAPER", w / 2, 108, 30, { color: "#cfe6ee", align: .5 }); text("SWEEP AFTER USE", w / 2, 164, 30, { color: "#cfe6ee", align: .5 }); });
    put("cells", 360, 72, (w) => text("CELLS", w / 2, 12, 48, { color: "#22303e", align: .5, weight: 1.5 }));
    put("pilot", 400, 136, () => text("PILOT", 200, 34, 68, { color: "#22303e", align: .5, weight: 1.5 }));
    put("stamp", 416, 416, (w) => { c.strokeStyle = "#8e2a22"; c.lineWidth = 9; c.beginPath(); c.arc(w / 2, w / 2, 196, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(w / 2, w / 2, 180, 0, 7); c.stroke(); c.translate(68, 56); c.scale(2.8, 2.8); c.lineWidth = 5; c.lineCap = c.lineJoin = "round"; c.stroke(new Path2D(SIGN[stamp])); });
    put("maker", 1080, 720, (w, h) => {
      fill("#1f3f5c", w, h); c.strokeStyle = "#e3b768"; c.lineWidth = 6; c.strokeRect(24, 24, w - 48, h - 48);
      text("SIXBAY", w / 2, 84, 190, { color: "#f0dcae", align: .5, weight: 1.5 }); text("TRAINING CHARGE", w / 2, 326, 62, { color: "#f0dcae", align: .5 });
      c.fillStyle = "#e3b768"; c.fillRect(140, 424, w - 280, 5); text("HALDEN ORDNANCE WORKS", w / 2, 468, 50, { color: "#f0dcae", align: .5 });
      text("WIND WITH THE KEY  >", w / 2, 560, 38, { color: "#ecd000", align: .5 }); text("NOTHING ON THIS SIDE HELPS YOU", w / 2, 630, 28, { color: "#9db6c8", align: .5 });
    });
    for (const m of RULES.MODULES) put(`name-${m}`, 480, 72, () => text(m, 14, 16, 42, { color: "#33404f", weight: 1.35 }));
    for (const [k, t] of Object.entries(SHAPES.KEYS)) put(`key-${k}`, 192, 64, (w, h) => text(t, w / 2, 8, h - 16, { color: "#2c2822", align: .5, weight: 1.5 }));
    put("gauge", 468, 468, (w) => {
      fill("#e6ebe2", w, w); const r = w / 2; c.translate(r, r);
      for (let v = 0; v <= 20; v++) { const a = gaugeAngle(v), big = !(v % 5); c.strokeStyle = v > 16 ? "#b3261c" : "#23282f"; c.lineWidth = big ? 8 : 4; c.beginPath(); c.moveTo(Math.sin(a) * 214, -Math.cos(a) * 214); c.lineTo(Math.sin(a) * (big ? 178 : 194), -Math.cos(a) * (big ? 178 : 194)); c.stroke(); if (!(v % 2)) text(v, Math.sin(a) * 146, -Math.cos(a) * 146 - 17, 34, { align: .5, weight: 1.4 }); }
      text("PRESSURE", 0, 96, 24, { color: "#59657a", align: .5 });
    });
    charge.taps.forEach((v, i) => put(`tap-${i}`, 240, 108, (w) => text(`+${v}`, w / 2, 16, 76, { color: "#23303e", align: .5, weight: 1.6 })));
    for (const n of [1, 2, 3, 4]) put(`cup-${n}`, 150, 120, (w) => text(n, w / 2, 16, 88, { color: "#ffcf5a", align: .5, weight: 1.7 }));
    put("dial", 672, 672, (w) => { c.translate(w / 2, w / 2); for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * Math.PI / 6); c.strokeStyle = "#e6ebe2"; c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); c.moveTo(0, -322); c.lineTo(0, -292); c.stroke(); text(i, 0, -272, 74, { color: "#f0f3ea", align: .5, weight: 1.6 }); c.rotate(Math.PI / 12); c.lineWidth = 4; c.beginPath(); c.moveTo(0, -322); c.lineTo(0, -304); c.stroke(); c.restore(); } });
    put("levels", 240, 600, () => { for (const [n, y] of [[3, 96], [2, 300], [1, 504]]) { c.strokeStyle = "#6f8096"; c.lineWidth = 4; c.setLineDash([10, 10]); c.beginPath(); c.moveTo(42, 300); c.lineTo(190, 300 + (y - 300) * .74); c.stroke(); text(n, 202, 300 + (y - 300) * .84 - 18, 36, { color: "#33404f", align: .5, weight: 1.5 }); } });
    /* The tape: eleven frames, so that the first three come again at the end. */
    put("tape", 11 * 108, 213, (w, h) => { fill("#efe4c6", w, h); for (let i = 0; i < 11; i++) { const bits = charge.frames[(i + RULES.FRAMES - 1) % RULES.FRAMES], x0 = i * 108; c.strokeStyle = "#cbb98a"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0, h); c.stroke(); c.fillStyle = "#8f8262"; for (const yy of [12, h - 12]) { c.beginPath(); c.arc(x0 + 54, yy, 5, 0, 7); c.fill(); } for (let b = 0; b < 12; b++) { c.beginPath(); c.arc(x0 + 25 + (b % 3) * 29, 45 + (b / 3 | 0) * 41, bits >> b & 1 ? 11 : 2.5, 0, 7); c.fillStyle = bits >> b & 1 ? "#14161b" : "#b9a878"; c.fill(); } } });
    let x = 4, y = 4, tall = 0; // on shelves, the tall ones first
    for (const [name, w, h, paint] of all.sort((a, b) => b[2] - a[2])) {
      if (x + w + 4 > size) { x = 4; y += tall + 6; tall = 0; }
      c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); paint(w, h); c.restore();
      pic[name] = [x / size, y / size, (x + w) / size, (y + h) / size]; x += w + 6; tall = Math.max(tall, h);
    }
    pic.tape = [pic.tape[0], pic.tape[1], pic.tape[0] + 324 / size, pic.tape[3]]; // three of them show in the window
    pic.clock = [0, 0, 668 / 1024, 380 / 512]; pic.errors = [700 / 1024, 0, 956 / 1024, 124 / 512];
    if (y + tall > size) throw new Error("the atlas is full");
    return { canvas, pic };
  }
  const gaugeAngle = (v) => (v / 20 * 270 - 135) * Math.PI / 180;

  /* Seven segments; the dark ones stay visible (A-). */
  const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g" };
  function clockFace(canvas, time, errors, allowed) {
    const c = canvas.getContext("2d"), t = 30, T = 46, w = 116, h = 324, g = 4;
    c.fillStyle = "#1b0405"; c.fillRect(0, 0, 1024, 512); const shine = c.createLinearGradient(0, 0, 0, 380); shine.addColorStop(0, "#330709"); shine.addColorStop(.55, "#220506"); shine.addColorStop(1, "#1b0405"); c.fillStyle = shine; c.fillRect(0, 0, 668, 380);
    /* Cut at the corners like a picture frame, straight on the outside (A-, the straightened clock). */
    const m = h / 2, i = T / 2, BAR = { a: [[g, 0], [w - g, 0], [w - t - g, T], [t + g, T]], d: [[t + g, h - T], [w - t - g, h - T], [w - g, h], [g, h]], b: [[w, g], [w, m - g], [w - t / 2, m - g], [w - t, m - i - g], [w - t, T + g]], c: [[w, m + g], [w, h - g], [w - t, h - T - g], [w - t, m + i + g], [w - t / 2, m + g]], g: [[t / 2 + g, m], [t + g, m - i], [w - t - g, m - i], [w - t / 2 - g, m], [w - t - g, m + i], [t + g, m + i]] };
    BAR.f = BAR.b.map(([x, y]) => [w - x, y]); BAR.e = BAR.c.map(([x, y]) => [w - x, y]);
    [[24, 0], [172, 1], [380, 3], [528, 4]].forEach(([x, k]) => { for (const [name, p] of Object.entries(BAR)) { c.beginPath(); p.forEach(([px, py], n) => c[n ? "lineTo" : "moveTo"](x + px, 28 + py)); c.closePath(); c.fillStyle = (SEG[time[k]] || "").includes(name) ? "#fc0400" : "#1f1c1e"; c.fill(); } });
    for (const [y, on] of [[118, time[2] === ":"], [276, true]]) { c.beginPath(); c.moveTo(334, y - 34); c.lineTo(349, y); c.lineTo(334, y + 34); c.lineTo(319, y); c.closePath(); c.fillStyle = on ? "#fc0400" : "#1f1c1e"; c.fill(); }
    c.fillStyle = "#2c0506"; c.fillRect(696, 0, 264, 128);
    for (let i = 0; i < 2; i++) if (allowed > 1) LETTERS.draw(c, "X", 754 + i * 104, 26, 74, { color: i < errors ? "#ff1a10" : "#4a1215", weight: 2.1, align: .5 });
  }

  const VERT = `attribute vec3 p; attribute vec3 n; attribute vec4 c; attribute vec2 t;
uniform mat4 proj, model, part; uniform vec2 slide; varying vec3 vn, vo, vp; varying vec4 vc; varying vec2 vt;
void main() { vec4 o = part * vec4(p, 1.); vo = o.xyz; vec4 w = model * o; vp = w.xyz; vn = mat3(model) * (mat3(part) * n); vc = c; vt = t.x < 0. ? t : t + slide; gl_Position = proj * w; }`;
  const FRAG = `precision highp float; uniform sampler2D atlas, paint; uniform vec4 tint; uniform float red; uniform vec4 glow;
varying vec3 vn, vo, vp; varying vec4 vc; varying vec2 vt;
void main() {
  if (glow.a > 0.) { float d = length(vt - .5) * 2.; float g = max(0., 1. - d); gl_FragColor = vec4(glow.rgb * g * g * glow.a, 0.); return; }
  vec3 base = vc.rgb * tint.rgb; if (vt.x >= 0.) { vec4 s = texture2D(atlas, vt); if (s.a < .04) discard; base = mix(base, s.rgb, s.a); }
  float dull = vc.a, own = max(tint.a, 1. - step(.01, dull));
  vec3 N = normalize(vn), a = abs(vn); vec2 q = a.z > a.x && a.z > a.y ? vo.xy : a.x > a.y ? vo.zy : vo.xz;
  float brush = texture2D(paint, q / vec2(420., 900.)).r;
  float key = max(0., dot(N, normalize(vec3(-.42, .62, .72)))), low = .5 - .5 * N.y;
  vec3 light = mix(vec3(.54, .60, .63), vec3(.46, .43, .50), low) + vec3(.62, .62, .58) * key;
  light *= mix(vec3(1.), vec3(.80, .68, .73), smoothstep(-60., -520., vo.y) * .85 * step(.5, dull)); // cyan above, lavender below (A-)
  vec3 R = reflect(normalize(vp), N); float spec = pow(max(0., dot(R, normalize(vec3(-.35, .55, .72)))), 22.) * (1. - dull) * 1.1;
  vec3 col = base * light * (.80 + .40 * brush) + spec;
  float lum = dot(col, vec3(.3, .55, .15)); col = mix(col, col * vec3(.98, .60, .56) + vec3(.13, .0, .01) * (.3 + lum), red);
  gl_FragColor = vec4(mix(col, base, own), 1.);
}`;
  /* A brushed, painted surface: soft vertical strokes. */
  function brushes(size = 256) {
    const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"), px = g.createImageData(size, size); let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647, cols = Array.from({ length: size }, r), wide = Array.from({ length: 16 }, r), rows = Array.from({ length: 8 }, r), at = (l, v) => { const k = v * l.length, i = Math.floor(k) % l.length, f = k - Math.floor(k), e = f * f * (3 - 2 * f); return l[i] * (1 - e) + l[(i + 1) % l.length] * e; };
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const v = 128 + 80 * (at(wide, x / size) - .5) + 60 * (at(rows, (y / size + at(wide, x / size) * .4) % 1) - .5) + 34 * (cols[x] - .5) + 10 * (r() - .5), i = (y * size + x) * 4; px.data[i] = px.data[i + 1] = px.data[i + 2] = v; px.data[i + 3] = 255; }
    g.putImageData(px, 0, 0); return c;
  }

  function create(canvas) {
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
    if (!gl) return null;
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const face = document.createElement("canvas"); face.width = 1024; face.height = 512;
    let U = {}, A = {}, mesh = null, atlas = null, texAtlas, texClock, buffer, glowBuffer, shown = "";
    function texture(source, repeat) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      const sharp = gl.getExtension("EXT_texture_filter_anisotropic"); if (sharp && !repeat) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t;
    }
    function start() {
      const prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
      for (const u of ["proj", "model", "part", "slide", "atlas", "paint", "tint", "red", "glow"]) U[u] = gl.getUniformLocation(prog, u);
      for (const a of ["p", "n", "c", "t"]) { A[a] = gl.getAttribLocation(prog, a); gl.enableVertexAttribArray(A[a]); }
      buffer = gl.createBuffer(); glowBuffer = gl.createBuffer(); gl.uniform1i(U.atlas, 0); gl.uniform1i(U.paint, 1); gl.activeTexture(gl.TEXTURE1); texture(brushes(), true); gl.activeTexture(gl.TEXTURE0);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.clearColor(0, 0, 0, 0);
    }
    const point = (b) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(A.p, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(A.n, 3, gl.BYTE, true, 28, 12); gl.vertexAttribPointer(A.c, 4, gl.UNSIGNED_BYTE, true, 28, 16); gl.vertexAttribPointer(A.t, 2, gl.FLOAT, false, 28, 20); };
    function load(charge) { if (texAtlas) gl.deleteTexture(texAtlas); atlas = pictures(charge); mesh = SHAPES.build(charge, atlas.pic); mesh.charge = charge; gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW); texAtlas = texture(atlas.canvas); atlas.canvas.width = atlas.canvas.height = 1; mesh.data = null; if (!texClock) { clockFace(face, "00:00", 0, 3); texClock = texture(face); } shown = ""; }
    start();
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => { const { charge } = mesh; texAtlas = texClock = null; start(); load(charge); canvas.dispatchEvent(new Event("again")); });

    /* ---- the place of the case before the eye ---- */
    let view = { w: 1, h: 1, f: 1 };
    function resize(w, h) { cost.sharp = 0; view = { w, h, f: 1.15 * Math.min(w * .9, h * .86 * SHAPES.W / SHAPES.H) }; }
    /* A pose: turns in radians, the point of the case one looks at, and how far it is. */
    const model = (o) => mul(move(o.sx || 0, o.sy || 0, -o.dist), mul(turn("z", o.roll || 0), mul(turn("x", o.pitch), mul(turn("y", o.yaw), move(-o.x, -o.y, -o.z)))));
    const proj = () => { const { w, h, f } = view, n = 60, z = 6000; return new Float32Array([2 * f / w, 0, 0, 0, 0, 2 * f / h, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]); };
    /* Where a point of the case falls on the screen, in CSS px. */
    function project(m, p) { const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], z = -(m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]); return [view.w / 2 + x * view.f / z, view.h / 2 - y * view.f / z, z]; }

    const one = new Uint8Array(4); let scale = .5; const cost = { ms: 0, scale: .5, sharp: 0 }, least = () => Math.min(1, Math.max(.3, 420 / view.w)); // below 420 px across nothing can be read
    /* state: pose, the movements of the parts, the light, the clock. `only` draws one box of the screen, [x, y, w, h]. */
    function draw(state, { sharp = false, only = null } = {}) {
      if (!mesh || gl.isContextLost()) return 0;
      const t0 = performance.now(), full = Math.min(2, window.devicePixelRatio || 1), s = only ? canvas.width / view.w : Math.min(full, sharp ? full : Math.max(scale, least())), W = Math.max(1, Math.round(view.w * s)), H = Math.max(1, Math.round(view.h * s));
      if (!only && (canvas.width !== W || canvas.height !== H)) { canvas.width = W; canvas.height = H; }
      const text = `${state.time}|${state.errors}|${state.allowed}`;
      if (text !== shown) { shown = text; clockFace(face, state.time, state.errors, state.allowed); gl.bindTexture(gl.TEXTURE_2D, texClock); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, face); gl.generateMipmap(gl.TEXTURE_2D); }
      gl.viewport(0, 0, W, H);
      if (only) { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(only[0] * s), Math.floor((view.h - only[1] - only[3]) * s), Math.ceil(only[2] * s) + 1, Math.ceil(only[3] * s) + 1); }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const m = model(state.pose), none = move(0, 0, 0); point(buffer);
      gl.uniformMatrix4fv(U.proj, false, proj()); gl.uniformMatrix4fv(U.model, false, m); gl.uniform1f(U.red, state.red); gl.uniform4f(U.glow, 0, 0, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, texAtlas); gl.uniformMatrix4fv(U.part, false, none); gl.uniform2f(U.slide, 0, 0); gl.uniform4f(U.tint, 1, 1, 1, 0); gl.polygonOffset(0, 0);
      let from = 0; const flush = (to) => { if (to > from) gl.drawArrays(gl.TRIANGLES, from, to - from); };
      for (const p of mesh.parts) { flush(p.first); from = p.first + p.count; } flush(mesh.count); // everything that never moves
      const glows = [];
      for (const p of mesh.parts) {
        const o = state.part(p.name); if (!o) continue;
        if (p.live) gl.bindTexture(gl.TEXTURE_2D, texClock);
        const local = o.turn || o.move ? mul(move(p.pivot[0] + (o.move?.[0] || 0), p.pivot[1] + (o.move?.[1] || 0), p.pivot[2] + (o.move?.[2] || 0)), mul(turn("z", o.turn || 0), move(-p.pivot[0], -p.pivot[1], -p.pivot[2]))) : none;
        const f = p.frame || none; // parts are stored where they stand: undo the place of the bay, move, and do it again
        gl.uniformMatrix4fv(U.part, false, local === none ? none : mul(f, mul(local, inverse(f)))); gl.uniform2f(U.slide, o.slide || 0, 0);
        const c = o.color ? SHAPES.rgb(o.color).map((v) => v / 255) : [1, 1, 1]; gl.uniform4f(U.tint, ...c, o.own || 0);
        gl.drawArrays(gl.TRIANGLES, p.first, p.count); if (p.live) gl.bindTexture(gl.TEXTURE_2D, texAtlas);
        if (o.glow) glows.push([mul(m, f), o.glow, c]);
      }
      if (glows.length) {
        gl.uniformMatrix4fv(U.model, false, none); gl.uniformMatrix4fv(U.part, false, none); gl.uniform2f(U.slide, 0, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE);
        for (const [f, [x, y, z, r, a], c] of glows) {
          const q = [0, 1, 2].map((i) => f[i] * x + f[4 + i] * y + f[8 + i] * z + f[12 + i]), k = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]], v = new Float32Array(42);
          k.forEach(([i, j], n) => v.set([q[0] + i * r, q[1] + j * r, q[2] + 20, 0, 0, .5 + i / 2, .5 + j / 2], n * 7));
          point(glowBuffer); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STREAM_DRAW); gl.uniform4f(U.glow, ...c, a); gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
        gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE);
      }
      if (only) { gl.disable(gl.SCISSOR_TEST); return performance.now() - t0; }
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); // waits until the picture is there, so that the time is true
      const ms = performance.now() - t0; cost.ms = ms; cost.scale = s;
      if (sharp) cost.sharp = ms;
      if (ms > 400) scale = s / 2; else if (!sharp && ms > 45) scale = Math.max(least(), scale * .8); else if (!sharp && ms < 14) scale = Math.min(full, scale * 1.25);
      return ms;
    }
    /* A still picture may take longer. Most of the time of a small one does not come from its size, so a sharp one is
       tried when the last small one was quick, and not again once it took too long. */
    const canSharpen = () => { const full = Math.min(2, window.devicePixelRatio || 1); return cost.scale < full && (cost.sharp ? cost.sharp < 400 : cost.ms * (1 + .25 * ((full / cost.scale) ** 2 - 1)) < 400); };
    return { load, resize, draw, model, project, canSharpen, get scale() { return scale; }, get cost() { return cost; }, get view() { return view; }, set view(v) { view = v; }, get facts() { return mesh?.charge.facts; } };
  }
  /* The inverse of a turn and a move. */
  const inverse = (m) => { const o = new Float32Array(16); for (let c = 0; c < 3; c++) { for (let k = 0; k < 3; k++) o[c * 4 + k] = m[k * 4 + c]; o[12 + c] = -(m[c * 4] * m[12] + m[c * 4 + 1] * m[13] + m[c * 4 + 2] * m[14]); } o[15] = 1; return o; };
  return { create, gaugeAngle, SIGN, PILOT, FRAME: 108 / 2048 };
})();
