"use strict";
/* A small renderer (WebGL 2): one lamp with shadows, planks and metal made of noise, patches of sun, and the
   glass of the monitor. It draws the zones that room.js builds. No libraries, no pictures from files. */
(function (root) {
  const G = root.NEST_GEO;
  const VERT = `#version 300 es
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec3 aM; layout(location=4) in vec3 aL; layout(location=5) in vec2 aU;
  uniform mat4 uView, uZone, uPart, uSun; out vec3 vP, vN, vC, vL, vW, vS; out vec2 vU; flat out vec3 vM; invariant gl_Position;
  void main(){ vec4 p = uPart * vec4(aP, 1.); vP = p.xyz; vN = mat3(uPart) * aN; vC = aC; vM = aM; vL = aL; vU = aU; vec4 s = uSun * p; vS = s.xyz * .5 + .5; vec4 w = uZone * p; vW = w.xyz; gl_Position = uView * w; }`;
  const FRAG = `#version 300 es
  precision highp float; precision highp sampler2DShadow; precision mediump sampler3D; uniform sampler3D uNoise;
  in vec3 vP, vN, vC, vL, vW, vS; in vec2 vU; flat in vec3 vM; out vec4 o;
  uniform vec3 uEye, uL, uAmb, uKey, uGlowP[3], uGlowC[3]; uniform vec4 uPatch[8]; uniform float uPatchV[8], uBase, uFade;
  uniform sampler2D uFlat, uAtlas, uRadar, uSky; uniform sampler2DShadow uShade;
  uniform vec4 uTube; uniform vec4 uGlare; uniform float uBand, uFlash, uDot, uEdge;
  float noise(vec3 p){ vec3 i = floor(p), f = p - i; return texture(uNoise, (i + f * f * (3. - 2. * f) + .5) / 32.).r; }
  float fbm(vec3 p){ return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }
  /* The glass. vL is the place on it, in px of the frame when the camera is near. The bend was fitted to the frames. */
  vec3 tube(){
    vec2 p = vec2(319.5, 248.) + vL.xy * vec2(3.117, -3.117), c = vec2(311.6, 252.1), q = (p - c) / 320.; float r = dot(q, q); vec2 f = c + (p - c) * (1. + .00433 * r + .03046 * r * r);
    float open = uTube.x, half_ = 268. * open, dy = abs(p.y - 248.), lit = open > 0. ? 1. - smoothstep(half_, half_ + 2.5, dy) : 0.;
    vec2 uv = (f + 20.) / vec2(680., 520.);
    float y = f.y - uBand; float band = uTube.y * step(0., y) * step(y, 100.);
    vec3 base = mix(vec3(0., .231, .027), vec3(0., .286, 0.), band);
    base = mix(base, vec3(.02, .47, .1), uTube.z); base = mix(base, vec3(.32, 1., .47), uFlash);
    vec2 e = abs(vL.xy) / vec2(107., 85.); float edge = pow(pow(e.x, 3.2) + pow(e.y, 3.2), 1. / 3.2);
    base *= 1. - uEdge * smoothstep(.72, 1., edge) * .7;
    float i = texture(uFlat, uv).r, g = textureLod(uFlat, uv, 2.6).r * .5 + textureLod(uFlat, uv, 4.2).r * .5;
    vec3 col = mix(base, vec3(.01, .973, .02), clamp(i, 0., 1.)) + vec3(0., .2, .015) * g;
    col = mix(vec3(.006, .008, .007), col, lit);
    float d = length((p - vec2(319.5, 248.)) * vec2(1. - .9 * uDot, 1.)); if (uDot > 0.) col += vec3(.85, 1., .9) * (exp(-d * d / 90.) * 1.6 + exp(-d * d / 900.) * .4) * smoothstep(0., .2, uDot);
    vec2 a = p - uGlare.xy; a = mat2(.94, -.34, .34, .94) * a; float s = exp(-dot(a / vec2(uGlare.z, uGlare.z * .62), a / vec2(uGlare.z, uGlare.z * .62)) * 1.4) * uGlare.w;
    return col + s * mix(vec3(.75), vec3(.42, .43, .4) * 1.05, lit);
  }
  void main(){
    vec3 n = normalize(vN); vec3 v = normalize(uEye - vP); if (dot(n, v) < 0.) n = -n; int k = int(vM.x + .5); vec3 c = vC; float spec = vM.y, em = vM.z, al = 1.;
    if (k == 4) { o = vec4(tube() * uFade, 1.); return; }
    if (k == 5) { o = vec4(c * em * uFade, 1.); return; }
    if (k == 7) { o = vec4(texture(uSky, vU).rgb * uFade, 1.); return; }
    if (k == 10) { float d = length(vU * 2. - 1.); o = vec4(c * em * pow(max(0., 1. - d), 1.8) * uFade, 0.); return; }
    if (k == 1) { float g = fbm(vec3(vL.x * .09, vL.y * .006, vL.z * .09) + vC * 40.), r = fbm(vec3(vL.x * .33, vL.y * .02, vL.z * .3)), kn = smoothstep(.8, .87, noise(vec3(vL.x * .06, vL.y * .02, 3. + vC.r * 90.))); c *= .5 + .7 * g + .32 * (r - .5); c *= 1. - .62 * kn; }
    else if (k == 2) { float g = fbm(vL * .03 + vC * 9.), r = noise(vec3(vL.x * .012, vL.y * .4, vL.z * .4)); c *= .66 + .46 * g + .14 * r; }
    else if (k == 3) { vec4 t = texture(uAtlas, vU); if (t.a < .5) discard; c = t.rgb; }
    else if (k == 6) { vec4 t = texture(uRadar, vU); o = vec4(t.rgb * uFade, 1.); return; }
    else if (k == 0) c *= .84 + .3 * fbm(vL * .05 + 5.);
    else if (k == 11) c *= .45 + 1.1 * fbm(vL * .016 + 11.) * (.7 + .5 * noise(vL * .11));
    float sh = 0.; vec3 q = vS; if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1. && q.z < 1.) { for (int i = 0; i < 4; i++) sh += texture(uShade, vec3(q.xy + (vec2(i & 1, i >> 1) - .5) * .0011, q.z - .0022)); sh *= .25; } else sh = 1.;
    float m = uBase; for (int i = 0; i < 8; i++) { vec2 d = (vP.xy - uPatch[i].xy) / uPatch[i].zw; m += uPatchV[i] * exp(-pow(dot(d, d), 1.7)); }
    m *= .75 + .5 * noise(vec3(vP.xy * .02, 1.));
    float dif = max(0., dot(n, uL)); vec3 hv = normalize(uL + v);
    vec3 col = c * (uAmb * (.62 + .38 * n.y) + uAmb * .55 * max(0., dot(n, v)) + uKey * m * dif * sh);
    float gl = k == 2 ? 26. : 44.; col += spec * uKey * (m * sh * .8 + .1) * pow(max(0., dot(n, hv)), gl);
    if (spec > .3) { vec3 rf = reflect(-v, n); col += spec * c * (.34 * smoothstep(.15, .95, rf.y) + .1 * smoothstep(-.2, -.9, rf.y) + .2 * smoothstep(.55, .95, rf.x)) * (uAmb * 2.4 + uKey * .12); }
    for (int i = 0; i < 3; i++) { vec3 d = uGlowP[i] - vP; float r = dot(d, d); col += (k == 8 ? .3 : 1.) * uGlowC[i] * (c * .8 + .06 + spec * .35 * pow(max(0., dot(n, normalize(normalize(d) + v))), 20.)) * max(0., .25 + .75 * dot(n, normalize(d))) * 9000. / (r + 5000.); }
    if (k == 8) { vec2 e = abs(vL.xy) / vec2(107., 85.); float edge = pow(pow(e.x, 3.2) + pow(e.y, 3.2), 1. / 3.2), low = smoothstep(.25, -.95, vL.y / 85.); col = mix(vec3(dot(col, vec3(.34))) * vec3(.98, 1., 1.03), col, .25) * mix(.42, 1.35, low); col = mix(min(col, vec3(.7, .7, .69)), vec3(.36, .95, .36), smoothstep(1.095, 1.01, edge) * smoothstep(-.12, -.7, vL.y / 85.) * em * uTube.x * (1. - uFlash) * .92); }
    col += c * (k == 0 || k == 2 ? em : 0.);
    if (k == 9) { float fr = pow(1. - abs(dot(n, v)), 2.2); al = em + spec * fr; o = vec4((c * al) * uFade, al); return; }
    o = vec4(col * uFade, al);
  }`;
  const SV = `#version 300 es
  layout(location=0) in vec3 aP; uniform mat4 uSun, uPart; void main(){ gl_Position = uSun * uPart * vec4(aP, 1.); }`, SF = `#version 300 es
  precision mediump float; void main(){}`;
  const DV = `#version 300 es
  layout(location=0) in vec3 aP; uniform mat4 uView, uZone, uPart; invariant gl_Position; void main(){ vec4 p = uPart * vec4(aP, 1.); vec4 w = uZone * p; gl_Position = uView * w; }`;

  const hex = (c) => (Array.isArray(c) ? c : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255));
  /* Collects faces with their paint. Groups that move have their own list. */
  class Zone {
    constructor(look) { this.look = look; this.parts = new Map(); this.matrix = G.I(); }
    part(name) { let p = this.parts.get(name); if (!p) this.parts.set(name, p = { name, data: [], cut: [], m: G.I(), on: true, cast: true }); return p; }
    /* faces, { c: colour, k: kind, s: shine, e: light of its own, uv }, matrices ... The place before the matrices drives the grain. */
    add(name, faces, mat, ...ms) {
      const p = this.part(name), out = mat.k === 3 ? p.cut : p.data, col = hex(mat.c ?? "#888888"), par = [mat.k ?? 0, mat.s ?? 0, mat.e ?? 0], m = G.mul(G.I(), ...ms), jit = mat.j ? (p.data.length * .618 % 1 - .5) * mat.j : 0;
      for (const f of faces) for (const t of G.triangles(f)) for (const i of t) { const q = f.p[i]; out.push(...G.point(m, q), ...G.dir(m, f.n[i]), col[0] + jit, col[1] + jit, col[2] + jit, ...par, ...q, ...(f.uv ? f.uv[i] : [0, 0])); }
      return this;
    }
  }
  const quad = (w, h, uv = [0, 0, 1, 1]) => [{ p: [[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], n: Array(4).fill([0, 0, 1]), uv: [[uv[0], uv[3]], [uv[2], uv[3]], [uv[2], uv[1]], [uv[0], uv[1]]] }];

  function start(canvas) {
    const probe = document.createElement("canvas").getContext("webgl2"), info = probe?.getExtension("WEBGL_debug_renderer_info"), soft = !!info && /swiftshader|llvmpipe|software|basic render/i.test(probe.getParameter(info.UNMASKED_RENDERER_WEBGL)); probe?.getExtension("WEBGL_lose_context")?.loseContext();
    const gl = canvas.getContext("webgl2", { antialias: !soft, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const program = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
    let main, shade, first; try { main = program(VERT, FRAG); shade = program(SV, SF); first = program(DV, SF); } catch (e) { console.warn(e); return null; }
    const textures = {};
    /* pictures drawn in 2D: unit, canvas, small copies */
    function picture(name, unit, source, mip) {
      let t = textures[name]; gl.activeTexture(gl.TEXTURE0 + unit);
      if (!t) { t = textures[name] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    }
    { const n = new Uint8Array(32768); let q = 9; for (let i = 0; i < n.length; i++) { q = (q * 16807) % 2147483647; n[i] = q >> 9; } gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_3D, gl.createTexture()); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R8, 32, 32, 32); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, 32, 32, 32, gl.RED, gl.UNSIGNED_BYTE, n); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }
    const SIZE = soft ? 1024 : 2048;
    function build(zone) {
      for (const p of zone.parts.values()) {
        p.solid = p.data.length / 17; p.data = p.data.concat(p.cut); p.cut = null;
        p.vao = gl.createVertexArray(); gl.bindVertexArray(p.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p.data), gl.STATIC_DRAW);
        let off = 0; [3, 3, 3, 3, 3, 2].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 68, off * 4); off += n; }); p.count = p.data.length / 17; p.data = null;
      }
      const [x0, y0, z0, x1, y1, z1] = zone.look.bounds, L = zone.L = G.norm(zone.look.sun), side = G.norm(G.cross([0, 1, 0], L)), up = G.cross(L, side), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) [side, up, L].forEach((a, i) => { const d = a[0] * x + a[1] * y + a[2] * z; lo[i] = Math.min(lo[i], d); hi[i] = Math.max(hi[i], d); });
      const k = [0, 1, 2].map((i) => 2 / (hi[i] - lo[i])), t = [0, 1, 2].map((i) => -(hi[i] + lo[i]) / (hi[i] - lo[i]));
      zone.sun = [side[0] * k[0], up[0] * k[1], -L[0] * k[2], 0, side[1] * k[0], up[1] * k[1], -L[1] * k[2], 0, side[2] * k[0], up[2] * k[1], -L[2] * k[2], 0, t[0], t[1], -t[2], 1];
      zone.depth = gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, zone.depth); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SIZE, SIZE);
      for (const [a, b] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      zone.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, zone.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, zone.depth, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      zone.stale = true;
    }
    const inverse = (m) => { const r = [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, 0, 0, 0, 1], t = G.point(r, [-m[12], -m[13], -m[14]]); r[12] = t[0]; r[13] = t[1]; r[14] = t[2]; return r; };
    /* eye: the matrix of the camera in the house. s: the look of the glass and of the lamps. */
    function draw(zones, eye, s, only) { // only: the one part that has changed, painted over the last picture
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      for (const z of zones) if (z.stale) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, z.fbo); gl.viewport(0, 0, SIZE, SIZE); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(shade.p); gl.uniformMatrix4fv(shade.u.uSun, false, z.sun);
        for (const p of z.parts.values()) if (p.on && p.cast) { gl.uniformMatrix4fv(shade.u.uPart, false, p.m); gl.bindVertexArray(p.vao); gl.drawArrays(gl.TRIANGLES, 0, p.solid); }
        z.stale = false;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 1); if (!only) gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const u = main.u, near = 20, far = 6000, asp = canvas.width / canvas.height, f = 640 / 240, proj = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, -(far + near) / (far - near), -1, 0, 0, -2 * far * near / (far - near), 0];
      const look = G.mul(proj, inverse(eye));
      if (!only) { // depth first, so that the slow part of the work is done once for each px
        gl.useProgram(first.p); gl.colorMask(false, false, false, false); gl.uniformMatrix4fv(first.u.uView, false, look);
        for (const z of zones) { gl.uniformMatrix4fv(first.u.uZone, false, z.matrix); for (const p of z.parts.values()) if (p.on && p.solid && !p.late) { gl.uniformMatrix4fv(first.u.uPart, false, p.m); gl.bindVertexArray(p.vao); gl.drawArrays(gl.TRIANGLES, 0, p.solid); } }
        gl.colorMask(true, true, true, true);
      }
      gl.depthFunc(gl.LEQUAL); if (only) gl.disable(gl.DEPTH_TEST);
      gl.useProgram(main.p); gl.uniform1i(u.uNoise, 5); gl.uniformMatrix4fv(u.uView, false, look); ["uFlat", "uAtlas", "uRadar", "uSky", "uShade"].forEach((n, i) => gl.uniform1i(u[n], i));
      gl.uniform4f(u.uTube, s.open, s.band ? 1 : 0, s.wash, 0); gl.uniform4f(u.uGlare, ...s.glare); gl.uniform1f(u.uBand, s.bandY); gl.uniform1f(u.uFlash, s.flash); gl.uniform1f(u.uDot, s.dot); gl.uniform1f(u.uEdge, s.edge); gl.uniform1f(u.uFade, s.fade);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE4);
      for (const z of zones) {
        const l = z.look, inv = inverse(z.matrix); gl.bindTexture(gl.TEXTURE_2D, z.depth); gl.uniformMatrix4fv(u.uZone, false, z.matrix); gl.uniformMatrix4fv(u.uSun, false, z.sun); gl.uniform3fv(u.uEye, G.point(inv, [eye[12], eye[13], eye[14]])); gl.uniform3fv(u.uL, z.L);
        gl.uniform3fv(u.uAmb, l.amb); gl.uniform3fv(u.uKey, l.key); gl.uniform1f(u.uBase, l.base);
        const pv = new Float32Array(32), pp = new Float32Array(8), gp = new Float32Array(9), gc = new Float32Array(9); (l.patches ?? []).slice(0, 8).forEach((p, i) => { pv.set(p.slice(0, 4), i * 4); pp[i] = p[4]; }); for (let i = pp.findIndex((x) => !x); i >= 0 && i < 8; i++) pv.set([1e6, 1e6, 1, 1], i * 4);
        (l.glows ?? []).slice(0, 3).forEach((g, i) => { gp.set(g.p, i * 3); gc.set(g.c.map((x) => x * g.v), i * 3); });
        gl.uniform4fv(u.uPatch, pv); gl.uniform1fv(u.uPatchV, pp); gl.uniform3fv(u.uGlowP, gp); gl.uniform3fv(u.uGlowC, gc);
        const list = [...z.parts.values()].filter((p) => p.on && p.count && (!only || p.name === only));
        for (const late of [false, true]) for (const cut of [false, true]) { gl.depthMask(cut && !late && !only); for (const p of list) if (!!p.late === late) { const a = cut ? p.solid : 0, n = cut ? p.count - p.solid : p.solid; if (!n) continue; gl.uniformMatrix4fv(u.uPart, false, p.m); gl.bindVertexArray(p.vao); gl.drawArrays(gl.TRIANGLES, a, n); } } gl.depthMask(true);
      }
    }
    /* The card works on its own time: a picture is over when its fence is. */
    let fence = null, since = 0;
    const mark = () => { fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); since = performance.now(); gl.flush(); };
    function busy() { if (!fence) return -1; const r = gl.clientWaitSync(fence, 0, 0); if (r === gl.TIMEOUT_EXPIRED && performance.now() - since < 4000) return Infinity; gl.deleteSync(fence); fence = null; return performance.now() - since; } // -1: nothing was going on
    return { gl, build, draw, picture, soft, mark, busy };
  }
  root.NEST_GL = { start, Zone, quad };
})(typeof globalThis !== "undefined" ? globalThis : this);
