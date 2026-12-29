"use strict";
/* The picture of the city. The film shot a model: black blocks whose edges were
   milled down to the white plastic, on high-contrast film, coloured afterwards.
   This does the same in WebGL 2: black boxes that hide what is behind them,
   edges cut at 45 degrees that light up when they face the camera, then a small
   blur and a hard threshold for the film, green, a halo and some grain. */
(function (root) {
  const RAD = Math.PI / 180;

  const BOX_VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 corner; layout(location=1) in vec3 normal;
  layout(location=2) in vec4 place; layout(location=3) in vec4 size; layout(location=4) in vec2 kind;
  uniform vec3 eye; uniform mat3 look; uniform vec2 lens;
  out vec3 P; flat out vec3 N; flat out vec3 C; flat out vec3 S; flat out float face, wear; out float flatway;
  void main() {
    float c = cos(place.w), s = sin(place.w);
    vec3 l = corner * vec3(size.x, 1., size.y); float y = mix(size.z, size.w, corner.y);
    vec3 w = vec3(place.x + l.x * c + l.z * s, y, place.z + l.z * c - l.x * s);
    vec3 e = eye - vec3(place.x, 0., place.z);
    P = vec3(l.x, y, l.z); N = normal; S = vec3(size.x, size.w, size.y); face = kind.x; wear = abs(kind.y);
    C = vec3(e.x * c - e.z * s, e.y, e.x * s + e.z * c);
    vec3 v = look * (w - eye); flatway = length(w.xz - eye.xz);
    gl_Position = vec4(v.x * lens.x, v.y * lens.y, v.z * 1.0002 - 4., v.z);
  }`;
  const BOX_FS = `#version 300 es
  precision highp float;
  in vec3 P; flat in vec3 N; flat in vec3 C; flat in vec3 S; flat in float face, wear; in float flatway;
  uniform float fade;
  out vec4 light;
  float line(float d, float w) { float f = max(fwidth(d), 1e-4); return clamp((w - d) / f + .5, 0., 1.); }
  float ruled(float v, float step, float w) { float f = fwidth(v), d = abs(fract(v / step) - .5) * step; return clamp((w * .5 - (step * .5 - d)) / max(f, 1e-4) + .5, 0., 1.) * smoothstep(step * .6, step * .25, f); }
  float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
  void main() {
    vec3 V = normalize(C - P); float d = length(C - P);
    float w = clamp(d * .0024, .55, 3.5), m = 0., worn = face > 7.5 ? 1. : mix(.35, 1., fract(wear * 5.7)); w = min(w, min(S.x, S.z) * .4);
    if (N.y > .5) {                                     /* the roof */
      vec2 q = S.xz - abs(P.xz), n = sign(P.xz);
      float gx = smoothstep(.02, .5, dot(vec3(n.x, 1., 0.) * .7071, V)), gz = smoothstep(.02, .5, dot(vec3(0., 1., n.y) * .7071, V));
      m = max(line(q.x, w * gx * worn) * gx * worn, line(q.y, w * gz) * gz);
      if (face > 7.5 && d < 1100.) {                                 /* the marked roof: four fields and a square */
        vec2 a = abs(P.xz); float t = max(.3, w * .7), x = 1e3;
        x = min(x, abs(max(a.x, a.y) - 4.2));
        x = min(x, min(seg(a, vec2(4.2, 2.2), vec2(S.x, 2.2)), seg(a, vec2(2.2, 4.2), vec2(2.2, S.z))));
        x = min(x, seg(a, vec2(4.2), S.xz - 1.));
        m = max(m, line(x, t * .8) * smoothstep(1100., 700., d));
      } else if (face < 7.5 && d < 620.) {                            /* machinery */
        vec2 a = abs(P.xz + S.xz * vec2(.25, -.2)); float x = abs(max(a.x / S.x, a.y / S.z) - .38) * min(S.x, S.z);
        m = max(m, line(x, .5) * smoothstep(620., 360., d) * .8);
      }
    } else if (N.y > -.5) {                             /* the walls */
      float side = N.x != 0. ? P.z : P.x, half_ = N.x != 0. ? S.z : S.x;
      vec3 T = N.x != 0. ? vec3(0., 0., 1.) : vec3(1., 0., 0.);
      float down = S.y - P.y, s = side < 0. ? -1. : 1.;
      float gt = smoothstep(.02, .5, dot((N + vec3(0., 1., 0.)) * .7071, V));
      m = line(down, w * .95 * gt) * gt;
      float gs = smoothstep(.12, .75, dot((N + T * s) * .7071, V));
      float dying = max(exp(-down / clamp(S.y * .3, 5., 26.)), S.y > 50. ? .62 - down * .0022 : 0.);
      m = max(m, line(half_ - abs(side), w * gs * (.28 + .72 * dying)) * gs * mix(.6, 1., worn) * (.2 + .8 * dying));
      float close = smoothstep(900., 420., d);
      if (close > 0.) {
        float facing = smoothstep(.03, .3, dot(N, V)), x = 0.;
        float inset = step(1.6, half_ - abs(side));
        if (face < .5) x = max(ruled(side + half_, half_ * 2. / max(2., floor(half_ / 3.6)), 1.3), ruled(down, 7.6, 1.5));
        else if (face < 1.5) x = ruled(down, 4.6, 1.5) * step(2.2, half_ - abs(side));
        else if (face < 2.5) x = ruled(side + half_, half_ * 2. / max(3., floor(half_ / 1.9)), 1.35) * step(3.4, down);
        else if (face < 3.5) { float r = half_ * 2. / max(3., floor(half_ / 2.3)), i = fract((side + half_) / r), j = fract(down / 13.); x = max(ruled(side + half_ + r * .24, r, .75), ruled(side + half_ - r * .24, r, .75)) * step(.09, j) * step(j, .93); x = max(x, step(.26, i) * step(i, .74) * max(ruled(down - .09 * 13., 13., .8), ruled(down + .07 * 13., 13., .8))); }
        else if (face < 4.5) x = ruled(down, 5.4, 1.2) * step(.16, fract((side + half_) / (half_ * 2.) * 4.)) * inset;
        else x = ruled(side + half_, half_ * 2. / 26., .62) * step(3.2, down);
        m = max(m, x * close * facing * (1. - smoothstep(90., 210., down) * .55) * .95);
      }
    }
    light = vec4(m * (1. - smoothstep(fade * .74, fade, flatway)), 0., 0., 1.);
  }`;
  const LINE_VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 at; layout(location=1) in float far;
  uniform vec3 eye; uniform mat3 look; uniform vec2 lens; out float way; flat out float reach;
  void main() { vec3 w = vec3(at.x, .15, at.y), v = look * (w - eye); way = length(w - eye); reach = far;
    gl_Position = vec4(v.x * lens.x, v.y * lens.y, v.z * 1.0002 - 4., v.z); }`;
  const LINE_FS = `#version 300 es
  precision highp float; in float way; flat in float reach; out vec4 light;
  void main() { light = vec4(1. - smoothstep(reach * .55, reach, way), 0., 0., 1.); }`;
  const FULL_VS = `#version 300 es
  out vec2 uv; void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;
  const BLUR_FS = `#version 300 es
  precision highp float; in vec2 uv; uniform sampler2D tex; uniform vec2 dir; out vec4 light;
  void main() { float s = 0., n = 0.; for (int i = -6; i <= 6; i++) { float w = exp(-float(i * i) / 14.); s += w * texture(tex, uv + dir * float(i)).r; n += w; } light = vec4(s / n, 0., 0., 1.); }`;
  const FILM_FS = `#version 300 es
  precision highp float; in vec2 uv; uniform sampler2D tex, soft; uniform vec2 px; uniform float seed; out vec4 light;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main() {
    float m = 0., n = 0.;
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { float w = exp(-float(x * x + y * y) / 2.2); m += w * texture(tex, uv + px * vec2(x, y)).r; n += w; }
    m /= n; float edge = smoothstep(.17, .5, m), halo = texture(soft, uv).r;
    float grain = hash(floor(uv / px / 1.4) + seed) - .5;
    vec3 ground = vec3(.071, .094, .059) + grain * .022;
    vec3 green = mix(vec3(.108, .435, .118), vec3(.178, .565, .262), smoothstep(.3, 1., m) * (.55 + halo)) * (1. + grain * .16);
    vec2 c = uv - .5;
    light = vec4(mix(ground, green, edge) + vec3(.03, .17, .07) * halo * (1. - edge) * .8 - dot(c, c) * .025, 1.);
  }`;

  function create(canvas, city) {
    const gl = canvas.getContext && canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const program = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      const at = {}; return { use: () => gl.useProgram(p), at: (n) => (at[n] ??= gl.getUniformLocation(p, n)) };
    };
    let boxes, lines, blur, film, boxVao, lineVao, fullVao, lineCount, targets = null, size = "";
    const count = city.list.length;

    function build() {
      boxes = program(BOX_VS, BOX_FS); lines = program(LINE_VS, LINE_FS); blur = program(FULL_VS, BLUR_FS); film = program(FULL_VS, FILM_FS);
      const attribute = (at, n, stride, from, each) => { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, stride * 4, from * 4); if (each) gl.vertexAttribDivisor(at, 1); };
      const upload = (data) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); };
      const cube = [], wall = (a, b, c, d, n) => [a, b, c, a, c, d].forEach((p) => cube.push(...p, ...n));
      wall([-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1], [0, 1, 0]);
      wall([1, 0, -1], [1, 0, 1], [1, 1, 1], [1, 1, -1], [1, 0, 0]); wall([-1, 0, 1], [-1, 0, -1], [-1, 1, -1], [-1, 1, 1], [-1, 0, 0]);
      wall([1, 0, 1], [-1, 0, 1], [-1, 1, 1], [1, 1, 1], [0, 0, 1]); wall([-1, 0, -1], [1, 0, -1], [1, 1, -1], [-1, 1, -1], [0, 0, -1]);
      boxVao = gl.createVertexArray(); gl.bindVertexArray(boxVao);
      upload(cube); attribute(0, 3, 6, 0); attribute(1, 3, 6, 3);
      upload(city.list.flatMap((b) => [b.x, 0, b.z, b.turn * RAD, b.w / 2, b.d / 2, b.base, b.h, b.face, (b.x * 7.31 + b.z * 3.17) % 1]));
      attribute(2, 4, 10, 0, true); attribute(3, 4, 10, 4, true); attribute(4, 2, 10, 8, true);

      const flat = [];
      city.groundLines().forEach(({ pts, w, far }) => {
        const h = w / 2, round = w > 2.2 ? 8 : 0;
        pts.forEach((b, i) => {
          for (let k = 0; k < round; k++) { // round joints
            const p = (n) => [b[0] + h * Math.cos((n * Math.PI * 2) / round), b[1] + h * Math.sin((n * Math.PI * 2) / round), far];
            flat.push(...b, far, ...p(k), ...p(k + 1));
          }
          if (!i) return;
          const a = pts[i - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / len) * h, nz = ((b[0] - a[0]) / len) * h;
          const q = [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
          for (const k of [0, 1, 2, 0, 2, 3]) flat.push(...q[k], far);
        });
      });
      lineCount = flat.length / 3; lineVao = gl.createVertexArray(); gl.bindVertexArray(lineVao);
      upload(flat); attribute(0, 2, 3, 0); attribute(1, 1, 3, 2);
      fullVao = gl.createVertexArray(); targets = null;
    }
    function texture(w, h) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, w, h);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, f, w, h };
    }
    function resize(w, h) {
      if (targets && size === w + "x" + h) return;
      if (targets) { for (const k of ["plain", "half", "soft"]) { gl.deleteTexture(targets[k].t); gl.deleteFramebuffer(targets[k].f); } targets.buffers.forEach((b) => gl.deleteRenderbuffer(b)); gl.deleteFramebuffer(targets.many); }
      size = w + "x" + h; canvas.width = w; canvas.height = h;
      const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), many = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, many);
      const buffers = [[gl.R8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].map(([format, slot]) => {
        const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, b); return b;
      });
      const q = [Math.ceil(w / 3), Math.ceil(h / 3)];
      targets = { many, buffers, plain: texture(w, h), half: texture(...q), soft: texture(...q) };
    }
    /* view: { eye, look (rows of a 3x3), lens: focal length over half width and half height } */
    function draw(view, seed) {
      if (gl.isContextLost()) return;
      const { many, plain, half, soft } = targets, w = canvas.width, h = canvas.height;
      gl.bindFramebuffer(gl.FRAMEBUFFER, many); gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const camera = (p) => { p.use(); gl.uniform3fv(p.at("eye"), view.eye); gl.uniformMatrix3fv(p.at("look"), true, view.look); gl.uniform2fv(p.at("lens"), view.lens); };
      camera(boxes); gl.uniform1f(boxes.at("fade"), 2850); gl.bindVertexArray(boxVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, count);
      camera(lines); gl.disable(gl.CULL_FACE); gl.bindVertexArray(lineVao); gl.drawArrays(gl.TRIANGLES, 0, lineCount);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, plain.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(fullVao); blur.use(); gl.uniform1i(blur.at("tex"), 0); gl.activeTexture(gl.TEXTURE0);
      const k = w / 1200;
      for (const [from, to, dir] of [[plain, half, [0.9 * k / w * 1.2, 0]], [half, soft, [0, 0.9 * k / h * 1.2]]]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform2fv(blur.at("dir"), dir); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); film.use();
      gl.uniform1i(film.at("tex"), 0); gl.uniform1i(film.at("soft"), 1); gl.uniform2f(film.at("px"), 0.62 * Math.max(1, k) / w, 0.62 * Math.max(1, k) / h); gl.uniform1f(film.at("seed"), seed);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, plain.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, soft.t); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    }
    build();
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => { build(); size = ""; });
    return { resize, draw };
  }

  /* Rows of the camera: right, up, ahead. Angles in degrees; roll to the right is positive. */
  function camera(eye, yaw, pitch, roll) {
    const y = yaw * RAD, p = pitch * RAD, r = roll * RAD, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r);
    const right = [cy, 0, -sy], up = [-sy * sp, cp, -cy * sp], ahead = [sy * cp, sp, cy * cp];
    const a = right.map((v, i) => v * cr - up[i] * sr), b = right.map((v, i) => v * sr + up[i] * cr);
    return { eye, look: [...a, ...b, ...ahead] };
  }
  /* A point of the city on a picture of w by h; null if it is behind. */
  function project(view, w, h, p) {
    const d = p.map((v, i) => v - view.eye[i]), m = view.look, at = (r) => m[r] * d[0] + m[r + 1] * d[1] + m[r + 2] * d[2], z = at(6);
    return z <= 0.1 ? null : [w / 2 + ((at(0) / z) * view.lens[0] * w) / 2, h / 2 - ((at(3) / z) * view.lens[1] * h) / 2];
  }

  root.RENDER = { create, camera, project };
})(typeof window === "undefined" ? module.exports : window);
