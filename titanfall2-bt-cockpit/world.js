/* What the hatch shows: a flooded valley under a storm, the weir house, and the machine's own right hand. All of it is this tribute's. */
const WORLD = (() => {
  const { clamp, mix, ease, poly, line, slope, glow, cable, canvas, random } = KIT;
  const HOR = 446, F = 900, EYE = 6.4; /* horizon, focal length in px, height of the eye in metres */
  const FOG = [112, 152, 166], fog = `rgb(${FOG})`;
  const LENGTH = 270, HOUSE = 160, FORD = 262;
  const bend = (z) => 5 * Math.sin(z * .021) + 2 * Math.sin(z * .053);

  /* A sheet of noise that joins at its edges */
  const N = 256, noise = new Uint8Array(N * N);
  { const r = random(41); let field = new Float32Array(N * N); for (const [cells, k] of [[8, .5], [16, .27], [32, .15], [64, .08]]) { const g = Float32Array.from({ length: cells * cells }, r); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x * cells / N, v = y * cells / N, i = u | 0, j = v | 0, a = ease(u - i), b = ease(v - j), at = (p, q) => g[(q % cells) * cells + p % cells]; field[y * N + x] += k * mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b); } } for (let i = 0; i < N * N; i++) noise[i] = clamp((field[i] - .22) * 1.8) * 255; }
  const at = (u, v) => noise[(v & 255) << 8 | u & 255] / 255;

  let art, small; /* the still pictures, made once */
  const sprite = (w, h, scale, draw, foot = 0) => { const c = canvas(w * scale, h * scale), x = c.getContext("2d"); x.scale(scale, scale); x.translate(w / 2, h); draw(x); if (foot) { x.globalCompositeOperation = "destination-out"; x.fillStyle = slope(x, [0, -foot, 0, 0], "rgba(0,0,0,0)", "#000"); x.fillRect(-w / 2, -foot, w, foot); x.globalCompositeOperation = "source-over"; } const mist = canvas(c.width, c.height), m = mist.getContext("2d"); m.drawImage(c, 0, 0); m.globalCompositeOperation = "source-in"; m.fillStyle = fog; m.fillRect(0, 0, c.width, c.height); return { c, mist, w, h }; };
  const branch = (x, r, px, py, angle, size, width) => { if (size < .35) return; const qx = px + Math.cos(angle) * size, qy = py + Math.sin(angle) * size; line(x, [[px, py], [qx, qy]], "#10181a", width); const n = size > 1.2 ? 3 : 2; for (let i = 0; i < n; i++) branch(x, r, mix(px, qx, .55 + .45 * i / (n - 1)), mix(py, qy, .55 + .45 * i / (n - 1)), angle + (r() - .5) * 1.1, size * (.55 + r() * .2), width * .6); };
  const poplar = (seed) => (x) => { const r = random(seed); x.lineCap = "round"; line(x, [[0, 0], [.1, -13]], "#10181a", .28); for (let y = 2; y < 13; y += .32) for (const s of [-1, 1]) branch(x, r, 0, -y, -Math.PI / 2 + s * (.28 + r() * .3), 1.7 * (1.15 - y / 15) + r() * .5, .09); x.fillStyle = "#2c3a2c"; for (let i = 0; i < 150; i++) { const y = 2 + r() * 11; x.globalAlpha = .4 + r() * .5; x.fillRect((r() - .5) * 2.6 * (1.1 - y / 16), -y, .12, .09); } x.globalAlpha = 1; };
  const bush = (seed) => (x) => { const r = random(seed); for (let i = 0; i < 260; i++) { const a = Math.PI * r(), d = Math.sqrt(r()) * 2.1, k = r(); x.fillStyle = k > .8 ? "#4d5f45" : k > .4 ? "#27362c" : "#141f1c"; x.beginPath(); x.ellipse(Math.cos(a) * d * 1.2, -Math.sin(a) * d, .22, .13, r() * 3, 0, 7); x.fill(); } };
  const reeds = (seed) => (x) => { const r = random(seed); x.lineCap = "round"; for (let i = 0; i < 90; i++) { const a = (r() - .5) * 3.6, h = .7 + r() * 1.3; x.beginPath(); x.moveTo(a, 0); x.quadraticCurveTo(a, -h * .7, a + .25 + r() * .5, -h); x.strokeStyle = ["#3d4838", "#5f6650", "#222d27", "#76775c"][r() * 4 | 0]; x.lineWidth = .035; x.stroke(); } };
  const post = (x) => { line(x, [[0, 0], [0, -8.4]], "#1a2020", .26); line(x, [[-1.3, -7.6], [1.3, -7.6]], "#1a2020", .16); for (const a of [-1.2, 0, 1.2]) line(x, [[a, -7.65], [a, -7.95]], "#7f9290", .14); };
  const barn = (x) => { poly(x, [[-5.5, 0], [-5.5, -4], [0, -7], [5.5, -4], [5.5, 0]], "#253033"); poly(x, [[-6, -3.8], [0, -7.2], [0, -6.7], [-5.8, -3.4]], "#5d6d70"); poly(x, [[6, -3.8], [0, -7.2], [0, -6.7], [5.8, -3.4]], "#46575b"); poly(x, [[-1.6, 0], [-1.6, -3], [1.6, -3], [1.6, 0]], "#0c1213"); for (let a = -5; a <= 5; a++) line(x, [[a, 0], [a, -3.9]], "#18211f", .05); };
  const rock = (seed) => (x) => { const r = random(seed), p = [...Array(9)].map((_, i) => [Math.cos(Math.PI * i / 8) * 1.5, -Math.sin(Math.PI * i / 8) * (.7 + r() * .5)]); poly(x, p, "#2a3335"); poly(x, [p[2], p[4], p[6], [0, -.35]], "#556366"); };
  /* The weir house: a stone hut on the lock wall, with a flat roof, a stair and one lit window */
  const house = (x) => {
    poly(x, [[-6.5, 0], [-6.5, -1.6], [6.5, -1.6], [6.5, 0]], slope(x, [0, -1.6, 0, 0], "#6c7776", "#2c3535")); poly(x, [[-4, -1.6], [-4, -6], [3, -6], [3, -1.6]], slope(x, [-4, 0, 3, 0], "#7d8785", "#4d5958")); poly(x, [[3, -1.6], [3, -6], [5, -5.6], [5, -1.6]], "#303b3b");
    const r = random(9); for (let i = 0; i < 70; i++) { x.fillStyle = r() > .5 ? "#8f999622" : "#1d262644"; x.fillRect(-4 + r() * 6.4, -1.8 - r() * 4, .35 + r() * .5, .22); }
    poly(x, [[-4.4, -6], [-4.4, -6.35], [3.4, -6.35], [5.3, -5.95], [5.3, -5.6], [3.2, -6]], "#aab4b1"); poly(x, [[-2.6, -4.7], [-2.6, -3.3], [-1.2, -3.3], [-1.2, -4.7]], "#f4c869"); line(x, [[-1.9, -4.7], [-1.9, -3.3]], "#3a3020", .07); line(x, [[-2.6, -4], [-1.2, -4]], "#3a3020", .07); poly(x, [[.4, -1.6], [.4, -4.1], [1.8, -4.1], [1.8, -1.6]], "#1c2525");
    for (const a of [-4.2, -2.4, -.6, 1.2, 3]) line(x, [[a, -6.35], [a, -7.2]], "#28312f", .07); line(x, [[-4.2, -7.2], [3, -7.2]], "#28312f", .08);
    for (const a of [-6, -5.2]) line(x, [[a, 0], [a, -8.8]], "#1f2826", .2); line(x, [[-6.3, -8.8], [-4.9, -8.8]], "#1f2826", .3); poly(x, [[-5.95, -1.2], [-5.95, -5], [-5.25, -5], [-5.25, -1.2]], "#3a4745");
  };
  const village = (x) => { const r = random(5); for (let i = 0; i < 16; i++) { const a = -22 + i * 2.8, h = 3 + r() * 4, w = 2.6 + r() * 2; poly(x, [[a, 0], [a, -h], [a + w / 2, -h - 1.4], [a + w, -h], [a + w, 0]], r() > .5 ? "#39474b" : "#2d3a3e"); for (let k = 0; k < 2; k++) if (r() > .35) { x.fillStyle = "#ffd98a"; x.fillRect(a + .5 + k * 1.1, -h + .7, .55, .7); } } poly(x, [[2, 0], [2, -13], [3.5, -16], [5, -13], [5, 0]], "#2b383c"); x.fillStyle = "#ffd98a"; x.fillRect(3.1, -12, .8, 1.3); };

  const things = [];
  { const r = random(77); for (let z = 12; z < 330; z += 28) things.push({ z, x: -9.5, art: "post", wire: true }); for (let z = 6; z < 300; z += 10 + r() * 5) if (Math.abs(z - HOUSE) > 14) things.push({ z, x: 11 + r() * 3, art: r() > .5 ? "poplar" : "poplar2" }); for (let z = 5; z < 320; z += 2.2) { const s = r() > .5 ? 1 : -1, near = r() > .4; if (s < 0 && Math.abs(z - HOUSE) < 12) continue; things.push({ z, x: s * (near ? 5.6 + r() * 3 : 14 + r() * 34), art: ["bush", "reeds", "reeds2", "rock", "bush2", "reeds"][r() * 6 | 0] }); } things.push({ z: 66, x: -26, art: "barn" }, { z: 118, x: 30, art: "barn" }, { z: HOUSE, x: -11.5, art: "house" }, { z: LENGTH + 130, x: 10, art: "village" }); things.sort((a, b) => b.z - a.z); }

  const make = (light) => {
    small = light; const k = light ? .25 : 1, S = (w, h, s, d, foot) => sprite(w, h, s * k, d, foot);
    art = { poplar: S(5, 14.5, 36, poplar(1)), poplar2: S(5, 14.5, 36, poplar(2)), bush: S(6, 2.6, 60, bush(3), .7), bush2: S(6, 2.6, 60, bush(4), .7), reeds: S(5, 2.3, 60, reeds(5), .3), reeds2: S(5, 2.3, 60, reeds(6), .3), post: S(3.4, 8.8, 40, post, .4), barn: S(13, 7.6, 24, barn, .9), rock: S(3.4, 1.4, 60, rock(8), .3), house: S(14, 9.2, 46, house, .35), village: S(50, 17, 10, village) };
    /* Sky: 2300 × 760 px of the frame, from x −190 and y −300 */
    const W = light ? 92 : 460, H = light ? 30 : 152, sky = canvas(W, H), s = sky.getContext("2d"), d = s.createImageData(W, H), top = [13, 27, 36], low = [176, 208, 216];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / W, v = y / H, q = 1 / (1.12 - v), n = .5 * at(u * 300 * q + 40, q * 90) + .3 * at(u * 700 * q, q * 200) + .2 * at(u * 1500 * q, q * 420), gap = Math.exp(-(((u - .46) / .17) ** 2)) * v * 1.7, b = clamp(v ** 1.7 * .9 + (n - .48) * .75 * (1.1 - v) + gap * .28), i = (y * W + x) * 4; for (let c = 0; c < 3; c++) d.data[i + c] = mix(top[c], low[c], b); d.data[i + 3] = 255; }
    s.putImageData(d, 0, 0); art.sky = sky;
    const hills = canvas(light ? 230 : 1150, light ? 40 : 200), h = hills.getContext("2d"); h.scale(hills.width / 2300, hills.height / 400);
    for (const [base, rise, step, colour] of [[250, 230, 1.7, "#6f949f"], [300, 170, 2.9, "#4c6f7b"], [350, 110, 4.7, "#2f4c56"]]) { const p = [[0, 400]]; for (let x = 0; x <= 2300; x += 6) p.push([x, base + 90 - rise * (.62 * at(x * step / 40 + base, base) + .26 * at(x * step / 11, base * 3) + .12 * at(x * step / 4, base * 7))]); p.push([2300, 400]); poly(h, p, slope(h, [0, base - 80, 0, 400], colour, fog)); }
    art.hills = hills; const gw = light ? 96 : 400, gh = light ? 38 : 160; art.ground = canvas(gw, gh); art.pixels = art.ground.getContext("2d").createImageData(gw, gh);
  };

  /* Ground and water, point by point: y is a line of the picture, z its distance */
  const ground = (c, v) => {
    const { width: w, height: h } = art.ground, d = art.pixels.data, TOP = HOR, TALL = 1200 - TOP, WIDE = 2300, flood = v.flood, here = bend(v.at);
    for (let j = 0; j < h; j++) {
      const y = (j + .5) * TALL / h, z = F * EYE / y, Z = z + v.at, f = 1 - Math.exp(-z / 150), centre = bend(Z) - here, detail = clamp(60 / z), shine = clamp(.2 + z / 95, 0, .92), far = z > 70, beam = v.lamp * clamp((z - 6) / 6) * clamp((50 - z) / 34) * .5, clear = 1 - f, fr = FOG[0] * f, fg = FOG[1] * f, fb = FOG[2] * f;
      for (let i = 0; i < w; i++) {
        const X = (i * WIDE / w - 1150 + v.look) * z / F, n = far ? .5 : .5 + (at(X * 9 + 90, Z * 9) - .5) * detail, big = at(X * 1.7 + 500, Z * 1.7), wave = .5 + (at(X * 5 + v.t * 9, Z * 13 - v.t * 14) - .5) * detail, off = Math.abs(X - centre), level = (off < 4.4 ? 1 : off < 7 ? 1 - (off - 4.4) / 2.6 : -.35) * .8 + (big - .5) * 1.1 + (n - .5) * .5 - flood;
        const dry = clamp((level - .17) / .16), k = .42 + n * .72 - big * .15, road = clamp((4.3 - off) / .4), rut = clamp((.75 - Math.abs(off - 2)) / .35) * .3, s = clamp(shine + (wave - .5) * .8), wet = clamp((level + .1) * 2.2) * .5, rim = clamp(1 - Math.abs(level - .2) / .05) * 34;
        let r = mix(mix(11, 158, s), 50, wet) + rim, g = mix(mix(24, 192, s), 60, wet) + rim, b = mix(mix(31, 202, s), 58, wet) + rim;
        if (dry) { r = mix(r, mix(30, 84 * (1 - rut), road) * k * 1.25, dry); g = mix(g, mix(46, 90 * (1 - rut * .8), road) * k * 1.25, dry); b = mix(b, mix(34, 86 * (1 - rut * .7), road) * k * 1.25, dry); }
        if (beam > 0 && X * X < 90) { const lamp = beam * Math.exp(-(X * X) / 26); r += lamp * (70 + r * .7); g += lamp * (68 + g * .65); b += lamp * (56 + b * .5); }
        const p = (j * w + i) * 4; d[p] = r * clear + fr; d[p + 1] = g * clear + fg; d[p + 2] = b * clear + fb; d[p + 3] = 255;
      }
    }
    art.ground.getContext("2d").putImageData(art.pixels, 0, 0); c.drawImage(art.ground, -190 , TOP, WIDE, TALL);
  };

  /* A person in a yellow oilskin, about 2 units high, feet at 0,0 */
  const person = (c, sit, t, calm) => {
    const shiver = calm ? 0 : Math.sin(t * 23) * .012; c.save(); c.translate(shiver, 0); c.lineCap = "round";
    if (sit) { poly(c, [[-.62, 0], [-.6, -.5], [-.34, -1.02], [.18, -1.06], [.44, -.6], [.86, -.46], [.9, -.08], [.6, 0]], slope(c, [-.6, -1, .7, 0], "#f3c33c", "#a9720f")); poly(c, [[.3, -.5], [.78, -.62], [.94, -.16], [.8, 0], [.52, -.02]], "#26333a"); line(c, [[-.2, -.82], [.28, -.42], [.66, -.5]], "#c98f1c", .2); line(c, [[-.5, -.2], [-.3, -.7]], "#8c5f10", .04); poly(c, [[.62, 0], [.98, -.02], [1.04, .1], [.62, .1]], "#141b1d"); }
    else { line(c, [[-.14, 0], [-.12, -.8]], "#26333a", .17); line(c, [[.14, 0], [.1, -.8]], "#26333a", .17); poly(c, [[-.34, -.5], [-.26, -1.4], [.26, -1.4], [.36, -.5]], slope(c, [-.3, 0, .3, 0], "#f3c33c", "#b67c14")); const a = Math.sin(t * 3) * .3; line(c, [[.2, -1.3], [.5, -1.7], [.55 + a * .4, -2.1]], "#d9a526", .13); line(c, [[-.22, -1.3], [-.4, -.85]], "#d9a526", .13); }
    const y = sit ? -1.24 : -1.6, x = sit ? -.02 : 0; c.beginPath(); c.ellipse(x, y, .23, .27, sit ? .15 : 0, 0, 7); c.fillStyle = slope(c, [x - .2, y - .2, x + .2, y + .2], "#ffd45a", "#b67c14"); c.fill(); c.beginPath(); c.ellipse(x + .1, y + .03, .12, .17, 0, 0, 7); c.fillStyle = "#c99a78"; c.fill(); c.beginPath(); c.ellipse(x + .06, y - .08, .16, .1, .3, 0, 7); c.fillStyle = "#4b3a30"; c.fill(); c.restore();
  };

  /* The right hand of the machine: forearm, guard rail and a palm that carries people. Pixels of the frame. */
  const hand = (c, v) => { /* two still layers, with the person between them */
    const reach = ease(v.reach ?? 0), sway = v.bob * .9, k = small ? .2 : .8; c.save(); c.translate(-150 * reach + Math.sin(v.step * Math.PI) * 5, sway + 90 * reach * (1 - reach) * 2 - 26 * reach);
    const layer = (name, draw) => { art[name] ??= (() => { const s = canvas(1240 * k, 640 * k), x = s.getContext("2d"); x.scale(k, k); x.translate(-880, -480); x.lineJoin = x.lineCap = "round"; draw(x); return s; })(); c.drawImage(art[name], 880, 480, 1240, 640); };
    layer("palm", palm); if (v.rider) { c.save(); c.translate(1096, 760); c.scale(112, 112); person(c, true, v.t, v.calm); c.restore(); } layer("arm", arm); c.restore();
  };
  const finger = (c, x, y, lift, dark) => { const p = [[x, y], [x - 22, y - 62 * lift], [x + 2, y - 118 * lift], [x + 40, y - 138 * lift]]; for (const [w, col] of [[40, "#0a0f10"], [33, dark ? "#39433f" : "#5a665f"], [12, dark ? "#566159" : "#929d92"]]) line(c, p, col, w); for (const q of p.slice(1, 3)) { c.beginPath(); c.arc(q[0], q[1], 13, 0, 7); c.fillStyle = "#10181a"; c.fill(); c.beginPath(); c.arc(q[0], q[1], 6, 0, 7); c.fillStyle = "#7d8a84"; c.fill(); } };
  const palm = (c) => {
    /* fingers at the far side of the palm */
    finger(c, 1090, 668, .82, true); finger(c, 1010, 684, .92, true);
    poly(c, [[912, 716], [1100, 644], [1262, 660], [1226, 790], [1030, 812]], slope(c, [920, 700, 1230, 800], "#5c6962", "#262f2c"), "#0a0f10", 3); poly(c, [[912, 716], [1030, 812], [1226, 790], [1230, 818], [1028, 846], [904, 742]], "#1c2423", "#0a0f10", 3);
    for (let i = 1; i < 6; i++) line(c, [[912 + i * 32, 716 - i * 12], [1030 + i * 33, 811 - i * 3.6]], "#2a34307a", 5);
  };
  const arm = (c) => {
    finger(c, 934, 726, 1, false);
    /* thumb, wrist */
    line(c, [[1190, 800], [1130, 836], [1072, 800]], "#0a0f10", 44); line(c, [[1190, 800], [1130, 836], [1072, 800]], "#59655e", 35); line(c, [[1186, 792], [1130, 826], [1078, 794]], "#94a095", 9);
    poly(c, [[1216, 652], [1320, 618], [1372, 640], [1350, 900], [1216, 856]], slope(c, [1210, 0, 1370, 0], "#111919", "#48534e", "#121a1a")); for (let i = 0; i < 5; i++) line(c, [[1236 + i * 27, 652 - i * 6], [1232 + i * 27, 862 + i * 8]], i % 2 ? "#5a6660" : "#0a1011", 7);
    /* guard rail with its black grip */
    const rail = [[1330, 640], [1338, 572], [1392, 536], [1640, 520], [1742, 548], [1786, 640], [1800, 760]];
    for (const [w, col] of [[42, "#0a1011"], [34, "#6d7a7a"], [10, "#d4dedd"]]) { c.save(); if (w === 10) c.translate(-4, -9); KIT.curve(c, rail); c.strokeStyle = col; c.lineWidth = w; c.stroke(); c.restore(); } line(c, [[1500, 528], [1630, 520]], "#0b1010", 46); line(c, [[1502, 518], [1628, 510]], "#2f3a3a", 9);
    /* forearm */
    poly(c, [[1330, 700], [1420, 650], [1920, 800], [1920, 1080], [1330, 1080], [1300, 900]], slope(c, [1400, 700, 1500, 1080], "#333d38", "#0a0f0e"), "#0a0f10", 3); for (const [a, b] of [[[1345, 880], [1900, 1010]], [[1420, 760], [1392, 1080]], [[1690, 830], [1660, 1080]]]) { line(c, [a, b], "#070b0b", 5); line(c, [[a[0], a[1] + 4], [b[0], b[1] + 4]], "#4b5852", 1.5); } for (let i = 0; i < 6; i++) line(c, [[1440 + i * 26, 912 + i * 6], [1432 + i * 26, 966 + i * 6]], "#060a0a", 9); cable(c, [[1300, 930], [1420, 1010], [1600, 1040], [1930, 1030]], 20, "#0b0f0f", "#5d6e6a", "#2a1a14"); poly(c, [[1330, 700], [1392, 628], [1470, 606], [1660, 634], [1748, 720], [1920, 776], [1920, 880], [1700, 806], [1440, 742]], slope(c, [1400, 610, 1560, 850], "#9aa79c", "#465149"), "#0c1212", 5);
    poly(c, [[1420, 640], [1476, 622], [1630, 646], [1700, 716], [1660, 744], [1470, 690]], slope(c, [1420, 620, 1660, 740], "#bcc8bc", "#68766b"), "#38443c", 2); poly(c, [[1520, 660], [1606, 674], [1636, 706], [1552, 690]], "#28322f", "#0c1212", 3); poly(c, [[1716, 742], [1920, 806], [1920, 832], [1706, 764]], "#d58a2c"); for (let x = 1724; x < 1920; x += 40) poly(c, [[x, 743 + (x - 1716) * .31], [x + 16, 748 + (x - 1716) * .31], [x + 6, 770 + (x - 1716) * .31], [x - 10, 765 + (x - 1716) * .31]], "#141a1a");
    for (const [x, y] of [[1440, 654], [1650, 660], [1682, 724], [1484, 694], [1370, 712], [1800, 820]]) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fillStyle = "#1c2422"; c.fill(); c.beginPath(); c.arc(x - 1, y - 1.5, 3, 0, 7); c.fillStyle = "#dfe6de"; c.fill(); }
    c.save(); c.transform(.97, .29, -.18, 1, 1500, 770); KIT.letters(c, "TWO PEOPLE", 0, 0, "#e4eadf", { weight: 3.2, size: 1.05 }); KIT.letters(c, "HOLD THE RAIL", 0, 30, "#c0cabd", { weight: 2, size: .62 }); c.restore();
    for (const [a, b] of [[[1290, 930], [1210, 850]], [[1330, 960], [1246, 868]]]) { line(c, [a, b], "#0a1011", 26); line(c, [a, b], "#8d9a98", 15); line(c, [a, [mix(a[0], b[0], .55), mix(a[1], b[1], .55)]], "#2b3534", 22); }
    c.globalCompositeOperation = "lighter"; glow(c, 1300, 622, 60, "rgba(255,226,160,.75)", "rgba(255,200,110,0)"); c.globalCompositeOperation = "source-over"; c.beginPath(); c.arc(1300, 622, 11, 0, 7); c.fillStyle = "#fff2cf"; c.fill();
  };

  const drops = [...Array(170)].map((_, i) => { const r = random(i * 7 + 3); return [r(), r(), .4 + r() * .9]; });
  /* v: at, t, look, roll, bob, step, flood, lamp, wind, rider, waiting, calm, reach, still, hand */
  const draw = (c, v) => {
    if (!art) make(false); c.save(); c.fillStyle = fog; c.fillRect(0, 0, 1920, 1080); c.save(); c.translate(960, 540 + v.bob); c.rotate(v.roll); c.scale(1.06, 1.06); c.translate(-960, -540);
    c.drawImage(art.sky, -190 - v.look * .25, -300, 2300, 760); c.drawImage(art.hills, -190 - v.look * .4, HOR - 382, 2300, 400); ground(c, v);
    const here = bend(v.at), px = (x, z) => 960 + (x + bend(z) * (Math.abs(x) < 20 ? 1 : .4) - here) * F / (z - v.at) - v.look, py = (y, z) => HOR + (EYE - y) * F / (z - v.at); let last = null, mist = 0;
    for (const o of things) {
      const z = o.z - v.at; if (z < 2.6 || z > 420) { if (o.wire && z < 2.6 && last) last = null; continue; }
      while (mist < 2 && z < [70, 34][mist]) { const g = c.createLinearGradient(0, HOR - 130, 0, HOR + 150); g.addColorStop(0, "rgba(140,180,192,0)"); g.addColorStop(.52, `rgba(140,180,192,${[.3, .14][mist]})`); g.addColorStop(1, "rgba(140,180,192,0)"); c.fillStyle = g; c.fillRect(-190, HOR - 130, 2300, 280); mist++; }
      const a = art[o.art], k = F / z, x = px(o.x, o.z), y = py(o.art === "house" ? -.2 : -.15, o.z), w = a.w * k, h = a.h * k, f = o.art === "village" ? .45 : 1 - Math.exp(-z / 120); if (x + w < -260 || x - w > 2200) { if (!o.wire) continue; }
      if (o.wire) { if (last) for (const s of [-1.2, 0, 1.2]) { const x0 = last.x + s * last.k, y0 = last.y - 7.9 * last.k, x1 = x + s * k, y1 = y - 7.9 * k; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 1.1 * (k + last.k) / 2, x1, y1); c.strokeStyle = "rgba(24,32,34,.75)"; c.lineWidth = clamp(.05 * k, .7, 3); c.stroke(); } last = { x, y, k }; }
      c.globalAlpha = clamp((z - 2.6) / 1.5); c.drawImage(a.c, x - w / 2, y - h, w, h); if (f > .06) { c.globalAlpha *= f; c.drawImage(a.mist, x - w / 2, y - h, w, h); } c.globalAlpha = 1;
      if (o.art === "house") { c.save(); c.globalCompositeOperation = "lighter"; glow(c, x - 1.9 * k, y - 4 * k, 3.4 * k, "rgba(255,200,100,.4)", "rgba(255,180,80,0)"); c.restore(); if (v.waiting) { c.save(); c.translate(x + 1.2 * k, y - 6.35 * k); c.scale(k, k); person(c, false, v.still ? 0 : v.t, false); c.restore(); } }
    }
    if (v.log) { const z = mix(40, 13.5, ease(v.log)), k = F / z, y = HOR + EYE * k * .93; c.save(); c.translate(960 + mix(-32, -.4, ease(v.log)) * k, y); c.rotate(-.12); c.scale(k, k); poly(c, [[-7, -.6], [6.4, -.75], [6.6, .1], [-7, .3]], slope(c, [0, -.8, 0, .3], "#5b5246", "#1c1814")); for (const [a, b] of [[-5, 1.6], [-2.5, 1.1], [2, 1.8], [4.6, 1.2]]) line(c, [[a, -.5], [a - .5, -.6 - b]], "#2a231c", .2); c.restore(); }
    c.restore();
    if (v.hand !== false) hand(c, v);
    /* rain */
    c.beginPath(); const slant = .16 + v.wind * .5; for (const [a, b, s] of drops) { const p = v.still ? 0 : v.t * s * 1.9, y = ((b + p) % 1) * 1240 - 80, x = ((a + slant * p * .6 + 9) % 1) * 2100 - 90, l = 26 + s * 46; c.moveTo(x, y); c.lineTo(x - slant * l, y - l); } c.strokeStyle = "rgba(196,226,234,.26)"; c.lineWidth = 1.6; c.stroke();
    const shade = c.createRadialGradient(930, 470, 260, 930, 520, 1180); shade.addColorStop(0, "rgba(3,12,17,0)"); shade.addColorStop(1, "rgba(3,12,17,.78)"); c.fillStyle = shade; c.fillRect(0, 0, 1920, 1080); c.restore();
  };
  return { draw, make, person, LENGTH, HOUSE, FORD, HOR, things, get small() { return small; } };
})();
