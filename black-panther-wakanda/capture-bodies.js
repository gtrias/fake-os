"use strict";
/* Renders the pictures of the patient and the bed (bay.webp, bed-*.webp) from the distance fields below.
   Own model, no photograph. Not part of the page: the page only loads the finished pictures.
   Usage: node capture-bodies.js [--fast] [name ...]     (needs Chrome; about a minute for each picture) */
const fs = require("node:fs"), path = require("node:path");

const GLSL = `#version 300 es
precision highp float;
uniform vec4 region;      // left, top, width, height in pixels of the film frame (1920 x 800)
uniform vec2 size;        // pixels of the picture
uniform vec2 jitter;
uniform float focal, awake, lift, topView;
uniform vec3 eye; uniform mat3 look;
uniform sampler2D room;
out vec4 colour;

float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { return noise(p) * .5 + noise(p * 2.03) * .25 + noise(p * 4.1) * .125 + noise(p * 8.3) * .0625; }
float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float ell(vec3 p, vec3 r) { float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }
float cap(vec3 p, vec3 a, vec3 b, float r1, float r2) { vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - mix(r1, r2, h); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

/* Space of the patient, in metres: x to the feet, y up from the bed (the face looks to +y), z to the side of the healer's wall. */
const float BED = -.112;
vec3 headSpace(vec3 p) { // the head turns up around the neck when she lifts it
  vec3 q = p - vec3(.15, -.03, 0.); q.xy = rot(-lift * .5) * q.xy; q += vec3(.15, -.03, 0.); q.yz = rot(-.05) * q.yz; return q; }
float headOnly(vec3 p) {
  vec3 m = vec3(p.x, p.y, abs(p.z));
  float d = ell(p - vec3(-.036, -.014, 0.), vec3(.092, .098, .076));           // skull
  d = smin(d, ell(p - vec3(-.022, .038, 0.), vec3(.062, .046, .062)), .03);    // forehead and cheekbones
  d = smin(d, ell(p - vec3(.052, .030, 0.), vec3(.052, .054, .050)), .035);    // jaw
  d = smin(d, ell(p - vec3(.084, .062, 0.), vec3(.017, .020, .021)), .024);    // chin
  d = smin(d, ell(m - vec3(.018, .050, .043), vec3(.026, .021, .017)), .022);  // cheeks
  d = smin(d, cap(m, vec3(-.027, .087, .012), vec3(-.022, .076, .046), .006, .005), .016); // brow
  d = smax(d, -ell(m - vec3(-.007, .101, .030), vec3(.0125, .016, .019)), .015); // sockets
  float lid = ell(m - vec3(-.0055, .0735, .0305), vec3(.0105, .0125, .0145)); d = smin(d, lid, .004);
  d = smin(d, cap(p, vec3(-.014, .083, 0.), vec3(.024, .108, 0.), .0055, .0085), .012);  // nose
  d = smin(d, ell(m - vec3(.0265, .0915, .0100), vec3(.0080, .0080, .0062)), .010);
  d = smin(d, cap(p, vec3(.026, .100, 0.), vec3(.037, .086, 0.), .0055, .0070), .008);
  float up = ell(p - vec3(.0495, .0838, .0), vec3(.0050, .0068, .0225)), low = ell(p - vec3(.0578, .0838, 0.), vec3(.0056, .0080, .0180));
  d = smin(d, up, .011); d = smin(d, low, .011);
  d = smax(d, -cap(m, vec3(.0528, .0985, 0.), vec3(.0520, .0880, .022), .0012, .0010), .003); // line of the mouth
  vec3 e = m - vec3(.006, -.012, .0755); e.xy = rot(.25) * e.xy; e.yz = rot(-.35) * e.yz;     // ears
  float ear = smax(ell(e, vec3(.031, .019, .009)), -ell(e - vec3(-.002, .003, .008), vec3(.021, .011, .007)), .004); d = smin(d, ear, .006);
  return d; }
float neck(vec3 p) { float d = cap(p, vec3(.045, -.018, 0.), vec3(.17, -.045, 0.), .052, .058); d = smin(d, cap(vec3(p.xy, abs(p.z)), vec3(.03, -.02, .052), vec3(.17, .0, .015), .013, .012), .02); return d; }
float hair(vec3 q, out float strand) { // swept back, short at the sides
  vec3 c = q - vec3(-.043, -.016, 0.); float ang = atan(c.z, c.y + .05), wave = fbm(vec3(ang * 5., c.x * 9., 1.)) * .02;
  strand = noise(vec3(ang * 95. + wave * 160., c.x * 16., 3.)); float d = ell(c, vec3(.110, .110, .0865)) - .009 * fbm(vec3(ang * 12., c.x * 22., 2.)) - .0016 * strand;
  float line = q.y - .050 + (q.x + .078) * 1.5 - .010 * noise(vec3(q.z * 90., q.x * 30., 5.)) - .010 * sin(q.z * 46. + .8) + q.z * q.z * 4.;   // hairline
  float side = q.y + .005 + (q.x - .0) * 1.5; float cut = min(line, mix(line, side, smoothstep(.045, .070, abs(q.z))));
  d = smax(d, cut, .012); d = smax(d, q.x - .045 + smoothstep(.05, -.06, q.y) * -.02, .012); return d; }
float cloth(vec3 p) { // tunic
  vec3 m = vec3(p.x, p.y, abs(p.z)); float d = ell(p - vec3(.43, -.022, 0.), vec3(.31, .118, .185));
  d = smin(d, ell(m - vec3(.225, -.040, .135), vec3(.075, .066, .085)), .07);
  d = smin(d, ell(p - vec3(.80, -.035, 0.), vec3(.30, .092, .165)), .10);
  float arm = cap(m, vec3(.235, -.045, .190), vec3(.50, -.062, .262), .050, .041); arm = smin(arm, cap(m, vec3(.50, -.062, .262), vec3(.735, -.074, .238), .041, .032), .02);
  d = smin(d, arm, .012);
  float f = noise(vec3(p.x * 6. + p.z * 9., p.y * 9., p.z * 8.)) + .5 * noise(vec3(p.x * 13. - p.z * 13., p.y * 21., p.z * 12.)); d -= .011 * f;
  d += .0030 * sin(p.x * 74. + p.y * 60. + 16. * noise(vec3(p.x * 5., p.y * 9., 1.))) * smoothstep(.16, .24, abs(p.z));
  float open = length(vec2(p.z * 1.5, (p.x - .105) * .8)) - .083 + max(0., -p.y) * .3; d = smax(d, -open, .006); return d; }
float legs(vec3 p) { vec3 m = vec3(p.x, p.y, abs(p.z)); float d = cap(m, vec3(.92, -.04, .085), vec3(1.42, -.045, .105), .076, .058); d = smin(d, cap(m, vec3(1.42, -.045, .105), vec3(1.9, -.06, .10), .055, .04), .03);
  d -= .007 * noise(vec3(p.x * 12., p.y * 9., p.z * 18.)); return d; }
float hands(vec3 p) { vec3 m = vec3(p.x, p.y, abs(p.z)) - vec3(.79, -.086, .232); float d = ell(m, vec3(.048, .017, .036));
  for (int i = 0; i < 4; i++) { float z = (float(i) - 1.5) * .017; d = smin(d, cap(m, vec3(.035, .003, z), vec3(.098 - abs(float(i) - 1.4) * .009, -.010, z * 1.15), .0088, .0068), .008); }
  return smin(d, cap(m, vec3(-.01, .0, -.034), vec3(.052, -.008, -.052), .010, .0075), .012); }

/* The bed: a long tray with a round end, a dark rail with slots, and a pale pad. */
float outline(vec2 q, float w) { float x = q.x + .02; return x < 0. ? (length(vec2(x / .80, q.y)) - w) : abs(q.y) - w; }
float slab(vec3 p, float w, float top, float h, float r) { vec2 d = vec2(outline(p.xz, w - r), abs(p.y - top + h) - h + r); return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - r; }
float rail(vec3 p) { float d = slab(p, .372, BED + .004, .045, .02); d = smax(d, -(outline(p.xz, .318)) , .006);
  float along = p.x + .02 < 0. ? atan(p.z, -(p.x + .02) / .80) * .36 : 0.; vec2 s = p.x + .02 < 0. ? vec2(abs(abs(along) - .27) - .145, outline(p.xz, .350)) : vec2(abs(mod(p.x + .02, .46) - .25) - .165, outline(p.xz, .350));
  float slot = length(max(vec2(s.x, abs(s.y) - .008), 0.)) - .008; return smax(d, -max(slot, -(p.y - BED + .03)), .006); }
float pad(vec3 p) { float d = slab(p, .319, BED - .004, .04, .012); return d; }
float under(vec3 p) { float d = slab(p - vec3(.07, 0., 0.), .30, BED - .075, .05, .03); return d; }

int what; float strands;
float map(vec3 p) {
  vec3 q = headSpace(p); float s, d = 1e3; what = 0;
  float h = headOnly(q); vec3 np = p; float n = neck(np); h = smin(h, n, .022); d = h; what = 1;
  float hr = hair(q, s); if (hr < d) { d = hr; what = 2; strands = s; }
  float c = cloth(p + vec3(.018, 0., 0.)); if (c < d) { d = c; what = 3; }
  float l = legs(p); if (l < d) { d = l; what = 4; }
  float ha = hands(p); if (ha < d) { d = ha; what = 1; }
  float r = rail(p); if (r < d) { d = r; what = 5; }
  float b = pad(p); if (b < d) { d = b; what = 6; }
  float u = under(p); if (u < d) { d = u; what = 7; }
  return d; }
vec3 normal(vec3 p, float e) { vec2 k = vec2(1, -1); return normalize(k.xyy * map(p + k.xyy * e) + k.yyx * map(p + k.yyx * e) + k.yxy * map(p + k.yxy * e) + k.xxx * map(p + k.xxx * e)); }
float shadow(vec3 o, vec3 d, float k, float far) { float r = 1., t = .006; for (int i = 0; i < 44; i++) { float h = map(o + d * t); r = min(r, k * h / t); t += clamp(h, .004, .06); if (r < .01 || t > far) break; } r = clamp(r, 0., 1.); return r * r * (3. - 2. * r); }
float occ(vec3 p, vec3 n) { float o = 0., s = 1.; for (int i = 1; i < 7; i++) { float h = .009 * float(i) * float(i); o += (h - map(p + n * h)) * s; s *= .68; } return clamp(1. - 3.2 * o, 0., 1.); }
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }

void main() {
  vec2 px = region.xy + (vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) + jitter) / size * region.zw;
  vec3 dir = normalize(look * vec3((px.x - 960.) / focal, -(px.y - 400.) / focal, -1.)), o = eye;
  float t = .2; bool hit = false; for (int i = 0; i < 260; i++) { float h = map(o + dir * t); if (h < .00025 * t) { hit = true; break; } t += h * .62; if (t > 6.) break; }
  vec4 back = texture(room, (px - region.xy) / region.zw); if (!hit) { colour = vec4(lin(back.rgb), .5); return; }
  vec3 p = o + dir * t; map(p); int id = what; float st = strands; vec3 n = normal(p, id == 2 ? .0012 : .0007), q = headSpace(p);
  vec3 alb = vec3(.2); float gloss = .15, rough = 18., sss = 0.;
  if (id == 1) { alb = lin(vec3(.72, .52, .43)); float f = fbm(q * 130.); alb *= .93 + .14 * f; vec3 m = vec3(q.xy, abs(q.z));
    alb = mix(alb, lin(vec3(.70, .38, .33)), .5 * smoothstep(.034, .0, length((m - vec3(.024, .062, .040)) * vec3(1., .8, 1.))));
    alb = mix(alb, lin(vec3(.60, .36, .32)), .6 * smoothstep(.0045, -.001, min(ell(q - vec3(.0490, .0878, 0.), vec3(.0044, .010, .0195)), ell(q - vec3(.0578, .0848, 0.), vec3(.0048, .010, .0155)))) * step(.0815, q.y));
    float br = length(vec2((m.x + .0275 + (m.z - .03) * (m.z - .03) * 6.) * 3.2, m.z - .031)) - .0185; alb = mix(alb, lin(vec3(.16, .11, .09)), .85 * smoothstep(.004, -.004, br + .006 * noise(q * vec3(300., 300., 900.))) * step(.06, q.y));   // eyebrows
    float slit = m.x - .0005 + (m.z - .0305) * (m.z - .0305) * 9.; vec2 ey = vec2(m.x + .0060, m.z - .0305);
    if (awake > .5) { float al = max(abs(ey.y) - .0130, abs(ey.x) - .0052 * sqrt(max(0., 1. - pow(ey.y / .0135, 2.)))); if (al < 0. && q.y > .07) { alb = vec3(.62); float ir = length(ey - vec2(.0004, 0.)); alb = mix(alb, lin(vec3(.25, .17, .10)), smoothstep(.0056, .0050, ir)); alb = mix(alb, vec3(.004), smoothstep(.0026, .0021, ir)); alb *= smoothstep(-.0004, -.0022, al) * .7 + .3; gloss = .9; rough = 120.; if (length(ey - vec2(-.0016, .0016)) < .0011) alb = vec3(3.); } alb = mix(alb, lin(vec3(.13, .08, .07)), smoothstep(.0011, .0002, abs(al)) * step(.07, q.y) * step(m.x, .001)); }
    else alb = mix(alb, lin(vec3(.17, .10, .08)), .9 * smoothstep(.0014, .0003, abs(slit)) * smoothstep(.0150, .0120, abs(m.z - .0305)) * step(.066, q.y));
    gloss = max(gloss, .22); sss = 1.; if (p.x > .6) alb = lin(vec3(.74, .53, .42)); }
  else if (id == 2) { alb = lin(mix(vec3(.13, .10, .09), vec3(.33, .27, .23), st * st)); gloss = .35; rough = 26.; }
  else if (id == 3) { float w = noise(p * vec3(420., 420., 900.)); alb = lin(mix(vec3(.29, .33, .36), vec3(.36, .39, .41), w)); float hem = smoothstep(.0045, .002, abs(length(vec2(p.z * 1.5, (p.x - .087) * .8)) - .092 + max(0., -p.y) * .3)); alb = mix(alb, lin(vec3(.17, .24, .28)), hem); alb *= mix(.52, .55, topView); gloss = .03; }
  else if (id == 4) { alb = lin(vec3(.17, .17, .20)) * (.85 + .3 * noise(p * 300.)); gloss = .03; }
  else if (id == 5) { alb = lin(vec3(.27, .31, .34)); gloss = .5; rough = 40.; }
  else if (id == 6) { alb = mix(lin(vec3(.62, .71, .75)), lin(vec3(.36, .47, .53)), smoothstep(-.050, -.042, outline(p.xz, .319))); gloss = .25; rough = 60.; }
  else if (id == 7) { alb = lin(vec3(.25, .31, .36)); gloss = .3; rough = 30.; }
  float ao = occ(p, n);
  vec3 col = vec3(0.), v = -dir;
  vec3 L1 = normalize(mix(vec3(-.25, 1., .35), vec3(-.30, 1., -.30), topView)), L2 = normalize(vec3(-.9, .15, .55)), L3 = normalize(vec3(.6, .5, -.8));
  float s1 = shadow(p + n * .002, L1, 5., 1.2), w1 = max(0., dot(n, L1)), s2 = shadow(p + n * .002, L2, 5., .8), w2 = max(0., dot(n, L2));
  vec3 C1 = mix(vec3(.92, .97, 1.02), vec3(.31, .42, .51), topView), C2 = mix(vec3(.38, .56, .66), vec3(.16, .34, .44), topView), C3 = mix(vec3(.36, .31, .28), vec3(.30, .26, .28), topView);
  vec3 wrap = sss * vec3(.30, .10, .06);
  col += alb * C1 * (s1 * w1 + wrap * s1 * (1. - w1) * .6) + alb * C2 * (s2 * w2 + wrap * .5 * (1. - w2)) + alb * C3 * max(0., dot(n, L3)) * ao;
  col += alb * ao * mix(vec3(.10, .13, .16), vec3(.055, .095, .130), topView) * (1.6 + n.y);
  vec3 h1 = normalize(L1 + v), h2 = normalize(L2 + v); float fr = pow(1. - max(0., dot(n, v)), 4.);
  col += gloss * (C1 * s1 * pow(max(0., dot(n, h1)), rough) * .7 + C2 * s2 * pow(max(0., dot(n, h2)), rough) * .7) + fr * ao * gloss * vec3(.25, .36, .42);
  if (id == 2) { vec3 tg = normalize(cross(n, vec3(0., .3, 1.))); float a = dot(tg, h1); col += .05 * C1 * s1 * pow(max(0., sqrt(1. - a * a)), 60.) * (.4 + st); }
  colour = vec4(col, id < 5 ? 1. : .5);
}`;

