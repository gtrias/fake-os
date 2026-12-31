"use strict";
/* The room of the wall. Metres; the eye of BUF 005 is at (0, 1.42, 0) and looks along -z.
   Lens, arc and pitch of the wall come from a fit on BUF 005: 48 columns on an arc of 131.6 degrees, 8 rows.
   Everything else is placed with px(x, y, depth): a point of that frame (1000 x 426) at a depth that its foot on the floor gives. */
(function () {
  const CORE = typeof module !== "undefined" ? require("./core.js") : window.UNDERTONE_CORE, { ROWS, COLS, N, hash, rc } = CORE;
  const LENS = 1117, EYE = 1.42, MID = 214, R = 7.52, CX = -1.09, CZ = -13.17, FROM = -1.0006, STEP = 1 / 20.898, TOP = 2.66, PITCH = .206, W = .288, H = .136, THICK = .034;
  const SMALL = typeof window !== "undefined" && window.UNDERTONE_PX, TILE = SMALL ? [40, 20] : [160, 80], GRID = [16, 24], CLOSE = SMALL ? [96, 48] : [384, 192], SLOTS = 16;   // SMALL: see resize in app.js
  const FOV = 2 * Math.atan(500 / LENS) * 180 / Math.PI, angle = (c) => FROM + (c + .5) * STEP, height = (r) => TOP - (r + .5) * PITCH;
  const arc = (a, rad, y = 0) => [CX + rad * Math.sin(a), y, CZ - rad * Math.cos(a)], spot = (r, c) => arc(angle(c), R, height(r));
  const px = (x, y, d) => [(x - 500) / LENS * d, EYE + (MID - y) / LENS * d, -d];
  const HEAD = `#version 300 es
precision highp float;`;
  const ROOM = `uniform sampler2D uMean; uniform vec3 uEye; uniform vec4 uSpark; uniform float uLamps, uSeed;
const vec2 C = vec2(${CX}, ${CZ}); const float R = ${R}, A0 = ${FROM}, AW = ${COLS * STEP}, Y0 = ${TOP - ROWS * PITCH}, YH = ${ROWS * PITCH};
float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
vec3 wall(float a, float y, float soft){ vec2 u = vec2((a - A0) / AW, (y - Y0) / YH); vec2 k = smoothstep(vec2(-soft * .1, -soft), vec2(soft * .1, soft), u) * smoothstep(vec2(1. + soft * .1, 1. + soft), vec2(1. - soft * .1, 1. - soft), u); return textureLod(uMean, vec2(u.x, 1. - u.y), 0.).rgb * k.x * k.y; }
/* What a dull mirror sees of the wall: the ray meets the cylinder, and the height is smeared. */
vec3 mirror(vec3 p, vec3 d, float rough){ vec2 o = p.xz - C, k = normalize(d.xz + 1e-5); float b = dot(o, k), c = dot(o, o) - R * R, q = b * b - c; if (q < 0.) return vec3(0); float t = -b + sqrt(q); vec2 h = o + k * t; float a = atan(h.x, -h.y), l = length(d.xz) + 1e-4; vec3 s = vec3(0); for (int i = 0; i < 7; i++) { float e = (float(i) - 3.) / 3.; s += wall(a, p.y + t * (d.y / l + e * rough), .25); } return s / 7.; }
vec3 lit(vec3 p, vec3 n){ vec3 s = vec3(.13, .14, .11) * (.65 + .35 * n.y) + vec3(.215, .213, .205) * uLamps * smoothstep(2.15, 2.75, p.y) * smoothstep(4.25, 3.6, p.y) * (.55 + .45 * n.z - .35 * min(0., n.y)) * smoothstep(-16., -9., p.z); for (int i = 0; i < 6; i++) { float a = A0 + AW * (float(i) + .5) / 6.; vec3 d = vec3(C.x + R * sin(a), 1.8, C.y - R * cos(a)) - p; float r = length(d); s += textureLod(uMean, vec2((float(i) + .5) / 6., .5), 0.).rgb * max(0., .15 + .85 * dot(n, d / r)) * 1.5 / (.5 + r * r * .22); }
  vec3 up = vec3(clamp(p.x, -6., 6.), 3.1, -20.) - p; s += vec3(.75, .76, .62) * uLamps * max(0., dot(n, normalize(up)) * .6 + .3) / (1. + dot(up, up) * .5);
  for (int i = 0; i < 2; i++) { vec3 d = vec3(i == 0 ? -7. : 5.7, 1.2, i == 0 ? -9.2 : -5.9) - p; float r = dot(d, d); s += vec3(.95, .97, .94) * uSpark[i] * max(0., .3 + .7 * dot(n, normalize(d))) * 5. / (1. + r); } return s; }
vec3 film(vec3 c, vec2 q){ return c + (h1(q + fract(uSeed) * 71.) - .5) * .022; }`;
  const SOLID_VS = `${HEAD}
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in vec4 m0; layout(location = 3) in vec4 m1; layout(location = 4) in vec4 m2; layout(location = 5) in vec4 aM;
uniform mat4 uVP; uniform int uPlain; out vec3 vW, vN; out vec4 vM;
void main(){ if (uPlain == 1) { vW = aP; vN = aN; } else { vec4 p = vec4(aP, 1); vW = vec3(dot(m0, p), dot(m1, p), dot(m2, p)); vec3 h = vec3(length(vec3(m0.x, m1.x, m2.x)), length(vec3(m0.y, m1.y, m2.y)), length(vec3(m0.z, m1.z, m2.z))); vN = vec3(dot(m0.xyz / h, aN), dot(m1.xyz / h, aN), dot(m2.xyz / h, aN)); } vM = aM; gl_Position = uVP * vec4(vW, 1); }`;
  /* aM: colour, and gloss; a negative gloss is a light. */
  const SOLID_FS = `${HEAD}
${ROOM}
in vec3 vW, vN; in vec4 vM; out vec4 o;
void main(){ vec3 n = normalize(vN), v = normalize(vW - uEye), c; if (dot(n, v) > 0.) n = -n; if (vM.a < 0.) c = vM.rgb * mix(.05, 1., uLamps); else { c = vM.rgb * lit(vW, n) * 2.6; if (vM.a > 0.) { vec3 r = reflect(v, n); c += mirror(vW, r, .35) * vM.a * (.25 + .75 * pow(1. - abs(dot(n, v)), 2.)); } c *= .95 + .1 * n2(vW.xy * vec2(.9, 2.3) + vW.z * .6); } o = vec4(film(c, gl_FragCoord.xy), 1); }`;
  /* Dark bricks with a worn varnish: each lies a little differently, so that the wall comes back in long broken strokes. */
  const FLOOR_FS = `${HEAD}
${ROOM}
in vec3 vW, vN; in vec4 vM; out vec4 o;
void main(){ vec2 p = vW.xz; float row = floor(p.y / .26), u = p.x / .52 + mod(row, 2.) * .5; vec2 id = vec2(floor(u), row), f = vec2(fract(u) * .52, fract(p.y / .26) * .26); float far = length(vW - uEye), w = .006 + far * .0009, line = max(smoothstep(w, 0., min(f.x, .52 - f.x)) * .8, smoothstep(w * 1.6, 0., min(f.y, .26 - f.y))) * min(1., .012 / w + .2);
  float k = h1(id + 7.), wear = n2(p * vec2(1.4, 3.)) * .6 + n2(p * vec2(9., 14.)) * .4; vec3 v = normalize(vW - uEye), n = normalize(vec3((h1(id) - .5) * .05 + (n2(p * 6.) - .5) * .04, 1., (h1(id + 3.) - .5) * .05 + (n2(p * 5. + 9.) - .5) * .05)), r = reflect(v, n); float fr = .2 + .8 * pow(1. - max(0., -v.y), 4.), az = atan(v.x, -v.z), el = asin(clamp(-v.y, 0., 1.));
  vec3 c = vec3(.055, .066, .058) * (.6 + .8 * wear) * (1. - .3 * line) + vec3(.09, .105, .09) * line * wear * 1.2 + vM.rgb * 0.;
  c *= .55 + lit(vW, vec3(0, 1, 0)) * 1.6; vec3 m = mirror(vW, r, .30) * fr * (3.8 + 3.6 * wear) * (.85 + .3 * k); c += mix(m, vec3(.30, .345, .315) * dot(m, vec3(1.)), .55) * (1. + .25 * line);
  /* two ceiling lights that the floor gives back (the left one only from far, BUF 022), and the lamps under the desk */
  float jit = (n2(p * vec2(3., 9.)) - .5) * .02 + (k - .5) * .012, a1 = (az + jit - .062) / .04, a2 = (az + jit + .094) / .038, day = exp(-a1 * a1) + exp(-a2 * a2) * smoothstep(1., 7., uEye.z); c += vec3(1.12, 1.12, .96) * day * smoothstep(.105, .185, el + jit) * smoothstep(.42, .24, el) * (.5 + .8 * wear) * uLamps;
  for (int i = 0; i < 2; i++) { vec2 g = i == 0 ? vec2(-7.1, -9.5) : vec2(5.7, -6.2); float q = (az + jit - atan(g.x - uEye.x, uEye.z - g.y)) / .022, y = 1.3 / length(g - uEye.xz); c += vec3(.95, .97, .94) * uSpark[i] * exp(-q * q) * smoothstep(.0, .05, el - y) * smoothstep(.17, .05, el - y) * (.6 + .6 * wear); }
  for (int i = 0; i < 4; i++) { float x = i == 0 ? -4.1 : i == 1 ? -.2 : i == 2 ? 1.8 : 3.6, q = (az - atan(x - uEye.x, uEye.z + 19.)) / .008; c += vec3(.8, .85, .8) * uLamps * exp(-q * q) * smoothstep(.125, .08, el) * (.15 + .5 * wear); }
  o = vec4(film(c, gl_FragCoord.xy), 1); }`;
  const TILE_VS = `${HEAD}
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in vec4 aT; layout(location = 3) in vec4 aS;   /* angle, height, column, row; gain, white, mark, slot */
uniform mat4 uVP; out vec3 vW, vQ, vN; flat out vec3 vL; flat out vec4 vS; flat out vec2 vC;
void main(){ float s = sin(aT.x), c = cos(aT.x); vec3 q = aP * vec3(${W / 2}, ${H / 2}, ${THICK / 2}); mat3 m = mat3(c, 0, s, 0, 1, 0, -s, 0, c); vW = vec3(${CX}, 0, ${CZ}) + m * (q + vec3(0, aT.y, -${R})); vN = m * aN; vQ = q; vL = aN; vS = aS; vC = aT.zw; gl_Position = uVP * vec4(vW, 1); }`;
  /* A thick pane: the picture on its face, light caught in its rims, two pins at the top and two at the bottom (BUF 007). */
  const TILE_FS = `${HEAD}
uniform sampler2D uWall, uNear; uniform vec3 uEye; uniform float uSeed; in vec3 vW, vQ, vN; flat in vec3 vL; flat in vec4 vS; flat in vec2 vC; out vec4 o;
float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
void main(){ vec3 rim = vec3(.80, .89, .93), c; float on = clamp(vS.x, 0., 1.), far = length(vW - uEye);
  if (vL.z > .5) { vec2 u = vQ.xy / vec2(${W}, ${H}) + .5, s = vS.w > .5 ? vec2(4, 4) : vec2(${GRID[0]}, ${GRID[1]}); float id = vS.w > .5 ? vS.w - 1. : vC.y * ${COLS}. + vC.x; vec2 cell = vec2(mod(id, s.x), floor(id / s.x)); u = clamp(u, .012, .988); vec2 t = (cell + u) / s;
    c = (vS.w > .5 ? texture(uNear, t) : texture(uWall, t)).rgb * vS.x; float g = dot(c, vec3(.3, .5, .2)); c = mix(c, vec3(1.02, 1.05, .98) * g, .2) * .92; c = mix(c, vec3(.972, .972, .941) * (.94 + .06 * h1(vQ.xy)), vS.y);
    vec2 d = vec2(${W / 2}, ${H / 2}) - abs(vQ.xy); float e = min(d.x, d.y), w = max(.0022, far * .0003), pin = smoothstep(w, w * .4, abs(abs(vQ.x) - ${W * .39})) * step(d.y, .017);
    c = mix(c, rim * (.22 + .72 * on), max(smoothstep(w * 1.4, w * .3, e) * mix(.85, .5, smoothstep(6., 16., far)), pin * .9)); c = mix(c, vec3(1), vS.z * (smoothstep(w * 5., w * 2.5, e) * .9 + .16)); }
  else { float up = abs(vL.y); vec3 v = normalize(vW - uEye); float face = abs(dot(v, vN)); c = mix(vec3(.40, .55, .64), vec3(.90, .955, .94), up * .8 + .2 * (1. - face)) * (.12 + .88 * on); c = mix(c, vec3(.97), vS.y); c *= .8 + .2 * smoothstep(-${THICK / 2}, ${THICK / 2}, vQ.z); if (vL.z < -.5) c = vec3(.004, .01, .01); }
  o = vec4(c + (h1(gl_FragCoord.xy + fract(uSeed) * 71.) - .5) * .022, 1); }`;
  const FULL_VS = `${HEAD}
void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0, 1); }`;
  const MEAN_FS = `${HEAD}
uniform sampler2D uWall, uState; out vec4 o; void main(){ ivec2 p = ivec2(gl_FragCoord.xy); int id = p.y * ${COLS} + p.x; vec4 s = texelFetch(uState, p, 0) * vec4(2, 1, 1, 1); vec2 t = (vec2(id % ${GRID[0]}, id / ${GRID[0]}) + .5) / vec2(${GRID[0]}, ${GRID[1]}); o = vec4(mix(textureLod(uWall, t, 5.).rgb * s.x, vec3(.97, .97, .94), s.y) * .55, 1); }`;
  const SPARK_VS = `${HEAD}
layout(location = 0) in vec4 aP; uniform mat4 uVP; out float vA; void main(){ vA = aP.w; gl_Position = uVP * vec4(aP.xyz, 1); }`, SPARK_FS = `${HEAD}
in float vA; out vec4 o; void main(){ o = vec4(vec3(.96, .98, .95) * vA, 1); }`;

  /* Fixed furniture: boxes like those of the town (matrix, colour, gloss) and one mesh of tubes and of the desk. */
  function furnish() {
    const boxes = [], mesh = []; let salt = 5; const rnd = (a, b) => a + (b - a) * hash(++salt * 31);
    const box = (x, y, z, w, h, d, col, gloss = 0, yaw = 0, pitch = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw), p = Math.cos(pitch), q = Math.sin(pitch), a = w / 2, b = h / 2, e = d / 2; boxes.push(c * a, s * q * b, s * p * e, x, 0, p * b, -q * e, y, -s * a, c * q * b, c * p * e, z, ...col, gloss); };
    const quad = (a, b, c, d, col, gloss) => { const u = b.map((v, i) => v - a[i]), v = d.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; for (const p of [a, b, c, a, c, d]) mesh.push(...p, n[0] / l, n[1] / l, n[2] / l, ...col, gloss); };
    const pipe = (pts, rad, col, gloss = .4, k = 6) => { const rings = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = b.map((v, j) => v - a[j]), l = Math.hypot(...t) || 1, T = t.map((v) => v / l), up = Math.abs(T[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let A = [T[1] * up[2] - T[2] * up[1], T[2] * up[0] - T[0] * up[2], T[0] * up[1] - T[1] * up[0]]; const m = Math.hypot(...A) || 1; A = A.map((v) => v / m); const B = [T[1] * A[2] - T[2] * A[1], T[2] * A[0] - T[0] * A[2], T[0] * A[1] - T[1] * A[0]]; return Array.from({ length: k }, (_, j) => { const q = j / k * Math.PI * 2, n = A.map((v, h) => v * Math.cos(q) + B[h] * Math.sin(q)); return [p.map((v, h) => v + n[h] * rad), n]; }); }); for (let i = 1; i < rings.length; i++) for (let j = 0; j < k; j++) { const a = rings[i - 1][j], b = rings[i - 1][(j + 1) % k], c = rings[i][(j + 1) % k], d = rings[i][j]; for (const [p, n] of [a, b, c, a, c, d]) mesh.push(...p, ...n, ...col, gloss); } };
    const metal = [.40, .42, .36], brass = [.13, .13, .10], dark = [.06, .07, .065], black = [.012, .014, .013], green = [.36, .40, .29], end = FROM + COLS * STEP;
    /* hangers of the panes, poles every two columns, rails */
    for (let c = 0; c < COLS; c++) for (let r = 0; r <= ROWS; r++) for (const s of [-1, 1]) { const a = angle(c), y = TOP - r * PITCH, x = s * W * .39, p = arc(a, R), X = p[0] + Math.cos(a) * x, Z = p[2] + Math.sin(a) * x; box(X, y, Z, .0024, PITCH - H, .0024, brass, .1, -a); if (r) box(X, y + .02, Z, .007, .03, .007, brass, .35, -a); if (r < ROWS) box(X, y - .02, Z, .007, .03, .007, brass, .35, -a); }
    for (let c = 0; c <= COLS; c += 2) { const a = FROM + c * STEP, p = arc(a, R + .07); box(p[0], 1.72, p[2], .018, 2.1, .03, [.012, .016, .013], 0, -a); }
    for (let i = 0; i < 40; i++) { const a = -1.5 + i * .0846, p = arc(a, R + .34); box(p[0], 1.36, p[2], .7, 2.72, .05, [.004, .022, .016], -1, -a); }   // the dark behind the panes
    for (let c = 0; c < COLS; c++) { const a = angle(c); for (const [y, rad, h, col] of [[TOP + .06, R + .04, .035, [.25, .28, .21]], [TOP + .015, R, .012, metal], [TOP - ROWS * PITCH - .035, R, .05, [.10, .12, .10]]]) { const p = arc(a, rad); box(p[0], y, p[2], R * STEP * 1.03, h, .05, col, .2, -a); } }
    /* desk: one profile swept along the wall */
    const prof = [[7.2, .84], [7.1, .84], [6.98, .76], [5.92, .735], [5.86, .70], [5.86, .64], [6.1, .60]], n = 72, a0 = FROM - .03, a1 = end + .03; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; for (let j = 1; j < prof.length; j++) { const [p, y] = prof[j - 1], [q, z] = prof[j]; quad(arc(a, q, z), arc(b, q, z), arc(b, p, y), arc(a, p, y), j === 3 ? [.125, .125, .105] : [.17, .17, .14], j === 3 ? .5 : .5); } if (i % 6 === 3) for (const q of [6.05, 6.9]) { const p = arc(a, q); box(p[0], .33, p[2], .05, .64, .05, [.03, .035, .03], .2, -a); } }
    for (let i = 0; i < 17; i++) {   /* keyboards, small screens, boxes with cables */
      const a = FROM + .05 + (end - FROM - .1) * i / 16 + rnd(-.012, .012), at = (rad, off = 0) => { const p = arc(a, rad); return [p[0] + Math.cos(a) * off, p[2] + Math.sin(a) * off]; };
      let [x, z] = at(6.22); box(x, .757, z, .45, .02, .16, black, .2, -a); for (let k = 0; k < 4; k++) { [x, z] = at(6.17 + k * .035); box(x, .77, z, .42, .008, .024, [.045, .05, .05], .35, -a); }
      if (i % 2 === 0 || i > 14) { [x, z] = at(6.72, .05); box(x, .87, z, .3, .19, .03, black, .25, -a, .35); box(x, .78, z, .2, .04, .14, dark, .3, -a); }
      const p = at(6.6, .3); box(p[0], .775, p[1], .17, .035, .12, dark, .4, -a + rnd(-.4, .4)); for (let k = 0; k < 3; k++) { const u = at(6.55 + rnd(-.1, .1), rnd(-.2, .3)), w = at(7.0, rnd(-.5, .6)), lift = rnd(.05, .2), bow = rnd(.03, .09); pipe(Array.from({ length: 13 }, (_, m) => { const t = m / 12; return [u[0] + (w[0] - u[0]) * t + Math.sin(t * 4 + k) * bow, .775 + Math.sin(t * Math.PI) * lift, u[1] + (w[1] - u[1]) * t + Math.cos(t * 3 + k) * bow]; }), .006, black, .6, 4); }
    }
    for (const [x, y, s] of [[45, 243, 1], [912, 247, -1]]) { const p = px(x, y, 15.6); box(p[0], .87, p[2], .24, .2, .05, [.75, .82, .8], -1, s * .5, -.3); }   /* the two pale screens at the ends */
    /* four chairs, where their feet stand in the frame */
    for (const [x, y, yaw] of [[158, 306, .5], [350, 298, .3], [545, 299, -.15], [735, 307, -.4]]) {
      const d = EYE * LENS / (y - MID), X = (x - 500) / LENS * d, Z = -d, c = Math.cos(yaw), s = Math.sin(yaw), T = (a, b, e) => [X + a * c + e * s, b, Z - a * s + e * c], loop = [[-.2, .56], [-.25, .8], [-.22, 1.0], [-.1, 1.05], [.1, 1.05], [.22, 1.0], [.25, .8], [.2, .56], [-.2, .56]];
      pipe(loop.map(([a, b]) => T(a, b, .24 + (b - .56) * .18)), .016, [.55, .58, .54], 1.2); const q = T(0, .79, .285); box(q[0], q[1], q[2], .42, .42, .012, [.02, .023, .022], .1, yaw, .18); const e = T(0, .47, 0); box(e[0], e[1], e[2], .48, .06, .46, black, .15, yaw);
      for (const g of [-1, 1]) pipe([[.2, .46, .1], [.31, .52, .08], [.31, .69, .02], [.31, .7, -.16]].map(([a, b, h]) => T(a * g, b, h)), .016, [.2, .22, .2], .9); pipe([T(0, .45, 0), T(0, .12, 0)], .028, metal, 1);
      for (let k = 0; k < 5; k++) { const a = k * 1.2566 + .4; pipe([T(0, .13, 0), T(Math.sin(a) * .3, .08, Math.cos(a) * .3)], .017, [.5, .53, .48], 1.4); const w = T(Math.sin(a) * .31, .03, Math.cos(a) * .31); box(w[0], w[1], w[2], .05, .06, .05, black, .3, yaw + a); }
    }
    for (const [x, y] of [[258, 270], [488, 273], [605, 273], [712, 276]]) { const p = px(x, y, 19); for (const s of [-.055, .055]) box(p[0] + s, p[1], p[2], .07, .17, .03, [.93, .95, .9], -1); box(p[0], p[1] - .2, p[2] - .02, .05, .4, .03, black); }
    for (let i = 0; i < 34; i++) { const l = i % 2, x0 = l ? rnd(-8.6, -5.6) : rnd(3.8, 7.6), z0 = rnd(-16.6, -13.4), a = rnd(0, 6), k = rnd(.8, 2.4); pipe(Array.from({ length: 16 }, (_, m) => { const t = m / 15; return [x0 + Math.cos(a) * t * k + Math.sin(t * 6 + i) * .16, .015 + .02 * (i % 3), z0 + Math.sin(a) * t * k * .5 + Math.cos(t * 5 + i * 2) * .14]; }), .011, i % 3 ? [.42, .44, .38] : dark, .5, 4); }
    /* what hangs over the wall: back wall, lamps, soffit, beam with its pipe, duct, the bright gap at the right */
    const flat = (x0, y0, x1, y1, d, deep, col, gloss) => { const p = px(x0, y0, d), q = px(x1, y1, d); box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -d - deep / 2, Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]), deep, col, gloss); };
    box(-1.6, 3.6, -23.5, 16.4, 1.75, .1, [.27, .20, .115]); for (const [x, y] of [[170, 121], [323, 116], [472, 110], [621, 106]]) { flat(x - 4, y, x + 4, y + 7, 21.5, .05, [.96, .98, .9], -1); flat(x - 4, y + 9, x + 4, y + 16, 21.5, .05, [.66, .7, .6], -1); flat(x - 5, y - 26, x + 5, y - 1, 21.5, .05, dark); }
    flat(-500, 30, 1500, 104, 14, 1.6, [.004, .005, .004]); flat(-40, 15, 742, 41, 11.4, .7, [.44, .48, .34]); flat(55, 41, 738, 60, 11.8, .5, [.15, .17, .12]); pipe([px(80, 98, 12), px(200, 88, 12), px(520, 66, 12), px(722, 65, 12)], .035, [.12, .135, .1], .15); pipe([px(76, -60, 10), px(74, 66, 10), px(20, 73, 10)], .03, green, .2);
    flat(-420, -260, 55, 52, 9, 2, [.30, .33, .24]); flat(780, -300, 945, 84, 9, 2, [.52, .58, .43]); flat(780, 20, 945, 27, 8.96, .05, [.34, .38, .28]); flat(945, 30, 1400, 62, 10, 1.4, [.2, .225, .165]); flat(980, -300, 1500, 26, 9.4, 2, [.22, .245, .18]);
    flat(772, 99, 915, 134, 22.6, .05, [.66, .69, .55], -1); for (const x of [800, 838, 876]) flat(x, 98, x + 5, 134, 22.4, .04, [.10, .11, .08]); flat(768, 112, 915, 116, 22.4, .04, [.14, .15, .1]); { const a = px(905, 116, 13), b = px(1010, 86, 11); pipe([a, b], .035, [.80, .84, .7], -1); }
    box(0, 4.3, -10, 60, .1, 44, [.16, .175, .13]); for (let i = 0; i < 6; i++) box(-13 + i * 5.2, 4.05, -6, .35, .42, 30, [.24, .26, .19]); for (let i = 0; i < 4; i++) box(-6 + i * 4.4, 4.0, -4.5 + i % 2 * 5, 2.4, .05, .1, [.88, .92, .8], -1);
    /* pillars, cabinets with glass doors, doors that lean on the walls; the walls at the sides are lost in the dark */
    for (const x of [-11, 11.4]) for (const z of [-15, -6]) box(x, 2.1, z, .8, 4.3, .8, [.2, .215, .16]); for (const x of [-15.5, 15.8]) box(x, 2, -10, .2, 4.4, 40, [.05, .055, .045]);
    for (const [x, z, yaw] of [[-7.15, -9.9, .25], [-8.2, -9.3, .3], [5.75, -6.6, -.25], [6.8, -6.1, -.3]]) { box(x, 1.05, z, .92, 2.1, .7, black, .1, yaw); const c = Math.cos(yaw), s = Math.sin(yaw); for (let i = 0; i < 9; i++) { const f = .36, u = [x + s * f, z + c * f]; box(u[0], .25 + i * .2, u[1], .8, .15, .02, [.05, .06, .065], .5, yaw); for (let k = 0; k < 3; k++) box(u[0] + c * (-.3 + k * .07), .25 + i * .2, u[1] - s * (-.3 + k * .07) + .012, .018, .018, .02, hash(i * 7 + k + x) < .5 ? [.25, .5, .75] : [.03, .05, .06], -1, yaw); } }
    box(-6.1, .95, -11.6, .9, 1.9, .06, [.1, .105, .09], .3, .4, -.12); box(5.1, .95, -8.6, .8, 1.9, .06, [.1, .105, .09], .3, -.9, -.14);
    return { boxes: new Float32Array(boxes), mesh: new Float32Array(mesh) };
  }

  function create(gl, ECHO) {
    const solid = ECHO.program(gl, SOLID_VS, SOLID_FS), floor = ECHO.program(gl, SOLID_VS, FLOOR_FS), pane = ECHO.program(gl, TILE_VS, TILE_FS), mean = ECHO.program(gl, FULL_VS, MEAN_FS), spark = ECHO.program(gl, SPARK_VS, SPARK_FS), F = furnish(), cube = ECHO.cube(), none = gl.createVertexArray();
    const texture = (w, h, levels, min, fmt = gl.RGBA8) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, levels, fmt, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }, frame = (t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return f; };
    gl.activeTexture(gl.TEXTURE0); const wall = texture(GRID[0] * TILE[0], GRID[1] * TILE[1], 6, gl.LINEAR_MIPMAP_LINEAR), near = texture(4 * CLOSE[0], 4 * CLOSE[1], 4, gl.LINEAR_MIPMAP_LINEAR), means = texture(COLS, ROWS, 1, gl.LINEAR), wallAt = frame(wall), nearAt = frame(near), meanAt = frame(means), stateTex = texture(COLS, ROWS, 1, gl.NEAREST);
    for (const t of [wall, near]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); }
    const attr = (i, n, stride, off, each = 0) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(i, each); }, vao = (f) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; }, shape = () => { ECHO.buffer(gl, cube); attr(0, 3, 24, 0); attr(1, 3, 24, 12); };
    const vBoxes = vao(() => { shape(); ECHO.buffer(gl, F.boxes); for (let i = 0; i < 4; i++) attr(i + 2, 4, 64, i * 16, 1); }), vMesh = vao(() => { ECHO.buffer(gl, F.mesh); attr(0, 3, 40, 0); attr(1, 3, 40, 12); attr(5, 4, 40, 24); }), G = 40, vFloor = vao(() => { ECHO.buffer(gl, new Float32Array([[-G, -G], [G, -G], [G, G], [-G, -G], [G, G], [-G, G]].flatMap(([x, z]) => [x, 0, z - 10, 0, 1, 0]))); attr(0, 3, 24, 0); attr(1, 3, 24, 12); });
    const fixed = new Float32Array(N * 4); for (let s = 0; s < N; s++) { const [r, c] = rc(s); fixed.set([angle(c), height(r), c, r], s * 4); } const state = new Float32Array(N * 4), bytes = new Uint8Array(N * 4); let own; const vPane = vao(() => { shape(); ECHO.buffer(gl, fixed); attr(2, 4, 16, 0, 1); own = ECHO.buffer(gl, state, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); attr(3, 4, 16, 0, 1); });
    let sparkBuf; const MAX = 1400, vSpark = vao(() => { sparkBuf = ECHO.buffer(gl, new Float32Array(MAX * 8), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); attr(0, 4, 16, 0); });
    const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }; let dirty = [true, true];
    /* Where a still, or one of the 16 sharper pictures near the eye, is drawn. */
    const slot = (s) => { dirty[0] = true; return { name: "still", fbo: wallAt, x: s % GRID[0] * TILE[0], y: Math.floor(s / GRID[0]) * TILE[1], w: TILE[0], h: TILE[1], pic: [TILE[0] * 1.5, TILE[1] * 1.5] }; }, close = (k) => { dirty[1] = true; return { name: "close", fbo: nearAt, x: k % 4 * CLOSE[0], y: Math.floor(k / 4) * CLOSE[1], w: CLOSE[0], h: CLOSE[1], pic: [CLOSE[0], CLOSE[1]] }; };
    function draw(view, w, h, { lamps = 1, flash = [0, 0], seed = 0, sparks = [] } = {}) {
      gl.bindVertexArray(none); if (dirty[0]) { bind(0, wall); gl.generateMipmap(gl.TEXTURE_2D); } if (dirty[1]) { bind(0, near); gl.generateMipmap(gl.TEXTURE_2D); } dirty = [false, false];
      for (let i = 0; i < N * 4; i += 4) { bytes[i] = Math.min(255, state[i] * 127); bytes[i + 1] = Math.min(255, state[i + 1] * 255); } bind(1, stateTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, ROWS, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, meanAt); gl.viewport(0, 0, COLS, ROWS); gl.useProgram(mean.p); bind(0, wall); gl.uniform1i(mean.u.uWall, 0); gl.uniform1i(mean.u.uState, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const cam = ECHO.camera(view, w / h, .12, 70); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); bind(1, null); bind(0, means);
      const use = ({ p, u }) => { gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, cam.m); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1f(u.uSeed, seed); gl.uniform1i(u.uMean, 0); gl.uniform4f(u.uSpark, flash[0], flash[1], 0, 0); gl.uniform1f(u.uLamps, lamps); };
      use(solid); gl.uniform1i(solid.u.uPlain, 0); gl.bindVertexArray(vBoxes); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, SMALL ? 100 : F.boxes.length / 16); gl.uniform1i(solid.u.uPlain, 1); gl.bindVertexArray(vMesh); gl.drawArrays(gl.TRIANGLES, 0, SMALL ? 3000 : F.mesh.length / 10); use(floor); gl.uniform1i(floor.u.uPlain, 1); gl.bindVertexArray(vFloor); gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.useProgram(pane.p); gl.uniformMatrix4fv(pane.u.uVP, false, cam.m); gl.uniform3fv(pane.u.uEye, cam.eye); gl.uniform1f(pane.u.uSeed, seed); bind(0, wall); bind(1, near); gl.uniform1i(pane.u.uWall, 0); gl.uniform1i(pane.u.uNear, 1); gl.bindBuffer(gl.ARRAY_BUFFER, own); gl.bufferSubData(gl.ARRAY_BUFFER, 0, state); gl.bindVertexArray(vPane); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N);
      if (sparks.length) { const n = Math.min(MAX, sparks.length), v = new Float32Array(n * 8); for (let i = 0; i < n; i++) { const q = sparks[i]; v.set([q.x, q.y, q.z, q.a, q.x - q.vx * .035, q.y - q.vy * .035, q.z - q.vz * .035, 0], i * 8); } gl.useProgram(spark.p); gl.uniformMatrix4fv(spark.u.uVP, false, cam.m); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindBuffer(gl.ARRAY_BUFFER, sparkBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, v); gl.bindVertexArray(vSpark); gl.drawArrays(gl.LINES, 0, n * 2); gl.disable(gl.BLEND); }
      gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST); return cam;
    }
    return { draw, slot, close, state, SLOTS };
  }
  /* The eye: 0 = the frame BUF 005, 1 = the frame BUF 007, right in front of the panes; back = the frame BUF 022. */
  function eye(zoom, row, col, back = 0) {
    const a = angle(col), p = spot(row, col), k = zoom * zoom * (3 - 2 * zoom), d = 1.66, q = [p[0] - Math.sin(a) * d, p[1], p[2] + Math.cos(a) * d], pos = [0, EYE, 8.1 * back].map((v, i) => v + (q[i] - v) * k), look = [p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]], aim = Math.atan2(look[0], -look[2]), pull = Math.min(1, zoom * 3), flatten = Math.atan2(look[1], Math.hypot(look[0], look[2]));
    return { x: pos[0] - .05 * back * (1 - k), y: pos[1], z: pos[2], yaw: aim * pull, pitch: flatten * pull - .056 * back * (1 - pull), roll: 0, fov: FOV };
  }
  const API = { create, eye, spot, furnish, FOV, W, H, R, TOP, PITCH, STEP, FROM, angle, height }; if (typeof module !== "undefined") module.exports = API; else window.UNDERTONE_ROOM = API;
})();
