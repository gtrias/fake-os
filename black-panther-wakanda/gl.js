"use strict";
/* Small WebGL 2 helpers, the lens of the film frames, and closed shells made from distance fields. */
(function (root) {
  /* A lens that puts a point of the space of a film shot (x right, y down, z away) on the pixel it has in the
     1920 x 800 frame. rect is the part of the frame that the canvas shows: [left, top, width, height]. */
  function lens(focal, [l, t, w, h], near, far) {
    return new Float32Array([2 * focal / w, 0, 0, 0, 0, -2 * focal / h, 0, 0, 2 * (960 - l) / w - 1, 1 - 2 * (400 - t) / h, (far + near) / (far - near), 1, 0, 0, -2 * far * near / (far - near), 0]);
  }
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  /* World (x right, y up, z to us) to shot space, from an eye that looks at a point. */
  function look(eye, at, roll = 0) {
    const z = unit(at.map((v, i) => v - eye[i])); let x = unit(cross(z, [0, 1, 0])), y = cross(z, x); const c = Math.cos(roll), s = Math.sin(roll), x2 = x.map((v, i) => v * c + y[i] * s); y = y.map((v, i) => v * c - x[i] * s); x = x2;
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  }
  function project(m, p) { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, w]; }

  function program(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, "#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n" + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) + src.split("\n").slice(0, 3).join("\n")); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const at = new Map(), u = (n) => { if (!at.has(n)) at.set(n, gl.getUniformLocation(p, n)); return at.get(n); };
    return { p, use(values) { gl.useProgram(p); let unit = 0; for (const [n, v] of Object.entries(values)) { const l = u(n); if (l === null) continue;
      if (v && v.texture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.texture); gl.uniform1i(l, unit++); }
      else if (typeof v === "number") gl.uniform1f(l, v); else if (v.length === 16) gl.uniformMatrix4fv(l, false, v); else if (v.length === 9) gl.uniformMatrix3fv(l, false, v); else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 4) gl.uniform4fv(l, v); else gl.uniform4fv(l, v); } } };
  }
  /* parts: [location, size, data, divisor?] */
  function mesh(gl, parts, index) {
    const vao = gl.createVertexArray(), buffers = {}; gl.bindVertexArray(vao);
    for (const [loc, size, data, each = 0] of parts) { const b = buffers[loc] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, each ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); if (each) gl.vertexAttribDivisor(loc, each); }
    let count = parts[0][2].length / parts[0][1]; if (index) { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); count = index.length; } gl.bindVertexArray(null);
    return { buffers, draw(mode = gl.TRIANGLES, times = 0, n = count) { gl.bindVertexArray(vao); if (index) times ? gl.drawElementsInstanced(mode, n, gl.UNSIGNED_SHORT, 0, times) : gl.drawElements(mode, n, gl.UNSIGNED_SHORT, 0); else times ? gl.drawArraysInstanced(mode, 0, n, times) : gl.drawArrays(mode, 0, n); gl.bindVertexArray(null); },
      set(loc, data) { gl.bindBuffer(gl.ARRAY_BUFFER, buffers[loc]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); } };
  }
  function texture(gl, source, { mips = true, straight = false } = {}) {
    const t = { texture: gl.createTexture(), set(src) { gl.bindTexture(gl.TEXTURE_2D, t.texture); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !straight); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (mips) gl.generateMipmap(gl.TEXTURE_2D); return t; } };
    gl.bindTexture(gl.TEXTURE_2D, t.texture); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const a = mips && gl.getExtension("EXT_texture_filter_anisotropic"); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 4); return source ? t.set(source) : t;
  }
  /* A closed shell around a distance field: surface nets on a grid. */
  function shell(field, lo, hi, cell) {
    const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1), at = (i, j, k) => (k * n[1] + j) * n[0] + i, F = new Float32Array(n[0] * n[1] * n[2]);
    for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) F[at(i, j, k)] = field(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
    const id = new Int32Array(F.length).fill(-1), pos = [], idx = [];
    for (let k = 0; k + 1 < n[2]; k++) for (let j = 0; j + 1 < n[1]; j++) for (let i = 0; i + 1 < n[0]; i++) {
      let c = 0, x = 0, y = 0, z = 0; const v = (a, b, d) => F[at(i + a, j + b, k + d)];
      for (const [a, b] of EDGES) { const p = v(...a), q = v(...b); if ((p < 0) === (q < 0)) continue; const t = p / (p - q); c++; x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t; }
      if (c) { id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / c) * cell, lo[1] + (j + y / c) * cell, lo[2] + (k + z / c) * cell); }
    }
    for (let k = 1; k + 1 < n[2]; k++) for (let j = 1; j + 1 < n[1]; j++) for (let i = 1; i + 1 < n[0]; i++) { const s = F[at(i, j, k)] < 0;
      const quad = (o, a, b, c, d) => { if (s === (F[o] < 0)) return; const q = [id[a], id[b], id[c], id[d]]; if (s) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]); };
      quad(at(i + 1, j, k), at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k)); quad(at(i, j + 1, k), at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1)); quad(at(i, j, k + 1), at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k)); }
    const e = cell * .5, nor = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) { const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], g = unit([field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)]); nor.set(g, i); }
    return { pos: new Float32Array(pos), nor, idx: new Uint16Array(idx) };
  }
  const EDGES = []; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) { const d = a ^ b; if (d === 1 || d === 2 || d === 4) EDGES.push([[a & 1, a >> 1 & 1, a >> 2], [b & 1, b >> 1 & 1, b >> 2]]); }
  const smin = (a, b, k) => { const h = Math.min(1, Math.max(0, .5 + .5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); };
  const capsule = (x, y, z, a, b, r, s = r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], h = Math.min(1, Math.max(0, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / dot(d, d))); return Math.hypot(x - a[0] - d[0] * h, y - a[1] - d[1] * h, z - a[2] - d[2] * h) - (r + (s - r) * h); };
  const NOISE = `float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
  const api = { lens, look, mul, project, program, mesh, texture, shell, smin, capsule, unit, cross, dot, NOISE };
  if (typeof module !== "undefined") module.exports = api; else root.GL = api;
})(typeof window !== "undefined" ? window : globalThis);