/* The room behind the bed, painted from measured places of the frame: rock, a slanted wall, a glass desk, light lines on the floor. */
const ROOM = `(ctx, r) => {
  const k = 1920 / 1568, seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647, rnd = seeded(77), P = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x * k, y * k)); };
  ctx.fillStyle = "#0a0c0f"; ctx.fillRect(r[0], r[1], r[2], r[3]);
  for (let i = 0; i < 620; i++) { const x = 850 + rnd() * 1300, y = -300 + rnd() * 760, h = 60 + rnd() * 260; ctx.strokeStyle = rnd() < .55 ? "rgba(48,42,40,.20)" : "rgba(2,3,4,.35)"; ctx.lineWidth = 2 + rnd() * 13; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + rnd() * 30 - 15, y + h * .3, x + rnd() * 40 - 20, y + h * .6, x + rnd() * 50 - 25, y + h); ctx.stroke(); }
  /* floor: dark plates and lines of light */
  ctx.fillStyle = "#0c1116"; P([[690, 440], [1800, 440], [1800, 1100], [690, 1100]]); ctx.fill();
  const line = (a, b, w, c = "#dfeefa") => { ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = w * k; ctx.shadowColor = "#9cc7ea"; ctx.shadowBlur = 14; P([a, b]); ctx.stroke(); ctx.restore(); };
  for (const [a, b] of [[[700, 452], [930, 440]], [[716, 470], [900, 448]], [[720, 442], [905, 474]], [[1060, 452], [1330, 466]], [[1200, 442], [1560, 480]], [[700, 640], [1000, 700]], [[720, 760], [1200, 690]]]) line(a, b, 1.6, "rgba(120,150,175,.55)");
  line([700, 497], [925, 482], 3.2); line([760, 524], [812, 541], 4.4); line([700, 548], [757, 590], 5); line([700, 598], [830, 588], 3.4); line([700, 860], [980, 800], 5); line([980, 800], [1200, 900], 5); line([1100, 780], [1800, 800], 4);
  /* glass desk with drawings of light */
  const desk = (x0, x1) => { const g = ctx.createLinearGradient(0, 222 * k, 0, 332 * k); g.addColorStop(0, "#1a4672"); g.addColorStop(.75, "#1d5890"); g.addColorStop(1, "#5fb1e8"); ctx.fillStyle = g; ctx.fillRect(x0 * k, 224 * k, (x1 - x0) * k, 106 * k); ctx.fillStyle = "#d6efff"; ctx.fillRect(x0 * k, 222 * k, (x1 - x0) * k, 2.4 * k); ctx.fillStyle = "#070a0d"; ctx.fillRect(x0 * k, 331 * k, (x1 - x0) * k, 12 * k);
    ctx.save(); ctx.beginPath(); ctx.rect(x0 * k, 224 * k, (x1 - x0) * k, 104 * k); ctx.clip(); ctx.lineWidth = 1.6; for (let i = 0; i < (x1 - x0) / 8; i++) { const x = x0 + rnd() * (x1 - x0), y = 232 + rnd() * 74, w = 8 + rnd() * 40; ctx.strokeStyle = ["rgba(120,205,245,.55)", "rgba(190,235,255,.45)", "rgba(240,168,120,.6)"][Math.floor(rnd() * 2.6)]; ctx.beginPath(); const t = rnd(); if (t < .3) { for (let a = 0; a < 7; a++) ctx.lineTo((x + Math.cos(a * Math.PI / 3 + .52) * w * .35) * k, (y + Math.sin(a * Math.PI / 3 + .52) * w * .35) * k); } else if (t < .55) { ctx.moveTo(x * k, 330 * k); ctx.lineTo((x + w) * k, 232 * k); } else if (t < .8) { for (let j = 0; j < 14; j++) ctx.lineTo((x + w * j / 13) * k, (y + Math.sin(j * 1.3 + x) * 5) * k); } else ctx.rect(x * k, y * k, w * k, 5 * k); ctx.stroke(); } ctx.restore(); };
  desk(690, 1110); desk(1240, 1800);
  /* the slanted wall: height lines of a hill, own drawing */
  ctx.save(); P([[700, -70], [1800, 150], [1800, 408], [700, 80]]); const bg = ctx.createLinearGradient(700 * k, 0, 1600 * k, 200 * k); bg.addColorStop(0, "#385361"); bg.addColorStop(1, "#2b3f4b"); ctx.fillStyle = bg; ctx.fill(); ctx.clip();
  const hill = (x, y) => Math.sin(x * .0105 + 1.3) * 1.5 + Math.sin(y * .021 + x * .006) * 1.3 + Math.sin((x - y) * .016 + 2.) * .9 + Math.sin(x * .031 + y * .017) * .45, step = 4;
  for (let lv = -4; lv < 4; lv += .42) { const bold = Math.round(lv / .42) % 4 === 0; ctx.strokeStyle = bold ? "#7e9ba7" : "#4d6874"; ctx.lineWidth = bold ? 7 : 2.6; ctx.lineCap = "round"; ctx.beginPath();
    for (let y = -80; y < 420; y += step) for (let x = 690; x < 1800; x += step) { const c = [hill(x, y), hill(x + step, y), hill(x + step, y + step), hill(x, y + step)], q = []; const e = [[0, 1, 0, 0, 1, 0], [1, 2, 1, 0, 0, 1], [2, 3, 1, 1, -1, 0], [3, 0, 0, 1, 0, -1]]; for (const [i, j, dx, dy, ux, uy] of e) if ((c[i] < lv) !== (c[j] < lv)) { const t = (lv - c[i]) / (c[j] - c[i]); q.push([(x + (dx + ux * t) * step) * k, (y + (dy + uy * t) * step) * k]); } for (let i = 0; i + 1 < q.length; i += 2) { ctx.moveTo(...q[i]); ctx.lineTo(...q[i + 1]); } }
    ctx.stroke(); }
  ctx.restore(); ctx.strokeStyle = "#0b1116"; ctx.lineWidth = 7; P([[700, 82], [1800, 410]]); ctx.stroke(); ctx.strokeStyle = "#8fa9b4"; ctx.lineWidth = 2.5; P([[700, -72], [1800, 148]]); ctx.stroke();
  /* a small table, stools, a jar of light */
  ctx.strokeStyle = "#8a9ba5"; ctx.lineWidth = 3.4; for (const x of [820, 868, 1512]) { const y = x > 1500 ? 404 : x > 850 ? 388 : 366; ctx.strokeRect(x * k - 14 * k, y * k, 32 * k, 5 * k); P([[x - 12, y + 5], [x - 14, y + 78], [x + 14, y + 40], [x - 12, y + 40], [x + 16, y + 78], [x + 13, y + 5]]); ctx.stroke(); }
  ctx.fillStyle = "#a9bdc8"; P([[868, 370], [888, 355], [1030, 355], [1022, 370]]); ctx.fill(); ctx.fillStyle = "#d3e2ea"; ctx.fillRect(932 * k, 370 * k, 16 * k, 76 * k);
  const jar = (x, y, s, c) => { const g = ctx.createRadialGradient(x * k, y * k, 1, x * k, y * k, s * k); g.addColorStop(0, "#fff"); g.addColorStop(.35, c); g.addColorStop(1, "transparent"); ctx.fillStyle = g; ctx.fillRect((x - s) * k, (y - s) * k, 2 * s * k, 2 * s * k); }; jar(908, 344, 22, "#ffd9b8"); jar(768, 316, 20, "#c6ecff"); jar(975, 330, 30, "rgba(205,232,240,.5)");
  /* lamp and the ceiling's edge */
  line([1500, -40], [1492, 42], 15, "#f4faff"); { const c = ctx.createLinearGradient(0, -260, 0, 40); c.addColorStop(0, "#141c22"); c.addColorStop(.62, "#4d606b"); c.addColorStop(.8, "#8fa5b0"); c.addColorStop(1, "#c3d3da"); ctx.fillStyle = c; } ctx.beginPath(); ctx.moveTo(700 * k, -400); ctx.lineTo(700 * k, 2 * k); ctx.quadraticCurveTo(1100 * k, 36 * k, 1800 * k, -2 * k); ctx.lineTo(1800 * k, -400); ctx.fill(); ctx.strokeStyle = "#6e838e"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(700 * k, 3 * k); ctx.quadraticCurveTo(1100 * k, 37 * k, 1800 * k, -1 * k); ctx.stroke();
}`;

