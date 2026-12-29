"use strict";
/* The picture that sound makes. Everything is a glass shell: added light, no surface hides another.
   It is only seen where a wave passes: each wave is a sphere with a hard front, so it draws arcs on floors and walls.
   A second pass "destroys" the picture: streaks from a centre, shaken lines, grain, and colour fringes. */
(function () {
  const FLOAT = 16, WAVES = 5;
  const HEAD = `#version 300 es
precision highp float;`;
  const LIGHT = `uniform vec4 uWave[${WAVES}]; uniform float uAmp[${WAVES}]; uniform vec3 uEye; uniform float uTime, uBase;
float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float light(vec3 p, vec3 n){ float s = uBase; for (int i = 0; i < ${WAVES}; i++) { if (uAmp[i] <= 0.) continue; vec3 d = uWave[i].xyz - p; float r = length(d) + .01, f = uWave[i].w - r; s += uAmp[i] * smoothstep(0., .1, f) * (.34 + 2. * exp(-f * .55) + .9 * exp(-f * f * 30.)) * (.3 + .7 * abs(dot(n, d / r))) / (1. + r * r * .016 / max(1., uAmp[i] * uAmp[i])); } return s; }
float haze(vec3 p){ float d = length(p - uEye); return exp(-d * .052) * smoothstep(.4, 2.4, d); }`;
  const SHELL_VS = `${HEAD}
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in vec4 m0; layout(location = 3) in vec4 m1; layout(location = 4) in vec4 m2; layout(location = 5) in vec4 aM;
uniform mat4 uVP; out vec3 vW, vN, vQ, vH; flat out vec3 vL; flat out vec4 vM;
void main(){ vec4 p = vec4(aP, 1); vW = vec3(dot(m0, p), dot(m1, p), dot(m2, p)); vH = vec3(length(vec3(m0.x, m1.x, m2.x)), length(vec3(m0.y, m1.y, m2.y)), length(vec3(m0.z, m1.z, m2.z)));
  vec3 n = aN / vH; vN = vec3(dot(m0.xyz / vH, aN), dot(m1.xyz / vH, aN), dot(m2.xyz / vH, aN)); vQ = aP * vH; vL = aN; vM = aM; gl_Position = uVP * vec4(vW, 1); }`;
  const SHELL_FS = `${HEAD}
${LIGHT}
uniform int uTube; in vec3 vW, vN, vQ, vH; flat in vec3 vL; flat in vec4 vM; out vec4 o;
void main(){ vec3 n = normalize(vN), v = normalize(uEye - vW); float mist = haze(vW); if (mist < .004) discard; float far = length(uEye - vW), w = .011 + far * .0016; vec2 q, h;
  if (uTube == 1) { q = vec2(0., vQ.y); h = vec2(9., vH.y); } else if (abs(vL.x) > .5) { q = vQ.zy; h = vH.zy; } else if (abs(vL.y) > .5) { q = vQ.xz; h = vH.xz; } else { q = vQ.xy; h = vH.xy; }
  vec2 d = h - abs(q); float e = min(d.x, d.y), edge = exp(-e * e / (w * w)) * min(1., .02 / w + .25), seed = vM.w, face = 1. - abs(dot(n, v));
  if (vM.z > 0.) { float b = q.y / vM.z, l = abs(fract(b) - .5) * vM.z; edge += .3 * exp(-l * l / (w * w)) * min(1., .02 / w); if (uTube == 0) { float m = abs(fract(q.x / (vM.z * 4.) + .5 * mod(floor(b + .5), 2.)) - .5) * vM.z * 4.; edge += .12 * exp(-m * m / (w * w)); } }
  float g = n2(q * vec2(1.1, 3.1) + seed) * .62 + n2(q * vec2(7., 19.) + seed * 1.7) * .38, fill = vM.x * (.26 + 1.7 * g * g) * (.75 + 1.1 * face * face);
  if (vM.z < 0.) { float a = n2(vW.xz * 1.6 + uTime * .5) + .5 * n2(vW.xz * 4.1 - uTime * .8); edge = 0.; fill = .05 + .6 * smoothstep(.10, .0, abs(a - .75)); }
  float x = (fill + vM.y * edge * (.06 + 1.05 * g * g)) * light(vW, n) * mist * 1.35; o = vec4(x); }`;
  const BODY_VS = `${HEAD}
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; uniform mat4 uVP; uniform vec4 uAt; uniform vec2 uTurn; uniform float uTime; out vec3 vW, vN, vP;
void main(){ vec3 p = aP; p.x += sin(uTime * 1.1 + uAt.x) * .02 * p.y; p.z += cos(uTime * .8 + uAt.x * 2.) * .016 * p.y; vP = aP; p *= uAt.w;
  vW = vec3(uTurn.x * p.x - uTurn.y * p.z, p.y, uTurn.y * p.x + uTurn.x * p.z) + uAt.xyz; vN = vec3(uTurn.x * aN.x - uTurn.y * aN.z, aN.y, uTurn.y * aN.x + uTurn.x * aN.z); gl_Position = uVP * vec4(vW, 1); }`;
  /* A shell: bright where it is seen from the side, clear in the middle, with the folds of the clothes as threads. */
  const BODY_FS = `${HEAD}
${LIGHT}
uniform float uGlow; uniform vec4 uAt; in vec3 vW, vN, vP; out vec4 o;
void main(){ vec3 v = normalize(uEye - vW), n = normalize(vN); float a = n2(vP.xy * vec2(11., 6.) + vP.z * 5. + uAt.x), b = n2(vP.zy * vec2(13., 8.) - vP.x * 4. + uAt.x * 3.);
  n = normalize(n + (vec3(a, b, a * b) - .45) * .55); float f = 1. - abs(dot(n, v)), fold = smoothstep(.09, 0., abs(a - b)) * smoothstep(1.7, 1.2, vP.y);
  float x = (.10 + 1.7 * pow(f, 1.9) + .30 * fold) * (.42 + .8 * light(vW, n)) * uGlow * haze(vW); o = vec4(x); }`;
  const POST_VS = `${HEAD}
out vec2 vU; void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; vU = p; gl_Position = vec4(p * 2. - 1., 0, 1); }`;
  const POST_FS = `${HEAD}
uniform sampler2D uPic; uniform vec2 uMid; uniform float uStreak, uShake, uSeed, uGain, uWhite, uFringe, uAspect, uGrain, uMist; in vec2 vU; out vec4 o;
float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
/* Colour of each brightness: the medians of BUF 011 to 020. */
const float X[12] = float[](0.000, 0.020, 0.080, 0.165, 0.240, 0.340, 0.455, 0.540, 0.640, 0.750, 0.870, 1.000);
const vec3 C[12] = vec3[](vec3(0, 0, 0.008), vec3(0, 0.024, 0.024), vec3(0.004, 0.039, 0.063), vec3(0.024, 0.086, 0.184), vec3(0.031, 0.145, 0.318), vec3(0.055, 0.216, 0.431), vec3(0.118, 0.314, 0.549), vec3(0.224, 0.424, 0.655), vec3(0.369, 0.557, 0.761), vec3(0.533, 0.702, 0.851), vec3(0.749, 0.859, 0.925), vec3(0.91, 0.937, 0.949));
vec3 ramp(float x){ for (int i = 1; i < 12; i++) if (x <= X[i]) return mix(C[i - 1], C[i], (x - X[i - 1]) / (X[i] - X[i - 1])); return C[11]; }
void main(){ vec2 u = vU; float band = floor(u.y * 70.); u.x += uShake * (step(.96, h1(vec2(band, uSeed))) * (h1(vec2(band, uSeed + 3.)) - .5) * .03);
  vec2 d = u - uMid; float r = length(d * vec2(uAspect, 1.)) / uAspect, dither = h1(gl_FragCoord.xy * .37 + fract(uSeed)); vec3 s = vec3(0), sharp = vec3(0), k = 1. + vec3(.022, 0., -.022) * uFringe * smoothstep(.12, .6, r);
  float ray = .5 + n2(vec2(atan(d.y, d.x) * 7., uSeed)); 
  for (int i = 0; i < 12; i++) { float t = 1. - uStreak * ray * r * (float(i) + dither) / 12.; s += vec3(texture(uPic, uMid + d * t * k.r).r, texture(uPic, uMid + d * t).r, texture(uPic, uMid + d * t * k.b).r); }
  sharp = vec3(texture(uPic, uMid + d * k.r).r, texture(uPic, u).r, texture(uPic, uMid + d * k.b).r); s = mix(s / 12., sharp, .5 * smoothstep(.55, .1, r) + .12);
  s += uMist * (n2(vec2(atan(d.y, d.x) * 3., r * 3.) + uSeed) * n2(u * vec2(3., 14.) + uSeed)); 
  vec3 x = 1. - exp(-s * uGain); x = pow(x, vec3(.86)); float g = (h1(gl_FragCoord.xy + fract(uSeed * 7.) * 91.) - .5) * uGrain; x = clamp(x + g * (.35 + .5 * x), 0., 1.);
  vec3 c = vec3(ramp(x.r).r, ramp(x.g).g, ramp(x.b).b); o = vec4(mix(c, vec3(.972, .972, .941), uWhite), 1); }`;

  function program(gl, vs, fs) {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace("[0]", "")] = gl.getUniformLocation(p, a.name); } return { p, u };
  }
  /* A cube and a tube without lids, both from -1 to 1: position, normal. */
  function cube() { const v = []; for (const a of [0, 1, 2]) for (const s of [-1, 1]) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0], n = [0, 0, 0]; p[a] = n[a] = s; p[(a + 1) % 3] = i * s; p[(a + 2) % 3] = j; v.push(...p, ...n); } return new Float32Array(v); }
  function tube(k = 12) { const v = []; for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2, b = (i + 1) / k * Math.PI * 2; for (const [t, y] of [[a, -1], [b, -1], [b, 1], [a, -1], [b, 1], [a, 1]]) v.push(Math.cos(t), y, Math.sin(t), Math.cos(t), 0, Math.sin(t)); } return new Float32Array(v); }
  function buffer(gl, data, type = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, use); return b; }
  /* Camera of an ear. f is the focal length in half widths; a tall window gets a longer one, so that it is not a fish-eye. */
  function camera({ x, y, z, yaw = 0, pitch = 0, roll = 0, fov = 80 }, aspect, near = .08, far = 140) {
    const f = Math.max(1 / Math.tan(fov * Math.PI / 360), 1.15 / aspect), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), F = [sy * cp, sp, -cy * cp], R0 = [cy, 0, sy], U0 = [-sy * sp, cp, cy * sp], c = Math.cos(roll), s = Math.sin(roll), R = R0.map((v, i) => v * c + U0[i] * s), U = U0.map((v, i) => v * c - R0[i] * s), g = f * aspect, A = (far + near) / (near - far), B = 2 * far * near / (near - far), dot = (a) => -(a[0] * x + a[1] * y + a[2] * z);
    const m = new Float32Array([R[0] * f, U[0] * g, -F[0] * A, F[0], R[1] * f, U[1] * g, -F[1] * A, F[1], R[2] * f, U[2] * g, -F[2] * A, F[2], dot(R) * f, dot(U) * g, -dot(F) * A + B, dot(F)]);
    return { m, eye: [x, y, z], to: (X, Y, Z) => { const w = m[3] * X + m[7] * Y + m[11] * Z + m[15]; return [(m[0] * X + m[4] * Y + m[8] * Z + m[12]) / w, (m[1] * X + m[5] * Y + m[9] * Z + m[13]) / w, w]; } };
  }
  function create(gl, data) {
    const half = !!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float"), shell = program(gl, SHELL_VS, SHELL_FS), body = program(gl, BODY_VS, BODY_FS), post = program(gl, POST_VS, POST_FS), none = gl.createVertexArray(), bodies = {}, targets = new Map();
    const shapes = [[cube(), data.boxes, data.boxAt], [tube(), data.tubes, data.tubeAt]].map(([v, list, at]) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buffer(gl, v); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); } const own = buffer(gl, list); for (let i = 2; i < 6; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } return { vao, own, at, n: v.length / 6 }; });
    const sea = buffer(gl, new Float32Array(FLOAT), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    const point = (buf, first) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); for (let i = 0; i < 4; i++) gl.vertexAttribPointer(i + 2, 4, gl.FLOAT, false, FLOAT * 4, (first * FLOAT + i * 4) * 4); };
    function mesh(name, { pos, idx }) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buffer(gl, pos); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); } buffer(gl, idx, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); bodies[name] = { vao, n: idx.length }; }
    function target(name, w, h) { let t = targets.get(name); if (t && t.w === w && t.h === h) return t; if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); } const tex = gl.createTexture(), fbo = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, half ? gl.RGBA16F : gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); t = { tex, fbo, w, h }; targets.set(name, t); return t; }
    const wave = new Float32Array(WAVES * 4), amp = new Float32Array(WAVES);
    /* scene: { rows: [[first place, last place] …], bodies, waves: [[x, y, z, front, strength] …], sea, time, base } */
    function draw(view, scene, look, out) {
      const [w, h] = out.pic, t = target(out.name, w, h), cam = camera(view, out.w / out.h); wave.fill(0); amp.fill(0); scene.waves.slice(0, WAVES).forEach((q, i) => { wave.set(q.slice(0, 4), i * 4); amp[i] = q[4]; });
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      const common = ({ p, u }) => { gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, cam.m); gl.uniform3fv(u.uEye, cam.eye); gl.uniform4fv(u.uWave, wave); gl.uniform1fv(u.uAmp, amp); gl.uniform1f(u.uTime, scene.time); gl.uniform1f(u.uBase, scene.base ?? .05); };
      common(shell); shapes.forEach((s, i) => { gl.bindVertexArray(s.vao); gl.uniform1i(shell.u.uTube, i); if (i) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); for (const [a, b] of scene.rows) { const from = s.at[a], n = s.at[b + 1] - from; if (n > 0) { point(s.own, from); gl.drawArraysInstanced(gl.TRIANGLES, 0, s.n, n); } } });
      if (scene.sea > view.y - 60 && scene.sea > -.5) { gl.bindVertexArray(shapes[0].vao); gl.uniform1i(shell.u.uTube, 0); gl.bindBuffer(gl.ARRAY_BUFFER, sea); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array([60, 0, 0, view.x, 0, .01, 0, scene.sea, 0, 0, 40, view.z - 10, .1, 0, -1, 0])); point(sea, 0); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, 1); }
      gl.disable(gl.CULL_FACE); common(body); for (const b of scene.bodies) { const m = bodies[b.mesh]; if (!m) continue; gl.bindVertexArray(m.vao); gl.uniform4f(body.u.uAt, b.x, b.y, b.z, b.size); gl.uniform2f(body.u.uTurn, Math.cos(b.yaw), Math.sin(b.yaw)); gl.uniform1f(body.u.uGlow, b.glow ?? 1); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); }
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, out.fbo || null); gl.viewport(out.x || 0, out.y || 0, out.w, out.h); gl.useProgram(post.p); gl.bindVertexArray(none); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.tex); const u = post.u; gl.uniform1i(u.uPic, 0); gl.uniform2f(u.uMid, ...(look.mid || [.5, .5]));
      for (const [k, v] of [["uStreak", look.streak ?? .3], ["uShake", look.shake ?? 1], ["uSeed", look.seed ?? 0], ["uGain", look.gain ?? 1.2], ["uWhite", look.white ?? 0], ["uFringe", look.fringe ?? 1], ["uAspect", out.w / out.h], ["uGrain", look.grain ?? .16], ["uMist", look.mist ?? .1]]) gl.uniform1f(u[k], v);
      gl.enable(gl.SCISSOR_TEST); gl.scissor(out.x || 0, out.y || 0, out.w, out.h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.bindVertexArray(null); return cam;
    }
    return { draw, mesh, ready: (n) => n in bodies };
  }
  const ECHO = { create, camera, program, cube, buffer, WAVES }; if (typeof module !== "undefined") module.exports = ECHO; else window.UNDERTONE_ECHO = ECHO;
})();
