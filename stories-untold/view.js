"use strict";
/* Puts a room on the page: the painted room, its living parts and the bent glass with its light.
   Everything is placed in pixels of the frames, 1920 x 816. The bend of each glass (`warp`) was fitted on
   straight lines of the frames; docs/stories-untold.md says how. */
(() => {
const W = 1920, H = 816;
const VERT = `#version 300 es
in vec2 q; void main() { gl_Position = vec4(q, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D roomA, roomB, live, screen;
uniform vec2 size; uniform vec4 cam, box, pool; uniform vec3 H0, H1, H2, bend; uniform vec2 mid; uniform vec4 fit;
uniform float mixAB, time, grain, power, flash;
out vec4 color;
float hash(vec2 p) { vec3 a = fract(vec3(p.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
/* frame px -> 0..1 on the flat screen */
vec2 flat_(vec2 p) {
  vec3 h = vec3((p - box.xy) / box.zw, 1.); vec2 a = vec2(dot(H0, h), dot(H1, h)) / dot(H2, h) - mid;
  float r = dot(a, a); return (a * (1. + bend.x * r + bend.y * r * r) + mid) * fit.xy + fit.zw;
}
vec4 room(vec2 p, float lod) { vec2 t = p / vec2(${W}., ${H}.); return mix(textureLod(roomB, t, lod), textureLod(roomA, t, lod), mixAB); }
vec3 glass(vec2 p) {
  vec2 t = flat_(p), c = clamp(t, 0., 1.);
  vec3 s = texture(screen, c).rgb;
  vec3 halo = textureLod(screen, c, 3.).rgb * .5 + textureLod(screen, c, 4.5).rgb * .3 + textureLod(screen, c, 6.).rgb * .2;
  s += max(halo - s * .55, 0.) * bend.z;
  vec2 g = floor(p * .8); float n = hash(g + floor(time * 12.) * 17.) + hash(g * 1.7 + 9. + floor(time * 12.) * 31.) - 1.;
  s *= power; s += n * grain * (.4 + .6 * power);
  vec2 e = t - .5; s *= 1. - .42 * smoothstep(.1, .5, dot(e, e));
  return s + flash;
}
void main() {
  vec2 s = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size, q = cam.xy + s * cam.zw, p = clamp(q, vec2(0.), vec2(${W}., ${H}.));
  vec2 off = (s - .5) * dot(s - .5, s - .5) * cam.z * .0035; // red and blue part a little towards the corners
  vec4 r = room(p, 0.), l = texture(live, p / vec2(${W}., ${H}.)); vec3 c = vec3(room(p - off, 0.).r, r.g, room(p + off, 0.).b);
  if (r.a < 1.) c += glass(p) * (1. - r.a);
  /* light of the glass on what is around it */
  float near = (1. - room(p, 4.).a) * .35 + (1. - room(p, 5.5).a) * .4 + (1. - room(p, 7.).a) * .5;
  vec3 lamp = (textureLod(screen, clamp(flat_(p), .04, .96), 6.).rgb + textureLod(screen, vec2(.5), 9.).rgb) * .5 * power + flash;
  vec2 d = (p - pool.xy) / pool.zw; c += (pow(lamp, vec3(2.4)) * near * .55 + pow(lamp, vec3(2.6)) * exp(-dot(d, d)) * .5) * r.a;
  c = c * (1. - l.a) + l.rgb;
  c *= step(abs(q.x - p.x) + abs(q.y - p.y), 0.); c += (hash(gl_FragCoord.xy + floor(time * 12.) * 7.) - .5) * .012;
  color = vec4(c, 1.);
}`;

function View(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return Flat(canvas);
  const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let at = {}, tex = {};
  const start = () => {
    const prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const q = gl.getAttribLocation(prog, "q"); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
    at = {}; for (const n of ["size", "cam", "box", "pool", "H0", "H1", "H2", "bend", "mid", "fit", "mixAB", "time", "grain", "power", "flash"]) at[n] = gl.getUniformLocation(prog, n);
    ["roomA", "roomB", "live", "screen"].forEach((n, i) => {
      tex[n] = [i, gl.createTexture()]; gl.uniform1i(gl.getUniformLocation(prog, n), i); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n][1]);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, n === "live" ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
    });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  };
  start();
  const view = {
    lost: () => {}, gl: true,
    put(name, source) { gl.activeTexture(gl.TEXTURE0 + tex[name][0]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); if (name !== "live") gl.generateMipmap(gl.TEXTURE_2D); },
    draw(o) {
      const w = o.warp, p = w.p;
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(at.size, canvas.width, canvas.height); gl.uniform4f(at.cam, ...o.cam);
      gl.uniform4f(at.box, ...w.box); gl.uniform3f(at.H0, p[0], p[1], p[2]); gl.uniform3f(at.H1, p[3], p[4], p[5]); gl.uniform3f(at.H2, p[6], p[7], 1);
      gl.uniform2f(at.mid, p[10], p[11]); gl.uniform4f(at.fit, ...(w.fit ?? [.5, .5, .5, .5])); gl.uniform3f(at.bend, p[8], p[9], w.halo); gl.uniform4f(at.pool, ...w.pool);
      gl.uniform1f(at.mixAB, o.mix); gl.uniform1f(at.time, o.time); gl.uniform1f(at.grain, w.grain); gl.uniform1f(at.power, o.power); gl.uniform1f(at.flash, o.flash);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => { start(); view.lost(); });
  return view;
}

/* Without WebGL 2: the same room, with a straight glass and no light around it. */
function Flat(canvas) {
  const g = canvas.getContext("2d"), src = {};
  return {
    lost() {}, gl: false, put(name, source) { src[name] = source; },
    draw(o) {
      const k = canvas.width / o.cam[2], [x, y, w, h] = o.warp.rect;
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, canvas.width, canvas.height);
      g.setTransform(k, 0, 0, k, -o.cam[0] * k, -o.cam[1] * k);
      g.globalAlpha = o.power; g.drawImage(src.screen, x, y, w, h);
      g.globalAlpha = 1; g.drawImage(src.roomB, 0, 0, W, H); g.globalAlpha = o.mix; g.drawImage(src.roomA, 0, 0, W, H); g.globalAlpha = 1; g.drawImage(src.live, 0, 0, W, H);
      if (o.flash) { g.fillStyle = `rgba(255,255,255,${Math.min(1, o.flash)})`; g.fillRect(x, y, w, h); }
    },
  };
}
globalThis.VIEW = { View, W, H };
})();