const D = Math.PI / 180;
/* region of the frame that is painted, size of the picture, lens and place of the eye.
   bay: eye and head measured on the frame of the lifting gesture; bed: on the frame from above. */
const PICTURES = {
  "bay": { region: [850, -260, 1330, 1500], size: [1330, 1500], focal: 1283, eye: [-.278, .238, 1.5], at: [.0, 0, 3.0], roll: 0, awake: 0, lift: 0, top: 0, room: true },
  "bed-asleep": { region: [-240, -330, 2400, 1460], size: [1680, 1022], top: 1, awake: 0, lift: -.32 },
  "bed-awake": { region: [-240, -330, 2400, 1460], size: [1680, 1022], top: 1, awake: 1, lift: -.25 },
  "bed-up": { region: [-240, -330, 2400, 1460], size: [1680, 1022], top: 1, awake: 1, lift: 1 },
};
/* From above: the crown of the head is up in the picture. pitch leans the eye towards the feet; roll turns the picture. */
const TOP = { focal: 2050, dist: .85, pitch: 23 * D, roll: 7 * D, aim: [.03, 0, .0], shift: [-35, 0] };

if (require.main === module) (async () => {
  const fast = process.argv.includes("--fast"), names = process.argv.slice(2).filter((a) => !a.startsWith("-")), { withChrome } = await import("../tools/chrome.mjs");
  await withChrome(async ({ send, run, open }) => {
    await open("/site/tokens.css"); await run(`document.documentElement.innerHTML = ""`);
    for (const name of names.length ? names : Object.keys(PICTURES)) {
      const p = PICTURES[name], at = Date.now(), AA = fast ? 1 : 2, scale = fast ? .5 : 1, size = p.size.map((v) => Math.round(v * scale));
      let eye = p.eye, look = [1, 0, 0, 0, 1, 0, 0, 0, 1], focal = p.focal;
      if (p.top) { const { pitch, roll, dist, aim } = TOP, c = Math.cos(pitch), s = Math.sin(pitch), back = [s, c, 0], up = [-c, s, 0], right = [0, 0, -1]; focal = TOP.focal; const cr = Math.cos(roll), sr = Math.sin(roll);
        const R = right.map((v, i) => v * cr + up[i] * sr), U = up.map((v, i) => up[i] * cr - right[i] * sr); eye = back.map((v, i) => aim[i] + v * dist); eye = eye.map((v, i) => v + R[i] * TOP.shift[0] / focal * dist * -1 + U[i] * TOP.shift[1] / focal * dist); look = [...R, ...U, ...back]; }
      else { const yaw = -2.5 * D, c = Math.cos(yaw), s = Math.sin(yaw); look = [c, 0, s, 0, 1, 0, -s, 0, c]; }
      const url = await run(`(async () => {
        const c = document.createElement("canvas"); [c.width, c.height] = ${JSON.stringify(size)}; const g = c.getContext("webgl2", { preserveDrawingBuffer: true }), make = (t, s) => { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); return h; };
        const pr = g.createProgram(); g.attachShader(pr, make(g.VERTEX_SHADER, "#version 300 es\\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}")); g.attachShader(pr, make(g.FRAGMENT_SHADER, ${JSON.stringify(GLSL)})); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr)); g.useProgram(pr); g.viewport(0, 0, c.width, c.height);
        const u = (n) => g.getUniformLocation(pr, n), r = ${JSON.stringify(p.region)}, paint = document.createElement("canvas"); paint.width = r[2]; paint.height = r[3]; const x = paint.getContext("2d"); x.translate(-r[0], -r[1]); ${p.room ? `(${ROOM})(x, r);` : `{ const g = x.createLinearGradient(-200, 900, 1900, -200); g.addColorStop(0, "#0b161e"); g.addColorStop(.35, "#050b10"); g.addColorStop(.62, "#1b3142"); g.addColorStop(1, "#2f5068"); x.fillStyle = g; } x.fillRect(r[0], r[1], r[2], r[3]); x.fillStyle = "#04080b"; x.beginPath(); x.moveTo(-240, 420); x.lineTo(160, 60); x.lineTo(420, -330); x.lineTo(900, -330); x.lineTo(300, 300); x.lineTo(-240, 900); x.fill(); x.shadowColor = "#bfe0f4"; x.shadowBlur = 26; x.strokeStyle = "#eef8ff"; for (const [a, b, w] of [[[-300, 180], [260, 740], 20], [[-300, 240], [260, 800], 13], [[-300, 110], [150, -20], 34]]) { x.lineWidth = w; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); } x.shadowBlur = 0; x.strokeStyle = "rgba(8,16,22,.8)"; x.lineWidth = 4; for (const [a, b] of [[[1500, 250], [2200, 620]], [[1800, -80], [2300, 200]], [[1800, 700], [2200, 560]]]) { x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); }`}
        const soft = document.createElement("canvas"); soft.width = r[2]; soft.height = r[3]; const y = soft.getContext("2d"); y.filter = "blur(${p.room ? 2.6 : 5}px)"; y.drawImage(paint, 0, 0);
        g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, soft); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
        g.uniform4f(u("region"), ...r); g.uniform2f(u("size"), c.width, c.height); g.uniform1f(u("focal"), ${focal}); g.uniform1f(u("awake"), ${p.awake}); g.uniform1f(u("lift"), ${p.lift}); g.uniform1f(u("topView"), ${p.top}); g.uniform3f(u("eye"), ${eye.join(",")}); g.uniformMatrix3fv(u("look"), false, [${look.join(",")}]);
        const sum = new Float32Array(c.width * c.height * 4), fb = g.createFramebuffer(), tx = g.createTexture(); if (!g.getExtension("EXT_color_buffer_float")) throw new Error("no float target"); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, tx); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, c.width, c.height); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tx, 0);
        const N = ${AA}, part = new Float32Array(sum.length); g.enable(g.SCISSOR_TEST); for (let i = 0; i < N * N; i++) { g.uniform2f(u("jitter"), (i % N + .5) / N - .5, (Math.floor(i / N) + .5) / N - .5); for (let b = 0; b < c.height; b += 128) { g.scissor(0, b, c.width, 128); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); } g.readPixels(0, 0, c.width, c.height, g.RGBA, g.FLOAT, part); for (let j = 0; j < sum.length; j++) sum[j] += Math.min(part[j], 1.3); }
        const out = document.createElement("canvas"); out.width = c.width; out.height = c.height; const z = out.getContext("2d"), im = z.createImageData(c.width, c.height), m = N * N; for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) { const a = ((c.height - 1 - yy) * c.width + xx) * 4, b = (yy * c.width + xx) * 4; for (let k = 0; k < 3; k++) { const v = sum[a + k] / m; im.data[b + k] = 255 * Math.pow(Math.min(1, v < .8 ? v : .8 + (v - .8) * .4), 1 / 2.2) + (Math.random() - .5); } im.data[b + 3] = 255 * sum[a + 3] / m; } z.putImageData(im, 0, 0);
        return out.toDataURL("image/webp", .86); })()`);
      const file = path.join(process.env.OUT || __dirname, `${name}.webp`); fs.writeFileSync(file, Buffer.from(url.split(",")[1], "base64")); console.log(name, fs.statSync(file).size, "bytes", Date.now() - at, "ms");
    }
  });
})();
module.exports = { PICTURES, TOP };
