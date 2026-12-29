"use strict";
/* WebGL 2: draws the solids with their lights and two shadows, then everything that makes it a tape:
   soft light, colours that slip sideways, grain, bend, and the lines of the machine over it.
   A view is { eye, fov, sets, body, lights, low, high, sky, box }; several views fill parts of one picture. */
const Engine = (() => {
  const { M, V } = Solid, HEAD = "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;\n", MAXL = 8;
  const FULL = HEAD + "out vec2 q; void main() { q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(q * 2. - 1., 0, 1); }";

  const SOLID_V = HEAD + `
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aC; layout(location=4) in vec4 aK; layout(location=5) in vec4 aB;
  uniform mat4 uVP, uM, uBone[15]; uniform float uSkin;
  out vec3 p, n, rest; out vec2 u; out vec3 c; flat out vec4 k; out float part;
  void main() {
    mat4 m = uM; if (uSkin > .5) m = uBone[int(aB.x)] * (aB.z / 255.) + uBone[int(aB.y)] * (1. - aB.z / 255.);
    vec4 w = m * vec4(aP, 1); p = w.xyz; n = mat3(m) * aN; rest = aP; u = aU; c = aC.rgb; k = aK; part = aB.w; gl_Position = uVP * w;
  }`;
  const SOLID_F = HEAD + `
  in vec3 p, n, rest; in vec2 u; in vec3 c; flat in vec4 k; in float part; out vec4 o;
  uniform sampler2DArray uPic; uniform sampler2DShadow uShade0, uShade1; uniform mat4 uSun[2];
  uniform vec3 uEye, uLow, uHigh; uniform vec4 uLp[${MAXL}], uLc[${MAXL}], uLd[${MAXL}], uLs[${MAXL}]; uniform int uN; uniform float uSkin, uOut, uTime, uStill;
  float shade(sampler2DShadow s, mat4 m, vec3 q) {
    vec4 a = m * vec4(q, 1); if (a.w <= 0.) return 1.; vec3 b = a.xyz / a.w * .5 + .5; if (any(lessThan(b.xy, vec2(0))) || any(greaterThan(b.xy, vec2(1)))) return 1.;
    float v = 0.; for (int i = 0; i < 9; i++) v += texture(s, vec3(b.xy + (vec2(i % 3, i / 3) - 1.) * .0011, b.z - .0002)); return v / 9.;
  }
  float hash(vec3 a) { a = fract(a * .3183099 + .1); a *= 17.; return fract(a.x * a.y * a.z * (a.x + a.y + a.z)); }
  float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float line(float v, float w) { float e = fwidth(v) + 1e-5; return 1. - smoothstep(w, w + e, abs(v)); }
  /* seams, straps, pockets and the face, on the skin of the person at rest */
  void dress(inout vec3 a, inout float gloss) {
    vec3 r = rest; float s = abs(r.x);
    if (part < .5) {
      float front = step(0., r.z), arm = dot(vec2(s - .19, r.y - 1.43), vec2(.581, -.814)), isArm = step(.205, s) * step(.9, r.y);
      a *= .82 + .36 * noise(r * 26.);
      if (isArm < .5) {
        float strap = max(line(s - .078 - .05 * smoothstep(1.2, 1.46, r.y), .013) * step(1.12, r.y), line(r.y - 1.115, .019)); a = mix(a, vec3(.20, .035, .02), strap * .85);
        a = mix(a, vec3(.03), line(r.x, .004) * front * step(.96, r.y)); a = mix(a, a * .55, line(s - .016, .0016) * front * step(.96, r.y));
        a = mix(a, vec3(.20, .035, .02), line(r.y - .845 - .5 * (s - .1), .014) * .85);
        vec2 q = abs(vec2(s - .125, r.y - .69)) - vec2(.052, .066); a = mix(a, a * .42, line(max(q.x, q.y), .0025) * front); a = mix(a, a * .5, line(r.y - .735, .0018) * front * step(q.x, 0.));
        a = mix(a, vec3(.74, .72, .62), line(r.y - .345, .017)); vec2 t = abs(vec2(r.x - .085, r.y - 1.345)) - vec2(.034, .011); a = mix(a, vec3(.05), step(max(t.x, t.y), 0.) * front);
      } else { a = mix(a, vec3(.74, .72, .62), line(arm - .44, .016)); a = mix(a, a * .45, line(arm - .3, .002)); float d = length(vec2(arm - .13, r.z)) ; if (r.x > 0. && d < .043) a = d < .037 ? (r.z * .6 + arm - .13 > .008 ? vec3(.55, .30, .05) : vec3(.02, .07, .17)) : vec3(.75, .72, .6); }
    }
    if (part > 3.5 && part < 4.5) {
      a *= .93 + .12 * noise(r * 60.); vec2 e = vec2(s - .0315, r.y - 1.634); float f = step(.045, r.z);
      a = mix(a, vec3(.50, .22, .16), f * .35 * smoothstep(.026, .0, length(e * vec2(.8, 1.2)))); float lid = length(e * vec2(1., 2.05)); a = mix(a, vec3(.62, .60, .56), f * (1. - smoothstep(.0108, .0122, lid)));
      a = mix(a, vec3(.035, .02, .012), f * (1. - smoothstep(.0044, .0052, length(e)))); a = mix(a, vec3(.03, .015, .01), f * line(length(e * vec2(1., 2.05) - vec2(0, -.002)) - .0125, .0012) * step(0., e.y));
      a = mix(a, vec3(.06, .03, .02), f * .85 * line(e.y - .0185 + 3.2 * (s - .03) * (s - .03) + (s - .03) * .08, .0024) * step(abs(s - .032), .018));
      a = mix(a, vec3(.42, .12, .09), f * (1. - smoothstep(.75, 1.1, length(vec2(r.x / .0235, (r.y - 1.5875) / .0085))))); a = mix(a, vec3(.12, .03, .025), f * line(r.y - 1.588 - r.x * r.x * 4., .0007) * step(s, .02));
    }
    if (part > 4.5) { a *= .35 + 1.5 * noise(vec3(r.x * 260., r.y * 22., r.z * 60.)); gloss = .30; }
  }
  void main() {
    int pic = int(k.x + .5); vec4 t = texture(uPic, vec3(u, k.x)); if (pic == 6 && t.a < .5) discard;
    float gloss = k.y / 255., metal = k.z / 255., glow = k.w / 25.; vec3 a = pow(max(c * t.rgb, 0.), vec3(2.2)), N = normalize(n), E = normalize(uEye - p); if (uSkin > .5) { a = pow(max(c, 0.), vec3(2.2)); dress(a, gloss); N += part > 4.5 ? (noise(vec3(rest.x * 330., rest.y * 30., rest.z * 90.)) - .5) * vec3(.9, .2, .5) : part < .5 ? (vec3(noise(rest * 48.), noise(rest * 48. + 9.), noise(rest * 48. + 21.)) - .5) * .34 : vec3(0); N = normalize(N); }
    if (!gl_FrontFacing) N = -N;
    if (pic != 6 && pic != 7 && uSkin < .5) { vec3 px = dFdx(p), py = dFdy(p); float h = t.a, hx = dFdx(h), hy = dFdy(h), far = 1. / (1. + .25 * dot(uEye - p, uEye - p)); vec3 r1 = cross(py, N), r2 = cross(N, px); float d = dot(px, r1); N = normalize(abs(d) * N - (pic == 2 ? .10 : .022) * far * sign(d) * (hx * r1 + hy * r2)); }
    float rough = mix(.75, .16, gloss), pw = 2. / (rough * rough * rough * rough) - 1.; vec3 F0 = mix(vec3(.04), a, metal), sum = mix(uLow, uHigh, N.y * .5 + .5) * a * (1. - metal * .6);
    vec3 R = reflect(-E, N); float fr = pow(1. - clamp(dot(N, E), 0., 1.), 5.); sum += (F0 + (1. - F0) * fr * gloss) * (mix(uLow, uHigh, R.y * .5 + .5) * (.5 + 1.8 * smoothstep(.55, .95, R.y))) * (.35 + gloss);
    for (int i = 0; i < uN; i++) {
      vec3 l = uLp[i].xyz - p; float d2 = dot(l, l), d = sqrt(d2); l /= d; float w = clamp(1. - pow(d / uLp[i].w, 4.), 0., 1.), at = w * w / (d2 + uLs[i].z);
      at *= smoothstep(uLd[i].w, uLs[i].x, dot(-l, uLd[i].xyz)); float nl = dot(N, l); if (uSkin > .5 && part > 3.5 && part < 4.5) nl = nl * .85 + .15; if (nl <= 0. || at <= 0.) continue;
      if (uLs[i].y > .5) at *= uLs[i].y < 1.5 ? shade(uShade0, uSun[0], p + N * (.012 + .012 * d / max(nl, .25) * uLs[i].w) + l * .01) : shade(uShade1, uSun[1], p + N * (.012 + .012 * d / max(nl, .25) * uLs[i].w) + l * .01);
      vec3 H = normalize(l + E); float nh = clamp(dot(N, H), 0., 1.); vec3 F = F0 + (1. - F0) * pow(1. - clamp(dot(H, E), 0., 1.), 5.);
      sum += uLc[i].rgb * at * nl * (a * (1. - metal) + F * pow(nh, pw) * (pw + 2.) * .125);
    }
    if (glow > 0.) sum += a * glow * (pic == 7 && uStill < .5 ? .94 + .06 * sin(uTime * 41. + p.y * 60.) : 1.);
    o = vec4(sum * uOut, 1);
  }`;
  const DARK_F = HEAD + "flat in vec4 k; in vec2 u; uniform sampler2DArray uPic; void main() { if (int(k.x + .5) == 6 && texture(uPic, vec3(u, 6.)).a < .5) discard; }";

  /* outside: a clouded planet, its edge of air, stars and a sun */
  const SKY_F = HEAD + `
  in vec2 q; out vec4 o; uniform mat4 uCam; uniform vec2 uTan; uniform vec3 uBall, uSunAt, uDay; uniform float uR, uOut, uTime;
  float hash(vec3 a) { a = fract(a * .3183099 + .1); a *= 17.; return fract(a.x * a.y * a.z * (a.x + a.y + a.z)); }
  float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 x) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(x); x = x * 2.03 + 7.; a *= .5; } return s; }
  void main() {
    vec3 d = normalize(mat3(uCam) * vec3((q * 2. - 1.) * uTan, -1)), e = uCam[3].xyz, s = normalize(uSunAt), col = vec3(0);
    vec3 g = floor(d * 240.); float st = hash(g + 3.); if (st > .9976) col += vec3(.5, .52, .6) * smoothstep(.55, .0, length(fract(d * 240.) - .5)) * (st - .9976) * 420.;
    vec3 m = e - uBall; float b = dot(m, d), h = b * b - dot(m, m) + uR * uR, near = sqrt(max(dot(m, m) - b * b, 0.));
    if (h > 0. && b < 0.) {
      vec3 n = (m + d * (-b - sqrt(h))) / uR; float l = dot(n, normalize(uDay)), y = n.y * 1.0 + .10 * n.x; vec3 f = vec3(n.x * 1.4, y * 7.5, n.z * 1.4); float w = fbm(f + vec3(uTime * .002, 0, 0) + 1.6 * fbm(f * .8 + 4.)), v = fbm(vec3(n.x * 5., y * 26., n.z * 5.) + w * 3.);
      vec3 base = mix(vec3(.78, .36, .19), vec3(1., .69, .47), smoothstep(.28, .70, w)); base *= .86 + .26 * v; col = base * pow(smoothstep(-.10, .75, l), 1.15) * .92; float rim = 1. - max(dot(n, -d), 0.); col += vec3(1., .74, .5) * pow(rim, 5.) * smoothstep(-.15, .5, l) * .5;
    } else if (b < 0.) col += vec3(1., .72, .5) * exp(-(near - uR) / uR * 90.) * .5 * smoothstep(-.2, .5, dot(normalize(m - d * b), normalize(uDay)));
    float a = max(dot(d, s), 0.); if (!(h > 0. && b < 0.)) { vec3 x = normalize(cross(s, vec3(0, 1, 0))), z = cross(x, s); float t = atan(dot(d, x), dot(d, z)); col += vec3(1., .93, .88) * (smoothstep(.99988, .99995, a) * 30. + pow(a, 5000.) * 2.6 + pow(a, 600.) * .35 * (.7 + .3 * pow(abs(sin(t * 6.)), 8.)) + pow(a, 60.) * .035); }
    o = vec4(col * uOut, 1);
  }`;
  const HOLLOW_F = HEAD + `
  in vec2 q; out vec4 o; uniform sampler2D uDeep; uniform vec2 uNF, uPx; uniform vec4 uBox[3]; uniform float uFoc[3]; uniform int uBoxes;
  float deep(vec2 v) { float z = texture(uDeep, v).r * 2. - 1.; return 2. * uNF.x * uNF.y / (uNF.y + uNF.x - z * (uNF.y - uNF.x)); }
  void main() {
    float z = deep(q); vec4 b = vec4(0, 0, 1, 1); float foc = uFoc[0]; for (int i = 0; i < uBoxes; i++) if (q.x >= uBox[i].x && q.y >= uBox[i].y && q.x <= uBox[i].x + uBox[i].z && q.y <= uBox[i].y + uBox[i].w) { b = uBox[i]; foc = uFoc[i]; }
    if (z > uNF.y * .8) { o = vec4(1); return; }
    float zx = 1. / deep(q + vec2(uPx.x, 0)) - 1. / deep(q - vec2(uPx.x, 0)), zy = 1. / deep(q + vec2(0, uPx.y)) - 1. / deep(q - vec2(0, uPx.y)), t = fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(.0671, .00584)))) * 6.283, s = 0.;
    vec2 g = vec2(zx, zy) / (2. * uPx);
    for (int i = 0; i < 14; i++) { float r = (float(i) + .6) / 14.; t += 2.4; vec2 w = vec2(cos(t), sin(t)) * r * .34 * foc / z; w = clamp(w, vec2(-.12), vec2(.12)) * vec2(1., uPx.y / uPx.x) ; vec2 v = clamp(q + w, b.xy, b.xy + b.zw); float d = clamp(1. / max(1. / z + dot(g, v - q), .3 / z), z - .5, z + .5) - deep(v); /* on a flat wall 1/z is even in the picture */ s += smoothstep(.012, .07, d) * (1. - smoothstep(.25, .8, d)); }
    o = vec4(1. - s / 14. * 1.25);
  }`;
  const LIGHT_F = HEAD + "in vec2 q; out vec4 o; uniform sampler2D uScene; uniform vec2 uPx; void main() { vec3 c = vec3(0); for (int i = 0; i < 4; i++) c += min(texture(uScene, q + (vec2(i & 1, i >> 1) - .5) * 2. * uPx).rgb, 12.); c *= .25; float l = max(c.r, max(c.g, c.b)); o = vec4(c * smoothstep(.55, 1.6, l), 1); }";
  const TAPE_F = HEAD + `
  in vec2 q; out vec4 o; uniform sampler2D uScene, uHollow, uLight, uHud; uniform vec2 uRes;
  uniform float uOut, uTime, uSlip, uGrain, uEdge, uLens, uNet, uExpo, uRoll, uSlant, uTorn, uTube, uFlat, uBend, uStreak; uniform vec4 uRough; uniform vec3 uTint;
  float rnd(vec2 v) { vec3 a = fract(vec3(v.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
  float dark(vec2 v) { vec2 e = 3. / uRes; return (texture(uHollow, v + e * vec2(1, .4)).r + texture(uHollow, v + e * vec2(-.4, 1)).r + texture(uHollow, v + e * vec2(-1, -.4)).r + texture(uHollow, v + e * vec2(.4, -1)).r) * .25; }
  vec3 look(vec2 v) { return texture(uScene, v).rgb / uOut; }
  vec3 film(vec3 x) { x *= uExpo; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
  vec4 hud(vec2 v) { vec2 w = v * 2. - 1.; w = vec2(w.x / (1. - .018 * uBend * w.y * w.y), w.y / (1. - .0225 * uBend * w.x * w.x)); return texture(uHud, vec2(w.x, -w.y) * .5 + .5); }
  void main() {
    float px = 1. / 1920.; vec2 v = q; v.y = fract(v.y + uRoll); // the picture that rolls
    float row = floor(v.y * 438.); v.x -= uSlant * max(v.y - .715, 0.) + uTorn * (rnd(vec2(row, floor(uTime * 30.))) - .5) * step(.82, rnd(vec2(floor(v.y * 40.), floor(uTime * 30.) + 3.)));
    vec2 w = v * 2. - 1.; float r2 = dot(w, w * vec2(1., .5)); vec2 z = (w * (1. + uLens * r2) / (1. + uLens * 1.05)) * .5 + .5, dir = w * (.25 + r2) * uSlip * px + vec2(uSlip * .9 * px, 0);
    vec3 c = vec3(look(z + dir).r, look(z).g, look(z - dir).b) * mix(1., dark(z), .92); vec3 s = vec3(0); for (int i = 1; i < 5; i++) { float l = float(i); vec2 e = exp2(l) * 4. / uRes; for (int j = 0; j < 9; j++) { vec2 g = vec2(j % 3, j / 3) - 1.; s += textureLod(uLight, z + g * e, l).rgb * (g.x == 0. ? .5 : .25) * (g.y == 0. ? .5 : .25); } } for (int j = -7; j < 8; j++) { float f = float(j) / 7.; s += textureLod(uLight, z + vec2(f * .085, 0), 2.6).rgb * vec3(.35, .55, 1.) * (1. - f * f) * uStreak; } c += s / uOut * .055;
    c = film(c) ; c = pow(c, vec3(1. / 2.2));
    vec2 b = (v - uRough.xy) / uRough.zw; float rough = step(0., b.x) * step(b.x, 1.) * step(0., b.y) * step(b.y, 1.) * step(.001, uRough.z), frame = floor(uTime * 24.);
    vec2 cellA = floor(v * vec2(960., 438.) * mix(1.6, .62, rough)); float g = rnd(cellA + frame * 17.3) + rnd(cellA * vec2(.5, 1.) + frame * 31.7) - 1.; c *= uTint; c = mix(c, c * vec3(.86, .74, .84) + vec3(.012, .010, .016), rough);
    c += g * mix(uGrain, .15, rough) * (.35 + .65 * sqrt(max(dot(c, vec3(.33)), 0.)) + rough * .35);
    float edge = smoothstep(.55, 1.75, length(w * vec2(1., .82))); c *= 1. - uEdge * edge;
    if (uNet > 0.) { vec2 n = abs(fract(v * vec2(1920., 876.) / 4.4) - .5); c *= 1. - uNet * smoothstep(.30, .46, max(n.x, n.y)); }
    if (uTube > 0.) { float half1 = .767 - .0155 * w.y * w.y, side = (half1 - abs(w.x + .0)) * 960.; c *= smoothstep(-1.5, 2.5, side) * (.93 + .07 * sin(v.y * 876. * 1.6)); }
    vec4 h = hud(v); if (uFlat < .5) { // white letters keep a blue shadow at their right, coloured ones a slow colour
      vec4 a = h, slow = vec4(0); float far = mix(1., 3.4, uTorn > 0. ? 1. : 0.); for (int i = 0; i < 5; i++) slow += hud(v - vec2(float(i) * 1.25 * px * far, 0)) * (i == 0 ? .28 : .18);
      float y = dot(h.rgb, vec3(.3, .59, .11)), ys = dot(slow.rgb, vec3(.3, .59, .11)); h.rgb = clamp(slow.rgb + (y - ys), 0., 1.); h.rgb = mix(h.rgb, a.rgb, .25);
      vec4 late = hud(v - vec2(2.6 * px * far, 0)), later = hud(v - vec2(6.5 * px * far, 0)); float over = 1. - .85 * smoothstep(.25, .7, dot(c, vec3(.33))); float white = min(late.r, min(late.g, late.b)), white2 = min(later.r, min(later.g, later.b));
      white *= smoothstep(.7, 1., late.a); white2 *= smoothstep(.7, 1., later.a); h.b = max(h.b, max(white * .62, white2 * .34)); h.a = max(a.a, max(white * .85, white2 * .5) * (uTorn > 0. ? 1. : .5) * over); h.b = min(h.b, max(a.b, h.a)); h.r *= .97;
    }
    c = c * (1. - h.a) + h.rgb; c += (rnd(gl_FragCoord.xy + frame) - .5) * .018; o = vec4(c, 1);
  }`;

  const SOFT = /swiftshader|llvmpipe|softpipe|software|basic render/i; // drivers that draw with the processor
  /* null without WebGL 2, or when it is drawn by the processor, unless `any` */
  function make(canvas, any = false) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: false, failIfMajorPerformanceCaveat: !any }); if (!gl) return null;
    if (!any && SOFT.test(gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER))) { gl.getExtension("WEBGL_lose_context")?.loseContext(); return null; }
    const half = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"); gl.getExtension("OES_texture_float_linear"); const soft = gl.getExtension("EXT_texture_filter_anisotropic");
    const OUT = half ? 1 : .22, [IN, TYPE] = half ? [gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA8, gl.UNSIGNED_BYTE];
    const quiet = gl.getExtension("KHR_parallel_shader_compile"), programs = [];
    const program = (vs, fs) => {
      const p = gl.createProgram(), made = { p, at: {} }; for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
      gl.linkProgram(p); programs.push(made); return made;
    };
    /* the shaders are made beside the page: false while they are not ready. It has to say true before the first picture */
    function compiled(wait = false) {
      if (!wait && quiet && !gl.isContextLost() && programs.some(({ p }) => !gl.getProgramParameter(p, quiet.COMPLETION_STATUS_KHR))) return false;
      for (const { p, at } of programs.splice(0)) {
        if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map((h) => gl.getShaderInfoLog(h)).join("\n"));
        for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; at[n.replace("[0]", "")] = gl.getUniformLocation(p, n); }
      } return true;
    }
    const solid = program(SOLID_V, SOLID_F), dark = program(SOLID_V, DARK_F), sky = program(FULL, SKY_F), hollow = program(FULL, HOLLOW_F), light = program(FULL, LIGHT_F), tape = program(FULL, TAPE_F);
    const none = gl.createVertexArray(), sets = {}; let size = [0, 0], T = null;
    const texture = (w, h, inside, format, type, filter, mips) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, inside, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const frame = (colour, deep) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (colour) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0); else { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); } if (deep) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, deep, 0); return f; };
    const shades = [0, 1].map(() => { const t = texture(1024, 1024, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); return { t, f: frame(null, t) }; });
    const hudT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, hudT); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    let pics = null, samples = null;

    function resize(w, h) {
      if (size[0] === w && size[1] === h) return; size = [w, h]; canvas.width = w; canvas.height = h;
      if (T) { for (const k of ["scene", "deep", "hollowT", "lightT"]) gl.deleteTexture(T[k]); for (const k of ["f", "many", "hollowF", "lightF"]) gl.deleteFramebuffer(T[k]); gl.deleteRenderbuffer(T.rc); gl.deleteRenderbuffer(T.rd); }
      T = {}; T.scene = texture(w, h, IN, gl.RGBA, TYPE, gl.LINEAR); T.deep = texture(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST); T.f = frame(T.scene, T.deep);
      const n = samples ??= Math.min(4, gl.getInternalformatParameter(gl.RENDERBUFFER, IN, gl.SAMPLES)?.[0] ?? 0); T.many = null;
      if (n > 1) { T.many = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, T.many); for (const [k, i, a] of [["rc", IN, gl.COLOR_ATTACHMENT0], ["rd", gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { T[k] = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T[k]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, i, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, T[k]); } if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.deleteFramebuffer(T.many); T.many = null; } }
      T.hs = [Math.ceil(w / 2), Math.ceil(h / 2)]; T.hollowT = texture(...T.hs, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.LINEAR); T.hollowF = frame(T.hollowT); T.ls = [Math.ceil(w / 4), Math.ceil(h / 4)]; T.lightT = texture(...T.ls, IN, gl.RGBA, TYPE, gl.LINEAR, true); T.lightF = frame(T.lightT);
    }
    function add(name, m, bones) {
      if (sets[name]) { gl.deleteVertexArray(sets[name].vao); sets[name].b.forEach((b) => gl.deleteBuffer(b)); }
      const vao = gl.createVertexArray(), b = []; gl.bindVertexArray(vao); const put = (data) => { const x = gl.createBuffer(); b.push(x); gl.bindBuffer(gl.ARRAY_BUFFER, x); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); };
      put(m.v); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); });
      put(m.c); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 8, 0); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, false, 8, 4);
      if (bones) { put(bones); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, false, 4, 0); }
      const x = gl.createBuffer(); b.push(x); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, x); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); gl.bindVertexArray(null); sets[name] = { vao, b, n: m.i.length, skin: !!bones };
    }
    function pictures(data, S, n) {
      pics = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, pics); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(S) + 1, gl.RGBA8, S, S, n); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, S, S, n, gl.RGBA, gl.UNSIGNED_BYTE, data);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (soft) gl.texParameterf(gl.TEXTURE_2D_ARRAY, soft.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    }
    const bind = (unit, kind, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, t); };
    function things(prog, view) {
      gl.uniform1f(prog.at.uSkin, 0);
      for (const [name, m] of view.sets) { const s = sets[name]; if (!s || s.skin) continue; gl.uniformMatrix4fv(prog.at.uM, false, m ?? M.one()); gl.bindVertexArray(s.vao); gl.drawElements(gl.TRIANGLES, s.n, gl.UNSIGNED_INT, 0); }
      if (view.body && sets.body) { gl.uniform1f(prog.at.uSkin, 1); gl.uniformMatrix4fv(prog.at.uBone, false, view.body.flat()); gl.bindVertexArray(sets.body.vao); gl.drawElements(gl.TRIANGLES, sets.body.n, gl.UNSIGNED_INT, 0); }
    }
    const NEAR = .06, FAR = 400;
    function draw(views, post, hud) {
      const [w, h] = size; if (!pics || gl.isContextLost()) return;
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
      const boxes = []; let first = true;
      for (const view of views) {
        const lights = view.lights.slice(0, MAXL), suns = [];
        /* shadows */
        gl.useProgram(dark.p); gl.uniform1i(dark.at.uPic, 0); bind(0, gl.TEXTURE_2D_ARRAY, pics); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2.5, 8);
        lights.forEach((l) => { if (!l.shade || suns.length > 1) return; const s = shades[suns.length], [y, x] = M.aim(l.p, V.add(l.p, l.dir)), m = M.mul(M.lens(Math.acos(l.cos) * 2 + .06, 1, l.near ?? .12, l.r), M.back(M.eye(l.p, y, x))); suns.push(m); l.slot = suns.length; gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.viewport(0, 0, 1024, 1024); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(dark.at.uVP, false, m); things(dark, { ...view, sets: view.sets.filter((q) => !q[2]) }); });
        gl.disable(gl.POLYGON_OFFSET_FILL);
        /* the view */
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.many ?? T.f); if (first) { gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); first = false; }
        const [bx, by, bw, bh] = view.box ?? [0, 0, 1, 1], R = [Math.round(bx * w), Math.round(by * h), Math.round(bw * w), Math.round(bh * h)]; gl.viewport(...R); gl.enable(gl.SCISSOR_TEST); gl.scissor(...R); const ratio = R[2] / R[3]; boxes.push([bx, by, bw, bh, .5 / Math.tan(view.fov / 2) * bw]);
        if (view.sky) { gl.useProgram(sky.p); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(none); const t = Math.tan(view.fov / 2); gl.uniformMatrix4fv(sky.at.uCam, false, view.eye); gl.uniform2f(sky.at.uTan, t, t / ratio); gl.uniform3fv(sky.at.uBall, view.sky.ball); gl.uniform1f(sky.at.uR, view.sky.r); gl.uniform3fv(sky.at.uSunAt, view.sky.sun); gl.uniform3fv(sky.at.uDay, view.sky.day); gl.uniform1f(sky.at.uOut, OUT); gl.uniform1f(sky.at.uTime, post.time); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); }
        const a = solid.at; gl.useProgram(solid.p); gl.uniform1i(a.uPic, 0); gl.uniform1i(a.uShade0, 1); gl.uniform1i(a.uShade1, 2); bind(0, gl.TEXTURE_2D_ARRAY, pics); bind(1, gl.TEXTURE_2D, shades[0].t); bind(2, gl.TEXTURE_2D, shades[1].t);
        gl.uniformMatrix4fv(a.uVP, false, M.mul(M.lens(view.fov, ratio, NEAR, FAR), M.back(view.eye))); gl.uniform3fv(a.uEye, view.eye.slice(12, 15)); gl.uniform3fv(a.uLow, view.low); gl.uniform3fv(a.uHigh, view.high); gl.uniform1f(a.uOut, OUT); gl.uniform1f(a.uTime, post.time); gl.uniform1f(a.uStill, post.still ? 1 : 0); gl.uniform1i(a.uN, lights.length); gl.uniformMatrix4fv(a.uSun, false, [...(suns[0] ?? M.one()), ...(suns[1] ?? M.one())]);
        const pack = (f) => { const o = new Float32Array(MAXL * 4); lights.forEach((l, i) => o.set(f(l), i * 4)); return o; }; gl.uniform4fv(a.uLp, pack((l) => [...l.p, l.r])); gl.uniform4fv(a.uLc, pack((l) => [...l.c, 0])); gl.uniform4fv(a.uLd, pack((l) => l.dir ? [...V.unit(l.dir), l.cos] : [0, 0, 0, -2])); gl.uniform4fv(a.uLs, pack((l) => [l.dir ? l.cos + (1 - l.cos) * (l.soft ?? .35) : -1, l.slot ?? 0, l.size ?? .25, l.near > 5 ? .12 : .45])); lights.forEach((l) => { delete l.slot; });
        things(solid, view); gl.disable(gl.SCISSOR_TEST);
      }
      gl.bindVertexArray(none); gl.disable(gl.DEPTH_TEST);
      if (T.many) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); }
      gl.useProgram(hollow.p); gl.bindFramebuffer(gl.FRAMEBUFFER, T.hollowF); gl.viewport(0, 0, ...T.hs); bind(0, gl.TEXTURE_2D, T.deep); gl.uniform1i(hollow.at.uDeep, 0); gl.uniform2f(hollow.at.uNF, NEAR, FAR); gl.uniform2f(hollow.at.uPx, 1 / w, 1 / h); gl.uniform1i(hollow.at.uBoxes, boxes.length); gl.uniform4fv(hollow.at.uBox, [0, 1, 2].flatMap((i) => (boxes[i] ?? [0, 0, 0, 0]).slice(0, 4))); gl.uniform1fv(hollow.at.uFoc, [0, 1, 2].map((i) => boxes[i]?.[4] ?? 1)); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(light.p); gl.bindFramebuffer(gl.FRAMEBUFFER, T.lightF); gl.viewport(0, 0, ...T.ls); bind(0, gl.TEXTURE_2D, T.scene); gl.uniform1i(light.at.uScene, 0); gl.uniform2f(light.at.uPx, 1 / w, 1 / h); gl.drawArrays(gl.TRIANGLES, 0, 3); bind(3, gl.TEXTURE_2D, T.lightT); gl.generateMipmap(gl.TEXTURE_2D);
      const a = tape.at; gl.useProgram(tape.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); bind(0, gl.TEXTURE_2D, T.scene); bind(1, gl.TEXTURE_2D, T.hollowT); bind(4, gl.TEXTURE_2D, hudT); if (hud) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, hud); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
      gl.uniform1i(a.uScene, 0); gl.uniform1i(a.uHollow, 1); gl.uniform1i(a.uLight, 3); gl.uniform1i(a.uHud, 4); gl.uniform2f(a.uRes, w, h); gl.uniform1f(a.uOut, OUT);
      const P = { time: 0, slip: 2, grain: .05, edge: .5, lens: .03, net: 0, expo: 1, roll: 0, slant: 0, torn: 0, tube: 0, flat: 0, bend: 1, streak: .10, ...post }; for (const [k, u] of [["time", "uTime"], ["slip", "uSlip"], ["grain", "uGrain"], ["edge", "uEdge"], ["lens", "uLens"], ["net", "uNet"], ["expo", "uExpo"], ["roll", "uRoll"], ["slant", "uSlant"], ["torn", "uTorn"], ["tube", "uTube"], ["flat", "uFlat"], ["bend", "uBend"], ["streak", "uStreak"]]) if (a[u]) gl.uniform1f(a[u], P[k]);
      gl.uniform4fv(a.uRough, post.rough ?? [0, 0, 0, 0]); gl.uniform3fv(a.uTint, post.tint ?? [1, 1, 1]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    /* calls back when the card has finished what it was given; the page does not wait for it */
    function after(done) {
      const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
      const ask = () => { if (!mark || gl.isContextLost()) return done(); if (gl.getSyncParameter(mark, gl.SYNC_STATUS) !== gl.SIGNALED) return setTimeout(ask, 2); gl.deleteSync(mark); done(); }; setTimeout(ask);
    }
    return { gl, resize, add, pictures, draw, compiled, after, get size() { return size; } };
  }
  return { make };
})();
