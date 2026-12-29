"use strict";
/* The picture behind the glass: a salt works at dusk and the pump room where
   the suit wakes up. Both places are the tribute's own; nothing here is traced
   from the game. A very small 3D: flat polygons and cut-out figures. */
(function (root) {
  const TAU = Math.PI * 2, NEAR = 0.15;
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`;
  const DUSK = [201, 142, 132], CRUST = [196, 178, 178], BRINE = [[92, 84, 118], [128, 88, 112], [76, 92, 122]];

  /* ---- what stands where, in metres. North is +z. ---- */
  const HEAPS = [[-9, 17, 2.6], [-13, 14, 1.8], [12, 22, 3], [20, 6, 2.4], [-22, -4, 2.8], [6, -16, 2.4], [-8, -24, 3], [26, 26, 2.6], [-28, 22, 3.2], [16, -28, 2.6]].map(([x, z, r]) => ({ x, z, r }));
  const PUMPS = [[-20, 38, 0.4], [4, 52, 1.7], [36, 34, 0.9], [48, -6, 2.2], [-46, 6, 0.2], [-30, -38, 1.1], [18, -48, 2.8]].map(([x, z, a]) => ({ x, z, a }));
  const EDGE = 40;
  const LAMPS = { left: [-3.1, 1.7, 7.9], right: [3.1, 1.7, 7.9], up: [0, 3.15, 7.9], down: [0, 0.3, 7.9] };
  const EYE = 1.65, MARK = 3.2;

  /* ---- camera ---- */
  function camera(me, w, h) {
    const f = 0.62 * Math.max(w, h * 1.3), cy = Math.cos(me.yaw), sy = Math.sin(me.yaw), cp = Math.cos(me.pitch), sp = Math.sin(me.pitch);
    const view = (x, y, z) => {
      const dx = x - me.x, dz = z - me.z, up = y - EYE, ahead = dx * sy + dz * cy;
      return [dx * cy - dz * sy, up * cp - ahead * sp, ahead * cp + up * sp];
    };
    const flat = ([x, y, z]) => [w / 2 + f * x / z, h / 2 - f * y / z];
    return { f, view, flat, w, h };
  }
  /* Is this point inside a picture of w x h? */
  function inPicture(me, w, h, point) {
    const cam = camera(me, w, h), v = cam.view(...point);
    if (v[2] <= NEAR) return false;
    const [x, y] = cam.flat(v);
    return x >= 0 && x <= w && y >= 0 && y <= h;
  }
  function polygon(g, cam, points, fill) {
    const v = points.map((p) => cam.view(...p)), out = [];
    v.forEach((a, i) => {
      const b = v[(i + 1) % v.length];
      if (a[2] > NEAR) out.push(cam.flat(a));
      if ((a[2] > NEAR) !== (b[2] > NEAR)) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push(cam.flat([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR])); }
    });
    if (out.length < 3) return;
    g.fillStyle = fill; g.beginPath();
    out.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath(); g.fill();
  }
  /* Draw a flat figure standing at x, z. Inside, one unit is a metre and y goes up from the ground. */
  function figure(g, cam, x, y, z, draw) {
    const v = cam.view(x, y, z);
    if (v[2] < 0.5) return;
    const [sx, sy] = cam.flat(v), k = cam.f / v[2];
    if (sx < -6 * k || sx > cam.w + 6 * k) return;
    g.save(); g.translate(sx, sy); g.scale(k, -k); draw(g, Math.min(1, v[2] / 90)); g.restore();
  }
  const shape = (g, fill, pts) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  const disc = (g, fill, x, y, r) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const line = (g, stroke, width, pts) => { g.strokeStyle = stroke; g.lineWidth = width; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };

  /* ---- salt works ---- */
  function sky(g, cam, me) {
    const { w, h, f } = cam, mid = h / 2;
    const s = g.createLinearGradient(0, 0, 0, mid);
    s.addColorStop(0, "#343a5c"); s.addColorStop(.55, "#6f5f80"); s.addColorStop(1, "#d99c86");
    g.fillStyle = s; g.fillRect(0, 0, w, mid + 1);
    g.fillStyle = "rgba(255,240,225,.7)";
    for (let i = 0; i < 90; i++) {
      const a = wrap(i * 2.399 - me.yaw), up = .16 + ((i * 37) % 60) / 100;
      if (Math.abs(a) < 1.2) g.fillRect(w / 2 + f * Math.tan(a), mid - f * up, i % 7 ? 1.2 : 2.2, i % 7 ? 1.2 : 2.2);
    }
    const sun = wrap(-0.55 - me.yaw);
    if (Math.abs(sun) < 1.4) {
      const x = w / 2 + f * Math.tan(sun), glow = g.createRadialGradient(x, mid, 0, x, mid, f * .7);
      glow.addColorStop(0, "rgba(255,214,150,.85)"); glow.addColorStop(.12, "rgba(255,190,130,.4)"); glow.addColorStop(1, "rgba(255,170,130,0)");
      g.fillStyle = glow; g.fillRect(0, 0, w, mid + 1);
    }
    /* far headlands, a sum of waves around the circle */
    for (const [tone, tall, seed] of [["#8f7288", .075, 1], ["#6b5a74", .045, 4]]) {
      g.fillStyle = tone; g.beginPath(); g.moveTo(0, mid + 1);
      for (let x = 0; x <= w + 16; x += 16) {
        const a = Math.atan((x - w / 2) / f) + me.yaw;
        const y = tall * Math.max(0, .45 + .4 * Math.sin(a * 2 + seed) + .22 * Math.sin(a * 5 + seed * 2) + .08 * Math.sin(a * 13));
        g.lineTo(x, mid - f * y);
      }
      g.lineTo(w, mid + 1); g.closePath(); g.fill();
    }
  }
  const wrap = (a) => a - TAU * Math.round(a / TAU);

  function ground(g, cam, me) {
    const { w, h } = cam, s = g.createLinearGradient(0, h / 2, 0, h);
    s.addColorStop(0, mix(CRUST, DUSK, .8)); s.addColorStop(.25, mix(CRUST, DUSK, .3)); s.addColorStop(1, "#b9a6aa");
    g.fillStyle = s; g.fillRect(0, h / 2, w, h / 2 + 1);
    const cx = Math.round(me.x / 10), cz = Math.round(me.z / 10);
    for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) {
      const x = (cx + i) * 10, z = (cz + j) * 10, d = Math.hypot(x - me.x, z - me.z);
      const kind = ((cx + i) * 7 + (cz + j) * 13) % 5;
      if (d > 90 || kind === 0) continue;                       /* a dry pan */
      polygon(g, cam, [[x - 4.4, 0, z - 4.4], [x + 4.4, 0, z - 4.4], [x + 4.4, 0, z + 4.4], [x - 4.4, 0, z + 4.4]], mix(BRINE[Math.abs(kind) % 3], DUSK, Math.min(.85, d / 90)));
    }
  }
  function heap(g, far, r) {
    shape(g, mix([232, 220, 222], DUSK, far), [[-r, 0], [-r * .12, r * .82], [r * .1, r * .84], [r, 0]]);
    shape(g, mix([150, 136, 160], DUSK, far), [[r * .02, r * .84], [r * .1, r * .84], [r, 0], [r * .2, 0]]);
  }
  function pump(g, far, a) {
    const t = mix([60, 48, 66], DUSK, far);
    shape(g, t, [[-1.1, 0], [-.35, 7], [.35, 7], [1.1, 0], [.7, 0], [.15, 6.4], [-.15, 6.4], [-.7, 0]]);
    line(g, t, .16, [[-.85, 2], [.7, 3.4]]); line(g, t, .16, [[.85, 2], [-.7, 3.4]]);
    for (let i = 0; i < 6; i++) { const b = a + i * TAU / 6; shape(g, t, [[0, 7], [Math.cos(b) * 2.7, 7 + Math.sin(b) * 2.7], [Math.cos(b + .24) * 2.6, 7 + Math.sin(b + .24) * 2.6]]); }
    disc(g, t, 0, 7, .3);
  }
  /* A stray: a salt rake that walks on three legs and no longer obeys. */
  function stray(g, far, o) {
    const iron = mix([46, 42, 58], DUSK, far), light = mix([98, 86, 104], DUSK, far), down = o.fallen || 0, y = 1.45 * (1 - down) + .3;
    for (let i = 0; i < 3; i++) {
      const swing = Math.sin(o.gait + i * TAU / 3) * .28 * o.pace, x = (i - 1) * .62;
      line(g, i === 1 ? light : iron, .11, [[x * .4, y], [x * 1.3 + swing * .4, y * .55], [x + swing, Math.max(0, swing) * .3]]);
    }
    shape(g, iron, [[-.62, y - .12], [-.45, y + .42], [.45, y + .42], [.62, y - .12], [.2, y - .28], [-.2, y - .28]]);
    for (let i = -4; i <= 4; i++) line(g, light, .05, [[i * .15, y + .4], [i * .17, y + .74]]);
    line(g, light, .07, [[-.68, y + .74], [.68, y + .74]]);
    disc(g, down ? "#3b2c33" : o.glow > 0 ? "#fff0c8" : "#ff5a3c", 0, y + .1, .15);
    if (o.struck > 0) { g.globalAlpha = .55; disc(g, "#ffd9a0", 0, y + .1, .42); g.globalAlpha = 1; }
  }
  /* A warden: long oilskin, hood, lantern. */
  function warden(g, far, o) {
    const coat = mix([142, 112, 52], DUSK, far), dark = mix([84, 66, 48], DUSK, far), s = Math.sin(o.gait) * .12 * o.pace;
    line(g, dark, .15, [[-.1, .6], [-.12 + s, 0]]); line(g, dark, .15, [[.1, .6], [.12 - s, 0]]);
    shape(g, coat, [[-.34, .45], [-.24, 1.38], [.24, 1.38], [.34, .45]]);
    shape(g, dark, [[0, .45], [.1, 1.38], [.24, 1.38], [.34, .45]]);
    disc(g, coat, 0, 1.55, .19); disc(g, dark, .03, 1.53, .1);
    line(g, coat, .1, [[-.22, 1.25], [-.42, .95]]);
    g.globalAlpha = .35; disc(g, "#ffdf80", -.44, .82, .26); g.globalAlpha = 1; disc(g, "#ffe9a8", -.44, .82, .09);
  }
  function crate(g, far, o) {
    const band = { rivets: "#1f7fe0", jars: "#e0a030", mend: "#d8e8f0", charge: "#78d858" }[o.kind];
    shape(g, mix([92, 74, 62], DUSK, far), [[-.42, 0], [-.42, .5], [.42, .5], [.42, 0]]);
    shape(g, mix([128, 104, 84], DUSK, far), [[-.42, .5], [-.3, .64], [.3, .64], [.42, .5]]);
    shape(g, band, [[-.42, .18], [-.42, .32], [.42, .32], [.42, .18]]);
    g.globalAlpha = .8; shape(g, band, [[0, .95], [-.12, 1.12], [.12, 1.12]]); g.globalAlpha = 1;
  }

  function works(g, w, h, me, world) {
    const cam = camera(me, w, h);
    sky(g, cam, me); ground(g, cam, me);
    const all = [
      ...HEAPS.map((o) => [o, (far) => heap(g, far, o.r)]), ...PUMPS.map((o) => [o, (far) => pump(g, far, o.a + world.wind)]),
      ...world.crates.filter((o) => !o.gone).map((o) => [o, (far) => crate(g, far, o)]),
      ...world.strays.filter((o) => o.fallen < 1.6).map((o) => [o, (far) => stray(g, far, { ...o, fallen: Math.min(1, o.fallen * 2) })]),
      ...world.wardens.map((o) => [o, (far) => warden(g, far, o)]),
      ...world.bolts.map((o) => [o, () => { g.globalAlpha = .4; disc(g, "#ff9a5a", 0, 0, .26); g.globalAlpha = 1; disc(g, "#fff0d0", 0, 0, .11); }]),
      ...world.thrown.map((o) => [o, () => { shape(g, "#c7d4dc", [[-.09, -.1], [-.09, .08], [.09, .08], [.09, -.1]]); disc(g, "#ffcf60", 0, .12, .05); }]),
      ...world.bursts.map((o) => [o, () => { const r = .6 + o.t * 7; g.globalAlpha = Math.max(0, .6 - o.t); disc(g, "#ffe0a0", 0, 0, r); disc(g, "#ffffff", 0, 0, r * .45); g.globalAlpha = 1; }]),
    ].map(([o, draw]) => ({ o, draw, d: Math.hypot(o.x - me.x, o.z - me.z) })).sort((a, b) => b.d - a.d);
    for (const { o, draw } of all) figure(g, cam, o.x, o.y || 0, o.z, (_, far) => draw(far));
    if (world.sparks.length) for (const s of world.sparks) figure(g, cam, s.x, s.y, s.z, () => disc(g, "#ffe6b0", 0, 0, .07));
  }

  /* ---- pump room ---- */
  function box(g, cam, x, y, z, w, h, d, front, top, side) {
    const [a, b, c, e] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
    polygon(g, cam, [[a, y + h, c], [b, y + h, c], [b, y + h, e], [a, y + h, e]], top);
    polygon(g, cam, x > 0 ? [[a, y, c], [a, y, e], [a, y + h, e], [a, y + h, c]] : [[b, y, c], [b, y, e], [b, y + h, e], [b, y + h, c]], side);
    polygon(g, cam, [[a, y, c], [b, y, c], [b, y + h, c], [a, y + h, c]], front);
  }
  function room(g, w, h, me, wake) {
    const cam = camera(me, w, h), L = -4.2, R = 4.2, T = 3.5, B = 8, N = -3;
    g.fillStyle = "#0d1216"; g.fillRect(0, 0, w, h);
    polygon(g, cam, [[L, T, N], [R, T, N], [R, T, B], [L, T, B]], "#20282b");
    polygon(g, cam, [[L, 0, N], [R, 0, N], [R, 0, B], [L, 0, B]], "#4a4640");
    for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) polygon(g, cam, [[L + i * 1.4, 0, N + j * 1.375], [L + i * 1.4 + 1.4, 0, N + j * 1.375], [L + i * 1.4 + 1.4, 0, N + j * 1.375 + 1.375], [L + i * 1.4, 0, N + j * 1.375 + 1.375]], "#57524a");
    for (const [x, upper, lower] of [[L, "#59655f", "#2c4a4e"], [R, "#4d5955", "#274246"]]) {
      polygon(g, cam, [[x, 1.2, N], [x, 1.2, B], [x, T, B], [x, T, N]], upper);
      polygon(g, cam, [[x, 0, N], [x, 0, B], [x, 1.2, B], [x, 1.2, N]], lower);
      for (let z = -1; z < 8; z += 3) polygon(g, cam, [[x, 1.9, z], [x, 1.9, z + 1.4], [x, 2.9, z + 1.4], [x, 2.9, z]], "#8a7a72");
    }
    polygon(g, cam, [[L, 1.2, B], [R, 1.2, B], [R, T, B], [L, T, B]], "#6f7b74");
    polygon(g, cam, [[L, 0, B], [R, 0, B], [R, 1.2, B], [L, 1.2, B]], "#34565a");
    /* door, pipes and valve wheel */
    polygon(g, cam, [[-1, 0, B - .02], [1, 0, B - .02], [1, 2.5, B - .02], [-1, 2.5, B - .02]], "#3a2f2c");
    polygon(g, cam, [[-.88, .55, B - .03], [.88, .55, B - .03], [.88, 2.38, B - .03], [-.88, 2.38, B - .03]], "#6b4a38");
    for (const y of [2.72, 2.9]) polygon(g, cam, [[L, y, B - .04], [R, y, B - .04], [R, y + .1, B - .04], [L, y + .1, B - .04]], "#a0764a");
    for (const x of [-2.2, 2.2]) polygon(g, cam, [[x - .07, 0, B - .04], [x + .07, 0, B - .04], [x + .07, 2.8, B - .04], [x - .07, 2.8, B - .04]], "#8c6640");
    for (const [name, p] of Object.entries(LAMPS)) {
      const on = wake.stage === "look" && root.SUIT.LOOKS[wake.look] === name;
      figure(g, cam, p[0], p[1], p[2] - .06, () => { if (on) { g.globalAlpha = .35; disc(g, "#ffd070", 0, 0, .42); g.globalAlpha = 1; } disc(g, "#2a2420", 0, 0, .2); disc(g, on ? "#fff0c0" : "#5b4a34", 0, 0, .14); });
    }
    /* the mark, and the brass posts of the spark test beyond it */
    const lit = wake.stage === "walk";
    polygon(g, cam, Array.from({ length: 20 }, (_, i) => [Math.cos(i * TAU / 20) * .75, .01, MARK + Math.sin(i * TAU / 20) * .75]), lit ? "#c79a4a" : "#7d6338");
    polygon(g, cam, Array.from({ length: 20 }, (_, i) => [Math.cos(i * TAU / 20) * .55, .012, MARK + Math.sin(i * TAU / 20) * .55]), "#4a4640");
    for (const x of [-1.75, 1.75]) { box(g, cam, x, 0, 5.6, .3, 2.5, .3, "#8d6a3c", "#b98f52", "#6a4e2c"); figure(g, cam, x, 2.62, 5.6, () => { disc(g, "#d9b878", 0, 0, .2); disc(g, "#f4e2b4", .05, .05, .07); }); }
    if (wake.stage === "spark" && wake.t < 1) figure(g, cam, 0, 2.62, 5.6, () => {
      g.globalAlpha = .3 + wake.t * .6; disc(g, "#ffeec0", -1.75, 0, .2 + wake.t * .35); disc(g, "#ffeec0", 1.75, 0, .2 + wake.t * .35);
      line(g, "#fff4d0", .05, [[-1.75, 0], [-1, .18], [-.4, -.14], [.2, .2], [.9, -.1], [1.75, 0]]); g.globalAlpha = 1;
    });
    if (wake.stage === "dark") {            /* mist that thins while the suit wakes */
      g.globalAlpha = Math.max(0, 1 - wake.t / 3); g.fillStyle = "#cfdcdc"; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
    }
  }

  root.SCENE = { works, room, inPicture, wrap, HEAPS, EDGE, LAMPS, EYE, MARK };
})(window);
