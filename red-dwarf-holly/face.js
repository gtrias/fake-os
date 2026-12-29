"use strict";
/* The face: an invented head, described as distances to simple shapes and drawn by the graphics card.
   It is nobody: curls with one white lock, round glasses, a long nose. No photograph or actor was used.

   Two passes, both at the size of old video:
     1. HEAD   the model, lit by one lamp from the left, on pure black
     2. LOOK   what the video desk does to it: flat tones, smear of the red, grey edge, blue field, blue ring */
(function (root) {
  /* Everything that can move. 0 is at rest, except where a note says so. */
  const REST = { yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, near: 1, gazeX: 0, gazeY: 0, lidL: 0, lidR: 0, browL: 0, browR: 0, knit: 0, open: 0, wide: 0, round: 0, smile: 0, tongue: 0 };
  const LOOKS = ["flat", "plain", "edge", "blue", "ring", "moon"];

  const VERTEX = "attribute vec2 at; varying vec2 uv; void main() { uv = at * .5 + .5; gl_Position = vec4(at, 0., 1.); }";
  const HEAD = `
precision highp float;
varying vec2 uv;
uniform vec2 size;
uniform vec4 turn;   /* yaw, pitch, roll, near */
uniform vec4 eyes;   /* gaze x, gaze y, lid left, lid right */
uniform vec4 brows;  /* left, right, knit, tongue */
uniform vec4 lips;   /* open, wide, round, smile */
uniform vec2 shift;
#define SKIN 1.
#define HAIR 2.
#define EYE 3.
#define RIM 4.
#define LIP 5.
#define TOOTH 6.
#define DARK 7.
#define BROW 8.

float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float ball(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
float stick(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 d = b - a, q = p - a; float h = clamp(dot(q, d) / dot(d, d), 0., 1.); return length(q - d * h) - mix(ra, rb, h); }
vec3 hash3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
/* curls: the distance to the nearest of a cloud of points */
float curls(vec3 p) {
  vec3 i = floor(p - .5), f = p - i; float d = 9.;
  for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) for (int z = 0; z < 2; z++) { vec3 g = vec3(float(x), float(y), float(z)); vec3 o = g + .5 + (hash3(i + g) - .5) * .7 - f; d = min(d, dot(o, o)); }
  d = sqrt(d); return d + .05 * sin(d * 26. + p.y * 3.);
}
const vec3 EYEAT = vec3(.215, .075, .375);
const float EYER = .118;
vec2 near2(vec2 a, vec2 b) { return a.x < b.x ? a : b; }

vec2 map(vec3 p) {
  float side = p.x < 0. ? -1. : 1.; vec3 q = vec3(abs(p.x), p.y, p.z);
  float jaw = lips.x * .12;
  /* bone and skin */
  float d = ball(p - vec3(0., .2, -.06), vec3(.5, .62, .58));
  d = smin(d, ball(p - vec3(0., -.30 - jaw * .5, .06), vec3(.385, .43 + jaw * .5, .43)), .22);
  d = smin(d, ball(p - vec3(0., -.655 - jaw, .29), vec3(.17, .095, .12)), .2);
  d = smin(d, ball(q - vec3(.3, -.10 + lips.w * .025, .3), vec3(.15, .12, .14)), .16);
  d = smin(d, stick(q, vec3(.07, .215, .475), vec3(.33, .2, .36), .055, .05), .1);
  /* nose: long, with a bump */
  float n = stick(p, vec3(0., .17, .47), vec3(0., -.05, .635), .045, .062);
  n = smin(n, stick(p, vec3(0., -.05, .635), vec3(0., -.165, .69), .058, .088), .05);
  n = smin(n, ball(q - vec3(.085, -.19, .575), vec3(.06, .052, .075)), .05);
  n = smax(n, -ball(q - vec3(.045, -.245, .63), vec3(.026, .03, .04)), .02);
  d = smin(d, n, .075);
  /* sockets and the fold from nose to mouth */
  d = smax(d, -ball(q - vec3(.215, .07, .56), vec3(.15, .115, .13)), .11);
  float fold = stick(q, vec3(.12, -.2, .555), vec3(.255 + lips.w * .03, -.43, .4), .012, .014);
  d = smax(d, -fold, .05);
  d = smin(d, ball(q - vec3(.5, .0, -.06), vec3(.06, .15, .09)), .04);
  /* mouth: a ring of lip round an opening that changes its shape */
  vec3 m = p - vec3(0., -.42 - jaw * .45, .515); m.z += 1.15 * m.x * m.x; m.y -= lips.w * 1.5 * m.x * m.x - lips.w * .012;
  float w = max(.05, .155 + lips.y * .05 - lips.z * .085), h = .004 + lips.x * (.088 + lips.z * .02);
  float body = ball(vec3(m.xy, m.z + .02), vec3(w + .055, h + .075, .085)); d = smin(d, body, .06);
  d = smax(d, -ball(vec3(m.xy, m.z), vec3(w, h, .22)), .012);
  vec2 res = vec2(d, SKIN);
  float taper = smoothstep(w + .035, .02, abs(m.x)), upper = m.y > 0. ? .85 : 1.12;
  float lip = max(length(vec2(abs(m.y) - h - .022 * taper * upper, (m.z - .036 - lips.z * .03) * .8)) - mix(-.022, .029, taper) * upper, abs(m.x) - w - .025);
  res.x = smin(res.x, lip, .02); if (lip < d + .012) res.y = LIP;
  if (h > .012) {
    float teeth = max(ball(vec3(m.x, m.y - h, m.z + .04), vec3(w * 1.05, .034 + .02 * lips.x, .085)), m.y - h - .01);
    res = near2(res, vec2(teeth, TOOTH));
    float tongue = ball(m - vec3(0., -h - .005 + brows.w * .03, -.05 + brows.w * .11), vec3(w * .62, .035 + brows.w * .01, .12)); res = near2(res, vec2(tongue, LIP + .5));
  }
  /* eyes: ball, upper lid, lower lid */
  vec3 c = q - EYEAT; float lid = side < 0. ? eyes.z : eyes.w;
  res = near2(res, vec2(length(c) - EYER, EYE));
  float up = mix(.62, -.42, clamp(lid, -.25, 1.)) + eyes.y * .22 * (1. - clamp(lid, 0., 1.)), low = -.52 + .1 * clamp(lid, 0., 1.);
  float shell = length(c) - EYER - .016;
  float upper2 = max(shell, -dot(c, vec3(0., cos(up), -sin(up)))), lower2 = max(shell, dot(c, vec3(0., cos(low), -sin(low))));
  float lids = smin(upper2, lower2, .012); if (lids < res.x) res = vec2(lids, SKIN + .3); 
  res.x = smin(res.x, lids, .03);
  /* brows: heavy, each with its own height */
  float lift = side < 0. ? brows.x : brows.y; float in2 = brows.z;
  vec3 b0 = vec3(.075 - in2 * .02, .27 + lift * .075 - in2 * .06, .5), b1 = vec3(.23, .315 + lift * .1, .455), b2 = vec3(.37, .255 + lift * .06 + in2 * .02, .33);
  float br = min(stick(q, b0, b1, .034, .036), stick(q, b1, b2, .036, .014)) - .006 * sin(q.x * 150. + q.y * 190. + 3. * sin(q.x * 23.)) - .004 * sin(q.x * 61. - q.y * 90.);
  res = near2(res, vec2(br, BROW));
  /* glasses */
  vec3 g = q - vec3(.225, .06, .6); g.z += g.x * .25; float a = length(g.xy) - .178;
  float rim = length(vec2(a, g.z)) - .0235; rim = min(rim, stick(q, vec3(.0, .1, .625), vec3(.055, .09, .62), .017, .019));
  rim = min(rim, stick(q, vec3(.4, .08, .55), vec3(.5, .08, -.1), .018, .018)); res = near2(res, vec2(rim, RIM));
  /* hair: a cloud, held off the forehead */
  float hair = ball(p - vec3(.02, .5, -.16), vec3(.6, .46, .56));
  hair = smin(hair, ball(q - vec3(.5, .16, -.17), vec3(.17, .42, .36)), .15);
  hair = smin(hair, ball(p - vec3(-.12, .82, .12), vec3(.36, .17, .3)), .12);
  if (hair < .16) { vec3 z = p + .045 * sin(p.yzx * 11. + vec3(0., 2., 4.)); float s = curls(z * 5.1) * .12 + .012 * sin(z.x * 62. + 5. * sin(z.y * 21.)) * sin(z.y * 47. + 4. * sin(z.x * 17.)); hair += s - .08; hair = smax(hair, -ball(p - vec3(.02, .1, .5), vec3(.41, .47, .44)), .04); } else hair -= .06;
  return near2(res, vec2(hair * .8, HAIR));
}
vec3 normal(vec3 p) { vec2 e = vec2(.0022, -.0022); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
float shadow(vec3 p, vec3 l) { float r = 1., t = .035; for (int i = 0; i < 18; i++) { float h = map(p + l * t).x; r = min(r, 9. * h / t); t += clamp(h, .02, .12); if (r < .01 || t > 1.3) break; } return smoothstep(0., 1., r); }
mat3 spin(float y, float x, float z) { float a = cos(y), b = sin(y), c = cos(x), d = sin(x), e = cos(z), f = sin(z); return mat3(a, 0., -b, 0., 1., 0., b, 0., a) * mat3(1., 0., 0., 0., c, d, 0., -d, c) * mat3(e, f, 0., -f, e, 0., 0., 0., 1.); }

void main() {
  vec2 s = (uv - .5) * vec2(size.x / size.y, 1.) * 2.16 / turn.w - shift;
  mat3 m = spin(turn.x, turn.y, turn.z);
  vec3 eye = vec3(0., .035, 5.2), ray = normalize(vec3(s, 0.) - vec3(0., 0., 5.2));
  /* p * m turns the world the other way, which is the same as turning the head */
  vec3 o = eye * m, r = ray * m, lamp = normalize(vec3(-.62, .62, .78)) * m, back = normalize(vec3(.95, .25, -.35)) * m;
  float t = 4.; vec2 hit = vec2(1.); bool on = false;
  if (dot(s, s) < 1.5) for (int i = 0; i < 72; i++) { hit = map(o + r * t); if (hit.x < .0012) { on = true; break; } t += hit.x * .86; if (t > 6.4) break; }
  if (!on) { gl_FragColor = vec4(0.); return; }
  vec3 p = o + r * t, n = normal(p), q = vec3(abs(p.x), p.yz); float k = hit.y;
  vec3 tint = vec3(.70, .40, .255); float shine = .16, tight = 18., soft = 1.;
  if (k < 1.9) {
    float blush = smoothstep(.2, .0, length(q - vec3(.29, -.12, .4))) * .5 + smoothstep(.16, .0, length(p - vec3(0., -.17, .7))) * .6;
    tint = mix(tint, vec3(.74, .27, .18), blush * .6);
    float lines = smoothstep(.55, 1., sin(p.y * 78. + 3. * cos(p.x * 5.))) * smoothstep(.3, .37, p.y) * smoothstep(.62, .5, p.y) * smoothstep(.34, .1, q.x); tint *= 1. - lines * (.10 + .3 * clamp(max(brows.x, brows.y), 0., 1.));
    tint *= 1. - .35 * brows.z * smoothstep(.02, .0, abs(q.x - .028)) * smoothstep(.09, .0, abs(p.y - .24));
    if (k > 1.2) tint *= vec3(.80, .66, .66);
    { vec3 v = p - vec3(0., -.42 - lips.x * .054, .515); v.z += 1.15 * v.x * v.x; v.y -= lips.w * 1.5 * v.x * v.x - lips.w * .012; vec2 hole = vec2(max(.05, .155 + lips.y * .05 - lips.z * .085), .004 + lips.x * (.088 + lips.z * .02)); tint = mix(tint, vec3(.09, .018, .015), smoothstep(.0, -.035, v.z) * step(length(v.xy / (hole + .012)), 1.)); }
  } else if (k < 2.5) {
    float lock = smoothstep(.13, .05, abs(p.x + .2 + .06 * sin(p.y * 9.))) * smoothstep(.3, .45, p.y);
    tint = mix(vec3(.085, .042, .036), vec3(.72, .70, .66), lock); shine = .5; tight = 9.; soft = .55;
  } else if (k < 3.5) {
    vec3 c = normalize(q - EYEAT); float side = p.x < 0. ? -1. : 1.;
    vec3 look = normalize(vec3(eyes.x * .55 * side - .02, eyes.y * .45, 1.)); float a = acos(clamp(dot(c, look), -1., 1.));
    tint = mix(vec3(.80, .78, .74), vec3(.74, .5, .46), smoothstep(.75, 1.2, a)); 
    tint = mix(vec3(.26, .33, .13) * (.8 + .7 * smoothstep(.2, .42, a)), tint, smoothstep(.43, .47, a)); tint = mix(vec3(.05, .06, .03), tint, smoothstep(.0, .05, abs(a - .45))); tint = mix(vec3(.012), tint, smoothstep(.17, .21, a));
    shine = 1.1; tight = 90.;
  } else if (k < 4.5) { tint = vec3(.12, .035, .022); shine = .9; tight = 40.; }
  else if (k < 5.2) { tint = vec3(.56, .20, .16); shine = .3; tight = 26.; }
  else if (k < 5.8) { tint = vec3(.60, .22, .20); shine = .35; }
  else if (k < 6.5) { tint = vec3(.80, .76, .64) * (.72 + .28 * smoothstep(.0, .12, abs(fract(p.x * 17.) - .5) * 2.)); shine = .5; tight = 40.; }
  else { tint = vec3(.05, .025, .022); shine = .12; tight = 8.; }
  float ao = clamp(.35 + 5. * map(p + n * .13).x, .25, 1.), sun = dot(n, lamp), lit = max(sun, 0.) * shadow(p + n * .012, lamp);
  /* light goes a little way into skin and comes out red */
  vec3 key = k < 2. || (k > 4.9 && k < 5.9) ? vec3(pow(clamp(sun * .85 + .15, 0., 1.), .9), 0., 0.) * vec3(.16, 0., 0.) : vec3(0.);
  vec3 col = tint * (vec3(1.0, .95, .86) * lit * 2.35 * soft + key + vec3(.21, .22, .29) * ao * (.35 + .35 * max(n.z, 0.)));
  col += tint * vec3(.75, .8, 1.) * pow(max(dot(n, back), 0.), 1.5) * .55 * ao;
  vec3 half2 = normalize(lamp - r); col += vec3(1., .96, .88) * shine * pow(max(dot(n, half2), 0.), tight) * (.2 + .8 * lit);
  /* one stripe of the lamp on each glass */
  { vec3 g = q - vec3(.225, .06, .6); float in3 = smoothstep(.165, .15, length(g.xy)); if (k != RIM && k < 8. && p.z > .1) col += vec3(.75, .85, 1.) * in3 * .16 * smoothstep(.022, .0, abs(p.x * .8 + p.y * .6 + (p.x < 0. ? .12 : -.215))); }
  col = 1. - exp(-col * 1.35); gl_FragColor = vec4(pow(col, vec3(.4545)), 1.);
}`;

  const LOOK = `
precision highp float;
varying vec2 uv;
uniform sampler2D shot;
uniform vec2 size;
uniform float look, level, clock;   /* level: how much of the picture has come in */
float luma(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
vec4 at(vec2 p) { return p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1. ? vec4(0.) : texture2D(shot, p); }
float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec4 blur(vec2 p, vec2 d) { return (at(p) * 2. + at(p + d) + at(p - d) + at(p + d.yx * vec2(1., -1.)) + at(p - d.yx * vec2(1., -1.))) / 6.; }
/* few flat tones: the light goes in steps, the colour is kept in areas */
vec3 steps(vec3 c, float n) { float l = luma(c), s = floor(l * n + .5) / n; vec3 hue = c / max(l, .02); hue = floor(hue * 6. + .5) / 6.; return clamp(hue * s, 0., 1.); }
vec3 film(vec2 p, vec2 px) { vec4 b = blur(p, px * .8); vec3 v = mix(at(p).rgb, b.rgb, .75); float l = luma(v); v = pow(v, vec3(1.22)) * vec3(1.08, .92, .62); return mix(v, vec3(1., .97, .86), smoothstep(.72, 1., l) * .55); }
void main() {
  vec2 px = 1. / size, p = uv; vec4 c = at(p); vec3 col;
  if (look < .5 || (look > 2.5 && look < 3.5)) {            /* flat tones; on blue */
    vec4 b = blur(p, vec2(px.x * 1.2, 0.)); vec3 hot = clamp((b.rgb - .10) * 1.28, 0., 1.);
    if (look < .5) { col = steps(mix(vec3(luma(hot)), hot, .94), 7.); float smear = max(at(p - vec2(px.x * 5., 0.)).r, at(p - vec2(px.x * 9., 0.)).r * .7); col.r = max(col.r, smear * .26 * (1. - c.a)); }
    else { vec3 q = steps(mix(vec3(luma(hot)), hot, .5), 4.); col = mix(vec3(.098, .118, .365), q * vec3(.80, .74, .95) + vec3(.05, .05, .13), smoothstep(.4, .6, b.a)); }
  } else if (look < 1.5) col = film(p, px);                   /* plain: warm studio lamp, soft video */
  else if (look < 2.5) {                                      /* soft grey edge, 6.5 % of the width */
    col = film(p, px) * .86; vec2 e = min(uv, 1. - uv) * size / size.x; float d = min(e.x, e.y); col = max(col, vec3(.49) * smoothstep(.066, 0., d));
  } else if (look < 4.5) col = pow(blur(p, vec2(px.x, 0.)).rgb, vec3(1.25)) * vec3(1.02, .84, .70);   /* inside the ring: warm, darker */
  else { float l = luma(blur(p, px).rgb); l = pow(l, 1.25) * 1.12; col = mix(vec3(0.), mix(vec3(.02, .13, .55), mix(vec3(.24, .56, .96), vec3(.70, .95, 1.), smoothstep(.62, 1., l)), smoothstep(.0, .62, l)), c.a) * smoothstep(0., .12, l); }
  col += (noise(floor(uv * size) + clock) - .5) * .022 * step(.02, luma(col));
  gl_FragColor = vec4(col * level, 1.);
}`;

  /* One hidden canvas does all the drawing; the views copy from it. Returns null if the browser has no WebGL. */
  function create(doc = document) {
    const canvas = doc.createElement("canvas"), gl = canvas.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const build = (fragment) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); }
      gl.bindAttribLocation(p, 0, "at"); gl.linkProgram(p); const at = {}; return { p, u: (n) => at[n] ??= gl.getUniformLocation(p, n) };
    };
    const head = build(HEAD), look = build(LOOK);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const shot = gl.createTexture(), frame = gl.createFramebuffer(); let w = 0, h = 0;
    gl.bindTexture(gl.TEXTURE_2D, shot); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    function size(W, H) {
      if (W === w && H === h) return; w = canvas.width = W; h = canvas.height = H; gl.viewport(0, 0, w, h);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shot, 0);
    }
    /** Draws the head in a pose with a look, `W` × `H` px, and returns the canvas with it. */
    function draw(pose, name, W, H, level = 1, clock = 0) {
      const f = { ...REST, ...pose }; size(W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.useProgram(head.p); const u = head.u;
      gl.uniform2f(u("size"), w, h); gl.uniform4f(u("turn"), f.yaw, f.pitch, f.roll, f.near); gl.uniform4f(u("eyes"), f.gazeX, f.gazeY, f.lidL, f.lidR); gl.uniform4f(u("brows"), f.browL, f.browR, f.knit, f.tongue); gl.uniform4f(u("lips"), f.open, f.wide, f.round, f.smile); gl.uniform2f(u("shift"), f.x, f.y); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(look.p); const v = look.u;
      gl.uniform2f(v("size"), w, h); gl.uniform1f(v("look"), LOOKS.indexOf(name)); gl.uniform1f(v("level"), level); gl.uniform1f(v("clock"), clock % 7); gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas;
    }
    return { draw, canvas };
  }
  /* ---- without WebGL: a sheet of ready poses, made from the same model by capture.js --cells ---- */
  const CELL = [292, 260], ACROSS = 5;
  const CELLS = [{}, { open: .35, wide: .4 }, { open: .85 }, { open: .3, round: .9 }, { wide: .8, open: .12 }, { lidL: 1, lidR: 1 }, { lidR: 1, smile: .5 }, { lidL: .3, lidR: .3, knit: .9, browL: -.15, browR: -.15, smile: -.5 }, { browL: 1, browR: 1, lidL: .25, lidR: .25, smile: .5 }, { open: .75, tongue: 1 }, { yaw: -.3, gazeX: -.8 }, { yaw: .3, gazeX: .8 }, { pitch: -.15, gazeY: .8 }, { near: 1.23, y: -1.26, moon: 1 }, { near: 1.23, y: -.8, moon: 1 }];
  const FAR = { open: 1.6, wide: .5, round: 1, lidL: 1.2, lidR: 1.2, smile: .5, knit: .7, browL: .4, browR: .4, tongue: 2, yaw: 2.4, pitch: 2, gazeX: .4, gazeY: .5 };
  /** The ready pose that is nearest to a pose. */
  function nearest(pose, moon) { if (moon) return pose.y > -1.03 ? 14 : 13; let best = 0, low = 1e9; CELLS.forEach((c, i) => { if (c.moon) return; let d = 0; for (const k in FAR) d += FAR[k] * ((c[k] ?? 0) - (pose[k] ?? 0)) ** 2; if (d < low) { low = d; best = i; } }); return best; }
  function sprites(src, ready, doc = document) {
    const canvas = doc.createElement("canvas"), g = canvas.getContext("2d"), sheet = doc.createElement("img"); sheet.onload = ready; sheet.src = src;
    const draw = (pose, name, W, H, level = 1) => { if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); if (sheet.naturalWidth) { const i = nearest(pose, name === "moon"); g.globalAlpha = level; g.drawImage(sheet, (i % ACROSS) * CELL[0], Math.floor(i / ACROSS) * CELL[1], CELL[0], CELL[1], 0, 0, W, H); } return canvas; };
    return { draw, canvas };
  }
  root.FACE = { create, sprites, nearest, REST, LOOKS, CELLS, CELL, ACROSS };
})(typeof window === "undefined" ? globalThis : window);
