/* LAMPLIGHTER — the picture: WebGL2, one mesh for the square, capsules for the walkers, points for the jump, the wires and the
   town of points. Everything is made here from SQUARE and TEXTS; there are no image files. */
"use strict";
function VIEW(canvas, SQUARE, TEXTS, FACES) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const S = SQUARE, V = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
  const { sin, cos, PI, max, min, floor, hypot } = Math;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---- programs ---- */
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, "#version 300 es\nprecision highp float;\n" + src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  const LIT = `
    uniform vec3 eye; uniform vec4 lamps[13]; uniform float ghost, scene, far;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    vec3 light(vec3 p, vec3 n) {
      vec3 c = mix(vec3(.05, .042, .045), vec3(.075, .105, .14), n.z * .5 + .5);
      for (int i = 0; i < 13; i++) { vec3 d = lamps[i].xyz - p; float q = dot(d, d); if (q < 420.) c += vec3(1., .6, .27) * lamps[i].w * (max(0., dot(n, d) / sqrt(q)) * .85 + .15) * 7.5 / (1.6 + q * .52) * (1. - q / 420.); }
      return c + vec3(1., .62, .3) * .24 * exp(-max(0., 27. - p.y) * .3) * step(p.y, 27.) * (.5 + .5 * n.y) * exp(-p.z * .3);
    }
    vec3 finish(vec3 c, vec3 p) { float d = distance(p, eye); c = mix(c, vec3(.016, .026, .034), 1. - exp(-max(0., d - 14.) * .0062)); c = c * 1.45; c = c / (1. + c * .42); return pow(max(c, 0.), vec3(1. / 2.2)); }`;
  const mesh = program(`
    layout(location=0) in vec3 pos; layout(location=1) in vec3 nor; layout(location=2) in vec3 col; layout(location=3) in vec4 aux;
    uniform mat4 vp; uniform float time, sway; out vec3 P, N, C; out vec4 A; flat out float seed;
    void main() { P = pos; seed = aux.w; if (aux.x > 3.5 && aux.x < 4.5) P += vec3(sin(time * 1.1 + pos.y * 2.), cos(time * .9 + pos.x * 2.), 0.) * .025 * sway; N = nor; C = col; A = aux; gl_Position = vp * vec4(P, 1.); }`, LIT + `
    in vec3 P, N, C; in vec4 A; flat in float seed; out vec4 o; uniform sampler2D atlas; uniform float time, clock, letters;
    /* A: material, u, v, seed */
    void main() {
      if (ghost > 0.) { float v = A.x > 2.5 && A.x < 3.5 ? .05 : .036 + .075 * hash(floor(P.xy * .5) + floor(P.z * .7)); o = vec4(vec3(.82, .92, .95) * v * ghost * exp(-distance(P, eye) * .012), 1.); return; }
      vec3 n = normalize(N), c = C, glow = vec3(0.); float m = floor(A.x + .5), u = A.y, v = A.z;
      if (m == 1.) {                                        /* front of a house: floors of 3.4 m over a ground floor of 4.4 m */
        float row = floor((v - 4.4) / 3.4), cell = floor(u / 2.6); vec2 f = vec2(fract(u / 2.6) - .5, fract((v - 4.4) / 3.4));
        float fine = clamp(1. - fwidth(v) * 9., 0., 1.);
        vec2 b = vec2(u * 4.2 + mod(floor(v * 11.), 2.) * .5, v * 11.); float brick = hash(floor(b) + seed);
        c *= 1. + fine * ((brick - .5) * .5 - .32 * max(step(.9, fract(b.y)), step(.94, fract(b.x))));
        c *= .86 + .28 * hash(floor(vec2(u * .7, v * .5)) + seed);
        if (row >= 0.) {
          vec2 q = abs(vec2(f.x, f.y - .47)) - vec2(.2, .29);
          if (f.y < .08) c *= 1.35; if (f.y > .8 && f.y < .85 && abs(f.x) < .25) c = C * 1.7; if (f.y > .14 && f.y < .18 && abs(f.x) < .25) c = C * 1.6;
          if (max(q.x, q.y) < 0.) {
            float h = hash(vec2(cell, row) * 1.7 + seed), on = step(.66, h), edge = max(step(-.022, q.x), max(step(-.018, q.y), max(step(abs(f.x), .008), step(abs(f.y - .5), .008))));
            vec3 warm = mix(vec3(1., .5, .17), vec3(1., .75, .42), fract(h * 17.)); float drape = step(.13 - .05 * fract(h * 31.), abs(f.x)) * step(.4, fract(h * 7.));
            float inside = (.35 + .65 * smoothstep(.18, .75, f.y)) * (1. - .55 * drape);
            glow = warm * on * inside * (.35 + .75 * fract(h * 53.)) * (1. - edge * .85); c = mix(vec3(.012, .02, .028) * (1. + 1.8 * f.y), vec3(.05), edge); if (on < .5) glow = vec3(.02, .034, .046) * f.y * (1. - edge);
          }
        } else { c *= .75; if (v > 4.05) c = C * 1.5; float q = max(abs(f.x) - .36, abs(v - 1.75) - 1.35); if (q < 0.) { c = vec3(.02, .024, .028); glow = vec3(.9, .5, .2) * .1 * step(.72, hash(vec2(cell, seed))); } }
      } else if (m == 2.) glow = C * 1.6;
      else if (m == 3.) {                                   /* the ground: slabs in rings round the fountain, wet */
        vec2 q = P.xy - vec2(0., 2.); float r = length(q), a = atan(q.x, q.y); bool road = P.y < -25.4;
        vec2 g = road ? P.xy * 2.2 : r < 19. ? vec2(r / 1.1, a * floor(6.283 * max(1., floor(r / 1.1)) / 1.3) / 6.283 * 1.) : P.xy / 1.4; vec2 w = fwidth(g); if (r < 19. && abs(a) > 3.1) w = vec2(.02);
        vec2 e = abs(fract(g) - .5); float fade = clamp(1. - max(w.x, w.y) * 1.6, 0., 1.), joint = max(smoothstep(.47 - w.x, .5, e.x), smoothstep(.47 - w.y, .5, e.y));
        c = road ? vec3(.032, .034, .037) : vec3(.105, .088, .072); c *= .8 + .4 * hash(floor(g) + 3.) * fade; c *= 1. - .55 * joint * fade * (road ? 0. : 1.);
        if (!road && abs(r - 18.9) < .22) c = vec3(.15, .13, .11);
        if (road && (abs(abs(P.y + 28.5) - .74) < .05)) c = vec3(.3, .32, .34); if (P.y < -25.2 && P.y > -25.55) c = vec3(.2, .19, .17);
        float wet = smoothstep(.42, .7, .5 + .25 * sin(P.x * .31 + sin(P.y * .23) * 2.) + .25 * sin(P.y * .37 + P.x * .11)); vec3 e3 = normalize(eye - P), s = vec3(0.);
        for (int i = 0; i < 13; i++) { vec3 l = normalize(lamps[i].xyz - P), hv = normalize(l + e3); hv.xy = hv.xy - e3.xy * dot(hv.xy, normalize(e3.xy + 1e-5)) * .4; s += vec3(1., .66, .34) * lamps[i].w * pow(max(0., hv.z), 260.); }
        glow = s * (.12 + .8 * wet) * (.55 + .45 * hash(floor(P.xy * 70.))) + vec3(.012, .02, .026) * wet * (1. - e3.z);
      } else if (m == 4.) { c *= .55 + .9 * v; vec3 l = light(P, vec3(0., 0., 1.)); o = vec4(finish(c * (l + light(P, vec3(0., 0., -1.))) * .75, P) * scene, 1.); return; }
      else if (m == 5.) {                                   /* shop window, lit inside */
        vec2 f = vec2(fract(u / 1.3), v); float shelf = step(.5, hash(vec2(floor(u * 5.), floor(v * 2.3)) + seed)) * step(.18, fract(v * 2.3)); float edge = step(f.x, .035) + step(v, .06) + step(2.3, v);
        glow = mix(vec3(1., .62, .28), C * 2.2, .35 * shelf) * (.42 + .4 * v / 2.4) * (1. - .55 * shelf * step(v, 1.7)) * (1. - min(1., edge)); c = vec3(.03);
      } else if (m == 6. || m == 8.) { vec4 t = texture(atlas, vec2(u, v)); if (t.a < .4) discard; float on = m == 6. ? .55 : step(seed, letters + .5); if (m == 8.) { glow = mix(vec3(.05), vec3(1., .22, .16) * 2.2, on); c = vec3(.1); } else { c = pow(t.rgb, vec3(2.2)); glow = c * on; } }
      else if (m == 7.) {                                   /* the clock */
        vec2 q = vec2(u, v) * 2. - 1.; float r = length(q), a = atan(q.x, q.y); if (r > 1.) discard; glow = vec3(1., .86, .6) * .8; float t = step(.78, r) * step(r, .92) * step(abs(fract(a / 6.283 * 12. + .5) - .5), .05);
        for (int i = 0; i < 2; i++) { float h = clock / (i == 0 ? 43200. : 3600.) * 6.2832; vec2 k = vec2(sin(h), cos(h)); float al = dot(q, k); t = max(t, step(abs(q.x * k.y - q.y * k.x), i == 0 ? .055 : .035) * step(-.1, al) * step(al, i == 0 ? .5 : .76)); }
        glow *= 1. - t; if (r > .94) glow = vec3(.02);
      } else if (m == 9.) { c *= .7; float fl = floor(v / 3.2), ce = floor(u / 2.2); vec2 f = vec2(fract(u / 2.2), fract(v / 3.2)); if (f.x > .3 && f.x < .7 && f.y > .3 && f.y < .75 && hash(vec2(ce, fl) + seed) > .72) glow = vec3(1., .6, .28) * .55; }
      o = vec4(finish(c * light(P, n) + glow, P) * scene, 1.);
    }`);
  const body = program(`
    layout(location=0) in vec4 vtx; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 side; layout(location=4) in vec4 col;
    uniform mat4 vp; out vec3 P, N, C; out float G;
    void main() { vec3 k = b.xyz - a.xyz; float l = length(k); k = l > 1e-4 ? k / l : vec3(0., 0., 1.); vec3 s = normalize(side.xyz - k * dot(side.xyz, k)), f = cross(k, s);
      float r = mix(a.w, b.w, vtx.w); vec3 d = s * vtx.x + f * vtx.y * side.w + k * vtx.z; P = mix(a.xyz, b.xyz, vtx.w) + d * r; N = normalize(s * vtx.x + f * vtx.y / side.w + k * vtx.z); C = col.rgb; G = col.a; gl_Position = vp * vec4(P, 1.); }`, LIT + `
    in vec3 P, N, C; in float G; out vec4 o;
    void main() { if (ghost > 0.) { o = vec4(vec3(.8, .92, .95) * .075 * ghost * (.4 + hash(floor(gl_FragCoord.xy))), 1.); return; } vec3 n = normalize(N), e = normalize(eye - P); float rim = pow(1. - max(0., dot(n, e)), 3.);
      vec3 l = light(P, n); o = vec4(finish(C * l * (.72 + .28 * smoothstep(0., .5, P.z)) * 1.25 + l * rim * .1 + C * G * 2.5, P) * scene, 1.); }`);
  const dots = program(`
    layout(location=0) in vec4 p; layout(location=1) in vec4 c; uniform mat4 vp; uniform vec3 eye; uniform float px, time, drift, alpha, base; out vec4 C;
    void main() { vec3 q = p.xyz; float h = fract(sin(dot(q, vec3(12.99, 78.23, 37.7))) * 43758.5); q += (vec3(h, fract(h * 7.), fract(h * 13.)) - .5) * drift; gl_Position = vp * vec4(q, 1.); float d = max(.3, distance(q, eye)); gl_PointSize = clamp(p.w * px / d, base, 260.); C = vec4(c.rgb, c.a * alpha * (.75 + .25 * sin(time * 9. + h * 60.))); }`, `
    in vec4 C; out vec4 o; uniform float round_; void main() { float a = C.a; if (round_ > 0.) { float r = length(gl_PointCoord - .5) * 2.; a *= pow(max(0., 1. - r), 2.2); } o = vec4(C.rgb * a, 1.); }`);
  const sky = program(`const vec2 q[3] = vec2[3](vec2(-1., -1.), vec2(3., -1.), vec2(-1., 3.)); out vec2 U; void main() { U = q[gl_VertexID]; gl_Position = vec4(U, .99999, 1.); }`, `
    in vec2 U; out vec4 o; uniform vec3 f, r, u; uniform float scene;
    void main() { vec3 d = normalize(f + r * U.x + u * U.y); float h = max(0., d.z), w = max(0., -d.x * .8 + .2); vec3 c = mix(vec3(.055, .085, .105), vec3(.012, .02, .032), pow(h, .5)); c += vec3(.55, .2, .07) * exp(-h * 9.) * (.16 + .55 * w); c += vec3(.05, .045, .06) * (.5 + .5 * sin(d.x * 7. / (h + .2) + 2. * sin(d.y * 4. / (h + .2)))) * smoothstep(.02, .3, h) * .5; o = vec4(pow(c * 1.3, vec3(1. / 2.2)) * scene, 1.); }`);

  /* ---- the square as one mesh ---- */
  const M = [], EDGE = [], tri = [];
  const put = (p, n, c, m) => M.push(...p, ...n, ...c, ...m);
  function quad(a, b, c, d, col, mat = 0, uv = [[0, 0], [1, 0], [1, 1], [0, 1]], sd = 0) {      // a b c d counter-clockwise from the front
    const e = [0, 1, 2].map((i) => b[i] - a[i]), f = [0, 1, 2].map((i) => d[i] - a[i]); let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = hypot(...n) || 1; n = n.map((x) => x / l);
    const p = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) put(p[i], n, col, [mat, uv[i][0], uv[i][1], sd]); tri.push([a, e, f, l]);
  }
  const line = (a, b, k = .5) => EDGE.push(...a, 0, .8, .92, .95, k, ...b, 0, .8, .92, .95, k);
  function box(x, y, z, w, d, h, col, { top = col, mat = 0, sd = 0, edge = 1, ang = 0 } = {}) {      // middle of the foot
    const c = cos(ang), s = sin(ang), P = (i, j, k) => [x + (i * w * c + j * d * s) / 2, y + (-i * w * s + j * d * c) / 2, z + k * h], uv = (l) => [[0, 0], [l, 0], [l, h], [0, h]];
    quad(P(-1, -1, 0), P(1, -1, 0), P(1, -1, 1), P(-1, -1, 1), col, mat, uv(w), sd); quad(P(1, -1, 0), P(1, 1, 0), P(1, 1, 1), P(1, -1, 1), col, mat, uv(d), sd);
    quad(P(1, 1, 0), P(-1, 1, 0), P(-1, 1, 1), P(1, 1, 1), col, mat, uv(w), sd); quad(P(-1, 1, 0), P(-1, -1, 0), P(-1, -1, 1), P(-1, 1, 1), col, mat, uv(d), sd); quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), top);
    if (edge) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; q.forEach(([i, j], n) => { const [a, b] = q[(n + 1) % 4]; line(P(i, j, 0), P(a, b, 0), .25 * edge); line(P(i, j, 1), P(a, b, 1), .6 * edge); line(P(i, j, 0), P(i, j, 1), .5 * edge); }); }
  }
  function lathe(x, y, z, prof, col, n = 20, mat = 0) {
    for (let k = 0; k + 1 < prof.length; k++) for (let i = 0; i < n; i++) { const A = (i / n) * 2 * PI, B = ((i + 1) / n) * 2 * PI, p = (a, [r, h]) => [x + cos(a) * r, y + sin(a) * r, z + h]; quad(p(A, prof[k]), p(B, prof[k]), p(B, prof[k + 1]), p(A, prof[k + 1]), col, mat); if (i % 3 === 0) line(p(A, prof[k]), p(A, prof[k + 1]), .35); }
  }
  const FAINT = V("#2a2c2e"), IRON = V("#22262a"), STONE = V("#8c867c"), WOOD = V("#5c4630");

  /* Signs: one row of the atlas each. */
  const sheet = document.createElement("canvas"); sheet.width = 1024; sheet.height = 1024; const g = sheet.getContext("2d"); g.textAlign = "center"; g.textBaseline = "middle";
  const signed = S.HOUSES.filter((h) => h.sign);
  signed.forEach((h, i) => { g.fillStyle = h.shop; g.fillRect(0, i * 64, 1024, 64); g.fillStyle = "#f2e6c8"; g.font = `600 44px Georgia, serif`; g.save(); g.translate(512, i * 64 + 34); g.scale(1, 1); g.fillText(h.sign, 0, 0, 980); g.restore(); });
  g.fillStyle = "#fff"; g.font = "700 150px Arial, sans-serif"; [..."HOTEL"].forEach((c, i) => g.fillText(c, 64 + i * 128, 776));
  const tex = gl.createTexture(); let signText = null;
  function writeSign(text) {
    if (text === signText) return; signText = text;
    g.fillStyle = "#0b0c0a"; g.fillRect(0, 896, 1024, 128); g.fillStyle = "#ffb43c"; g.font = "700 74px 'Lamplighter Mono', monospace"; g.fillText(text, 512, 962, 980); g.fillStyle = "#0b0c0a"; for (let x = 0; x < 1024; x += 8) g.fillRect(x, 896, 1.5, 128); for (let y = 896; y < 1024; y += 8) g.fillRect(0, y, 1024, 1.5);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  const row = (y, h, x0 = 0, x1 = 1) => [[x0, (y + h) / 1024], [x1, (y + h) / 1024], [x1, y / 1024], [x0, y / 1024]];

  for (let x = -44; x < 44; x += 8) for (let y = -36; y < 32; y += 8.5) quad([x, y, 0], [x + 8, y, 0], [x + 8, y + 8.5, 0], [x, y + 8.5, 0], FAINT, 3);
  for (const b of [[-130, -130, 260, 94], [-130, 32, 260, 100], [-130, -36, 86, 68], [44, -36, 86, 68]]) quad([b[0], b[1], -.02], [b[0] + b[2], b[1], -.02], [b[0] + b[2], b[1] + b[3], -.02], [b[0], b[1] + b[3], -.02], V("#141618"), 3);
  for (const h of S.HOUSES) {
    const col = V(h.colour); box(h.x, h.y, 0, h.w, h.d, h.h, col, { top: V("#1c1c1e"), mat: 1, sd: h.seed });
    box(h.x, h.y, h.h, h.w + .5, h.d + .5, .55, col.map((c) => c * 1.5), { top: V("#1a1a1c"), edge: .4 });
    for (let i = 0; i < 3; i++) box(h.x + (rnd() - .5) * h.w * .7, h.y + (rnd() - .5) * h.d * .5, h.h + .5, .8, .6, 1.2 + rnd(), V("#4a3228"), { edge: .5 });
    if (!h.sign) continue;
    /* Shop front: local axis along the front, looking at the square. */
    const south = h.side === "S", W = south ? h.w : h.d, f = south ? h.y - h.d / 2 : h.side === "E" ? h.x + h.w / 2 : h.x - h.w / 2, sgn = h.side === "E" ? 1 : -1;
    const at = (u, out, z) => south ? [h.x + u, f - out, z] : h.side === "E" ? [f + out, h.y + u, z] : [f - out, h.y - u, z], paint = V(h.shop), i = signed.indexOf(h);
    const flat = (u0, u1, z0, z1, out, c, mat, uv, sd) => quad(at(u0, out, z0), at(u1, out, z0), at(u1, out, z1), at(u0, out, z1), c, mat, uv, sd);
    flat(-W / 2 + .3, W / 2 - .3, 0, 4.1, .06, paint.map((c) => c * .7), 0);
    for (let u = -W / 2 + .7; u + 2.6 < W / 2; u += 3.1) flat(u, u + 2.6, .6, 3, .1, paint, 5, [[0, 0], [2.6, 0], [2.6, 2.4], [0, 2.4]], h.seed + u);
    const wide = min(W - 1, h.sign.length * .5 + 1.2); flat(-wide / 2, wide / 2, 3.25, 4, .14, paint, 6, row(i * 64, 64));
    if (!/HOTEL|LAST|MAPS/.test(h.sign)) for (let u = -W / 2 + .5, k = 0; u + .8 < W / 2 - .3; u += .8, k++) quad(at(u, 1.5, 2.62), at(u + .8, 1.5, 2.62), at(u + .8, .1, 3.2), at(u, .1, 3.2), k % 2 ? paint : V("#b8ac94"));
    void sgn;
  }
  for (const b of S.FAR) box(b.x, b.y, 0, b.w, b.d, b.h, V("#3c3a3a"), { top: V("#1a1a1c"), mat: 9, sd: b.seed, edge: .5 });
  /* Clock tower and its camera. */
  { const t = S.TOWER; box(t.x, t.y, 0, t.w, t.w, t.h, V("#8a7c66")); for (const s of [-1, 0, 1]) box(t.x + s * 2, t.y - t.w / 2, 5, .5, .16, 8.4, V("#12181c"), { edge: .4 }); for (const z of [14, 21, 30.4]) box(t.x, t.y, z, t.w + .5, t.w + .5, .6, V("#a8987c"), { edge: .4 }); lathe(t.x, t.y, t.h, [[4.6, 0], [3, 3], [.2, 9]], V("#38524c"), 8);
    const y = t.y - t.w / 2 - .06; quad([t.x - 2.3, y, 23.3], [t.x + 2.3, y, 23.3], [t.x + 2.3, y, 27.9], [t.x - 2.3, y, 27.9], V("#fff0d0"), 7); const x = t.x - t.w / 2 - .06; quad([x, t.y + 2.3, 23.3], [x, t.y - 2.3, 23.3], [x, t.y - 2.3, 27.9], [x, t.y + 2.3, 27.9], V("#fff0d0"), 7); }
  /* Lamps. */
  for (const [x, y] of S.LAMPS) { lathe(x, y, 0, [[.2, 0], [.2, .35], [.09, .5], [.055, 3.9], [.2, 4.1]], IRON, 8); lathe(x, y, 4.1, [[.17, 0], [.26, .62]], V("#fff0cc"), 6, 2); lathe(x, y, 4.72, [[.32, 0], [.05, .3]], IRON, 6); }
  /* Trees: a trunk and leaves. */
  for (const [x, y, k] of S.TREES) {
    lathe(x, y, 0, [[.2 * k, 0], [.13 * k, 1.6], [.09 * k, 3.4]], V("#3a2c22"), 7); const tone = [["#a8501e", "#c87a28"], ["#8a3a1c", "#b85a22"], ["#5c6a2c", "#9a8a34"]][floor(rnd() * 3)];
    for (let i = 0; i < 5; i++) { const a = rnd() * 6.28; line([x, y, 2.2], [x + cos(a) * 1.3 * k, y + sin(a) * 1.3 * k, 4.4 * k], .4); }
    for (let i = 0; i < 1150; i++) { const a = rnd() * 6.283, z = rnd() * 2 - 1, r = (.55 + .45 * rnd() ** .4) * k * (1 + .22 * sin(a * 3 + x)), s = Math.sqrt(1 - z * z), p = [x + cos(a) * s * r * 2, y + sin(a) * s * r * 2, 4.6 * k + z * r * 1.75], q = .085 + rnd() * .09, b = rnd() * 6.28, e = rnd() - .5, X = [cos(b) * q, sin(b) * q, e * q], Y = [-sin(b) * q * e, cos(b) * q * e, q], c = V(tone[i % 2]), w = .3 + .7 * (z * .5 + .5) * rnd();
      const add = (s1, s2) => p.map((v, j) => v + X[j] * s1 + Y[j] * s2); quad(add(-1, 0), add(0, -.7), add(1, 0), add(0, .7), c, 4, [[0, w], [0, w], [0, w], [0, w]]); }
    for (let i = 0; i < 40; i++) { const a = rnd() * 6.28, r = rnd() ** .6 * 3.6, X = x + cos(a) * r, Y = y + sin(a) * r, q = .1; quad([X - q, Y, .012], [X, Y - q * .6, .012], [X + q, Y, .012], [X, Y + q * .6, .012], V(tone[i % 2]), 4, Array(4).fill([0, .5])); }
  }
  /* Fountain, benches, kiosk, telephone, cabinet, stall, tables, tram stop. */
  { const [x, y] = S.FOUNTAIN; lathe(x, y, 0, [[4, 0], [4, .55], [3.6, .58], [3.6, .3]], STONE, 32); lathe(x, y, .34, [[3.62, 0], [.01, 0]], V("#3a5058"), 32); lathe(x, y, .3, [[.55, 0], [.35, .5], [.3, 1.5], [1.5, 1.75], [1.55, 1.9], [.01, 1.84]], STONE, 20); }
  for (const [x, y, a] of S.BENCHES) { const r = a * S.RAD, back = [-sin(r), -cos(r)]; box(x, y, .42, 1.9, .5, .07, WOOD, { ang: r, edge: .5 }); box(x + back[0] * .25, y + back[1] * .25, .55, 1.9, .06, .42, WOOD, { ang: r, edge: .5 }); for (const s of [-.75, .75]) box(x + cos(r) * s, y - sin(r) * s, 0, .07, .45, .42, IRON, { ang: r, edge: 0 }); }
  { const [x, y, r] = S.KIOSK; lathe(x, y, 0, [[r, 0], [r, 1.05]], V("#2c5a4c"), 8); lathe(x, y, 1.05, [[r * .96, 0], [r * .96, 1.25]], V("#ffb866").map((c) => c * .55), 8, 2); for (let i = 0; i < 8; i++) { const a = i * PI / 4; box(x + cos(a) * r, y + sin(a) * r, 0, .12, .12, 2.4, V("#2c5a4c"), { edge: 0 }); } lathe(x, y, 2.3, [[r + .5, 0], [r + .45, .2], [r * .6, .75], [.1, 1.15]], V("#234438"), 8); for (let i = 0; i < 14; i++) box(x + cos(i * .45) * (r + .1), y + sin(i * .45) * (r + .1), 1.05 + (i % 2) * .1, .3, .3, .28, V(["#b84a3a", "#d8c8a0", "#4a6a8a", "#c89a3a"][i % 4]), { ang: -i * .45, edge: 0 }); }
  { const [x, y] = S.PHONE; box(x, y + .32, 0, .95, .08, 2.35, V("#a83a30")); for (const s of [-1, 1]) { box(x + s * .47, y, 0, .06, .72, 2.35, V("#a83a30"), { edge: .4 }); } box(x, y, 2.35, 1.12, .86, .2, V("#a83a30")); box(x, y, 2.28, .7, .5, .06, V("#fff0cc"), { mat: 2, edge: 0 }); box(x, y + .2, 1.05, .42, .2, .62, V("#24282a"), { edge: 0 }); box(x, y + .09, 1.2, .1, .05, .3, V("#c8c8c0"), { edge: 0 }); }
  { const [x, y] = S.CABINET; box(x, y, 0, 1.25, .55, 1.5, V("#8a8e8c")); box(x, y, 1.5, 1.35, .65, .06, V("#a4a8a6"), { edge: 0 }); for (const s of [-.31, .31]) { box(x + s, y + .28, .15, .55, .02, 1.2, V("#767a78"), { edge: .4 }); for (let i = 0; i < 5; i++) box(x + s, y + .295, 1 + i * .06, .36, .01, .022, V("#2a2c2c"), { edge: 0 }); } }
  { const [x, y] = S.STALL; box(x, y, 0, 2.4, 1, .8, WOOD); for (const [a, b] of [[-1.2, -.6], [1.2, -.6], [-1.2, .6], [1.2, .6]]) box(x + a, y + b, 0, .06, .06, 2.4, IRON, { edge: .4 }); for (let i = 0; i < 6; i++) quad([x - 1.4 + i * .47, y - .9, 2.3], [x - .93 + i * .47, y - .9, 2.3], [x - .93 + i * .47, y + .9, 2.62], [x - 1.4 + i * .47, y + .9, 2.62], V(i % 2 ? "#e0d8c4" : "#5a8a5a")); for (let i = 0; i < 90; i++) { const X = x - 1.05 + rnd() * 2.1, Y = y - .4 + rnd() * .8; box(X, Y, .8 + rnd() * .28, .09, .09, .09, V(["#d83a4a", "#f0c040", "#e8e0f0", "#c86ac0", "#4a7a3a"][i % 5]), { edge: 0, ang: rnd() * 3 }); } }
  { const [x, y] = S.CAFE; for (const [a, b] of [[0, 0], [1.4, 3], [2.4, -1.6]]) { lathe(x + a, y + b, 0, [[.28, 0], [.05, .06], [.04, .72], [.42, .73], [.42, .77], [.01, .77]], V("#c8c0b0"), 12); box(x + a, y + b, .78, .06, .06, .12, V("#ffb050"), { mat: 2, edge: 0 }); for (const s of [-.75, .75]) { box(x + a + s, y + b, .42, .4, .4, .05, V("#8a3a2c"), { edge: .4 }); box(x + a + s * 1.25, y + b, .42, .05, .4, .45, V("#8a3a2c"), { edge: 0 }); } } }
  { const [x, y] = [-10.9, -22.4]; box(x, y, 0, .1, .1, 3.5, IRON); box(x, y, 2.75, 3, .14, .62, V("#15181a")); quad([x + 1.44, y + .08, 2.8], [x - 1.44, y + .08, 2.8], [x - 1.44, y + .08, 3.32], [x + 1.44, y + .08, 3.32], V("#ffb43c"), 6, row(896, 128)); quad([x - 1.44, y - .08, 2.8], [x + 1.44, y - .08, 2.8], [x + 1.44, y - .08, 3.32], [x - 1.44, y - .08, 3.32], V("#ffb43c"), 6, row(896, 128)); box(x + 2.6, y - .7, .42, 2.4, .45, .07, WOOD); box(x + 2.6, y - .95, .1, 3, .05, 2.3, V("#3c4a50")); box(x + 2.6, y - .4, 2.4, 3.2, 1.3, .08, IRON); }
  [..."HOTEL"].forEach((_, i) => { const z = 9.6, w = 2, y = 2.6 + 4.6 - i * 2.3; quad([38.75, y + w / 2, z], [38.75, y - w / 2, z], [38.75, y - w / 2, z + 2.7], [38.75, y + w / 2, z + 2.7], V("#ffffff"), 8, row(700, 150, i * .125, (i + 1) * .125), i); });
  /* Cameras: a pole or an arm, and a small box looking at the square. */
  S.VIEWS.slice(1).forEach((v, i) => { const a = v.yaw * S.RAD, x = v.x - sin(a) * .5, y = v.y - cos(a) * .5; box(x, y, v.z - .1, .2, .5, .2, V("#c8c8c0"), { ang: a, edge: .6 }); if (i === 0 || i === 5) box(x, y, 0, .1, .1, v.z - .1, IRON); });
  /* The tram: its own part of the mesh, moved with a matrix. */
  const still = M.length / 13;
  { const c = V("#b8422e"), k = V("#e8dcc0"), y = 0; for (const x of [-7.2, 0, 7.2]) { box(x, y, .35, 6.9, 2.4, .95, c); box(x, y, 1.3, 6.9, 2.38, 1.1, V("#ffcf8a").map((v) => v * .5), { mat: 2 }); for (let i = 0; i < 6; i++) for (const s of [-1.2, 1.2]) box(x - 3.4 + i * 1.36, y + s, 1.3, .16, .05, 1.1, k, { edge: 0 }); box(x, y, 2.4, 6.9, 2.4, .5, k); box(x, y, .1, 4.6, 2, .3, IRON, { edge: 0 }); } for (const s of [-1, 1]) box(s * 10.7, y, .7, .06, 1.6, .22, V("#fff4d8"), { mat: 2, edge: 0 }); }
  const all = M.length / 13;

  const buffer = (data, usage = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage); return b; };
  const vao = (list) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); for (const [b, stride, attrs, div] of list) { gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [loc, n, off] of attrs) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride * 4, off * 4); if (div) gl.vertexAttribDivisor(loc, 1); } } gl.bindVertexArray(null); return v; };
  const DOT = [[0, 4, 0], [1, 4, 4]];
  const meshV = vao([[buffer(new Float32Array(M)), 13, [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 4, 9]]]]);

  /* Unit capsule: direction on the ball, and which end. */
  const unit = []; { const U = 12, W = 8, p = (i, j) => { const a = i / U * 2 * PI, b = j / W * PI; return [cos(a) * sin(b), sin(a) * sin(b), -cos(b), j > W / 2 ? 1 : 0]; }; const strip = []; for (let j = 0; j <= W; j++) { strip.push([j, null]); if (j === W / 2) strip.push([j, 1]); } const q = (i, [j, e]) => { const v = p(i, j); if (e) v[3] = 1; return v; }; for (let s = 0; s + 1 < strip.length; s++) for (let i = 0; i < U; i++) { const a = q(i, strip[s]), b = q(i + 1, strip[s]), c = q(i + 1, strip[s + 1]), d = q(i, strip[s + 1]); unit.push(...a, ...b, ...c, ...a, ...c, ...d); } }
  const PARTS = 1400, part = new Float32Array(PARTS * 16), partB = buffer(part, gl.DYNAMIC_DRAW); let parts = 0;
  const bodyV = vao([[buffer(new Float32Array(unit)), 4, [[0, 4, 0]]], [partB, 16, [[1, 4, 0], [2, 4, 4], [3, 4, 8], [4, 4, 12]], 1]]);

  /* ---- points: sampled on the mesh ---- */
  const cloud = [], total = tri.reduce((s, t) => s + min(t[3], 260), 0), POINTS = 80000;
  for (const [a, e, f, l] of tri) { let n = min(l, 260) / total * POINTS; n = floor(n) + (rnd() < n % 1 ? 1 : 0); for (let i = 0; i < n; i++) { const u = rnd(), v = rnd(), k = rnd() ** 2; cloud.push(a[0] + e[0] * u + f[0] * v, a[1] + e[1] * u + f[1] * v, a[2] + e[2] * u + f[2] * v, .016 + .03 * k, .82, .93, .96, .2 + .75 * k); } }
  for (const [x, y, k] of S.TREES) for (let i = 0; i < 700; i++) { const a = rnd() * 6.28, z = rnd() * 2 - 1, r = rnd() ** .3 * 2 * k; cloud.push(x + cos(a) * r * Math.sqrt(1 - z * z), y + sin(a) * r * Math.sqrt(1 - z * z), 4.6 * k + z * r, .03, .9, .97, 1, .5); }
  /* Dotted lines from lamp to lamp, over the ground. */
  for (const [a, b] of [[0, 2], [2, 3], [3, 1], [0, 4], [5, 2], [5, 3], [6, 0], [7, 1], [8, 7], [9, 2], [10, 3]]) for (let i = 0; i < 340; i++) { const u = rnd(), p = S.LAMPS[a], q = S.LAMPS[b], j = .05; cloud.push(S.mix(p[0], q[0], u) + (rnd() - .5) * j, S.mix(p[1], q[1], u) + (rnd() - .5) * j, .05 + rnd() * j, .035, .95, .98, 1, .3 + .7 * rnd()); }
  const cloudN = cloud.length / 8, cloudV = vao([[buffer(new Float32Array(cloud)), 8, DOT]]);
  /* Bands of grey light along the houses: bright in the middle, nothing at the edges. */
  const smear = []; for (let i = 0; i < 620; i++) {
    const a = rnd() * 6.283, r = 25 + rnd() * 32, x = cos(a) * r, y = sin(a) * r, z = 1 + rnd() ** 2 * 15, w = 7 + rnd() * 17, h = .08 + rnd() ** 3 * 1.1, k = .03 + .11 * rnd() ** 3, P = (u, v) => [x + sin(a) * w * u, y - cos(a) * w * u, z + h * v, 0, .8, .9, .93, u || v ? 0 : k];
    for (const u of [-1, 1]) for (const v of [-1, 1]) smear.push(...P(0, 0), ...P(u, 0), ...P(0, v), ...P(u, 0), ...P(u, v), ...P(0, v));
  }
  const smearV = vao([[buffer(new Float32Array(smear)), 8, DOT]]), edgeV = vao([[buffer(new Float32Array(EDGE)), 8, DOT]]);

  /* ---- the town of points, for the opening: a river, blocks, a crowd of towers far away. Own ground, own shapes. ---- */
  const town = []; {
    const river = (y) => 60 * sin(y * .006 + .6) + 170 + y * .16;
    const block = (x, y, w, d, h, n, k) => { for (let i = 0; i < n; i++) { const s = floor(rnd() * 5), u = rnd() - .5, v = rnd() - .5, z = floor(rnd() * h / 2.4) * 2.4 + rnd() * .3; const p = s === 4 ? [u * w, v * d, h] : s % 2 ? [(s - 2) * w / 2, v * d, z] : [u * w, (s - 1) * d / 2, z]; town.push(x + p[0], y + p[1], p[2], .5 + rnd() * .5, .97, .98, 1, k * (.3 + .7 * rnd())); } };
    for (let i = 0; i < 1500; i++) { const x = (floor(rnd() * 44) - 24) * 22 + rnd() * 9, y = floor(rnd() * 46) * 22 - 160 + rnd() * 9; if (Math.abs(x - river(y)) < 46) continue; block(x, y, 5 + rnd() * 6, 5 + rnd() * 6, 4 + rnd() * 9, 10 + floor(rnd() * 16), .5); }
    for (let i = 0; i < 520; i++) { const a = rnd() * 6.28, r = rnd() ** .8 * 230, x = cos(a) * r * (1.2 + rnd() * .8) - 30, y = 1060 + sin(a) * r * .5, k = max(0, 1 - r / 230); block(x, y, 13, 13, 6 + 95 * k * k + rnd() ** 2 * 60 * (k + .25), 24 + 70 * k ** .5, .95); }
    for (const [x, y, h, w] of [[-140, 1040, 232, 15], [36, 1050, 190, 20], [120, 1070, 162, 16]]) for (let z = 0; z < h; z += 1.6) { const t = w * (1 - .75 * (z / h) ** 2); for (let i = 0; i < 9; i++) { const a = floor(rnd() * 8) * PI / 4; town.push(x + cos(a) * t, y + sin(a) * t, z, .9, 1, 1, 1, .9 * rnd()); } }
    for (let y = -160; y < 900; y += 2.4) for (const s of [-46, 46]) for (let i = 0; i < 2; i++) town.push(river(y) + s + (rnd() - .5) * 4, y, 0, .5, .8, .86, .9, .5 * rnd());
    for (let i = 0; i < 9000; i++) { const lane = (floor(rnd() * 44) - 24) * 22 - 5, y = rnd() * 1000 - 160, along = rnd() < .5; town.push(along ? lane : rnd() * 960 - 520, along ? y : floor(rnd() * 46) * 22 - 165, 0, .35, .7, .76, .8, .35 * rnd()); }
  }
  const townN = town.length / 8, townV = vao([[buffer(new Float32Array(town)), 8, DOT]]);
  const loose = new Float32Array(9000 * 8), looseB = buffer(loose, gl.DYNAMIC_DRAW), looseV = vao([[looseB, 8, DOT]]);

  /* ---- a walker, in some twenty-five capsules ---- */
  const tones = new Map(), T = (h) => tones.get(h) || (tones.set(h, V(h)), tones.get(h)); let O;
  function limb(a, b, ra, rb, col, flat = 1, glow = 0, side = [1, 0, 0]) {
    if (parts === PARTS) return; const { x, y, c, s, k } = O, i = parts++ * 16, P = (p) => [x + (p[0] * c + p[1] * s) * k, y + (-p[0] * s + p[1] * c) * k, p[2] * k], A = P(a), B = P(b);
    part.set([...A, ra * k, ...B, rb * k, side[0] * c + side[1] * s, -side[0] * s + side[1] * c, side[2], flat, ...col, glow], i);
  }
  function walker(p, q, t, hold) {
    const L = p.look, w = q.phase ?? t * p.v * 4.1 + p.age, go = q.go, sit = p.sits && !q.up; O = { x: q.x, y: q.y, c: cos(q.yaw), s: sin(q.yaw), k: L.small || (.96 + (p.age * 7 % 9) * .011) };
    const skin = T(FACES.SKIN[L.s]), coat = T(L.coat), legs = T(L.legs), hair = T(L.h), dark = T("#1a1816"), bob = go * Math.abs(cos(w)) * .035, lean = go * .05 + (p.age > 72 ? .07 : 0), H = (sit ? .5 : .92) + bob, breath = sin(t * 1.6 + p.age) * .006;
    for (const s of [-1, 1]) {
      const f = sin(w + (s > 0 ? PI : 0)) * go, a = sit ? 1.45 : f * .46, bend = sit ? 1.45 : max(0, sin(w + (s > 0 ? PI : 0) - 1.2)) * .85 * go, hip = [s * .09, 0, H], knee = [s * .1, sin(a) * .43, H - cos(a) * .43], foot = [s * .1, knee[1] + sin(a - bend) * .42, max(.07, knee[2] - cos(a - bend) * .42)];
      limb(hip, knee, .088, .062, legs); limb(knee, foot, .062, .045, legs); limb([foot[0], foot[1] - .03, foot[2] - .015], [foot[0], foot[1] + .13, max(.04, foot[2] - .03)], .05, .042, dark);
      const sh = [s * .185, lean * .5, H + .5], sw = -f * .42, carry = hold && s > 0 || L.accordion || (L.bag && s > 0 && !L.cello) || (L.umbrella && s < 0) || (L.stick && s > 0) || (L.dog && s < 0);
      const el = [s * .245, sh[1] + sin(sw) * .27 - .02, sh[2] - .27], ha = hold && s > 0 || L.accordion ? [s * .15, .3, H + .32] : carry ? [s * .25, el[1] + .1, el[2] - .22] : [s * .235, el[1] + sin(sw + .35) * .24, el[2] - cos(sw + .35) * .23];
      limb(sh, el, .066, .055, coat); limb(el, ha, .055, .042, coat); limb(ha, [ha[0], ha[1] + .02, ha[2] - .05], .038, .03, skin);
      if (hold && s > 0) limb([ha[0], ha[1] + .05, ha[2] - .02], [ha[0], ha[1] + .06, ha[2] + .08], .035, .035, T("#9ad8f8"), .3, .7);
      if (L.umbrella && s < 0) limb([ha[0], ha[1] + .05, ha[2] + .06], [ha[0], ha[1] - .06, ha[2] - .62], .03, .012, T(L.umbrella));
      if (L.stick && s > 0) limb([ha[0], ha[1], ha[2]], [ha[0], ha[1] + .12, .02], .014, .012, T("#6a4a2a"));
      if (L.bag && s > 0) { limb([ha[0] + .02, ha[1], ha[2] - .22], [ha[0] + .02, ha[1], ha[2] - .4], .11, .13, T(L.bag), .45, 0, [0, 1, 0]); }
      if (L.dog && s < 0) { const r = sin(t * 7) * .05; O.dog = [ha[0] - .5, ha[1] + .3]; const [X, Y] = O.dog, d = T(L.dog); limb([X, Y - .2, .27], [X, Y + .2, .29], .09, .1, d); limb([X, Y + .3, .42], [X, Y + .42, .4], .075, .035, d); limb([X, Y - .28, .3], [X + r, Y - .6, .26], .05, .07, d); limb([X, Y - .6, .26], [X + r, Y - .68, .27], .05, .02, T("#f0e8e0")); for (const i of [-1, 1]) { limb([X + i * .05, Y + .28, .48], [X + i * .055, Y + .28, .55], .025, .008, d); for (const j of [-.18, .18]) limb([X + i * .05, Y + j, .2], [X + i * .05, Y + j + sin(w * 2 + i * 1.5 + j * 9) * .08 * go, .03], .028, .02, dark); } limb(ha, [X, Y + .2, .38], .006, .006, dark); }
    }
    if (L.long) limb([0, 0, H + .12], [0, -.01, H - .34], .175, .215, coat, .78); else limb([0, 0, H + .1], [0, 0, H - .03], .15, .16, coat, .7);
    limb([0, 0, H + .04], [0, lean * .5, H + .42 + breath], .145, .165, coat, .68); limb([-.12, lean * .5, H + .5], [.12, lean * .5, H + .5], .085, .085, coat);
    limb([0, .11, H + .1], [0, .115 + lean * .5, H + .42], .012, .012, coat.map((c) => c * .4)); if (L.apron) limb([0, .06, H - .22], [0, .075, H + .3], .13, .1, T("#c8c0b0"), .5);
    const h = H + .76, y = lean, nod = go ? 0 : sin(t * .5 + p.age) * .02; limb([0, lean * .5, H + .54], [0, y, h - .06], .055, .052, skin); limb([0, y + .012, h - .05], [0, y, h + .055 + nod], .078, .1, skin, 1.08);
    limb([0, y + .1, h + .005], [0, y + .122, h - .025], .014, .017, skin.map((c) => c * .9)); for (const s of [-1, 1]) { limb([s * .036, y + .1, h + .025], [s * .036, y + .1, h + .026], .011, .011, dark); limb([s * .1, y, h + .005], [s * .102, y, h - .02], .018, .014, skin.map((c) => c * .8)); }
    limb([-.02, y + .092, h - .062], [.02, y + .092, h - .062], .009, .009, skin.map((c) => c * .45));
    const st = L.style; if (L.hood) { limb([0, y - .03, h + .01], [0, y - .03, h + .06], .135, .128, coat); limb([0, y - .06, h - .14], [0, y - .05, h - .02], .13, .125, coat, .9); } else if (st !== "bald") limb([0, y - .022, h + .03], [0, y - .012, h + .075], .102, .104, hair, 1.05); else limb([-.07, y - .05, h], [.07, y - .05, h], .055, .055, hair);
    if (st === "long") limb([0, y - .05, h + .02], [0, y - .07, h - .24], .1, .085, hair, .6); if (st === "bob") limb([0, y - .035, h + .02], [0, y - .04, h - .09], .108, .1, hair, .85); if (st === "bun") limb([0, y - .1, h + .1], [0, y - .11, h + .11], .05, .05, hair); if (st === "curls") for (let i = 0; i < 7; i++) limb([cos(i * .9) * .08, y - .03 + sin(i * .9) * .07, h + .06 + (i % 3) * .025], [cos(i * .9) * .08, y - .03 + sin(i * .9) * .07, h + .061 + (i % 3) * .025], .055, .055, hair);
    if (L.beard) limb([0, y + .05, h - .06], [0, y + .06, h - .1], .066, .045, hair); if (L.tache) limb([-.03, y + .1, h - .04], [.03, y + .1, h - .04], .013, .013, hair);
    if (L.hat) { limb([0, y - .01, h + .07], [0, y - .01, h + .11], .112, .095, T(L.hat)); if (L.brim) limb([0, y + .07, h + .075], [0, y + .1, h + .07], .085, .07, T(L.hat), 1); }
    if (L.glasses) for (const s of [-1, 1]) limb([s * .036, y + .104, h + .024], [s * .036, y + .108, h + .024], .024, .024, dark, 1);
    if (L.scarf) { limb([0, y * .7, H + .57], [0, y * .7, H + .61], .105, .098, T(L.scarf), .95, .05); limb([.06, .13, H + .55], [.075, .16 + sin(t * 3 + w) * .02 * go, H + .22], .042, .05, T(L.scarf), .4, .05); }
    if (L.cello) { limb([.02, -.24, H - .28], [.02, -.24, H - .05], .2, .17, T("#4a2020"), .55); limb([.02, -.23, H + .1], [.02, -.22, H + .3], .15, .12, T("#4a2020"), .6); limb([.02, -.22, H + .3], [.02, -.2, H + .85], .06, .045, T("#4a2020")); }
    if (L.accordion) { const e = .06 * sin(t * 1.6); limb([-.16 - e, .22, H + .25], [.16 + e, .22, H + .25], .13, .13, T("#8a2424"), .8); limb([-.19 - e, .22, H + .25], [-.2 - e, .22, H + .25], .14, .14, T("#e0d8c8"), .8); limb([.19 + e, .22, H + .25], [.2 + e, .22, H + .25], .14, .14, T("#e0d8c8"), .8); }
  }

  /* ---- drawing ---- */
  let W = 0, HH = 0, scale = min(1.5, globalThis.devicePixelRatio || 1), slow = 0, vp, viewScale = 1;
  function resize(w, h, force) { if (force) viewScale = force; W = w; HH = h; const k = scale * viewScale; canvas.width = max(2, Math.round(w * k)); canvas.height = max(2, Math.round(h * k)); }
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
  function camera(v, far = 260, near = .12) {
    const { f, r, u } = S.basis(v), e = [v.x, v.y, v.z], d = (a) => -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]), t = 1 / Math.tan(v.fov / 2), k = t / (W / HH);
    vp = mul(new Float32Array([k, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]), new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, d(r), d(u), -d(f), 1])); return { f, r, u, k, t };
  }
  const lampData = new Float32Array(52);
  function common(p, v, s, ghost, scene) { gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.vp, false, vp); gl.uniform3f(p.u.eye, v.x, v.y, v.z); gl.uniform4fv(p.u.lamps, lampData); gl.uniform1f(p.u.ghost, ghost); if (p.u.scene) gl.uniform1f(p.u.scene, scene); }
  function sprinkle(p, n, { mode = gl.POINTS, time = 0, drift = 0, alpha = 1, base = 1, round = 0, first = 0 } = {}, v) {
    gl.useProgram(dots.p); gl.bindVertexArray(p); gl.uniformMatrix4fv(dots.u.vp, false, vp); gl.uniform3f(dots.u.eye, v.x, v.y, v.z); gl.uniform1f(dots.u.px, canvas.height / 2 / Math.tan(v.fov / 2)); gl.uniform1f(dots.u.time, time); gl.uniform1f(dots.u.drift, drift); gl.uniform1f(dots.u.alpha, alpha); gl.uniform1f(dots.u.base, base * scale); gl.uniform1f(dots.u.round_, round); gl.drawArrays(mode, first, n);
  }
  const fill = (list) => { const n = min(9000, list.length / 8); loose.set(list.length > loose.length ? list.slice(0, loose.length) : list); gl.bindBuffer(gl.ARRAY_BUFFER, looseB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, loose, 0, n * 8); return n; };

  /* s: view, t, lamps (13 levels), people [{ p, q, hold }], tram, letters, sign, water, cloud 0–1, net { wires, alpha }, city 0–1 */
  function draw(s) {
    if (gl.isContextLost()) return; const v = s.view, t = s.t, bg = s.cloud; gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    if (s.city != null) {
      const u = s.city, e = S.smooth(min(1, u)), c = { x: S.mix(-150, 70, e), y: S.mix(-330, 330, e), z: S.mix(250, 96, e), yaw: S.mix(.16, -.1, e), pitch: S.mix(-.2, -.06, e), fov: .72 };
      camera(c, 3000, 2); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); sprinkle(townV, floor(townN), { time: t, base: 1, alpha: min(1, u * 7) * min(1, (1.02 - u) * 9) }, c);
      /* The one light that wakes. */ const n = fill([20, 520, 3, 26, .82, .9, .2, max(0, min(1, (u - .5) * 4))]); sprinkle(looseV, n, { round: 1 }, c); return;
    }
    const b = camera(v); S.LAMPS.forEach(([x, y], i) => lampData.set([x, y, 4.4, s.lamps[i]], i * 4)); writeSign(s.sign);
    parts = 0; for (const { p, q, hold } of s.people) walker(p, q, t, hold); gl.bindBuffer(gl.ARRAY_BUFFER, partB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, part, 0, parts * 16);
    const meshes = (ghost, scene) => {
      common(mesh, v, s, ghost, scene); gl.uniform1f(mesh.u.time, t); gl.uniform1f(mesh.u.sway, s.calm ? 0 : 1); gl.uniform1f(mesh.u.clock, 72900 + t); gl.uniform1f(mesh.u.letters, s.letters - 1); gl.bindTexture(gl.TEXTURE_2D, tex); gl.bindVertexArray(meshV); gl.drawArrays(gl.TRIANGLES, 0, still);
      if (s.tram != null) { const m = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, s.tram, -28.5, 0, 1]); gl.uniformMatrix4fv(mesh.u.vp, false, mul(vp, m)); gl.drawArrays(gl.TRIANGLES, still, all - still); }
    };
    if (bg < 1) {
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); const k = 1 - bg; meshes(0, k);
      common(body, v, s, 0, k); gl.bindVertexArray(bodyV); gl.drawArraysInstanced(gl.TRIANGLES, 0, unit.length / 4, parts);
      gl.depthFunc(gl.LEQUAL); gl.useProgram(sky.p); gl.uniform3f(sky.u.f, ...b.f); gl.uniform3f(sky.u.r, ...b.r.map((x) => x / b.k)); gl.uniform3f(sky.u.u, ...b.u.map((x) => x / b.t)); gl.uniform1f(sky.u.scene, k); gl.drawArrays(gl.TRIANGLES, 0, 3);
      /* Shade under everybody, then lights in the air. */
      gl.enable(gl.BLEND); gl.depthMask(false);
      gl.blendFunc(gl.ONE, gl.ONE); const L = []; S.LAMPS.forEach(([x, y], i) => { const a = s.lamps[i]; L.push(x, y, 4.42, 2.6, 1, .66, .32, .5 * a * k, x, y, 4.42, .9, 1, .9, .7, .7 * a * k); });
      for (const [a, c] of [[0, 2], [1, 3], [6, 4], [7, 4], [0, 1]]) { const p = S.LAMPS[a], q = S.LAMPS[c]; for (let i = 1; i < 16; i++) { const u = i / 16; L.push(S.mix(p[0], q[0], u), S.mix(p[1], q[1], u), 4.4 - sin(u * PI) * .9, .3, 1, .72, .36, .75 * k); } }
      if (s.water > .01) for (let i = 0; i < 900; i++) { const h = (i * i * .61803) % 1, a = i * i * 2.39996 + i, up = i < 260, u = (t * (up ? .9 : .8) + h) % 1, w = s.water; if (up) { const z = 2.2 + (u * 3.1 - u * u * 3.1) * 1.5 * w; L.push(cos(a) * .32 * u * w, 2 + sin(a) * .32 * u * w, z, .1, .72, .86, .95, .3 * k); } else { const r = 1.5 + .75 * u * w; L.push(cos(a) * r, 2 + sin(a) * r, 2.16 + .12 * u - 1.85 * u * u, .075, .7, .82, .9, .3 * w * k); } }
      gl.enable(gl.DEPTH_TEST); const n = fill(L); sprinkle(looseV, n, { round: 1, time: 0 }, v); gl.depthMask(true);
    }
    if (bg > 0) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); meshes(bg * (s.net ? .4 : 1), 1); gl.disable(gl.CULL_FACE);
      const q = s.net ? .3 : 1; sprinkle(cloudV, cloudN, { time: s.calm ? 0 : t, drift: s.calm ? 0 : .16 * (s.fly || 0), alpha: bg * q }, v); sprinkle(edgeV, EDGE.length / 8, { mode: gl.LINES, alpha: bg * (s.net ? .26 : .62), base: 1 }, v); sprinkle(smearV, smear.length / 8, { mode: gl.TRIANGLES, alpha: bg * (s.net ? .12 : .7 + 1.5 * (s.fly || 0)) }, v);
      common(body, v, s, bg * (s.net ? .1 : 1), 1); gl.bindVertexArray(bodyV); gl.enable(gl.CULL_FACE); gl.drawArraysInstanced(gl.TRIANGLES, 0, unit.length / 4, parts); gl.disable(gl.CULL_FACE);
      if (s.net) { const L = []; let r = 5; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; for (const w of s.net.wires) for (let i = 0; i < 420; i++) { const u = R(), j = R() < .82 ? .035 : .11, run = w.on && !s.calm ? .55 + .45 * sin(u * 30 - t * 7) : .8, c = w.on ? [.12, .53, .87] : [.45, .47, .48]; L.push(S.mix(w.a[0], w.b[0], u) + (R() - .5) * j, S.mix(w.a[1], w.b[1], u), S.mix(w.a[2], w.b[2], u) + (R() - .5) * j, .02 + .03 * R(), ...c, (.35 + .65 * R()) * run * bg); } sprinkle(looseV, fill(L), { time: 0 }, v); }
    }
  }
  /* If the machine is slow, fewer pixels. */
  function pace(ms) { slow = slow * .93 + ms * .07; if (slow > 34 && scale * viewScale > .55) { viewScale *= .82; slow = 20; resize(W, HH); } }
  return { draw, resize, pace, gl };
}
if (typeof module !== "undefined") module.exports = VIEW;
