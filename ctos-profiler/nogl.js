"use strict";
/* For test.js and capture.js: a page script with a stand-in for WebGL2. All of view.js runs, nothing is painted, and a number that
   is not finite is an error. Software drawing on a busy machine is some fifty times the work of the page itself. */
module.exports = `{
  const real = HTMLCanvasElement.prototype.getContext, answers = { getProgramParameter: (p, what) => what === "ACTIVE_UNIFORMS" ? 0 : true, getShaderParameter: () => true, isContextLost: () => false, getError: () => 0, getUniformLocation: (p, n) => n };
  const check = (name, a) => { for (const v of a) if (typeof v === "number" ? !Number.isFinite(v) : v instanceof Float32Array && name === "bufferData" && v.some(Number.isNaN)) throw new Error("not a number in " + name); };
  const gl = new Proxy({}, { get: (o, k) => k in o ? o[k] : o[k] = /^[A-Z0-9_]+$/.test(k) ? k : (...a) => { check(k, a); return k in answers ? answers[k](...a) : {}; } });
  HTMLCanvasElement.prototype.getContext = function (kind, ...a) { return kind === "webgl2" ? gl : real.call(this, kind, ...a); };
}`;
