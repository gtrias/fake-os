"use strict";
/* Drawings of SARGIT: the orchard outside, the map, the pictures of the archive, the icons. All of them are the tribute's own.
   The outside is drawn on 1920 x 1080 units, like the frames that were measured. */
(function (root) {
  const TAU = Math.PI * 2;
  /* ---- icons, 24 x 24, one colour ---- */
  const ICONS = {
    field: "M3 19h18v2H3zM5 14h14v2H5zM8 9h8v2H8zM11 3h2v4h-2z",
    duties: "M4 5h4v2H4zM10 5h10v2H10zM4 11h4v2H4zM10 11h10v2H10zM4 17h4v2H4zM10 17h6v2h-6z",
    stores: "M5 4h14v3H5zM7 9h10v2H7zM7 13h10v2H7zM5 17h14v3H5z",
    tools: "M4 18 17 5l2 2L6 20H4zM17 3h4v4h-2V5h-2z",
    chips: "M4 4h16v4H4zM4 10h16v2H4zM4 14h16v2H4zM4 18h16v2H4z",
    archive: "M4 5h7v14H4zM13 5h7v14h-7zM6 8v2h3V8zM15 8v2h3V8z",
    system: "M12 3a9 9 0 1 0 9 9h-3a6 6 0 1 1-6-6zM14 3h7v7h-3V6h-4z",
    item: "M5 2h14v4H5zM7 7.5h10v2H7zM7 11h10v2H7zM7 14.5h10v2H7zM5 18h14v4H5z",
    chip: "M5 7h14v10H5zM7 9v6h10V9zM2 9h2v2H2zM2 13h2v2H2zM20 9h2v2h-2zM20 13h2v2h-2z",
    tool: "M3 19 18 4l2 2L5 21H3z",
    square: "M2 2h20v20H2z", sort: "M7 3l4 5H8v12H6V8H3zM17 21l-4-5h3V4h2v12h3z", lock: "M4 4l16 16M20 4 4 20", dot: "M12 7l5 5-5 5-5-5z",
  };
  /* ---- things of the stores and the tools, 200 x 200 ---- */
  const THINGS = {
    wax: "M60 40h80v14h-12v92h12v14H60v-14h12V54H60zM80 60v8h40v-8zM80 78v8h40v-8zM80 96v8h40v-8zM80 114v8h40v-8z",
    spool: "M50 30h100v18h-10v104h10v18H50v-18h10V48H50zM66 56v88h68V56z",
    reel: "M100 30a70 70 0 1 1 0 140 70 70 0 0 1 0-140zM100 84a16 16 0 1 0 0 32 16 16 0 0 0 0-32zM100 46a12 12 0 1 0 0 24 12 12 0 0 0 0-24zM100 130a12 12 0 1 0 0 24 12 12 0 0 0 0-24zM142 88a12 12 0 1 0 0 24 12 12 0 0 0 0-24zM58 88a12 12 0 1 0 0 24 12 12 0 0 0 0-24z",
    clip: "M70 30h20v90a10 10 0 0 0 20 0V50h20v70a30 30 0 0 1-60 0zM60 160h80v12H60z",
    bent: "M50 30l12-6 40 78c8 16 24 26 46 30l8 14c-34 0-58-12-72-38z",
    button: "M100 40a60 60 0 1 1 0 120 60 60 0 0 1 0-120zM80 72a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM120 72a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM80 110a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM120 110a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
    glass: "M46 150 70 44l34 20-22 50 16 40zM112 62l42 30-18 62-28-4-16-38z",
    glove: "M66 170v-60L48 78l12-10 14 18V40h14v40h4V30h14v50h4V38h14v44h4V54h14v66l-10 20v30z",
    jar: "M66 30h68v18H66zM60 56h80l10 16v90a12 12 0 0 1-12 12H62a12 12 0 0 1-12-12V72zM72 96v42h56V96z",
    key: "M70 40a32 32 0 1 1-2 64zM100 36a34 34 0 0 1 8 67v67H92v-10H74v-14h18v-10H78v-14h14v-19a34 34 0 0 1 8-67zM100 54a16 16 0 1 0 0 32 16 16 0 0 0 0-32z",
    needle: "M40 166 146 46c8-10 20-10 24-6s4 16-6 24L46 172zM152 52l-14 16 4 4 14-16z",
    shears: "M58 24 106 104 90 112 48 34zM142 24 94 104l16 8 42-78zM72 118a24 24 0 1 1 0 48 24 24 0 0 1 0-48zM72 130a12 12 0 1 0 0 24 12 12 0 0 0 0-24zM128 118a24 24 0 1 1 0 48 24 24 0 0 1 0-48zM128 130a12 12 0 1 0 0 24 12 12 0 0 0 0-24z",
    awl: "M96 24h8l6 86H90zM78 112h44l8 40a30 22 0 0 1-60 0z",
  };
  const svg = (d, size = 24, rule = "evenodd") => `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><path fill="currentColor" fill-rule="${rule}" d="${d}"/></svg>`;
  const lcg = (n) => () => (n = (n * 48271) % 2147483647) / 2147483647;
  const mix = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
  const poly = (c, p, fill, stroke, w = 1) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(); } };

  /* ---- Tack: a thimble on three legs, one lamp, one long arm ---- */
  function tack(c, x, y, s, t = 0, o = {}) {
    const dark = "#3d3a30", body = "#8c8674", lit = "#c4bda2", lamp = o.off ? "#5a564a" : "#fdf3c4", walk = o.walk ? Math.sin(t * 9) : 0, bob = o.walk ? Math.abs(walk) * 4 : Math.sin(t * 1.6) * 1.5;
    c.save(); c.translate(x, y); c.scale(s * (o.flip ? -1 : 1), s); c.lineCap = "round"; c.lineJoin = "round";
    c.fillStyle = "rgba(30,28,20,.32)"; c.beginPath(); c.ellipse(4, 2, 74, 11, 0, 0, TAU); c.fill();
    c.strokeStyle = dark; c.lineWidth = 9;
    for (const [hx, fx, k] of [[-24, -52, 1], [6, 2, -1], [28, 58, 1]]) { c.beginPath(); c.moveTo(hx, -74 - bob); c.lineTo((hx + fx) / 2 + 14, -46); c.lineTo(fx + walk * k * 12, 0 - Math.max(0, walk * k) * 9); c.stroke(); }
    c.translate(0, -bob);
    c.beginPath(); c.moveTo(-46, -72); c.lineTo(-38, -150); c.quadraticCurveTo(-34, -190, 0, -190); c.quadraticCurveTo(34, -190, 38, -150); c.lineTo(46, -72); c.closePath(); c.fillStyle = body; c.fill();
    c.save(); c.clip(); c.fillStyle = lit; c.beginPath(); c.moveTo(-46, -72); c.lineTo(-38, -150); c.quadraticCurveTo(-34, -190, 0, -190); c.lineTo(-8, -190); c.quadraticCurveTo(-18, -150, -20, -72); c.fill();
    c.fillStyle = "rgba(50,46,34,.42)"; for (let r = 0; r < 4; r++) for (let i = -4; i < 5; i++) { c.beginPath(); c.arc(i * 12 + (r % 2) * 6, -178 + r * 11, 2.6, 0, TAU); c.fill(); }
    c.fillStyle = dark; c.fillRect(-60, -84, 120, 14); c.restore();
    c.fillStyle = dark; c.beginPath(); c.arc(12, -118, 19, 0, TAU); c.fill(); c.fillStyle = lamp; c.beginPath(); c.arc(14, -118, 12, 0, TAU); c.fill();
    if (!o.off) { const g = c.createRadialGradient(14, -118, 4, 14, -118, 60); g.addColorStop(0, "rgba(255,244,196,.5)"); g.addColorStop(1, "rgba(255,244,196,0)"); c.fillStyle = g; c.beginPath(); c.arc(14, -118, 60, 0, TAU); c.fill(); }
    const up = o.sew ? -1.25 + Math.sin(t * 14) * .12 : o.hold ? -1.15 : -.35 + Math.sin(t * 1.6) * .03, ex = 40 + Math.cos(up) * 62, ey = -132 + Math.sin(up) * 62;
    c.strokeStyle = dark; c.lineWidth = 8; c.beginPath(); c.moveTo(38, -132); c.lineTo(ex, ey); c.stroke(); c.lineWidth = 5; const nx = ex + Math.cos(up - .3) * 70, ny = ey + Math.sin(up - .3) * 70; c.beginPath(); c.moveTo(ex, ey); c.lineTo(nx, ny); c.stroke();
    c.fillStyle = body; c.beginPath(); c.arc(ex, ey, 7, 0, TAU); c.fill();
    c.strokeStyle = "#e9e2c4"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(nx, ny); c.quadraticCurveTo((nx + ex) / 2 - 20, ny + 60, ex - 34, ey + 44); c.stroke();
    c.restore();
  }
  function tree(c, x, y, s, r, tone, pears) {
    c.strokeStyle = mix("#4a4334", tone, .3); c.lineCap = "round"; c.lineWidth = 9 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3 * s, y - 46 * s); c.stroke();
    for (const [n, base, shift] of [[9, "#3f4a35", 0], [8, "#5d6a45", -7], [6, "#838c58", -15]]) for (let i = 0; i < n; i++) { const a = r() * TAU, d = r() * 34 * s; c.fillStyle = mix(base, tone, .28); c.beginPath(); c.ellipse(x + Math.cos(a) * d * 1.15 + shift * .5 * s, y - 78 * s + Math.sin(a) * d * .85 + shift * s, (13 + r() * 13) * s, (10 + r() * 9) * s, r(), 0, TAU); c.fill(); }
    if (pears) for (let i = 0; i < 6; i++) { c.fillStyle = "#cbbb62"; c.beginPath(); c.ellipse(x + (r() - .5) * 70 * s, y - (50 + r() * 50) * s, 4 * s, 5.5 * s, 0, 0, TAU); c.fill(); }
  }
  const POLES = [[210, 250, 700], [640, 176, 742], [1090, 150, 770], [1530, 196, 742], [1850, 260, 700]], HOLES = [[420, 300, 78, 40], [800, 262, 70, 38], [1005, 330, 60, 34], [1300, 262, 84, 42], [1690, 318, 72, 38]];
  const lean = (done) => (done ? 0 : 34);
  /* Net: a sheet between the tops of the poles and a rope lower down, with holes. */
  function netPoint(u, v, t, done) {
    const f = u * (POLES.length - 1), i = Math.min(POLES.length - 2, Math.floor(f)), k = f - i, a = POLES[i], b = POLES[i + 1], tip = (p, j) => p[0] + (j === 2 ? lean(done) : 0);
    const x = tip(a, i) * (1 - k) + tip(b, i + 1) * k, top = a[1] * (1 - k) + b[1] * k + Math.sin(k * Math.PI) * 46;
    return [x + Math.sin(v * 3 + u * 9 + t * .7) * 3 * v, top + v * (150 - Math.sin(k * Math.PI) * 26) + Math.sin(u * 14 + t * 1.1) * 4 * v];
  }
  function net(c, S, t) {
    c.save(); c.beginPath(); c.rect(0, 0, 1920, 1080);
    HOLES.forEach(([x, y, rx, ry], i) => { if (!S.gaps.includes(i)) { c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, .15 * (i % 2 ? -1 : 1), 0, TAU); } }); c.clip("evenodd");
    c.strokeStyle = "rgba(236,230,204,.62)"; c.lineWidth = 1.5;
    for (let i = 0; i <= 104; i++) { c.beginPath(); for (let j = 0; j <= 6; j++) { const p = netPoint(i / 104, j / 6, t, S.done); if (j) c.lineTo(...p); else c.moveTo(...p); } c.stroke(); }
    for (let j = 0; j <= 11; j++) { c.beginPath(); for (let i = 0; i <= 80; i++) { const p = netPoint(i / 80, j / 11, t, S.done); if (i) c.lineTo(...p); else c.moveTo(...p); } c.lineWidth = j === 0 || j === 11 ? 3 : 1.5; c.stroke(); }
    c.restore();
    HOLES.forEach(([x, y, rx, ry], i) => {
      if (S.gaps.includes(i)) { c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.clip(); c.strokeStyle = "#7f9db0"; c.lineWidth = 2.4; for (let k = -rx; k < rx; k += 9) { c.beginPath(); c.moveTo(x + k, y - ry); c.lineTo(x + k, y + ry); c.stroke(); } for (let k = -ry; k < ry; k += 9) { c.beginPath(); for (let m = -rx; m <= rx; m += 9) c.lineTo(x + m, y + k + ((m / 9 + k / 9) % 2 ? 2 : -2)); c.stroke(); } c.restore(); }
      else { c.strokeStyle = "rgba(236,230,204,.75)"; c.lineWidth = 1.6; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + i, w = Math.sin(t * 1.4 + k) * 5; c.beginPath(); c.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry); c.quadraticCurveTo(x + Math.cos(a) * rx * .8 + w, y + Math.sin(a) * ry * .7 + 8, x + Math.cos(a) * rx * .66 + w, y + Math.sin(a) * ry * .55 + 18); c.stroke(); } }
    });
  }
  let still = null, stillKey = "";
  function ground(S) {   /* what does not move, drawn once */
    const key = S.done + "";
    if (still && key === stillKey) return still;
    still = still || document.createElement("canvas"); still.width = 1920; still.height = 1080; stillKey = key;
    const c = still.getContext("2d"), r = lcg(77), sky = c.createLinearGradient(0, 0, 0, 620); sky.addColorStop(0, "#7f9290"); sky.addColorStop(.6, "#b7bda9"); sky.addColorStop(1, "#dcd9bd"); c.fillStyle = sky; c.fillRect(0, 0, 1920, 1080);
    const cloud = c.createLinearGradient(0, 0, 900, 0); cloud.addColorStop(0, S.done ? "rgba(84,92,94,.35)" : "rgba(62,70,74,.75)"); cloud.addColorStop(1, "rgba(62,70,74,0)"); c.fillStyle = cloud; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(r() * 760 - 60, 40 + r() * 170, 130 + r() * 160, 34 + r() * 40, 0, 0, TAU); c.globalAlpha = .28; c.fill(); } c.globalAlpha = 1;
    for (const [base, amp, col, k] of [[520, 120, "#9fa898", 1], [570, 80, "#858f7c", 2.3], [610, 46, "#6f7a62", 4]]) { c.beginPath(); c.moveTo(0, 1080); for (let x = 0; x <= 1920; x += 8) c.lineTo(x, base - amp * (.5 + .5 * Math.sin(x / 300 * k + base)) - Math.sin(x / 57 * k) * 5); c.lineTo(1920, 1080); c.fillStyle = col; c.fill(); }
    const bands = [[590, "#7b8159", 40], [660, "#868a5c", 52], [742, "#8f8f60", 66], [846, "#9a9768", 84]];
    bands.forEach(([y, col, wall], n) => {
      const top = (x) => y + Math.sin(x / 420 + n * 1.7) * (9 + n * 3);
      const haze = mix("#c9c9ae", "#c9c9ae", 0), back = .5 - n * .14;
      if (n < 3) for (let x = 60 + n * 30; x < 1920; x += 150 + n * 34) if (Math.abs(x - 1090) > 90 || n < 2) tree(c, x + r() * 26, top(x) + 6, .62 + n * .25, r, mix(haze, "#5a6044", 1 - back), n > 0);
      c.beginPath(); c.moveTo(0, 1080); for (let x = 0; x <= 1920; x += 10) c.lineTo(x, top(x)); c.lineTo(1920, 1080); c.fillStyle = mix(col, haze, Math.max(0, back)); c.fill();
      for (let i = 0; i < 260; i++) { const x = r() * 1920, h = 5 + r() * (6 + n * 3); c.strokeStyle = r() > .5 ? "rgba(70,76,48,.5)" : "rgba(196,194,140,.45)"; c.lineWidth = 1.4; c.beginPath(); const yy = top(x) + r() * wall * .3; c.moveTo(x, yy); c.lineTo(x + (r() - .5) * 6, yy - h); c.stroke(); }
      const wy = (x) => top(x) + wall * .42; c.save(); c.beginPath(); c.moveTo(0, wy(0)); for (let x = 0; x <= 1920; x += 10) c.lineTo(x, wy(x)); for (let x = 1920; x >= 0; x -= 10) c.lineTo(x, wy(x) + wall * .72); c.closePath(); c.fillStyle = mix("#6d6856", haze, Math.max(0, back)); c.fill(); c.clip();
      for (let row = 0; row < 4; row++) for (let x = -20 + r() * 20; x < 1920;) { const w = (18 + r() * 34) * (.7 + n * .2), h = wall * .17; c.fillStyle = mix(["#8a8470", "#7c7764", "#96907a", "#6a6553"][Math.floor(r() * 4)], haze, Math.max(0, back)); c.fillRect(x, wy(x) + row * wall * .185 + 1, w - 2, h); x += w; } c.restore();
    });
    const path = c.createLinearGradient(0, 900, 0, 1080); path.addColorStop(0, "#a39c78"); path.addColorStop(1, "#6f6a50"); c.fillStyle = path; c.beginPath(); c.moveTo(0, 1080); for (let x = 0; x <= 1920; x += 10) c.lineTo(x, 930 + Math.sin(x / 260) * 9); c.lineTo(1920, 1080); c.fill();
    for (let i = 0; i < 900; i++) { const y = 936 + r() * 144, d = (y - 936) / 144; c.fillStyle = r() > .5 ? "rgba(60,56,40,.32)" : "rgba(214,206,166,.3)"; c.fillRect(r() * 1920, y, 3 + d * 12 * r(), 2 + d * 3); }
    tree(c, 1218, 884, .82, r, "#8a915e", false);
    POLES.forEach(([x, y, foot], i) => { const l = i === 2 ? lean(S.done) : 0; c.lineCap = "round"; c.strokeStyle = "#4b4435"; c.lineWidth = i === 2 ? 15 : 11; c.beginPath(); c.moveTo(x, foot + (i === 2 ? 118 : 0)); c.lineTo(x + l, y); c.stroke(); c.strokeStyle = "rgba(205,196,158,.5)"; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 3, foot + (i === 2 ? 112 : 0)); c.lineTo(x + l - 3, y); c.stroke(); });
    return still;
  }
  function outside(c, S, view) {
    const { t = 0, x = 1000, walk = false, flip = false, sewing = false, hail = 0 } = view;
    c.drawImage(ground(S), 0, 0); net(c, S, t);
    tack(c, x, 960, 1.18, t, { walk, flip, sew: sewing, hold: !S.done && !walk && !sewing && Math.abs(x - 1000) < 4, off: S.stopped });
    const r = lcg(5); c.fillStyle = "rgba(240,234,206,.5)"; for (let i = 0; i < 34; i++) { const s = 30 + r() * 60, px = (r() * 2100 + t * s) % 2000 - 40, py = 200 + r() * 820 + Math.sin(t * .8 + i) * 16; c.fillRect(px, py, 3, 2); }
    if (hail) { c.strokeStyle = "rgba(244,246,240,.75)"; c.lineWidth = 2; for (let i = 0; i < 150 * hail; i++) { const px = r() * 1960, fall = (r() * 400 + t * 1300) % 400, stop = 210 + r() * 90; const y = fall < stop ? fall : stop - Math.abs(Math.sin((fall - stop) / 40)) * 26; c.beginPath(); c.moveTo(px, y); c.lineTo(px - 4, y - (fall < stop ? 16 : 3)); c.stroke(); } }
  }
  /* The picture comes apart in red and cyan (frames of the opening and of the broken display). */
  let a = null, b = null;
  function split(c, amount, blur = 0) {
    const w = c.canvas.width, h = c.canvas.height; a = a || document.createElement("canvas"); b = b || document.createElement("canvas");
    for (const [k, tint] of [[a, "#ff0000"], [b, "#00ffff"]]) { if (k.width !== w || k.height !== h) { k.width = w; k.height = h; } const q = k.getContext("2d"); q.globalCompositeOperation = "copy"; q.drawImage(c.canvas, 0, 0); q.globalCompositeOperation = "multiply"; q.fillStyle = tint; q.fillRect(0, 0, w, h); }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "copy"; c.fillStyle = "#000"; c.fillRect(0, 0, w, h); c.globalCompositeOperation = "lighter"; const d = amount * w / 1920;
    c.drawImage(a, -2 * d - blur, -d * .6, w + 2 * d + blur, h + d * .6); c.drawImage(b, 0, 0, w + 2 * d + blur, h + d * .6); c.restore();
  }
  /* The lines that cross the picture before the cut: measured on the clip, 1.10 s. */
  function lines(c, k) {
    c.save(); c.strokeStyle = "rgba(233,227,197,.75)"; c.lineWidth = 2;
    for (const [x, y, dx, dy] of [[0, 0, 1080, 1080], [1920, 0, -1080, 1080], [430, 0, 1080, 1080], [1490, 0, -1080, 1080], [1100, 0, -1080, 1080], [820, 0, 1080, 1080], [0, 120, 1920, 0], [1920, 960, -1920, 0]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx * k, y + dy * k); c.stroke(); }
    c.restore();
  }

  /* ---- the cut in triangles: 240 x 120 units each, in nine rows ---- */
  const TRIANGLES = (() => { const out = []; for (let r = 0; r < 9; r++) for (let i = -1; i < 17; i++) { const x = i * 120, y = r * 120, up = (i + r) % 2 === 0; out.push(up ? [[x, y + 120], [x + 240, y + 120], [x + 120, y]] : [[x, y], [x + 240, y], [x + 120, y + 120]]); } const r = lcg(321); return out.map((p) => [r(), p]).sort((p, q) => p[0] - q[0]).map((p) => p[1]); })();
  /** clip-path that leaves `n` (0 to 1) of the triangles, for a box `u` px per unit. */
  function cutPath(n, u) { return `path("${TRIANGLES.slice(0, Math.round(n * TRIANGLES.length)).map((p) => "M" + p.map(([x, y]) => `${(x * u).toFixed(1)} ${(y * u).toFixed(1)}`).join("L") + "Z").join("") || "M0 0"}")`; }

  /* ---- map: the terraces seen from above, in blocks. 1132 x 574 like the frame. ---- */
  const height = (i, j) => { const d = (i * .55 + j) / 22; let h = Math.floor(d * 6) * 1.1; if (Math.abs(i - 12) < 2 && j > 3) h -= .6; return h; };
  function map(c, S, t, marks = true) {
    const w = 1132, h = 574, see = S.inn.includes("sight"), r = lcg(9), Q = 30, P = 15, H = 17, ox = 470, oy = 60; c.fillStyle = "#6a6352"; c.fillRect(0, 0, w, h);
    const at = (i, j, z) => [ox + (i - j) * Q, oy + (i + j) * P - z * H];
    const block = (i, j, s, z0, z1, top, left, right) => { const A = at(i, j, z1), B = at(i + s, j, z1), C = at(i + s, j + s, z1), E = at(i, j + s, z1), dn = (z1 - z0) * H; poly(c, [E, C, [C[0], C[1] + dn], [E[0], E[1] + dn]], left); poly(c, [C, B, [B[0], B[1] + dn], [C[0], C[1] + dn]], right); poly(c, [A, B, C, E], top); };
    for (let i = -8; i < 30; i++) for (let j = -8; j < 30; j++) {
      const z = 6 - height(i, j), n = r(), road = Math.abs(i - 12) < 1, light = road ? "#cfc68f" : ["#a7a07e", "#aea684", "#9d9678"][Math.floor(n * 3)];
      block(i, j, 1, z - 2.4, z, light, "#6f6857", "#585243");
      if (!road && (i + 40) % 3 === 0 && n > .22 && i !== 12) block(i + .25, j + .25, .5, z, z + .9 + n * .6, "#c2ba86", "#857e63", "#6b6550");
    }
    for (const [i, j] of [[4, 4], [8, 11], [13.5, 12], [18, 9], [21, 17]]) { const z = 6 - height(Math.floor(i), Math.floor(j)); block(i, j, .3, z, z + 5, "#efe7bd", "#544d3c", "#3f392c"); }
    /* what it has not seen is covered with a coarse screen of dots */
    const known = see ? 250 : 165, cx = 575, cy = 300;
    for (let y = 0; y <= h + 14; y += 14) for (let x = (y / 14 % 2) * 7; x <= w + 14; x += 14) { const d = Math.hypot((x - cx) / 1.45, y - cy) - known, k = Math.min(1, Math.max(0, d / 170)); if (k > 0) { c.fillStyle = `rgba(88,82,68,${.5 + k * .4})`; c.beginPath(); c.arc(x, y, k * 11, 0, TAU); c.fill(); } }
    const me = [cx, cy]; c.setLineDash([9, 7]); c.strokeStyle = "#e9e0b2"; c.lineWidth = 2; c.beginPath(); c.moveTo(me[0], 0); c.lineTo(me[0], me[1] - 14); c.stroke(); c.setLineDash([]);
    const pulse = 1 + Math.sin(t * 2.4) * .03; c.strokeStyle = "#f6e2a0"; c.lineWidth = 2.4; c.beginPath(); c.ellipse(me[0], me[1], 57 * pulse, 40 * pulse, 0, 0, TAU); c.stroke(); poly(c, [[me[0] - 11, me[1] + 14], [me[0] - 8, me[1] - 12], [me[0] + 8, me[1] - 12], [me[0] + 11, me[1] + 14]], "#fdf5cf");
    if (marks) [[330, 210], [470, 150], [640, 210], [760, 330], [560, 440]].forEach(([x, y], i) => { const done = S.gaps.includes(i); if (!see && i !== 2) return; c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillStyle = done ? "#8aa3ae" : "#e0836a"; c.strokeStyle = "#f7efcb"; c.lineWidth = 3; c.fillRect(-9, -9, 18, 18); c.strokeRect(-9, -9, 18, 18); c.beginPath(); c.moveTo(-9, 0); c.lineTo(9, 0); c.moveTo(0, -9); c.lineTo(0, 9); c.stroke(); c.restore(); });
  }

  /* ---- pictures of the archive, 488 x 488 on dark ---- */
  function picture(c, name, S) {
    const pale = "#cfc8a8", mid = "#8f8972", n = 488; c.fillStyle = "#5f5b4a"; c.fillRect(0, 0, n, n); c.save(); c.lineCap = "round"; c.strokeStyle = pale;
    const hill = () => { c.fillStyle = "#6d6855"; c.beginPath(); c.moveTo(0, n); c.lineTo(0, 396); c.quadraticCurveTo(240, 350, n, 404); c.lineTo(n, n); c.fill(); };
    if (name === "tack") { hill(); tack(c, 236, 420, 1.5, 0, { off: S.stopped }); }
    if (name === "pole") { hill(); c.lineWidth = 16; c.strokeStyle = "#3d3a30"; c.beginPath(); c.moveTo(300, 420); c.lineTo(352, 40); c.stroke(); c.strokeStyle = pale; c.lineWidth = 2; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(352, 44); c.quadraticCurveTo(180, 60 + i * 16, 0, 70 + i * 34); c.stroke(); } tack(c, 208, 424, 1.05, 0, { hold: true, off: true }); poly(c, [[372, 0], [340, 26], [356, 26], [344, 48], [384, 18], [366, 18], [392, 0]], "#f3ecc8"); }
    if (name === "knot") { c.lineWidth = 9; for (let i = 0; i < 7; i++) { c.strokeStyle = i % 2 ? mid : pale; c.beginPath(); c.ellipse(244, 230, 120 - i * 5, 44 + i * 11, i * .45, 0, TAU); c.stroke(); } c.lineWidth = 7; c.strokeStyle = pale; c.beginPath(); c.moveTo(20, 400); c.quadraticCurveTo(140, 420, 180, 310); c.moveTo(468, 90); c.quadraticCurveTo(390, 80, 330, 160); c.stroke(); }
    if (name === "reel") { c.fillStyle = mid; c.fillRect(134, 92, 220, 34); c.fillRect(134, 362, 220, 34); c.fillStyle = "#7f9db0"; c.fillRect(162, 126, 164, 236); c.strokeStyle = "#a9c0cc"; c.lineWidth = 3; for (let y = 134; y < 360; y += 11) { c.beginPath(); c.moveTo(162, y); c.lineTo(326, y + 5); c.stroke(); } c.beginPath(); c.moveTo(326, 340); c.quadraticCurveTo(430, 350, 420, 460); c.stroke(); }
    if (name === "gate") { hill(); c.fillStyle = "#4a4638"; for (const x of [96, 372]) c.fillRect(x, 170, 22, 240); c.fillStyle = mid; for (let i = 0; i < 6; i++) c.fillRect(128 + i * 41, 214, 14, 176); c.fillRect(118, 236, 254, 12); c.fillRect(118, 352, 254, 12); if (S.done) { poly(c, [[214, 262], [282, 256], [286, 326], [218, 332]], "#efe7c6"); c.strokeStyle = "#7f9db0"; c.lineWidth = 4; c.beginPath(); c.moveTo(250, 240); c.lineTo(250, 262); c.stroke(); c.strokeStyle = "#8f8972"; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(226, 276 + i * 12); c.lineTo(272 - i * 5, 272 + i * 12); c.stroke(); } } }
    if (name === "fox") { hill(); c.fillStyle = "#3d3a30"; c.beginPath(); c.arc(360, 110, 46, 0, TAU); c.fillStyle = pale; c.fill(); c.fillStyle = "#a9734f"; poly(c, [[96, 392], [40, 330], [60, 316], [132, 352], [250, 344], [292, 300], [296, 268], [318, 288], [338, 270], [344, 300], [376, 322], [330, 338], [300, 392], [286, 392], [280, 366], [160, 372], [148, 392], [134, 392], [130, 368]], "#a9734f"); c.fillStyle = "#efe7c6"; c.fillRect(286, 378, 15, 15); }
    if (name === "tree") { hill(); c.strokeStyle = "#3d3a30"; c.lineWidth = 12; c.beginPath(); c.moveTo(330, 420); c.lineTo(338, 60); c.stroke(); tree(c, 210, 404, 2.1, lcg(12), "#8a915e", false); }
    if (name === "locked") { c.strokeStyle = "#7a7561"; c.lineWidth = 4; for (let i = -n; i < n; i += 26) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + n, n); c.stroke(); } c.fillStyle = "#5f5b4a"; c.fillRect(174, 174, 140, 140); c.strokeStyle = pale; c.lineWidth = 9; c.setLineDash([24, 17]); c.beginPath(); c.moveTo(204, 204); c.lineTo(284, 284); c.moveTo(284, 204); c.lineTo(204, 284); c.stroke(); }
    c.restore();
  }
  /* small map of the display, 244 x 244 */
  function corner(c, S, x) {
    c.fillStyle = "#ada687"; c.fillRect(0, 0, 244, 244); c.fillStyle = "#c9c2a0"; for (let i = 0; i < 5; i++) { c.save(); c.translate(0, i * 58 - 20); c.rotate(-.18); c.fillRect(-20, 0, 300, 34); c.restore(); }
    c.fillStyle = "#8d876c"; for (let i = 0; i < 26; i++) c.fillRect((i * 53) % 236, ((i * 37) % 226) + 6, 10, 10); c.fillStyle = "#d9d2b0"; c.fillRect(104, 0, 26, 244);
    HOLES.forEach(([hx], i) => { c.save(); c.translate(20 + hx / 1920 * 204, 74 + (i % 3) * 30); c.rotate(Math.PI / 4); c.fillStyle = S.gaps.includes(i) ? "#7f9db0" : "#cd664d"; c.fillRect(-5, -5, 10, 10); c.restore(); });
    const px = 20 + x / 1920 * 204; poly(c, [[px, 142], [px + 9, 166], [px, 160], [px - 9, 166]], "#fffbe6");
  }
  root.SCENE = { ICONS, THINGS, svg, tack, outside, split, lines, cutPath, map, picture, corner, HOLES, poly };
})(window);
