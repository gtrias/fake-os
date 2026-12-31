"use strict";
/* Everything that glows behind the lines: galaxy, clouds, suns, worlds and the small
   landscapes of the panel. Drawn by WebGL from noise; there is no picture in this folder.
   The camera was solved from the frames: 57° high, one unit above the plane of the map
   (docs/mass-effect-galaxy-map.md). Without WebGL the sky stays black and the map works. */
(function () {
  const LIB = `#version 300 es
  precision highp float; precision highp int;
  out vec4 color;
  uint mixu(uvec3 v){ v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; return v.x + v.y * v.z; }
  float hash(vec3 p){ return float(mixu(uvec3(ivec3(floor(p))) ) >> 8) / 16777216.; }
  vec3 hash3(vec3 p){ return vec3(hash(p), hash(p + 71.), hash(p + 157.)); }
  float noise(vec3 p){ vec3 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p, int n){ float a = .5, s = 0.; for (int i = 0; i < n; i++) { s += a * noise(p); p = p * 2.03 + 17.3; a *= .5; } return s; }
  float ridge(vec3 p, int n){ float a = .5, s = 0., w = 1.; for (int i = 0; i < n; i++) { float r = 1. - abs(2. * noise(p) - 1.); r *= r; s += a * r * w; w = clamp(r * 1.6, 0., 1.); p = p * 2.07 + 9.1; a *= .5; } return s; }
  mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  /* stars of a direction: three sizes, mostly blue, as in the frames of a system */
  vec3 stars(vec3 d, float px){ vec3 c = vec3(0);
    for (int i = 0; i < 4; i++) { float k = i == 0 ? 9. : i == 1 ? 21. : i == 2 ? 60. : 130.; vec3 q = d * k, cell = floor(q), h = hash3(cell + float(i) * 311.);
      if (hash(cell + 977.) > (i == 0 ? .16 : i == 1 ? .2 : .34)) continue;
      vec3 at = normalize(cell + .25 + .5 * h); float r = length(d - at) / px, b = pow(h.y, 2.) + .15;
      vec3 tint = mix(vec3(.42, .55, 1.), vec3(1., .93, .85), step(.72, h.z) * h.x);
      if (i < 2) c += b * (tint * .75 * exp(-r * r * (i == 0 ? .055 : .16)) + exp(-r * r * .9)) * (i == 0 ? 1. : .75);
      else c += tint * b * (i == 2 ? .4 : .2) * exp(-r * r * 1.5); }
    return c; }
  `;
  /* The camera of the map: a ray for each pixel, and the plane it looks down on. */
  const CAM = `
  uniform vec2 size, middle; uniform vec3 eye; uniform float yaw, pitch, focal;
  vec3 ray(vec2 at){ vec2 q = (at - middle) / focal; float g = cos(pitch) + q.y * sin(pitch), u = -sin(pitch) + q.y * cos(pitch); return vec3(q.x * cos(yaw) + g * sin(yaw), -q.x * sin(yaw) + g * cos(yaw), u); }
  `;

  const SHADERS = {
    /* Seen from above, from -2 to 2. Two bright arms and two weak ones leave a bar; their
       places were read on the frame turned to a view from above. */
    galaxyMap: `uniform vec2 size;
    void main(){ vec2 p = gl_FragCoord.xy / size * 4. - 2.; float r = length(p), a = atan(p.y, p.x);
      vec2 w = p + .1 * (vec2(fbm(vec3(p * 3.1, 1.), 5), fbm(vec3(p * 3.1, 7.), 5)) - .5) * smoothstep(.2, .9, r); float rw = length(w), aw = atan(w.y, w.x);
      float turn = aw - log(max(rw, .05) / .56) / .19 + 1.35, two = .5 + .5 * cos(2. * turn), four = .5 + .5 * cos(4. * turn);
      float arm = mix(pow(four, .95) * (.5 + .5 * two) + .12, .8, smoothstep(.74, .46, rw)), edge = smoothstep(1.95, 1.05, r + .3 * (fbm(vec3(p * 2., 31.), 4) - .5));
      vec2 z = w * rot(log(max(rw, .12)) / .5);  /* wound up like the arms, so that clouds and dust run along them */
      float fine = .5 * fbm(vec3(z * 6., 3.), 6) + .5 * fbm(vec3(w * 11., 8.), 6), grain = fbm(vec3(p * 95., 5.), 4), dust = ridge(vec3(z * 3.4, 12.), 7);
      float lane = smoothstep(.55, 1., .5 + .5 * cos(4. * turn - 1.5)) * smoothstep(.42, .6, rw);
      float clump = fbm(vec3(z * 2.6, 23.), 5), gas = arm * edge * (.06 + 2.2 * fine * fine) * (.4 + 1.2 * grain) * smoothstep(.1, .62, clump + .1);
      gas *= 1. - .55 * lane * smoothstep(.2, .55, dust); gas *= 1. - .5 * smoothstep(.3, .62, dust) * smoothstep(.3, .6, rw);
      vec3 blue = mix(vec3(.27, .3, .66), vec3(.22, .46, .92), smoothstep(.06, .34, gas)); blue = mix(blue, vec3(.42, .86, 1.), smoothstep(.36, .85, gas));
      vec3 warm = mix(vec3(.46, .34, .44), vec3(.95, .74, .78), smoothstep(.12, .6, gas));
      vec3 c = mix(warm, blue, smoothstep(.5, .92, r + .14 * fine)) * gas * 2.3;
      c += vec3(.085, .11, .25) * edge * (.35 + 1.1 * fine) * (.5 + .7 * grain);
      vec2 b = p * rot(-.16); float bar = exp(-pow(length(b / vec2(.2, .37)), 2.) * 1.2), bulge = exp(-pow(r / .5, 2.) * 1.7);
      c = c * (1. - .75 * bulge * smoothstep(.2, .55, dust)) + vec3(1., .8, .68) * bar * 1.9 + vec3(.6, .38, .36) * bulge * (.2 + .7 * fine);
      for (int i = 0; i < 3; i++) { float k = i == 0 ? 90. : i == 1 ? 170. : 300.; vec3 cell = vec3(floor(p * k), float(i)), h = hash3(cell); float d = length(fract(p * k) - .25 - .5 * h.xy);
        c += step(.9 - .3 * arm * edge, h.z) * smoothstep(.34, .0, d) * edge * (i == 0 ? .9 : .7) * mix(vec3(.55, .8, 1.), vec3(1.), h.x) * (.3 + 2.2 * gas); }
      vec3 cell = vec3(floor(p * 7.), 40.), h = hash3(cell); float d = length(fract(p * 7.) - .3 - .4 * h.xy); c += step(.8, h.z) * exp(-d * d * 420.) * vec3(1., .42, .62) * edge * arm * .7;
      color = vec4(1. - exp(-c * 1.25), 1.); }`,
    galaxy: CAM + `uniform sampler2D map; uniform float dim, ghost; uniform vec2 core;
    void main(){ vec2 at = gl_FragCoord.xy; vec3 d = ray(at), c = vec3(0);
      if (ghost < .5) c = stars(normalize(d), 1. / focal) * .55;
      if (d.z < -.001) { vec2 g = eye.xy - d.xy * eye.z / d.z; if (max(abs(g.x), abs(g.y)) < 1.98) { vec3 m = texture(map, g / 4. + .5).rgb; c = c * (1. - min(1., m.b * 2.)) + m; } }
      float k = focal / 660.; vec2 q = (at - core) / k; c += vec3(1., .82, .68) * (.85 * exp(-dot(q, q) / 2100.) + .2 * exp(-length(q) / 80.));
      c *= 1. - .25 * smoothstep(.55, 1.1, length(at / size - .5));
      color = vec4(ghost > .5 ? pow(c, vec3(2.1, 1.9, 1.7)) * 1.35 * dim : c * dim, 1.); }`,

    /* The clouds of a cluster, from -1.7 to 1.7. */
    cloudMap: `uniform vec2 size; uniform vec3 a, b, hot; uniform float seed, shape;
    void main(){ vec2 p = gl_FragCoord.xy / size * 3.4 - 1.7; vec3 q = vec3(p * 1.25, seed);
      vec3 warp = vec3(fbm(q + 3., 5), fbm(q + 11., 5), 0.) - vec3(.5, .5, 0.); float body = fbm(q * 1.5 + warp * 2.1, 6), thin = ridge(q * 2.3 + warp * 2.2 + 5., 8), wisp = ridge(q * 6.5 + warp * 5., 7), lace = ridge(q * 15. + warp * 9., 5);
      float r = length(p * vec2(.82, 1.15)), ring, lit;
      if (shape < .5) { float hole = length((p - vec2(-.02, -.06)) * vec2(1., 1.25)); ring = smoothstep(.06, .4, hole + .3 * warp.x) * smoothstep(1.2, .3, r); }        /* two lobes round a dark heart */
      else if (shape < 1.5) ring = smoothstep(1.05, .1, length((p - vec2(.05, .02)) * rot(-.5) * vec2(.75, 1.5)) + .5 * warp.y);                              /* a bright knot with a tail */
      else ring = smoothstep(1.25, .15, r + .7 * warp.x);
      lit = ring * (thin * .62 + .55 * wisp + .62 * lace * (.3 + wisp)) * smoothstep(.1, .62, thin + .45 * wisp); float glow = smoothstep(1.7, .2, r + .6 * warp.y) * body;
      vec3 c = a * glow * glow * 1.05 + mix(a, b, clamp(body * 1.5 - .3, 0., 1.)) * lit * .62 + hot * pow(clamp(lit * 1.05, 0., 1.4), 2.6) * .85;
      c *= 1. - .6 * smoothstep(.45, .8, fbm(q * 2.3 - warp * 2., 6)) * (1. - ring * .45); c *= .72 + .6 * fbm(q * 22., 4); c *= smoothstep(1.7, 1.25, max(abs(p.x), abs(p.y)));
      color = vec4(c, 1.); }`,
    cluster: CAM + `uniform sampler2D map; uniform vec3 a;
    void main(){ vec3 d = ray(gl_FragCoord.xy), n = normalize(d), c = stars(n, 1. / focal) + stars(n.zxy * vec3(1, -1, 1), 1. / focal) * .8;
      if (d.z < -.001) { vec2 g = eye.xy - d.xy * eye.z / d.z; vec3 m = max(abs(g.x), abs(g.y)) < 1.7 ? texture(map, g / 3.4 + .5).rgb : vec3(0); c += m;
        vec2 deep = eye.xy - d.xy * (eye.z + .5) / d.z; if (max(abs(deep.x), abs(deep.y)) < 3.4) c += a * texture(map, deep / 6.8 + .37).r * .5; }
      color = vec4(c + a * .035, 1.); }`,

    /* One sun or two, a belt of dust, and up to four worlds as lit balls. */
    system: CAM + `uniform vec3 tint; uniform vec4 sun; /* on screen: x, y, radius; w = kind */ uniform vec4 other; uniform vec3 otherTint; uniform vec4 ball[4]; uniform vec4 skin[4]; uniform float time;
    void main(){ vec2 at = gl_FragCoord.xy; vec3 d = ray(at), n = normalize(d), c = stars(n, 1. / focal); float k = focal / 660.;
      c += tint * .05 * fbm(n * 3., 4) + vec3(.02, .03, .05) * .35 * smoothstep(.45, .8, fbm(n * 5. + 9., 6));
      if (d.z < -.001) { vec2 g = eye.xy - d.xy * eye.z / d.z; float r = length(g), belt = smoothstep(.47, .52, r) * smoothstep(.66, .57, r); vec3 cell = vec3(floor(g * 62.), 3.), h = hash3(cell);
        c += belt * step(.62, h.z) * smoothstep(.3 + .2 * h.x, .1, length(fract(g * 62.) - .5 + (h.xy - .5) * .5)) * mix(tint, vec3(.6), .6) * .42 * (.3 + h.y);
        c += tint * exp(-r * r * 3.6) * .2 * (.7 + .6 * noise(vec3(g * 5., 2.))); }
      vec2 q = (at - sun.xy) / k; float l = length(q), R = sun.z / k; vec3 hot = mix(tint, vec3(1.), .82);
      c += tint * (.9 * exp(-max(l - R, 0.) / (R * .5 + 5.)) + .28 * exp(-l / (R * 2.2 + 34.))) + tint * exp(-abs(q.y) / 2.4) * exp(-abs(q.x) / 190.) * .5 + tint * exp(-abs(q.y) / 9.) * exp(-abs(q.x) / 90.) * .28;
      if (sun.w > 1.5 && sun.w < 2.5) { vec2 s = q / R; float in1 = 1. - dot(s, s); if (in1 > 0.) { vec3 m = vec3(s, sqrt(in1)); float f = fbm(m * 4. + vec3(0, 0, time * .02), 5); c = mix(c, mix(tint * .75, vec3(1., .8, .5), f * 1.5 * m.z + .1), smoothstep(0., .06, in1)); } }
      else c = mix(c, hot, smoothstep(R + 1.4, R - 1.4, l));
      if (sun.w > 2.5) { float t = time * .9; for (int i = 0; i < 2; i++) { vec2 b = vec2(cos(t + float(i) * 3.1416), .42 * sin(t + float(i) * 3.1416) + .3 * (float(i) * 2. - 1.)); float al = dot(q, normalize(b)), ac = abs(q.x * normalize(b).y - q.y * normalize(b).x); if (al > 0.) c += tint * exp(-ac / (1.2 + al * .07)) * exp(-al / 150.) * .6; } }
      if (other.z > 0.) { vec2 o = (at - other.xy) / k; float m = length(o); c += otherTint * (.5 * exp(-m / 14.) + exp(-abs(o.y) / 1.3) * exp(-abs(o.x) / 60.) * .4) + smoothstep(other.z + 1., other.z - 1., m); }
      for (int i = 0; i < 4; i++) { if (ball[i].z <= 0.) continue; vec2 s = (at - ball[i].xy) / ball[i].z; float e = 1. - dot(s, s); 
        if (skin[i].w > .5) { vec2 g = s * vec2(1., 3.2) * rot(0.); float rr = length(vec2(s.x + s.y * .35, (s.y - s.x * .12) * 3.6)); if (rr > 1.35 && rr < 2.2 && (e < 0. || s.y < 0.)) c = mix(c, skin[i].rgb * .9, .55 * (.6 + .4 * sin(rr * 40.))); }
        if (e < -.12) continue; vec3 m = vec3(s, sqrt(max(e, 0.))); vec3 toSun = normalize(vec3(sun.xy - ball[i].xy, 60. * k)); 
        float lit = clamp(dot(m, toSun) * 1.25 + .16, .1, 1.); float f = skin[i].w > 0. && skin[i].w < .6 || skin[i].w > .9 ? .6 + .7 * noise(vec3(2., m.y * 9., 1.)) : .45 + 1.1 * fbm(m * 3.2 + skin[i].rgb * 9., 4);
        c = mix(c, skin[i].rgb * f * lit * 1.35, smoothstep(-.02, .06, e)); }
      color = vec4(c, 1.); }`,

    /* A world from low orbit. The edge of the disc was fitted on the frames as a circle. */
    planet: `uniform vec2 size, middle; uniform float focal, wide, spin, seed, kind, glow; uniform vec2 toward; uniform vec3 c1, c2, c3, air, sunTint;
    void main(){ vec2 q = (gl_FragCoord.xy - middle) / focal; vec3 d = normalize(vec3(q, 1.)), C = vec3(toward * sin(wide), cos(wide)); float D = 1. / sin(wide);
      float b = dot(d, C) * D, s = b * b - D * D + 1.; vec3 c = stars(normalize(vec3(d.x, d.z, d.y)), 1. / focal);
      float miss = sqrt(max(0., D * D - b * b)) - 1., day = smoothstep(-.9, .5, dot(normalize(q - toward * -.0 + 1e-4), vec2(.45, .3)) + .35);
      vec3 sun = normalize(vec3(.42, .5, .55)); 
      if (s > 0.) { vec3 n = d * (b - sqrt(s)) - C * D; float rim = 1. - clamp(-dot(n, d), 0., 1.); vec3 p = n; p.xz *= rot(spin); p.xy *= rot(.42); vec3 o = p * 1. + seed;
        vec3 w = vec3(fbm(o * 6., 5), fbm(o * 6. + 5., 5), fbm(o * 6. + 9., 5)) - .5; float land = fbm(o * 9. + w * 2.6, 9), crag = ridge(o * 27. + w * 5., 7), veil = 0.; vec3 g;
        if (kind > 4.5) { float lat = p.y + .05 * (fbm(vec3(p.x * 3., p.y * 14., p.z * 3.) + seed, 5) - .5) + .012 * w.x; float band = fbm(vec3(1.3, lat * 17., seed), 5), eddy = fbm(vec3(p.x * 6., lat * 60., p.z * 6.) + w * 5., 6);
          g = mix(c1, c2, smoothstep(.32, .62, band + .2 * (eddy - .5))); g = mix(g, c3, smoothstep(.5, .8, eddy) * .55); }
        else { float sea = kind == 1. ? smoothstep(.55, .58, land) : kind == 2. ? smoothstep(.36, .39, land) : 1.; g = mix(c1, c2, smoothstep(.32, .62, land + .35 * (crag - .3))); g *= .2 + 1.05 * pow(fbm(o * 50. + w * 12., 7) + .28 * crag, 1.7) * 1.5; g = mix(c3 * (.65 + .5 * land), g, sea);
          if (kind == 3.) { float cr = smoothstep(.05, .0, abs(fbm(o * 9. + w * 4., 6) - .5)); g = mix(g * .6, c3 * 1.9, cr * smoothstep(.62, .4, land)); }
          veil = smoothstep(kind == 1. ? .42 : .47, .72, fbm(o * vec3(13., 24., 13.) + w * 5., 8) + .34 * (fbm(o * vec3(90., 130., 90.) + w * 14., 5) - .5) + .12 * w.y) * glow; }
        float lit = clamp(dot(n, sun) * 1.05 + .34, .05, 1.1) * mix(.42, 1.12, smoothstep(.0, .8, rim)); 
        c = g * lit * sunTint; c = mix(c, mix(vec3(.82, .82, .95), air, .3) * lit * sunTint, veil * .72);
        c = mix(c, air * lit * .9, pow(rim, 5.) * .6 * glow); c += mix(air, vec3(1.), pow(rim, 16.)) * pow(rim, 11.) * 1.7 * glow * smoothstep(.0, .5, lit); }
      else { float a = exp(-miss * 210.) * glow; c = c * (1. - min(1., a)) + mix(air, vec3(1.), exp(-miss * 700.)) * a * 1.35 + air * exp(-miss * 46.) * .2 * glow; }
      color = vec4(c, 1.); }`,

    /* The inside of the violet cloud, and the wheel of Port Vesper. */
    port: `uniform vec2 size, middle; uniform float focal, spin; uniform vec2 at; uniform vec4 only;
    float box(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
    float wheel(vec3 p, out float part){ p.xy *= rot(spin); float r = length(p.xy); vec2 t = vec2(r - 1., p.z); float rim = max(abs(t.x) - .085, abs(t.y) - .15); part = 0.;
      float a = atan(p.y, p.x), k = floor(a / 1.0472 + .5) * 1.0472; vec2 s = p.xy * rot(k); float spoke = max(max(abs(s.y) - .028, abs(p.z) - .04), max(-s.x, s.x - .95));
      float hub = max(r - .15, abs(p.z) - .42), mast = max(r - .035, abs(p.z) - .95), sail = max(max(abs(r - .3) - .1, abs(p.z + .62) - .008), .0 * r); float inner = max(abs(r - .62) - .014, abs(p.z) - .02);
      float d = min(rim, min(spoke, min(hub, min(mast, min(sail, inner))))); if (sail <= d) part = 2.; if (rim <= d) part = 1.; return d * .8; }
    void main(){ vec2 px = gl_FragCoord.xy, u = (px - middle) / focal; vec3 q = vec3(u * 1.25, 4.); vec3 w = vec3(fbm(q * 1.3, 5), fbm(q * 1.3 + 8., 5), .5) - .5;
      float n = fbm(q * 1.6 + w * 2.8, 7), m = fbm(q * 4. + w * 3., 6), l = smoothstep(.95, .05, length((u - vec2(.02, .06)) * vec2(1., 1.15)) + .9 * w.x);
      vec3 c = mix(vec3(.17, .03, .38), vec3(.5, .22, .86), smoothstep(.25, .62, n)); c = mix(c, vec3(.93, .62, 1.), smoothstep(.42, .75, n * .65 + m * .45) * (.35 + .75 * l)); c = mix(c, vec3(1., .9, 1.), pow(l, 2.) * smoothstep(.45, .8, m) * .6); c *= .7 + .5 * l;
      vec2 v = (px - at) / (focal * .135); if (dot(v, v) < 9.) { vec3 o = vec3(v, 5.), d = vec3(0, 0, -1); mat2 A = rot(1.12), B = rot(.55); float t = 0., part = 0., h = 1.; vec3 p;
        for (int i = 0; i < 70; i++) { p = o + d * t; p.yz *= A; p.xy *= B; h = wheel(p, part); if (h < .003 || t > 9.) break; t += h; }
        if (h < .01) { vec2 e = vec2(.004, 0); float z; vec3 g = normalize(vec3(wheel(p + e.xyy, z) - wheel(p - e.xyy, z), wheel(p + e.yxy, z) - wheel(p - e.yxy, z), wheel(p + e.yyx, z) - wheel(p - e.yyx, z))); wheel(p, part);
          vec3 s = normalize(vec3(.3, .6, .7)); s.yz *= A; s.xy *= B; float li = clamp(dot(g, s), 0., 1.); vec3 k = p; k.xy *= rot(spin); float an = atan(k.y, k.x) * 42.;
          vec3 f = vec3(.34, .2, .34) * (.22 + 1.15 * li) + vec3(.16, .05, .26); f *= .78 + .3 * step(.12, fract(an / 6.2832 * 1.7)) * step(.1, fract(k.z * 11.));
          if (part == 1. && hash(vec3(floor(an * 1.6), floor(k.z * 34.), 2.)) > .72) f += vec3(1., .72, .36) * .75; if (part == 2.) f = vec3(.12, .1, .3) + li * vec3(.3, .3, .6); c = mix(c, f, .94); } }
      color = vec4(c, 1.); }`,

    /* On the rim of the wheel, looking along it: the floor climbs until the ceiling hides it. */
    rim: `uniform vec2 size;
    vec2 cell(vec3 p, out vec3 id){ float a = atan(p.x, -p.y) * 62., z = p.z * 62.; id = vec3(floor(a), floor(z), 7.); return vec2(fract(a), fract(z)) - .5; }
    float tall(vec3 id){ if (abs(id.y + .5) < 1. || abs(id.y + .5) > 7.) return 0.; float h = hash(id); return h < .3 ? 0. : .012 + .05 * h * h * smoothstep(8., 2., abs(id.y + .5) - .5 + 0.); }
    void main(){ vec2 q = (gl_FragCoord.xy * 2. - size) / size.y; vec3 o = vec3(0., -.94, .004), d = normalize(vec3(1.9, q.y + .12, q.x)); float t = 0.; vec3 id, p = o, c = vec3(.1, .05, .2); int hit = 0; float roof = 0., was = 0.;
      for (int i = 0; i < 190; i++) { p = o + d * t; float r = length(p.xy), up = 1. - r; vec2 f = cell(p, id); float h = tall(id); if (up < 0.) { hit = 1; break; } if (up < h && max(abs(f.x), abs(f.y)) < .4) { hit = 2; roof = h; break; } if (abs(p.z) > .13) { hit = 3; break; } if (up > .17) { hit = 4; break; } was = t; t += clamp((up - .062) * .5, .0016, .02); }
      if (hit > 2) { float lo = was, hi = t; for (int i = 0; i < 9; i++) { float m = (lo + hi) * .5; vec3 k = o + d * m; if (hit == 3 ? abs(k.z) > .13 : 1. - length(k.xy) > .17) hi = m; else lo = m; } t = hi; p = o + d * t; }
      float a = atan(p.x, -p.y), haze = 1. - exp(-t * .75); vec2 f = cell(p, id);
      if (hit == 1) { bool path = abs(id.y + .5) < 1.; float g = fbm(vec3(a * 300., p.z * 300., 1.), 4); c = path ? vec3(.26, .22, .32) * (.7 + .4 * g) : mix(vec3(.05, .14, .09), vec3(.16, .3, .14), g); c *= .75; if (path) c += vec3(1., .8, .5) * exp(-60. * pow(length(vec2(fract(a * 31.) - .5, (abs(p.z) - .014) * 40.)), 2.)); }
      if (hit == 2) { float up = 1. - length(p.xy); bool top = up > roof - .0022; c = top ? mix(vec3(.1, .2, .12), vec3(.2, .36, .18), hash(id + 5.)) : mix(vec3(.2, .13, .24), vec3(.36, .25, .3), hash(id + 9.)); if (!top) { vec2 w = vec2((abs(f.x) > .385 ? f.y : f.x) * 6., up * 210.); c *= .6 + .6 * smoothstep(0., .03, up); if (hash(vec3(floor(w), id.x + id.y * 9.)) > .52 && abs(fract(w.x) - .5) < .28 && abs(fract(w.y) - .45) < .3) c = mix(vec3(1., .72, .38), vec3(.7, .85, 1.), step(.8, hash(id + floor(w.y)))) * 1.1; } }
      if (hit == 3) { float up = 1. - length(p.xy); c = vec3(.17, .13, .27) * (.6 + .5 * step(.1, fract(a * 24.))); if (up > .05 && up < .13 && fract(a * 12.) > .14) c = mix(vec3(.4, .16, .7), vec3(.95, .7, 1.), smoothstep(.35, .75, fbm(vec3(a * 5., up * 16., 3.), 5))); }
      if (hit == 4) { c = vec3(.14, .12, .22) * (.5 + .7 * step(.12, fract(a * 24.))); c += vec3(1., .94, .86) * smoothstep(.016, .01, abs(p.z)) * 1.5 + vec3(.6, .5, .7) * exp(-abs(p.z) * 40.) * .5; }
      c = mix(c, vec3(.56, .42, .74), haze); c *= 1. - .2 * dot(q * vec2(.4, .7), q * vec2(.4, .7)); color = vec4(c, 1.); }`,

    /* The landscape of the panel: one slow drawing, then kept. */
    view: `uniform vec2 size; uniform float seed, kind, seaAt, rough, fog, starry; uniform vec3 high, low, c1, c2, sunTint, otherTint; uniform vec3 sun, other;
    float ground(vec2 p, int n){ vec3 q = vec3(p * .16, seed); float h = ridge(q, n) * 2.6 * rough + fbm(q * .45 + 4., 4) * 2.4 - 1.5; if (kind == 2.) h = floor(h * 3.2) / 3.2 * .7 + h * .3; if (kind == 3.) h = h * .3 + .4 * fbm(vec3(p.x * .5, p.y * .16, seed), 3); return h; }
    vec3 sky(vec3 d){ float u = max(d.z, 0.); vec3 c = mix(low, high, pow(clamp(u * 2.3, 0., 1.), .6)); float m = fbm(vec3(d.xy / (u + .12) * .5, seed), 6); c = mix(c, mix(low, sunTint, .45), smoothstep(.45, .8, m) * .5 * fog); c += stars(d, .0045) * starry * smoothstep(0., .3, u);
      float a = acos(clamp(dot(d, normalize(sun)), -1., 1.)); float R = length(sun); c += sunTint * (smoothstep(R * .05, R * .044, a) * 1.6 + .5 * exp(-max(a - R * .045, 0.) * 9.) + .7 * exp(-abs(d.z - normalize(sun).z) * 70.) * exp(-abs(d.x - normalize(sun).x) * 3.));
      if (length(other) > .01) { float b = acos(clamp(dot(d, normalize(other)), -1., 1.)), Q = length(other); c += otherTint * (smoothstep(Q * .02, Q * .014, b) * 1.6 + .55 * exp(-b * 26.) + .5 * exp(-abs(d.z - normalize(other).z) * 110.) * exp(-abs(d.x - normalize(other).x) * 6.)); } return c; }
    void main(){ vec2 q = (gl_FragCoord.xy * 2. - size) / size.y; vec3 d = normalize(vec3(q.x, 1.75, q.y + .05)), o = vec3(seed * 7., 0., max(ground(vec2(seed * 7., 0.), 4), seaAt) + .95), c = sky(d), S = normalize(sun);
      if (kind == 5.) { float t = 9.; c = mix(low, high, clamp(q.y * .5 + .5, 0., 1.)); for (int i = 0; i < 9; i++) { float y = -.75 + float(i) * .13, f = 10. - float(i); float h = y + .3 * fbm(vec3(q.x * (.4 + f * .16) + seed, f * 3., seed), 6); float e = smoothstep(h + .02, h - .06, -q.y * .0 + q.y); float j = 8. - float(i); float yy = .32 - float(i) * .16 + .34 * (fbm(vec3(q.x * (.7 + float(i) * .22) + seed * 3., float(i) * 5., q.y * .9), 6) - .5); 
            c = mix(c, mix(mix(low, high, .3), mix(c1, c2, fbm(vec3(q * 3., float(i)) + seed, 5)), float(i) / 8.) * (.55 + .75 * fbm(vec3(q.x * 2.4, q.y * 6., float(i) * 3.), 5)), smoothstep(yy + .03, yy - .1, q.y)); }
        vec3 e = sky(vec3(d.xy, abs(d.z))); c += sunTint * (.9 * exp(-length(q - vec2(S.x / S.y * 1.75, S.z / S.y * 1.75)) * 2.2)); }
      else { float t = .05; bool hit = false; vec3 p; for (int i = 0; i < 150; i++) { p = o + d * t; float h = p.z - max(ground(p.xy, 6), seaAt); if (h < .0016 * t) { hit = true; break; } if (t > 60. || p.z > 5.) break; t += max(h * .42, .004 * t); }
        if (hit) { float e = .003 * t + .006; bool wet = ground(p.xy, 6) < seaAt; vec3 n = normalize(vec3(ground(p.xy - vec2(e, 0), 9) - ground(p.xy + vec2(e, 0), 9), ground(p.xy - vec2(0, e), 9) - ground(p.xy + vec2(0, e), 9), 2. * e)); vec3 g;
          float tex = fbm(vec3(p.xy * 5., p.z * 9.), 6); float sh = 1., s = .06; for (int i = 0; i < 26; i++) { vec3 k = p + S * s; float h = k.z - ground(k.xy, 5); sh = min(sh, 9. * h / s); s += clamp(h, .05, .6); } sh = clamp(sh, 0., 1.);
          float li = clamp(dot(n, S), 0., 1.) * sh, l2 = length(other) > .01 ? clamp(dot(n, normalize(other)), 0., 1.) : 0.;
          if (wet) { n = normalize(vec3((vec2(noise(vec3(p.xy * vec2(9., 22.), 1.)), noise(vec3(p.xy * vec2(9., 22.), 5.))) - .5) * .16, 1.)); vec3 R = reflect(d, n); g = kind == 4. ? mix(c2 * 2.2, c1 * .3, smoothstep(.4, .62, tex)) : sky(R) * .75 + c1 * .1; }
          else { g = mix(c1, c2, clamp(tex * 1.3 - .15 + .4 * (n.z - .6), 0., 1.)) * (.55 + .7 * tex); g = g * (li * sunTint * 1.5 + l2 * otherTint * .35 + mix(high, low, .5) * .42 + .03); if (kind == 4.) g += c2 * 1.6 * smoothstep(.5, .1, p.z - seaAt) * smoothstep(.45, .6, tex); }
          c = mix(g, mix(low, sunTint, .18 + .3 * pow(max(dot(d, S), 0.), 6.)), 1. - exp(-t * .045 * fog)); }
        float a = max(dot(d, S), 0.); c += sunTint * pow(a, 40.) * .35; }
      c = c / (1. + max(max(c.r, c.g), c.b) * .18); c *= 1. - .3 * dot(q * vec2(.36, .7), q * vec2(.36, .7)); color = vec4(pow(max(c, 0.), vec3(.92)), 1.); }`,
  };

  const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  const CLOUDS = {
    red: { a: "#7c1030", b: "#c02e62", hot: "#f4c8f0", shape: 0, seed: 4.2 }, violet: { a: "#4a1478", b: "#b03ce0", hot: "#ffd0ff", shape: 1, seed: 12.4 },
    green: { a: "#1c5a4a", b: "#38b48a", hot: "#d8ffe8", shape: 2, seed: 7.7 }, blue: { a: "#16306e", b: "#3f78d8", hot: "#d8ecff", shape: 2, seed: 21.3 }, gold: { a: "#5c3010", b: "#c07a30", hot: "#ffeccc", shape: 1, seed: 31.9 },
  };
  const SUNS = { orange: "#ff9038", yellow: "#ffc870", red: "#ff5a30", giant: "#ff5a28", blue: "#90b0ff", pulsar: "#9cb8ff", white: "#c8dcff" };
  /* ground a, ground b, sea or cloud, air, how much air; kind: 0 land, 1 land and sea, 2 mostly land, 3 cracks of fire, 5 gas */
  const SKINS = {
    rust: ["#4a2016", "#a85a34", "#6a4030", "#c4c0ff", .85, 0], desert: ["#5c2c18", "#b87448", "#704028", "#e0d0e8", .6, 0], ocean: ["#4a5038", "#a09870", "#0c3c78", "#58c0ff", 1, 1],
    teal: ["#38403c", "#9c8468", "#0a5a60", "#a0e8f0", 1, 1], green: ["#243c2c", "#7ca878", "#3c6450", "#b8f0c8", .9, 0], ice: ["#6c8498", "#e4f0f8", "#5a88b0", "#c0e0ff", .55, 2],
    lava: ["#1c1412", "#4a322a", "#ff6a20", "#ff9a60", .4, 3], ash: ["#1c1c22", "#5c5a62", "#2c2c34", "#7088c0", .12, 0],
    cream: ["#a07850", "#e8d8b8", "#fff0d8", "#ffe8c0", .9, 5], copper: ["#5c2818", "#c87840", "#ffc890", "#ffa060", 1, 5], blue: ["#2c5490", "#8cb8e0", "#e0f0ff", "#90c8ff", 1, 5],
  };
  const VIEWS = { /* sky high, sky low, ground a, ground b, sea level, rough, fog, stars, kind */
    rust: ["#241c20", "#8a6050", "#3c1a12", "#a05838", -9, .9, 1.1, 0, 0], desert: ["#5c4034", "#c89868", "#6a3018", "#d08850", -9, .8, 1.3, 0, 2], ocean: ["#3c5c80", "#b0c0c8", "#30342c", "#7c7860", .15, .75, 1.2, 0, 0],
    teal: ["#1a2c3c", "#c07858", "#2c2824", "#907058", .1, .7, 1.4, .2, 0], green: ["#203830", "#90a878", "#28382c", "#80a070", -9, .8, 1.3, 0, 3], ice: ["#101c34", "#7890b0", "#6880a0", "#f0f8ff", -9, .7, .7, .8, 0],
    lava: ["#180c0c", "#8c3818", "#181012", "#ff6820", -.1, 1, 1, .3, 4], ash: ["#020206", "#101420", "#18181c", "#6c6870", -9, 1, .12, 1, 0], gas: ["#c8a880", "#5c3c34", "#8c6848", "#f0dcb8", 0, 1, 1, 0, 5],
  };

  class Sky {
    constructor(canvas) {
      this.canvas = canvas; this.gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" }); this.programs = {}; this.maps = {}; this.pictures = {};
      if (!this.gl) return;
      this.gl.bindVertexArray(this.gl.createVertexArray());
      this.sharp = this.gl.getExtension("EXT_texture_filter_anisotropic");
      /* Without a graphics card everything here is slow: smaller maps, and app.js starts with fewer pixels. */
      const info = this.gl.getExtension("WEBGL_debug_renderer_info"); this.weak = /swiftshader|llvmpipe|software/i.test(info ? this.gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "");
      canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.lost = true; });
      canvas.addEventListener("webglcontextrestored", () => { this.lost = false; this.programs = {}; this.maps = {}; this.gl.bindVertexArray(this.gl.createVertexArray()); });
    }
    get ready() { return Boolean(this.gl) && !this.lost; }

    use(name, values) {
      const gl = this.gl;
      let p = this.programs[name];
      if (!p) {
        const make = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(name + ": " + gl.getShaderInfoLog(s)); return s; };
        const program = gl.createProgram();
        gl.attachShader(program, make(gl.VERTEX_SHADER, "#version 300 es\nvoid main(){ gl_Position = vec4(float(gl_VertexID % 2) * 4. - 1., float(gl_VertexID / 2) * 4. - 1., 0., 1.); }"));
        gl.attachShader(program, make(gl.FRAGMENT_SHADER, LIB + SHADERS[name])); gl.linkProgram(program); p = this.programs[name] = { program, at: {} };
      }
      gl.useProgram(p.program);
      for (const [k, v] of Object.entries(values)) {
        const at = (p.at[k] ??= gl.getUniformLocation(p.program, k));
        if (v === undefined || at === null) continue;
        if (typeof v === "number") gl.uniform1f(at, v); else if (v.sampler) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, v.sampler); gl.uniform1i(at, 0); }
        else if (v.length > 4) gl.uniform4fv(at, v); else gl["uniform" + v.length + "fv"](at, v);
      }
    }
    paint(name, values, w = this.canvas.width, h = this.canvas.height) { this.use(name, { size: [w, h], ...values }); this.gl.viewport(0, 0, w, h); this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }

    /* Draws once into a texture with smaller copies, for the distance. */
    map(key, name, side, values) {
      if (this.maps[key]) return this.maps[key];
      if (this.weak) side /= 2;
      const gl = this.gl, t = gl.createTexture(), f = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, side, side, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (this.sharp) gl.texParameterf(gl.TEXTURE_2D, this.sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); this.paint(name, values, side, side);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D);
      return (this.maps[key] = t);
    }

    /* cam: { eye, yaw, pitch, focal, middle } in pixels of the page; k: pixels of the canvas for each. */
    lens(cam, k) { return { eye: cam.eye, yaw: cam.yaw, pitch: cam.pitch, focal: cam.focal * k, middle: [cam.middle[0] * k, this.canvas.height - cam.middle[1] * k] }; }
    flip([x, y], k) { return [x * k, this.canvas.height - y * k]; }

    galaxy(cam, k, core, ghost = 0, dim = 1) { if (this.ready) this.paint("galaxy", { ...this.lens(cam, k), map: { sampler: this.map("galaxy", "galaxyMap", 2048, {}) }, core: this.flip(core, k), ghost, dim }); }
    cluster(cam, k, name) { if (!this.ready) return; const c = CLOUDS[name], v = { a: hex(c.a), b: hex(c.b), hot: hex(c.hot), seed: c.seed, shape: c.shape }; this.paint("cluster", { ...this.lens(cam, k), a: v.a, map: { sampler: this.map(name, "cloudMap", 1536, v) } }); }
    system(cam, k, s, places, time) {
      if (!this.ready) return;
      const ball = new Float32Array(16), skin = new Float32Array(16), kinds = { giant: 2, pulsar: 3 };
      places.worlds.forEach((p, i) => { const c = SKINS[p.world.tint || p.world.type] || SKINS.ash, col = hex(c[1]).map((x, j) => x * .7 + hex(c[2])[j] * .3); ball.set([...this.flip(p.at, k), p.radius * k, 0], i * 4); skin.set([...col, p.world.rings ? 1 : p.world.type === "gas" ? .3 : 0], i * 4); });
      const o = places.other;
      this.paint("system", { ...this.lens(cam, k), tint: hex(SUNS[s.star.kind]), sun: [...this.flip(places.sun, k), places.sunRadius * k, kinds[s.star.kind] || 1], other: o ? [...this.flip(o, k), 3.4, 0] : [0, 0, 0, 0], otherTint: hex(SUNS[s.second ? s.second.kind : "white"]), ball, skin, time });
    }
    planet(w, s, box, k, wide, spin) {
      if (!this.ready) return;
      const c = SKINS[w.tint || w.type], sun = hex(SUNS[s.star.kind]).map((x) => .74 + .26 * x);
      this.paint("planet", { middle: this.flip(box.middle, k), focal: box.focal * k, wide, toward: box.toward, spin, seed: w.seed * 3.7, kind: c[5], c1: hex(c[0]), c2: hex(c[1]), c3: hex(c[2]), air: hex(c[3]), glow: c[4], sunTint: sun });
    }
    port(box, k, spin) { if (this.ready) this.paint("port", { middle: this.flip(box.middle, k), focal: box.focal * k, at: this.flip(box.port, k), spin }); }

    /* One slow drawing, taken out of WebGL and kept. */
    still(key, name, values, w = 512) {
      if (this.pictures[key]) return this.pictures[key];
      const h = w / 2, c = document.createElement("canvas"), pen = c.getContext("2d"); c.width = w; c.height = h;
      if (!this.ready) { pen.fillStyle = "#101828"; pen.fillRect(0, 0, w, h); return c; }
      const gl = this.gl, t = gl.createTexture(), f = gl.createFramebuffer(), data = new Uint8Array(w * h * 4);
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      this.paint(name, values, w, h); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t);
      const image = pen.createImageData(w, h); for (let y = 0; y < h; y++) image.data.set(data.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
      pen.putImageData(image, 0, 0);
      return (this.pictures[key] = c);
    }
    rim() { return this.still("rim", "rim", {}); }
    /* The picture of a world, drawn the first time it is asked for. */
    view(w, s, wide = 512) {
      const v = VIEWS[w.type] || VIEWS.ash, tint = w.type === "gas" ? SKINS[w.tint] : null, size = Math.min(2.6, .55 + .5 * Math.sqrt(s.star.light) / w.orbit * (s.star.kind === "red" ? 3 : 1)) * (s.star.kind === "giant" ? 1.5 : 1), low = w.locked && w.type !== "lava" ? .1 : .24;
      const dir = (x, z, k) => { const l = Math.hypot(x, 1, z); return [x / l * k, k / l, z / l * k]; }, dark = s.star.kind === "pulsar" || s.star.kind === "white";
      const values = { seed: w.seed * 1.37, kind: v[8], seaAt: v[4], rough: v[5], fog: v[6], starry: v[7], high: hex(tint ? tint[1] : v[0]), low: hex(tint ? tint[0] : v[1]), c1: hex(tint ? tint[0] : v[2]), c2: hex(tint ? tint[1] : v[3]),
        sunTint: hex(SUNS[s.star.kind]).map((x) => (.3 + .7 * x) * (dark ? .5 : 1)), sun: dir(((w.seed * 37) % 100) / 100 * .9 - .55, low, size), otherTint: s.second ? hex(SUNS[s.second.kind]) : [0, 0, 0], other: s.second ? dir(.42, .3, 1) : [0, 0, 0] };
      return this.still(w.id + wide, "view", values, wide);
    }
  }
  window.SKY = { Sky, SUNS, SKINS, hex };
})();
