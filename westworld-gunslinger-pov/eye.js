/* EMBER: the eye. Three passes on the graphics card:
   1. the park, drawn small: colour in red, green and blue, heat in alpha;
   2. one texel for each block, its colour the mean of its part of the picture. As in the still, the red picture lies a
      third of a block to the right of the green one, so an edge gets a lilac side and a green one;
   3. the blocks on the screen, with a thin lighter line between columns and none between rows, and the grain of film.
   Numbers with "still" beside them are measured on the two frames (docs/westworld-gunslinger-pov.md). */
"use strict";
const EYE = ((PARK) => {
  const CELL = [20.7, 24.5], FRAME = [1920, 800]; // still: the pitch of the blocks, on a picture of 1920 x 800
  const ROWS = FRAME[1] / CELL[1], TALL = Math.ceil(ROWS), WIDEST = 93, IN = [6, 8]; // texels of the first pass in a block
  const columns = (aspect) => Math.min(WIDEST, Math.ceil(aspect * FRAME[1] / CELL[0]));
  /* still: medians of the blocks of the red picture, put in order. Between them, the ramp is a straight mix. */
  const RAMP = ["460303", "5a0200", "6b0000", "7a0101", "8f0201", "a21004", "be2504", "d13505", "e55405", "eb6106", "f17f05", "f49d06", "f5bd06", "f7c908"].map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));

  const HEAD = "#version 300 es\nprecision highp float;\nprecision highp int;\n", NOISE = "float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p))) * uvec2(1597334677u, 3812015801u); uint n = (q.x ^ q.y) * 1597334677u; n ^= n >> 15; n *= 2246822519u; return float(n ^ (n >> 13)) / 4294967295.0; }\n";
  const PLACE = `uniform vec3 uEye, uRight, uUp, uFront; uniform vec2 uTan;
    vec4 onto(vec3 p) { vec3 d = p - uEye; float w = dot(d, uFront); return vec4(dot(d, uRight) / uTan.x, dot(d, uUp) / uTan.y, (w * 200.1 - 40.0) / 199.9, w); }\n`;
  const SOLID = `${HEAD}${PLACE}layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 m0; layout(location=3) in vec4 m1; layout(location=4) in vec4 m2; layout(location=5) in vec4 aCol; layout(location=6) in vec4 aHeat;
    out vec3 vPos, vNor, vCol; out vec3 vMore; flat out int vSoil;
    void main() { vec4 p = vec4(aPos, 1.); vPos = vec3(dot(m0, p), dot(m1, p), dot(m2, p)); vec3 x = vec3(m0.x, m1.x, m2.x), y = vec3(m0.y, m1.y, m2.y), z = vec3(m0.z, m1.z, m2.z);
      vNor = x * aNor.x / dot(x, x) + y * aNor.y / dot(y, y) + z * aNor.z / dot(z, z); vCol = aCol.rgb; vMore = vec3(aCol.a, aHeat.xy); vSoil = 0; gl_Position = onto(vPos); }`;
  const SOIL = `${HEAD}${PLACE}layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aCol; out vec3 vPos, vNor, vCol; out vec3 vMore; flat out int vSoil;
    void main() { vPos = aPos; vNor = aNor; vCol = aCol.rgb; vMore = vec3(0., aCol.a, 0.); vSoil = 1; gl_Position = onto(aPos); }`;
  const AIR = `uniform vec3 uSun; uniform float uDay, uHeat; ${NOISE}
    float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    /* Day: the colours of the sky of the still, white round the sun, deeper far from it. Night: the tribute's. */
    vec4 sky(vec3 d) { float near = acos(clamp(dot(d, uSun), -1., 1.)), up = max(d.y, 0.), side = atan(d.x, d.z), cloud = soft(vec2(side * 5. + 3., up * 16.)) * .6 + soft(vec2(side * 13., up * 40. + 7.)) * .4;
      float pale = clamp(1.25 - near * 1.9 + (cloud - .5) * 1.1 + (side < 0. ? .45 : 0.), 0., 1.), white = smoothstep(.23, .06, near * (1. - .5 * step(d.y, uSun.y)));
      vec3 day = mix(mix(vec3(.40, .74, .83), vec3(.82, .92, .96), pale), vec3(.985, .963, .98), white);
      vec3 night = mix(vec3(.10, .12, .19), vec3(.025, .045, .09), smoothstep(0., .5, up)) + vec3(.30, .11, .05) * exp(-near * 2.6) * uDay * 2.;
      vec3 c = mix(night, day, smoothstep(.0, .95, uDay)); float t = .05 + .06 * cloud + .1 * exp(-up * 9.) + .75 * uDay * smoothstep(.10, .05, near);
      float hills = .035 + .03 * soft(vec2(side * 6., 1.)) + .012 * soft(vec2(side * 40., 2.)); if (d.y < hills) { c = mix(vec3(.03, .035, .05), vec3(.20, .22, .25), uDay); t = .16; } return vec4(c, t); }\n`;
  const LIT = `${HEAD}${AIR}uniform vec3 uEye; uniform float uLift; uniform int uLamps; uniform vec4 uLampAt[12], uLampOf[12]; in vec3 vPos, vNor, vCol; in vec3 vMore; flat in int vSoil; out vec4 o;
    void main() { bool glass = vMore.z > .5 && vMore.z < 1.5; if (glass && uHeat < .5) { if (hash(gl_FragCoord.xy) > .14) discard; }
      vec3 n = normalize(vNor), to = uEye - vPos; float far = length(to); if (dot(n, to) < 0.) n = -n; vec3 col = vCol; float heat = vMore.y;
      if (vSoil == 1) { float a = hash(floor(vPos.xz * 4.5) + 500.), b = hash(floor(vPos.xz * 4.5) + 900.); col *= .6 + 1. * a; col *= vec3(1. + .5 * (b - .5), 1., 1. - .4 * (b - .5)); heat += (a - .5) * .06; }
      vec3 light = mix(vec3(.10, .11, .16), vec3(.34, .335, .335), uDay) * (.7 + .3 * n.y) + vec3(.95, .82, .7) * uDay * max(0., dot(n, uSun)) + uLift * (.6 + .4 * n.y);
      for (int i = 0; i < uLamps; i++) { vec3 l = uLampAt[i].xyz - vPos; float d = length(l), k = uLampAt[i].w; light += uLampOf[i].rgb * uLampOf[i].a * (.35 + .65 * max(0., dot(n, l / d))) / (1. + d * d * 4.5 / (k * k)) * smoothstep(k * 2.6, k * .8, d); }
      vec3 c = mix(col * light, col, vMore.x); vec3 air = mix(vec3(.05, .06, .09), vec3(.55, .62, .66), uDay); float haze = 1. - exp(-far * .006);
      o = vec4(mix(c, air, haze * (1. - vMore.x)), mix(heat, .14, 1. - exp(-far * .005))); }`;
  const FULL = `${HEAD}out vec2 uv; void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(uv * 2. - 1., .9999, 1.); }`;
  const SKY = `${HEAD}${AIR}uniform vec3 uRight, uUp, uFront; uniform vec2 uTan; in vec2 uv; out vec4 o; void main() { vec2 p = (uv * 2. - 1.) * uTan; o = sky(normalize(uFront + uRight * p.x + uUp * p.y)); }`;
  const BLOCK = `${HEAD}${NOISE}uniform sampler2D uPark; uniform vec2 uCells; uniform float uHeat, uTick; uniform vec3 uRamp[14]; out vec4 o;
    vec4 mean(vec2 at) { vec4 s = vec4(0.); for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) s += texture(uPark, (at + (vec2(i, j) + .5) / 4.) / uCells); return s / 16.; }
    void main() { vec2 at = floor(gl_FragCoord.xy), q = (at + .5) / uCells; vec3 r = vec3(hash(at + 11.), hash(at + 47.), hash(at + 83.)) - .5, f = vec3(hash(at + uTick * 7.), hash(at + uTick * 13. + 31.), hash(at + uTick * 5. + 71.)) - .5;
      if (uHeat < .5) { vec3 c = vec3(mean(at + vec2(-.2, .15)).r, mean(at + vec2(.1, -.07)).g, mean(at + vec2(.06, -.07)).b); /* still: red .30 right and .22 down of green */
        c += (r * .7 + f * .3) * vec3(.115, .045, .036) * smoothstep(.0, .5, c); o = vec4(c, 1.); return; }
      float t = mean(at).a, near = 0.; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) near += max(0., texture(uPark, (at + .5 + vec2(i, j) * 1.3) / uCells).a - .5); near /= 25.;
      vec2 c = (q - vec2(.52, .34)) * vec2(1.9, 1.5); t += near * .2 * step(t, .6) + (.17 * exp(-dot(c, c) * 2.2) - .03) * (1. - smoothstep(.4, .7, t)) + (r.x * .7 + f.x * .3) * .03; /* still: the ground of the picture is lighter in the lower middle */
      float k = clamp(t, 0., 1.) * 13.; int i = int(min(k, 12.)); o = vec4(mix(uRamp[i], uRamp[i + 1], k - float(i)), 1.); }`;
  const FILM = `${HEAD}${NOISE}uniform sampler2D uBlocks; uniform vec2 uCells, uSeen, uSize; uniform float uHeat, uTick; in vec2 uv; out vec4 o;
    void main() { vec2 p = (uv - .5) * uSeen + uCells * .5, px = uSeen / uSize, e = max(vec2(.05), px), g = floor(p - .5) + .5, f = clamp((p - g - .5) / e + .5, 0., 1.);
      vec3 c = texture(uBlocks, (g + f) / uCells).rgb; float d = abs(fract(p.x + .5) - .5) / max(.085, px.x * .6);
      c += exp(-d * d) * c * pow(max(vec3(0.), 1. - c), vec3(1.6)) * mix(.85, .6, uHeat); /* still: a line that is lighter than both blocks, strongest on dark ones */
      vec2 q = (uv - .5) * vec2(1., .8); float edge = smoothstep(.06, .4, dot(q, q)); c = pow(c, vec3(1. + edge * .9 * (1. - uHeat))) * (1. - edge * .42 * uHeat); /* still: the sky gets deeper towards the corners, not greyer */
      vec2 s = gl_FragCoord.xy * 1920. / max(uSize.x, 960.); float n = hash(floor(s * vec2(.5, 1.)) + uTick * 97.) + hash(floor(s * vec2(.34, .5)) + uTick * 61. + 400.) - 1., l = dot(c, vec3(.35, .5, .15)); c += n * .24 * l * (1. - l) * mix(1., .8, uHeat) + n * .006;
      o = vec4(c, 1.); }`;
  const GREY = `${HEAD}${NOISE}uniform sampler2D uPark; uniform vec2 uSize; uniform float uTick; in vec2 uv; out vec4 o; /* The monitors of the desk: no blocks and no heat. still: grey from #4c4743 to #6d6f69 */
    void main() { vec2 x = vec2(1.4 / uSize.x, 0.); vec3 c = (texture(uPark, uv).rgb * 2. + texture(uPark, uv + x).rgb + texture(uPark, uv - x).rgb) / 4.; float l = pow(clamp(dot(c, vec3(.3, .59, .11)) * 1.15, 0., 1.), .8); l += (hash(gl_FragCoord.xy + uTick * 31.) - .5) * .07; l *= .86 + .14 * step(1., mod(gl_FragCoord.y, 2.)); vec2 q = uv - .5; o = vec4(vec3(.60, .605, .57) * (l * 1.35 + .16) * (1. - dot(q, q) * .9), 1.); }`;

  /* Shapes of size one: box and ball from -1 to 1, limb from the origin to y = 1, cone with its foot at the origin. */
  function shape(kind) {
    const v = [], tri = (...p) => { for (const q of p) v.push(...q); };
    if (kind === "box") for (const s of [-1, 1]) for (let a = 0; a < 3; a++) { const q = (u, w) => { const p = [0, 0, 0], n = [0, 0, 0]; p[a] = s; p[(a + 1) % 3] = u; p[(a + 2) % 3] = w; n[a] = s; return [...p, ...n]; }; tri(q(-1, -1), q(1, -1), q(1, 1), q(-1, -1), q(1, 1), q(-1, 1)); }
    else {
      const M = 12, rings = kind === "ball" ? [...Array(9)].map((_, i) => { const a = (i / 8 - .5) * Math.PI; return [Math.cos(a), Math.sin(a), Math.cos(a), Math.sin(a)]; }) : kind === "cone" ? [[0, 0, 0, -1], [1, 0, 0, -1], [1, 0, .8, .6], [0, 1, .8, .6]] : [[0, -.03, 0, -1], [.75, 0, .6, -.6], [1, .07, 1, 0], [1, .93, 1, 0], [.75, 1, .6, .6], [0, 1.03, 0, 1]];
      for (let i = 1; i < rings.length; i++) for (let k = 0; k < M; k++) { const q = ([r, y, n, u], j) => { const a = j / M * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [r * c, y, r * s, n * c, u, n * s]; }; const A = rings[i - 1], B = rings[i]; tri(q(A, k), q(A, k + 1), q(B, k + 1), q(A, k), q(B, k + 1), q(B, k)); }
    }
    return new Float32Array(v);
  }
  function ground() {
    const n = 151, step = .8, o = -60, v = new Float32Array(n * n * 10), ix = new Uint32Array((n - 1) * (n - 1) * 6), c = [0, 0, 0, 0]; let k = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = o + i * step, z = o + j * step, y = PARK.height(x, z), dx = PARK.height(x + .3, z) - PARK.height(x - .3, z), dz = PARK.height(x, z + .3) - PARK.height(x, z - .3), l = Math.hypot(dx, .6, dz); PARK.soil(x, z, c); v.set([x, y, z, -dx / l, .6 / l, -dz / l, ...c], (i + n * j) * 10); }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = i + n * j; ix.set([a, a + 1, a + n, a + 1, a + n + 1, a + n], k); k += 6; } return [v, ix];
  }

  /** The eye on a canvas, or null when the browser has no WebGL 2. */
  function create(canvas, still, most) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" }); if (!gl) return null;
    const program = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const at = {}; return { p, u: (n) => (at[n] ??= gl.getUniformLocation(p, n)) }; };
    let G;
    function setUp() {
      const buffer = (data, use = gl.STATIC_DRAW, kind = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, use); return b; };
      const g = { solid: program(SOLID, LIT), soil: program(SOIL, LIT), sky: program(FULL, SKY), block: program(FULL, BLOCK), film: program(FULL, FILM), grey: program(FULL, GREY), none: gl.createVertexArray(), still: {}, live: {}, count: {}, fields: {} };
      for (const s of PARK.SHAPES) {
        const mesh = shape(s), points = buffer(mesh); g.count[s] = mesh.length / 6;
        for (const [set, data, use] of [["still", still.data[s].subarray(0, Math.max(1, still.n[s]) * PARK.SIZE), gl.STATIC_DRAW], ["live", most * PARK.SIZE * 4, gl.DYNAMIC_DRAW]]) {
          const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, points); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
          const b = buffer(data, use); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, PARK.SIZE * 4, i * 16); gl.vertexAttribDivisor(2 + i, 1); } g[set][s] = { vao, b };
        }
      }
      const [v, ix] = ground(); g.land = gl.createVertexArray(); gl.bindVertexArray(g.land); buffer(v); for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); } buffer(ix, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER); g.landSize = ix.length; gl.bindVertexArray(null); G = g;
    }
    const field = (name, w, h, deep, filter) => { const f = G.fields[name]; if (f?.w === w && f.h === h) return f; if (f) { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); if (f.d) gl.deleteRenderbuffer(f.d); } const t = gl.createTexture(), b = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let d = null; if (deep) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); } return (G.fields[name] = { t, f: b, d, w, h }); };
    setUp(); canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); G = null; }); canvas.addEventListener("webglcontextrestored", setUp);

    const { sin, cos } = Math, lampAt = new Float32Array(48), lampOf = new Float32Array(48);
    /** First pass. `view`: x, y, z, head, pitch, tan (half of the height), aspect. `air`: day, heat, lift, lamps. */
    function park(live, view, air, w, h) {
      const f = field("park", w, h, true, gl.LINEAR), { x, y, z, head, pitch, tan, aspect } = view, right = [cos(head), 0, -sin(head)], front = [sin(head) * cos(pitch), sin(pitch), cos(head) * cos(pitch)], up = [-sin(head) * sin(pitch), cos(pitch), -cos(head) * sin(pitch)], low = .17 - (1 - air.day) * .3, sun = [sin(.13) * cos(low), sin(low), cos(.13) * cos(low)];
      gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
      const common = ({ p, u }) => { gl.useProgram(p); gl.uniform3f(u("uEye"), x, y, z); gl.uniform3fv(u("uRight"), right); gl.uniform3fv(u("uUp"), up); gl.uniform3fv(u("uFront"), front); gl.uniform2f(u("uTan"), tan * aspect, tan); gl.uniform3fv(u("uSun"), sun); gl.uniform1f(u("uDay"), air.day); gl.uniform1f(u("uHeat"), air.heat); return u; };
      const lamps = air.lamps.length > 12 ? [...air.lamps].sort((a, b) => Math.hypot(a[0] - x, a[2] - z) - a[3] - Math.hypot(b[0] - x, b[2] - z) + b[3]).slice(0, 12) : air.lamps; lamps.forEach((l, i) => { lampAt.set(l.slice(0, 4), i * 4); lampOf.set(l.slice(4), i * 4); });
      for (const pr of [G.solid, G.soil]) {
        const u = common(pr); gl.uniform1f(u("uLift"), air.lift || 0); gl.uniform1i(u("uLamps"), lamps.length); gl.uniform4fv(u("uLampAt"), lampAt); gl.uniform4fv(u("uLampOf"), lampOf);
        if (pr === G.soil) { gl.bindVertexArray(G.land); gl.drawElements(gl.TRIANGLES, G.landSize, gl.UNSIGNED_INT, 0); } else for (const s of PARK.SHAPES) { if (still.n[s]) { gl.bindVertexArray(G.still[s].vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, G.count[s], still.n[s]); } if (live.n[s]) { gl.bindVertexArray(G.live[s].vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.live[s].b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, live.data[s], 0, live.n[s] * PARK.SIZE); gl.drawArraysInstanced(gl.TRIANGLES, 0, G.count[s], live.n[s]); } }
      }
      common(G.sky); gl.depthMask(false); gl.bindVertexArray(G.none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.DEPTH_TEST); return f;
    }
    const fill = (pr, from, to, w, h, set) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, w, h); gl.useProgram(pr.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, from.t); set(pr.u); gl.bindVertexArray(G.none); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    /** What the robot sees, on the whole canvas. */
    function see(live, view, air, tick) {
      if (!G) return; const aspect = canvas.width / canvas.height, seen = [aspect * FRAME[1] / CELL[0], ROWS], wide = columns(aspect);
      const small = park(live, { ...view, tan: view.tan * TALL / ROWS, aspect: wide * CELL[0] / (TALL * CELL[1]) }, air, wide * IN[0], TALL * IN[1]), blocks = field("blocks", wide, TALL, false, gl.LINEAR);
      fill(G.block, small, blocks.f, wide, TALL, (u) => { gl.uniform2f(u("uCells"), wide, TALL); gl.uniform1f(u("uHeat"), air.heat); gl.uniform1f(u("uTick"), tick); gl.uniform3fv(u("uRamp"), RAMP.flat()); });
      fill(G.film, blocks, null, canvas.width, canvas.height, (u) => { gl.uniform2f(u("uCells"), wide, TALL); gl.uniform2f(u("uSeen"), ...seen); gl.uniform2f(u("uSize"), canvas.width, canvas.height); gl.uniform1f(u("uHeat"), air.heat); gl.uniform1f(u("uTick"), tick); });
    }
    /** What a camera of the park sees: plain and grey, on the whole canvas. */
    function watch(live, view, air, tick) { if (!G) return; const w = canvas.width, h = canvas.height, p = park(live, { ...view, aspect: w / h }, { ...air, heat: 0 }, w, h); fill(G.grey, p, null, w, h, (u) => { gl.uniform2f(u("uSize"), w, h); gl.uniform1f(u("uTick"), tick); }); }
    /** The blocks of the last picture, as [red, green, blue] rows from the top. For the test in the browser. */
    function blocks() { const f = G.fields.blocks, d = new Uint8Array(f.w * f.h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.readPixels(0, 0, f.w, f.h, gl.RGBA, gl.UNSIGNED_BYTE, d); return { wide: f.w, tall: f.h, at: (x, y) => [...d.subarray(((f.h - 1 - y) * f.w + x) * 4, ((f.h - 1 - y) * f.w + x) * 4 + 3)] }; }
    return { see, watch, blocks, gl };
  }
  return { create, columns, ROWS, TALL, CELL, RAMP };
})(typeof PARK === "undefined" ? require("./world.js") : PARK);
if (typeof module !== "undefined") module.exports = EYE;
