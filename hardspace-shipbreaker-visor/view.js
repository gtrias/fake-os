/* The picture behind the visor, in WebGL: the ship in the yard, and the same ship through the sounder. */
const VIEW = (() => {
  const { sin, cos, tan, PI, hypot, max, min } = Math;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };
  const times = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const STILL = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);

  /* Colours of the three tabs. LINES is measured on the frame; the others come from the trailer. */
  const TINT = {
    lines: { power: rgb("#20f030"), fuel: rgb("#f83838"), cool: rgb("#48b8f8"), air: rgb("#f060f0"), core: rgb("#7a18ff") },
    frame: { rib: rgb("#f08a1c"), joint: rgb("#f8d830"), heavy: rgb("#48c0e8"), light: rgb("#f0f4f4") },
    loose: { common: rgb("#d8a020"), unit: rgb("#f07818"), cargo: rgb("#86c820"), unlisted: rgb("#f878a8") }
  };

  const SOLID_V = `attribute vec3 p, n; attribute vec4 c; uniform mat4 M, VP; varying vec3 wp, wn, lp; varying vec4 col;
    void main() { vec4 w = M * vec4(p, 1.); wp = w.xyz; lp = p; wn = (M * vec4(n, 0.)).xyz; col = c; gl_Position = VP * w; }`;
  const SOLID_F = `precision highp float; varying vec3 wp, wn, lp; varying vec4 col; uniform vec3 eye, look, flash, flashAt, fire, tint; uniform float lamp, lit, flat_, fill, wear, shade; uniform sampler2D noise;
    void main() {
      vec3 v = normalize(eye - wp), n = normalize(wn); if (dot(n, v) < 0.) n = -n;
      if (flat_ > .5) { gl_FragColor = vec4(tint * (.78 + .3 * abs(dot(n, v))), fill); return; }
      vec3 a = abs(n); vec2 uv = a.x > a.y && a.x > a.z ? lp.zy : a.y > a.z ? lp.xz : lp.xy;
      vec4 t = texture2D(noise, uv * .21), s = texture2D(noise, uv * .9 + .3);
      vec2 g = abs(fract(uv * vec2(1.15, 1.7)) - .5); float seam = smoothstep(.478, .49, max(g.x, g.y));
      vec3 base = col.rgb * col.rgb * mix(1., .55 + .8 * t.r, wear); base = mix(base, base * .32, seam * .7 * wear); base = mix(base, vec3(.035, .03, .028), smoothstep(.62, .68, s.g * .62 + t.r * .42) * wear * .8);
      vec3 sun = normalize(vec3(-.2, .85, -.3)), light = vec3(2.5, 2.3, 2.0) * max(dot(n, sun), 0.) * shade;
      light += mix(vec3(.045, .12, .22), vec3(.05, .06, .085), .5 + .5 * n.y) * (.4 + .6 * shade);
      vec3 f = fire - wp; float d = dot(f, f); light += vec3(3.4, 1.15, .28) * max(dot(n, normalize(f)), 0.) * 14. / (9. + d);
      f = flashAt - wp; d = dot(f, f); light += flash * (.25 + max(dot(n, normalize(f)), 0.)) * 3. / (.6 + d);
      float beam = smoothstep(.86, .965, dot(-v, look)); light += lamp * beam * vec3(1.1, 1.05, .92) * (.15 + max(dot(n, v), 0.)) * 16. / (16. + dot(eye - wp, eye - wp));
      vec3 h = normalize(sun + v); vec3 o = base * light + vec3(.35) * pow(max(dot(n, h), 0.), 40.) * step(0., dot(n, sun)) * (1. - s.r * .8);
      o = mix(o, col.rgb * col.rgb * (.35 + 2.3 * t.r * t.r + s.g * .5), col.a * lit);
      gl_FragColor = vec4(pow(1. - exp(-o * 1.35), vec3(.4545 * 1.12)), 1.);
    }`;
  const LINE_V = "attribute vec3 p; uniform mat4 M, VP; void main() { gl_Position = VP * M * vec4(p, 1.); gl_Position.z -= .0004 * gl_Position.w; }";
  const LINE_F = "precision mediump float; uniform vec4 tint; uniform float dots; void main() { float k = dots > .5 ? .55 + .45 * step(.5, fract((gl_FragCoord.x + gl_FragCoord.y) * .125)) : 1.; gl_FragColor = vec4(tint.rgb, tint.a * k); }";
  const POINT_V = "attribute vec4 p, c; uniform mat4 VP; uniform float px; varying vec3 col; void main() { gl_Position = VP * vec4(p.xyz, 1.); gl_PointSize = clamp(px * p.w / gl_Position.w, 1., 220.); col = c.rgb * c.a; }";
  const POINT_F = "precision mediump float; varying vec3 col; void main() { float r = length(gl_PointCoord - .5) * 2.; float k = max(0., 1. - r); gl_FragColor = vec4(col * k * k * (.35 + 1.4 * k * k), 1.); }";
  const SKY_V = "attribute vec2 p; varying vec2 q; void main() { q = p; gl_Position = vec4(p, 1., 1.); }";
  const SKY_F = `precision highp float; varying vec2 q; uniform vec3 X, Y, Z; uniform vec2 f; uniform float scan, turn, wide; uniform sampler2D noise;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
    void main() {
      if (scan > .5) {                                                     // fine lines, as on the inside of a ball
        float y = q.y * .56, x = q.x / sqrt(1. - y * y * .62), s = asin(clamp(x * .62, -1., 1.)) * wide + turn, d = fract(s);
        float k = smoothstep(.08, .2, d) * (1. - smoothstep(.5, .62, d));
        gl_FragColor = vec4(mix(vec3(.012, .008, .13), vec3(.128, .128, .168), k), 1.); return;
      }
      vec3 d = normalize(X * q.x / f.x + Y * q.y / f.y + Z); vec3 o = mix(vec3(.004, .012, .03), vec3(.012, .05, .085), smoothstep(-.4, .7, d.x * .3 - d.y * .5 + .3));
      vec3 a = abs(d); vec2 g = (a.x > a.y && a.x > a.z ? d.yz / d.x : a.y > a.z ? d.xz / d.y : d.xy / d.z) * 46.; float h = hash(floor(g) + floor(a * 1.7).xy * 57.); vec2 w = fract(g) - .5 - .3 * vec2(fract(h * 91.) - .5, fract(h * 47.) - .5);
      if (h > .93) o += (fract(h * 333.) * .8 + .2) * smoothstep(.13, .0, length(w));
      vec3 c = vec3(-.42, -1.5, -.42); float b = dot(d, c), r = 1.24, e = b * b - dot(c, c) + r * r;            // the planet under the yard
      float edge = sqrt(max(dot(c, c) - b * b, 0.)); if (b > 0.) o += vec3(.05, .28, .6) * exp(-max(edge - r, 0.) * 34.) * .9;
      if (e > 0. && b > 0.) {
        vec3 n = (d * (b - sqrt(e)) - c) / r; vec2 u = n.xz * .55 + .47; vec4 t = texture2D(noise, u), w = texture2D(noise, u * 1.7 + .2), t2 = texture2D(noise, u * vec2(2.2, 3.6) + w.rg * .35), t3 = texture2D(noise, u * vec2(7., 11.) + w.gb * .8);
        float land = smoothstep(.5, .535, t.r * .82 + t2.r * .12 + t3.r * .08), cloud = smoothstep(.49, .72, w.b * .42 + t2.g * .4 + t3.g * .2);
        vec3 k = mix(mix(vec3(.008, .06, .17), vec3(.02, .16, .32), t2.b), mix(vec3(.15, .07, .045), vec3(.3, .19, .13), t3.r), land); k = mix(k, vec3(.55, .64, .7), cloud * .85);
        float rim = 1. - max(dot(n, -d), 0.); k = mix(k, vec3(.12, .42, .85), pow(rim, 3.) * .85); o = k * (.3 + .72 * max(dot(n, normalize(vec3(-.45, .8, .42))), 0.));
      }
      gl_FragColor = vec4(pow(1. - exp(-o * 1.5), vec3(.4545)), 1.);
    }`;

  /* Clouds and rust: small random pictures laid over each other, larger and larger. */
  const noise = () => {
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, c = document.createElement("canvas"), x = c.getContext("2d"); c.width = c.height = 512; x.fillStyle = "#808080"; x.fillRect(0, 0, 512, 512);
    for (let n = 6; n <= 200; n *= 2) {
      const t = document.createElement("canvas"); t.width = t.height = n + 1; const i = new ImageData(n + 1, n + 1); for (let y = 0; y <= n; y++) for (let k = 0; k <= n; k++) { const at = 4 * (y * (n + 1) + k), from = 4 * ((y % n) * (n + 1) + k % n); for (let e = 0; e < 3; e++) i.data[at + e] = k < n && y < n ? r() * 255 : i.data[from + e]; i.data[at + 3] = 255; }
      t.getContext("2d").putImageData(i, 0, 0); x.globalAlpha = n === 6 ? 1 : 1 / (1 + n / 14); x.imageSmoothingQuality = "high"; x.drawImage(t, .5, .5, n, n, 0, 0, 512, 512);
    }
    return c;
  };

  const make = (canvas) => {
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
    if (!gl) return null;
    const programs = {}, buffers = {}; let texture;
    const program = (name, v, f, names) => {
      const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); }
      names.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(name + ": " + gl.getAttachedShaders(p).map((q) => gl.getShaderInfoLog(q)).join(" ") + gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
      programs[name] = { p, u, n: names.length };
    };
    const load = (data, how = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), how); return b; };
    const whole = (m) => ({ solid: load(m.corners), corners: m.corners.length / 10, lines: load([...m.edges, ...m.diagonals]), edges: m.edges.length / 3, all: (m.edges.length + m.diagonals.length) / 3 });
    const start = () => {
      program("solid", SOLID_V, SOLID_F, ["p", "n", "c"]); program("line", LINE_V, LINE_F, ["p"]); program("point", POINT_V, POINT_F, ["p", "c"]); program("sky", SKY_V, SKY_F, ["p"]);
      buffers.parts = YARD.parts.map((p) => whole(p.mesh)); buffers.torch = whole(YARD.TORCH); buffers.sky = load([-1, -1, 3, -1, -1, 3]); buffers.points = gl.createBuffer();
      texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, noise()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    };
    start();

    let now; const use = (name) => { now = programs[name]; gl.useProgram(now.p); for (let i = 0; i < 3; i++) if (i < now.n) gl.enableVertexAttribArray(i); else gl.disableVertexAttribArray(i); return now.u; };
    const bind = (b, sizes) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); const stride = sizes.reduce((s, v) => s + v, 0) * 4; let at = 0; sizes.forEach((n, i) => { gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, at); at += n * 4; }); };
    const set = (u, values) => { for (const [k, v] of Object.entries(values)) if (u[k]) { if (typeof v === "number") gl.uniform1f(u[k], v); else if (v.length === 16) gl.uniformMatrix4fv(u[k], false, v); else gl["uniform" + v.length + "fv"](u[k], v); } };

    /* The eye: where it is, what it looks at, its roll and the angle it takes in. */
    const camera = ({ eye, to, roll, fov }, ratio) => {
      const z = unit(sub(to, eye)), x0 = unit(cross(z, [0, 1, 0])), y0 = cross(x0, z), c = cos(roll), s = sin(roll), X = x0.map((v, i) => v * c + y0[i] * s), Y = y0.map((v, i) => v * c - x0[i] * s);
      const fy = 1 / tan(fov / 2), fx = fy / ratio, n = .15, f = 90, V = new Float32Array([X[0], Y[0], -z[0], 0, X[1], Y[1], -z[1], 0, X[2], Y[2], -z[2], 0, -dot(X, eye), -dot(Y, eye), dot(z, eye), 1]);
      const P = new Float32Array([fx, 0, 0, 0, 0, fy, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
      return { eye, X, Y, Z: z, fx, fy, VP: times(P, V) };
    };
    /* Where a point of the yard is on the screen, from 0 to 1; w is its distance along the view. */
    const project = (cam, p) => { const d = sub(p, cam.eye), w = dot(d, cam.Z); return { x: .5 + dot(d, cam.X) * cam.fx / w / 2, y: .5 - dot(d, cam.Y) * cam.fy / w / 2, w }; };

    /* A piece on its way out: it turns a little, swings clear, and flies to its door. */
    const flight = (g, piece, bob) => {
      const t = g.away[piece]; if (t === undefined) return STILL;
      const e = t * t * (3 - 2 * t), late = e * e, mid = YARD.MID[piece], home = YARD.HOME[piece], out = unit([mid[0], mid[1] + .4, piece === "lantern" ? 3 : piece === "tail" ? -3 : 0]), a = e * 2.2, c = cos(a), s = sin(a);
      const go = [0, 1, 2].map((i) => out[i] * 3.4 * min(1, e * 2) * (1 - late) + (home[i] - mid[i]) * late), m = new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
      m[12] = mid[0] + go[0] - (c * mid[0] + s * mid[2]); m[13] = go[1]; m[14] = mid[2] + go[2] - (-s * mid[0] + c * mid[2]); return m;
    };
    const shown = (g, p) => !(p.piece in g.away) || g.away[p.piece] < 1, joint = (g, p) => p.tabs.frame === "joint" && p.piece !== "plate" && SHIP.gone(g, p.id);

    const draw = (g, v) => {
      const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, cam = v.cam, scan = !!v.tab; gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture);
      let u = use("sky"); bind(buffers.sky, [2]); set(u, { X: cam.X, Y: cam.Y, Z: cam.Z, f: [cam.fx, cam.fy], scan: scan ? 1 : 0, turn: v.yaw * 9, wide: min(212, W / 7.2) * (W / H > 1.2 ? 1 : .8) }); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const list = YARD.parts.map((p, i) => ({ p, b: buffers.parts[i], M: flight(g, p.piece) })).filter(({ p }) => shown(g, p) && !joint(g, p) && !(p.id === "box" && g.box !== "hidden"));
      if (scan) {
        const soft = min(1.5, max(.28, H / 900)), each = (work) => { for (const e of list) work(e, v.tab && e.p.tabs[v.tab]); };
        /* everything as wire */
        u = use("line"); set(u, { VP: cam.VP, dots: 1 }); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        each(({ p, b, M }) => { if (p.piece === "yard" ? false : p.id === "niche") return; bind(b.lines, [3]); set(u, { M, tint: p.piece === "yard" ? [.42, .52, .5, .12 * soft] : [.86, .9, .8, (p.seen === true ? .27 : .1) * soft] }); gl.drawArrays(gl.LINES, 0, b.all); });
        u = use("solid"); set(u, { VP: cam.VP, eye: cam.eye, flat_: 1, tint: [.5, .56, .5], fill: .07 }); each(({ p, b, M }) => { if (p.id !== "hull" && p.id !== "shell") return; bind(b.solid, [3, 3, 4]); set(u, { M }); gl.drawArrays(gl.TRIANGLES, 0, b.corners); });
        /* the chosen kind filled, less when its line runs dry; empty, only its outline */
        const full = (p) => v.tab === "lines" ? g.level[p.tabs.lines] : 1, plates = (kind) => kind === "heavy" || kind === "light";
        gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); u = use("solid"); set(u, { VP: cam.VP, eye: cam.eye, flat_: 1 });
        each(({ p, b, M }, kind) => { if (!kind || !full(p)) return; bind(b.solid, [3, 3, 4]); const thin = plates(kind); gl.depthMask(!thin); set(u, { M, tint: TINT[v.tab][kind], fill: thin ? .05 : .3 + .62 * full(p) }); gl.drawArrays(gl.TRIANGLES, 0, b.corners); }); gl.depthMask(true);
        u = use("line"); set(u, { VP: cam.VP, dots: 0 });
        each(({ p, b, M }, kind) => { if (!kind) return; const t = TINT[v.tab][kind], empty = plates(kind) || !full(p); bind(b.lines, [3]); set(u, { M, dots: 0, tint: empty ? [...t, plates(kind) ? .6 * soft : .75] : [...t.map((c) => c * .24), .8 * soft] }); gl.drawArrays(gl.LINES, 0, empty && !plates(kind) ? b.edges : b.all); });
      } else {
        gl.enable(gl.DEPTH_TEST); u = use("solid"); const calm = 1 - (v.dark ?? 0);
        set(u, { VP: cam.VP, eye: cam.eye, look: cam.Z, flash: v.flash ?? [0, 0, 0], flashAt: v.flashAt ?? [0, 0, 0], fire: YARD.SMELTER, lamp: v.lamp ? calm : 0, flat_: 0 });
        const open = SHIP.gone(g, "plate"); for (const { p, b, M } of list) if (p.seen === true || (p.seen === "plate" && open)) { bind(b.solid, [3, 3, 4]); set(u, { M, lit: p.tabs.lit ? (g.level.power ? 1 : 0) : 1, wear: p.piece === "yard" ? .75 : .72, shade: p.id === "slip" ? .16 : p.piece === "yard" ? .6 : 1 }); gl.drawArrays(gl.TRIANGLES, 0, b.corners); }
        points(g, v, H); u = use("line"); set(u, { VP: cam.VP, dots: 0 });
      }
      /* the part that is aimed at, outlined */
      if (v.aim) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); if (scan) gl.disable(gl.DEPTH_TEST); for (const { p, b, M } of list) if (p.id === v.aim) { bind(b.lines, [3]); set(u, { M, tint: [.96, .8, .16, scan ? .95 : .7] }); gl.drawArrays(gl.LINES, 0, b.edges); } }
      if (!scan && v.torch) {                                              // the torch, fixed to the eye
        const { X, Y, Z, eye } = cam, k = v.sway ?? [0, 0], M = new Float32Array([...X, 0, ...Y, 0, ...Z.map((e) => -e), 0, ...eye.map((e, i) => e + X[i] * (k[0] + v.torch) + Y[i] * k[1]), 1]); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); u = use("solid"); bind(buffers.torch.solid, [3, 3, 4]); set(u, { M, wear: .8, lit: 1, shade: .55 }); gl.drawArrays(gl.TRIANGLES, 0, buffers.torch.corners);
      }
    };

    const points = (g, v, H) => {
      const p = [...YARD.LAMPS.flat()], [x, y, z] = YARD.SMELTER, add = (a, size, c, k) => p.push(a[0], a[1], a[2], size, ...c, k); add([x - .8, y, z], 8.5, [1, .42, .08], .5);
      for (let i = 0; i < 90; i++) { const a = i * 2.399, r = 2.5 * Math.sqrt((i * .618) % 1), q = (v.time * (.05 + (i % 7) * .012) + i * .37) % 1; add([x - .7 - q * 5.2, y + sin(a) * r * (1 - q * .2) + q * .8, z + cos(a) * r], .16 + (i % 5) * .05, [1, .5 + (i % 4) * .1, .16], 1.5 * (1 - q)); }
      if (g.level.power && !SHIP.gone(g, "lantern")) add([0, 0, 3.6], 3.6, [1, .82, .5], .45);
      const data = new Float32Array(p.length); for (let i = 0; i < p.length; i += 8) data.set(p.slice(i, i + 8), i);
      const u = use("point"); gl.bindBuffer(gl.ARRAY_BUFFER, buffers.points); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); bind(buffers.points, [4, 4]); set(u, { VP: v.cam.VP, px: H * v.cam.fy / 2 });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, data.length / 8); gl.depthMask(true); gl.disable(gl.BLEND);
    };
    /* Waits until the picture is really there, so that its time can be measured. */
    const settle = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    return { gl, draw, camera, project, settle, start };
  };
  return { make, TINT };
})();
