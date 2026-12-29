// The moving pictures of the wall and of the link. All of them are drawn here; none comes from the series.
"use strict";
const FILM = (() => {
  const P = PEN, { mix, rgb, smooth } = P;
  const SKY = [[176, 189, 189], [243, 234, 217], [128, 145, 152]]; // measured on the frame: top, bright clouds, near the ground

  /* ---- the pad, box 549 -52 735 549 ---- */
  function lattice(g, x0, y0, x1, y1, a, b, c, l) { // a tower: from half width a at the top to b at the ground
    const n = Math.round((y1 - y0) / ((a + b) * .95 + 3)); let px, py, pw; for (let i = 0; i <= n; i++) { const t = (i / n) ** .82, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, w = a + (b - a) * t ** 1.5; if (i) { P.line(g, c, l, px - pw, py, x - w, y); P.line(g, c, l, px + pw, py, x + w, y); P.line(g, c, l * .55, px - pw, py, x + w, y); P.line(g, c, l * .55, px + pw, py, x - w, y); P.line(g, c, l * .5, x - w, y, x + w, y); } px = x; py = y; pw = w; }
  }
  // The rocket of the tribute stands where the frame has one: tip at 911 71, foot at 402. Its own shape: four cones around a slim body.
  function rocket(g, lit = 0) {
    const body = (x, w, y0, y1, a = "#3a474c", b = "#c3cccb", c = "#6d7a7e") => { const f = g.createLinearGradient(x - w, 0, x + w, 0); f.addColorStop(0, a); f.addColorStop(.35, b); f.addColorStop(1, c); g.fillStyle = f; g.fillRect(x - w, y0, w * 2, y1 - y0); };
    body(911, 11, 160, 402); body(911, 15, 205, 236, "#2c383d", "#a9b4b4", "#56646a"); body(911, 8, 128, 160);
    P.shape(g, "#aab6b6", 903, 128, 911, 92, 919, 128); P.shape(g, "#6f7d82", 911, 92, 919, 128, 911, 128); P.line(g, "#3f4c51", 1.6, 911, 71, 911, 94); P.line(g, "#5e6b70", 1, 907, 84, 915, 84);
    for (const x of [884, 938]) { body(x, 10, 262, 402); const f = g.createLinearGradient(x - 10, 0, x + 10, 0); f.addColorStop(0, "#36444a"); f.addColorStop(.4, "#b4bfbf"); f.addColorStop(1, "#5e6c71"); P.shape(g, f, x - 10, 263, x + (x < 911 ? 5 : -5), 212, x + 10, 263); }
    body(911, 9, 280, 402, "#48555a", "#d3dad6", "#7b888b"); P.shape(g, "#d3dad6", 902, 281, 911, 238, 920, 281);
    for (const y of [286, 330, 372]) P.box(g, 874, y, 74, 1.4, "rgba(40,54,60,.55)"); P.box(g, 901, 168, 20, 7, "#34434a"); P.text(g, "5", 911, 186, 11, "#3c4a50", { w: 700, a: "center" });
    if (lit) { g.globalCompositeOperation = "lighter"; P.glow(g, 911, 400, 90, 120, [[0, `rgba(255,170,120,${.55 * lit})`], [1, "rgba(255,120,80,0)"]]); g.globalCompositeOperation = "source-over"; }
  }
  const sky = () => P.points("sky", 184, 138, (u, v) => {
    const c = P.cloud(u * 2.4 + v * 1.2 + 2, v * 4.6 - u * 1.4 + 3), d = P.cloud(u * 3 + 40, v * 9 - u * 2 + 19, 5); let r = mix(SKY[0], SKY[2], smooth((v - .35) / .6)); const warm = smooth((c - .42) * 4.2) * smooth(1.25 - Math.hypot((u - .92) * 1.3, (v - .36) * 2)); r = mix(r, SKY[1], warm); r = mix(r, [122, 141, 149], smooth((d - .5) * 2.4) * (.08 + .5 * v)); const s = 1 + (c - .5) * .26 + .05 * (1 - u); return r.map((q) => q * s);
  });
  const puff = () => P.points("puff", 96, 96, (u, v) => { const d = Math.hypot(u - .5, v - .5) * 2, n = P.cloud(u * 5 + 3, v * 5 + 8, 5); return [255, 255, 255, 255 * smooth((1.05 - d) * 1.5) * smooth((n - .3) * 2.6)]; });
  function smoke(g, x, y, r, a, warm, turn) { const p = P.keep("puff " + warm, 96, 96, (q) => { q.drawImage(puff(), 0, 0); q.globalCompositeOperation = "source-in"; const f = q.createLinearGradient(0, 0, 0, 96); f.addColorStop(0, warm ? "#ffd9bd" : "#d6d9d6"); f.addColorStop(1, warm ? "#ff9d78" : "#8b989c"); q.fillStyle = f; q.fillRect(0, 0, 96, 96); }); g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(turn); g.drawImage(p, -r, -r, r * 2, r * 2); g.restore(); }

  /* `T`: seconds from the lift-off. `m`: the clock of the pictures. */
  function pad(g, k, T, m) {
    g.imageSmoothingEnabled = true; g.drawImage(sky(), 549, -52, 735, 549);
    P.layer(g, "ground", k, [549, -52, 735, 549], (q) => {
      const f = q.createLinearGradient(0, 400, 0, 497); f.addColorStop(0, "#56666c"); f.addColorStop(.3, "#3b494f"); f.addColorStop(1, "#1d282d"); P.shape(q, "rgba(90,106,113,.7)", 549, 436, 640, 429, 760, 433, 900, 427, 1080, 432, 1180, 426, 1284, 431, 1284, 460, 549, 460); P.box(q, 549, 444, 735, 60, f);
      const r = P.rng(5); for (let i = 0; i < 90; i++) P.shape(q, "rgba(46,58,63,.8)", 549 + r() * 735, 446, 553 + r() * 735, 442 - r() * 5, 556 + r() * 735, 446);
      lattice(q, 808, 88, 783, 424, 4, 36, "#46545a", 2); P.line(q, "#4a585e", 1, 806, 108, 640, 446); lattice(q, 995, 137, 1012, 408, 3.4, 29, "#4c5a5f", 1.8); // two lightning masts
      const t = q.createLinearGradient(845, 0, 873, 0); t.addColorStop(0, "#2f3c42"); t.addColorStop(.45, "#6b787c"); t.addColorStop(1, "#3c4a50"); q.fillStyle = t; q.fillRect(848, 118, 17, 292); for (let y = 118; y < 408; y += 13) { P.box(q, 845, y, 26, 2.2, "#27343a"); P.line(q, "#2b383e", 1, 848, y, 865, y + 13); } P.box(q, 853, 106, 7, 14, "#3a474d"); // the service tower
      P.line(q, "#323f45", 2.4, 865, 148, 880, 156, 900, 152); P.line(q, "#323f45", 2, 866, 192, 884, 200, 897, 196); P.box(q, 866, 242, 12, 5, "#38464b");
      P.line(q, "#59676c", 2, 1065, 316, 1090, 322, 1108, 346, 1114, 440); P.box(q, 1062, 314, 12, 3, "#8c999b"); for (const x of [612, 683, 690]) P.line(q, "#5d6b70", 1.4, x, 402, x, 446);
      P.shape(q, "#2e3b40", 826, 402, 1000, 402, 1010, 424, 1022, 446, 806, 446); P.box(q, 832, 398, 160, 6, "#5c696d"); for (let x = 836; x < 996; x += 14) P.box(q, x, 408, 8, 12, "#1f2a2f");
    });
    const fire = T >= -6 ? smooth((T + 6) / 4) : 0, up = T > 0 ? 3.1 * T * T : 0;
    if (up < 560) { g.save(); g.beginPath(); g.rect(549, -52, 735, 454 + Math.min(40, up)); g.clip(); g.translate(0, -up); g.translate(911, 0); g.scale(1.16, 1); g.translate(-911, 0); P.layer(g, "rocket", k * 1.2, [870, 60, 82, 345], (q) => rocket(q));
      if (T > 0) { g.globalCompositeOperation = "lighter"; for (const x of [884, 911, 938]) P.glow(g, x, 402 + 45, 15, 80 + 8 * Math.sin(m * 31 + x), [[0, "rgba(255,250,235,1)"], [.45, "rgba(255,196,140,.8)"], [1, "rgba(255,120,70,0)"]]); g.globalCompositeOperation = "source-over"; } g.restore(); }
    if (fire) { const j = .93 + .07 * Math.sin(m * 27);
      g.globalCompositeOperation = "lighter"; P.glow(g, 911, 388, 200, 104, [[0, `rgba(250,150,105,${.75 * fire * j})`], [.35, `rgba(235,120,85,${.36 * fire})`], [1, "rgba(255,110,70,0)"]]); P.glow(g, 906, 396, 74, 26, [[0, `rgba(255,236,210,${.9 * fire})`], [.55, `rgba(250,170,125,${.6 * fire})`], [1, "rgba(255,160,110,0)"]]); P.glow(g, 1010, 350, 26, 80, [[0, `rgba(255,150,110,${.5 * fire})`], [1, "rgba(255,120,80,0)"]]); g.globalCompositeOperation = "source-over";
      const age = T + 6; for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, l = (age * .19 + i * .137) % 1, r = 16 + l * 54, x = 906 + s * (18 + l * (190 + i % 5 * 26)), y = 428 - l * (8 + i % 4 * 9); smoke(g, x, y, r * smooth(age), (1 - l) * .85, l < .62, i + l * s); }
      if (T > 1) for (let i = 0; i < 16; i++) smoke(g, 911 + Math.sin(i * 2.4) * (10 + i * 2), 420 - i / 16 * Math.min(480, up), 24 + i % 4 * 8, .8 * smooth(T - 1), i < 5, i + m * .1);
    } else for (let i = 0; i < 4; i++) { const l = (m * .11 + i / 4) % 1; smoke(g, 926 + l * 60, 238 + i * 12 - l * 8, 7 + l * 20, (1 - l) * .5, false, i); } // cold gas while she waits
  }
  /* In flight: tip at 982 132, fire from 925 210 to 853 308, as in the frame. `sep`, `stage`: seconds since each call, or -1. */
  function flight(g, k, T, m, sep, stage) {
    const high = smooth((T - 20) / 90); P.box(g, 549, -52, 735, 549, rgb(mix([33, 61, 72], [9, 22, 31], high))); const f = g.createLinearGradient(0, 100, 0, 500); f.addColorStop(0, "rgba(70,95,106,0)"); f.addColorStop(1, `rgba(70,95,106,${.12 * (1 - high)})`); g.fillStyle = f; g.fillRect(549, -52, 735, 549);
    if (high < .5) { g.globalAlpha = .045 * (1 - high * 2); g.drawImage(sky(), 489, -120, 900, 720); g.globalAlpha = 1; }
    const wob = Math.sin(m * 1.7) * 1.5, far = 1 - .35 * high; g.save(); g.translate(930 + wob, 208); g.rotate(.6); g.scale(far, far); // along the body: up is forward
    const L = (stage >= 0 ? 52 : 118) * (1 + .05 * Math.sin(m * 37)), wide = stage >= 0 ? 8 : 17;
    g.globalCompositeOperation = "lighter"; P.glow(g, 0, 60, 60, 110, [[0, "rgba(255,150,120,.32)"], [1, "rgba(255,120,90,0)"]]); g.globalCompositeOperation = "source-over"; P.glow(g, 0, L + 34, 7, 46, [[0, "rgba(170,184,190,.5)"], [1, "rgba(150,170,178,0)"]]);
    const flame = (x, y, w, l, turn = 0, a = 1) => { g.save(); g.translate(x, y); g.rotate(turn); g.globalAlpha = a; const q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, "#fff8ee"); q.addColorStop(.6, "#ffe9d6"); q.addColorStop(.84, "rgba(255,172,136,.9)"); q.addColorStop(1, "rgba(240,130,100,0)"); g.fillStyle = q; g.beginPath(); g.moveTo(-w * .32, 0); g.bezierCurveTo(-w * .6, l * .3, -w * .62, l * .6, 0, l); g.bezierCurveTo(w * .62, l * .6, w * .6, l * .3, w * .32, 0); g.fill(); g.restore(); };
    if (stage < 0) P.shape(g, "#5b6a70", -5, 0, -5, -46, 5, -46, 5, 0); P.shape(g, "#dfe4e0", -3.4, stage < 0 ? -40 : 0, -3.4, -74, 0, -96, 3.4, -74, 3.4, stage < 0 ? -40 : 0); P.line(g, "#e8ece8", 1.4, 0, -94, 0, -108); if (sep < 0) { P.shape(g, "#c9d1cf", -9, -4, -9, -30, -6, -44, -4, -4); P.shape(g, "#93a0a3", 9, -4, 9, -30, 6, -44, 4, -4); }
    flame(0, 2, wide, L);
    if (sep >= 0 && sep < 9) { const s = sep, a = 1 - smooth((s - 5) / 4), d = 34 + s * 26; for (const q of [-1, 1]) { g.save(); g.globalAlpha = a; g.translate(q * (4 + s * 9), d); g.rotate(q * (.5 + s * .16)); P.shape(g, "#dfe2de", -3, 0, -3, -20, 0, -28, 3, -20, 3, 0); g.restore(); flame(q * (4 + s * 9), d, 24, 92 * (1 - s / 11), q * (.62 + s * .16), a); } if (s < 2.5) P.glow(g, 0, 44, 74, 74, [[0, `rgba(255,240,225,${.95 * (1 - s / 2.5)})`], [1, "rgba(255,170,140,0)"]]); }
    if (stage >= 0 && stage < 12) { g.save(); g.globalAlpha = 1 - smooth((stage - 6) / 6); g.translate(-stage * 2, 60 + stage * 22); g.rotate(-stage * .12); P.shape(g, "#76858b", -5, 0, -5, -46, 5, -46, 5, 0); g.restore(); }
    g.restore();
  }

  /* ---- the four small windows; each is painted small and shown soft, like a camera ---- */
  const small = (g, key, [x, y, w, h], paint, z = .9) => g.drawImage(P.keep(key, w * z, h * z, (q) => { q.scale(z, z); paint(q, w, h); const r = P.rng(w); for (let i = 0; i < 260; i++) P.box(q, r() * w, r() * h, 1.2, 1, `rgba(255,255,255,${r() * .05})`); }), x, y, w, h);
  function cabin(g, b, T, m) { // two suits from above; the glass of the helmets is dark, there are no faces
    small(g, "cabin", b, (q, w, h) => {
      P.box(q, 0, 0, w, h, "#10181b"); P.shape(q, "#2f3b3e", 0, 0, w * .5, 0, w * .42, h * .3, 0, h * .4); P.shape(q, "#4d595a", w * .8, 0, w, 0, w, h * .55, w * .86, h * .4); P.shape(q, "#1b2629", w * .3, h, w * .5, h * .55, w * .7, h);
      const suit = (x, y, s, turn, hand) => { q.save(); q.translate(x, y); q.rotate(turn); q.scale(s, s); const c = ["#8f8b82", "#6d6a63", "#b3ada1"]; q.lineCap = "round"; q.lineJoin = "round";
        const limb = (l, ...p) => { P.line(q, "#2c2f2f", l + 4, ...p); P.line(q, c[1], l, ...p); q.save(); q.translate(-l * .14, -l * .1); P.line(q, c[0], l * .66, ...p); P.line(q, c[2], l * .22, ...p); q.restore(); for (let i = 0; i < p.length - 2; i += 2) { const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], n = Math.hypot(dx, dy), u = -dy / n * l * .46, v = dx / n * l * .46; for (let t = .3; t < 1; t += .3) P.line(q, "rgba(38,40,40,.45)", 1.6, p[i] + dx * t - u, p[i + 1] + dy * t - v, p[i] + dx * t + u, p[i + 1] + dy * t + v); } };
        limb(30, -17, 38, -30, 78, -24, 124); limb(30, 19, 38, 34, 76, 26, 124); limb(62, 0, -6, 0, 24); P.box(q, -17, -2, 34, 24, "#4a4c4b"); P.box(q, -12, 3, 9, 6, "#c8624c"); P.box(q, 2, 3, 9, 6, "#8fb0ae"); P.box(q, -12, 13, 23, 4, "#7b8484"); limb(23, -36, -12, -50, 26, -20 + hand, 46); limb(23, 36, -12, 52, 24, 22 - hand, 48); P.line(q, "#23282a", 5, -22, -30, 16, 44); P.line(q, "#23282a", 5, 22, -30, -16, 44);
        P.dot(q, 0, -50, 33, "#2c2f2f"); P.dot(q, 0, -51, 31, "#b8b4a9"); P.dot(q, -6, -57, 22, "#cfcbc0"); P.dot(q, 1, -47, 24, "#10181c"); q.beginPath(); q.arc(1, -47, 24, 0, 7); q.clip(); P.glow(q, -8, -59, 17, 8, [[0, "rgba(200,220,222,.7)"], [1, "rgba(120,150,155,0)"]], -.5); P.glow(q, 9, -31, 14, 6, [[0, "rgba(220,150,110,.45)"], [1, "rgba(220,150,110,0)"]], .3); q.restore(); };
      suit(w * .26, h * .44, 1.25, -.16, 4); suit(w * .74, h * .4, 1.25, .13, -6); const f = q.createLinearGradient(0, h * .6, 0, h); f.addColorStop(0, "rgba(9,14,16,0)"); f.addColorStop(1, "rgba(9,14,16,.8)"); q.fillStyle = f; q.fillRect(0, 0, w, h);
    }, .62);
    if (T > -6 && T < 12) P.box(g, ...b, `rgba(255,160,120,${.05 + .04 * Math.sin(m * 33)})`);
  }
  const base = (q, w, h, lit) => { P.box(q, 0, 0, w, h, lit ? "#8c8a8c" : "#5c686d"); const f = q.createLinearGradient(0, 0, w, 0); f.addColorStop(0, "#1f272b"); f.addColorStop(.3, "#566166"); f.addColorStop(.75, "#2a3337"); f.addColorStop(1, "#1a2125");
    q.fillStyle = f; q.beginPath(); q.moveTo(20, 0); q.lineTo(w * .85, 0); q.lineTo(w * .8, 120); q.quadraticCurveTo(w * .42, 78, 4, 128); q.closePath(); q.fill(); for (const x of [60, 130, 200, 262]) P.line(q, "rgba(10,16,18,.5)", 1.6, x + 12, 0, x, 112); P.line(q, "#7c888b", 2.4, 6, 124, w * .3, 98, w * .55, 100, w * .8, 118);
    const n = q.createLinearGradient(w * .52, 0, w * .7, 0); n.addColorStop(0, "#3c4447"); n.addColorStop(.4, "#9aa19f"); n.addColorStop(1, "#33393c"); q.fillStyle = n; q.beginPath(); q.moveTo(w * .575, 22); q.lineTo(w * .675, 22); q.lineTo(w * .675, 62); q.quadraticCurveTo(w * .69, 130, w * .755, 190); q.lineTo(w * .495, 190); q.quadraticCurveTo(w * .56, 130, w * .575, 62); q.fill(); for (let y = 28; y < 176; y += y < 62 ? 6 : 13) { const e = y < 62 ? 0 : (y - 62) / 128, s = .08 * e ** 1.7; P.line(q, "rgba(20,26,28,.55)", 1.4, w * (.577 - s), y, w * (.673 + s), y + 2); }
    P.shape(q, "#262e31", 30, 150, w * .4, 138, w * .44, 172, 26, 186); for (let x = 40; x < w * .4; x += 18) P.line(q, "#586467", 1.6, x, 148, x + 6, 178); lattice(q, w - 26, 0, w - 8, 190, 10, 22, "#28343a", 2); P.box(q, 0, h - 42, w, 42, "#242d30"); };
  function engines(g, b, T, m) {
    const fire = T >= -6 ? smooth((T + 6) / 1.6) : 0; small(g, "engines", b, (q, w, h) => base(q, w, h, 0)); if (!fire) { for (let i = 0; i < 3; i++) { const l = (m * .16 + i / 3) % 1; smoke(g, b[0] + 226 + i * 6, b[1] + 180 + l * 40, 12 + l * 22, .4 * (1 - l), false, i); } return; }
    g.save(); g.beginPath(); g.rect(...b); g.clip(); const [x, y, w, h] = b, j = Math.sin(m * 29) * .04; g.globalCompositeOperation = "lighter";
    P.glow(g, x + w * .66, y + h * .6, w * .75, h * .95, [[0, `rgba(250,180,155,${(.72 + j) * fire})`], [.45, `rgba(225,130,115,${.42 * fire})`], [1, "rgba(180,80,75,0)"]]); P.glow(g, x + w * .8, y + h * .3, w * .32, h * .55, [[0, `rgba(240,160,140,${.42 * fire})`], [1, "rgba(210,110,95,0)"]]); P.glow(g, x + w * .64, y + h * .79, w * .3, h * .13, [[0, `rgba(255,255,248,${fire})`], [.5, `rgba(255,240,220,${.9 * fire})`], [1, "rgba(255,200,160,0)"]]);
    g.globalCompositeOperation = "source-over"; const f = g.createLinearGradient(0, y + h * .72, 0, y + h); f.addColorStop(0, "rgba(255,216,190,0)"); f.addColorStop(.45, `rgba(243,196,170,${.85 * fire})`); f.addColorStop(1, `rgba(196,142,124,${.9 * fire})`); g.fillStyle = f; g.fillRect(x, y + h * .72, w, h * .28); g.restore();
  }
  function arm(g, b, T, m) { // the arm of the tower, seen from its top
    small(g, "arm", b, (q, w, h) => { P.box(q, 0, 0, w, h, "#59656a"); const f = q.createLinearGradient(0, 0, w * .5, 60); f.addColorStop(0, "#8d9a9c"); f.addColorStop(1, "#46535a"); P.shape(q, f, 0, 0, w * .62, 0, w * .36, h * .55, w * .2, h, 0, h); P.shape(q, "#b4bbb8", w * .6, 0, w * .76, 0, w * .56, h * .48, w * .42, h * .46); for (let i = 1; i < 7; i++) P.line(q, "rgba(30,40,45,.45)", 1.4, 0, h * .16 * i, w * .6 - i * 18, h * .1 * i);
      P.shape(q, "#1a2327", w * .8, 0, w, 0, w, h * .2, w * .52, h * .86, w * .36, h * .98, w * .3, h * .82, w * .56, h * .42); lattice(q, w * .9, 0, w * .4, h * .92, 12, 14, "#a45d50", 1.8); for (let i = 0; i < 8; i++) P.shape(q, "#0c1316", w * (.82 - i * .055), h * (.16 + i * .092), w * (.86 - i * .055), h * (.18 + i * .092), w * (.83 - i * .055), h * (.24 + i * .092), w * (.79 - i * .055), h * (.22 + i * .092)); P.shape(q, "#8b9391", w * .72, h * .6, w, h * .34, w, h, w * .5, h); P.shape(q, "#5a6669", w * .72, h * .7, w * .92, h * .84, w * .8, h, w * .56, h * .92); P.line(q, "#2c383d", 3, w * .5, h, w * .74, h * .6, w, h * .32); });
    if (T >= -6) { g.save(); g.beginPath(); g.rect(...b); g.clip(); const a = smooth((T + 6) / 2); g.globalCompositeOperation = "lighter"; P.glow(g, b[0] + 210, b[1] + 175, 40, 190, [[0, `rgba(255,170,130,${.8 * a})`], [1, "rgba(255,110,80,0)"]], .75); g.globalCompositeOperation = "source-over"; for (let i = 0; i < 6; i++) { const l = (m * .2 + i / 6) % 1; smoke(g, b[0] + 260 - l * 90, b[1] + 170 + l * 90, 18 + l * 50, a * (1 - l) * .8, true, i); } g.restore(); }
  }
  const sea = (key, dark, coast) => P.points(key, 240, 310, (u, v) => { // open water, a belt of broken cloud, and for one of the two a coast
    const n = P.cloud(u * 15 + 3, v * 21 + 7, 6), z = P.cloud(u * 2.6 + 30, v * 3.4 + 9, 4), e = v * 1.35 - u * .62 - .2 - (z - .5) * 1.1, belt = P.smooth(1.15 - Math.abs(e) * 5.5), far = P.smooth((P.cloud(u * 5 + 70, v * 7 + 3, 4) - .52) * 6), w = P.smooth((n - .56 + belt * .13 + far * .07) * 7) * (.12 + .8 * belt + .3 * far); let c = mix(dark, [228, 232, 228], Math.min(1, w * .92)); c = c.map((q) => q * (.94 + z * .14));
    if (coast) { const d = u - .78 - Math.sin(v * 5.2 + .6) * .07 - (P.cloud(u * 7, v * 11, 5) - .5) * .13; c = mix(c, [118, 134, 138], P.smooth(d * 24) * .55); c = mix(c, [222, 227, 222], .55 * P.smooth(1 - Math.abs(d) * 70) * (.4 + z)); } return c; });
  function hull(g, b, T, m) { // the side of the rocket, with the sea far below
    g.save(); g.beginPath(); g.rect(...b); g.clip(); g.drawImage(sea("sea", [70, 92, 100], 0), b[0] - 20, b[1] - 40 - T % 90, b[2] * .8, b[3] * 1.9); const [x, y, w, h] = b, f = g.createLinearGradient(x + w * .4, y, x + w * .8, y + h); f.addColorStop(0, "#aeb7b6"); f.addColorStop(.5, "#87949a"); f.addColorStop(1, "#26343a"); P.shape(g, f, x + w * .78, y, x + w, y, x + w, y + h, x + w * .42, y + h, x + w * .52, y + h * .5); P.shape(g, "#c8cdc9", x + w * .69, y, x + w * .79, y, x + w * .56, y + h * .5, x + w * .46, y + h * .78, x + w * .43, y + h * .72); for (let i = 0; i < 9; i++) P.line(g, "#46545a", 2, x + w * (.7 - i * .031), y + h * (.12 + i * .07), x + w * (.755 - i * .031), y + h * (.14 + i * .07)); P.line(g, "#1d292e", 5, x + w * .72, y + h * .5, x + w, y + h * .52); P.shape(g, "#17242a", x + w * .5, y + h, x + w * .56, y + h * .7, x + w, y + h * .86, x + w, y + h);
    if (T < 80) { g.globalCompositeOperation = "lighter"; P.glow(g, x + w * .3, y + h * .8, 40, 150, [[0, `rgba(255,190,160,${.35 + .05 * Math.sin(m * 30)})`], [1, "rgba(255,130,100,0)"]], .9); } g.restore();
  }
  function down(g, b, T, m) { // straight down, over a dark edge
    const [x, y, w, h] = b, z = 1.35 - Math.min(.35, T / 260); g.save(); g.beginPath(); g.rect(...b); g.clip(); g.drawImage(sea("coast", [62, 84, 92], 1), x + w / 2 - w * z / 2, y - 60 - T * .35, w * z, h * 2 * z); P.shape(g, "rgba(94,112,118,.75)", x + w * .33, y, x + w * .345, y, x + w * .385, y + h * .8, x + w * .365, y + h * .8); P.shape(g, "rgba(190,200,198,.7)", x + w * .66, y + h * .42, x + w * .68, y + h * .42, x + w * .715, y + h * .78, x + w * .695, y + h * .78);
    if (T < 82) { g.globalCompositeOperation = "lighter"; P.glow(g, x + w * .55, y + h * .7, 34, 22, [[0, `rgba(255,232,214,${.95 + .05 * Math.sin(m * 32)})`], [.4, "rgba(255,150,120,.6)"], [1, "rgba(255,110,80,0)"]]); g.globalCompositeOperation = "source-over"; }
    const f = g.createLinearGradient(0, y + h * .7, 0, y + h); f.addColorStop(0, "#1e2a2f"); f.addColorStop(1, "#0e171b"); g.fillStyle = f; g.beginPath(); g.moveTo(x, y + h * .85); g.quadraticCurveTo(x + w * .3, y + h * .79, x + w * .55, y + h * .72); g.quadraticCurveTo(x + w * .8, y + h * .8, x + w, y + h * .87); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.fill(); g.restore();
  }
  const pale = () => P.points("pale", 120, 90, (u, v) => { const n = P.cloud(u * 2.4 + 60, v * 4 + 3, 5); return mix(mix([128, 150, 158], [186, 197, 198], smooth(v * 1.1)), [222, 224, 218], smooth((n - .44) * 5) * (.25 + v * .75)); });
  function clouds(g, b, T) { g.save(); g.beginPath(); g.rect(...b); g.clip(); g.drawImage(pale(), b[0] - 40 - T % 80 * .4, b[1] - 6, b[2] * 1.25, b[3] * 1.05); g.restore(); }

  /* ---- pictures of the recordings, any box ---- */
  function record(g, kind, b, m) {
    const [x, y, w, h] = b; g.save(); g.beginPath(); g.rect(...b); g.clip(); P.box(g, ...b, "#04090d"); const r = P.rng(9); for (let i = 0; i < 70; i++) P.dot(g, x + r() * w, y + r() * h * .6, .4 + r() * .7, `rgba(220,235,235,${r() * .7})`);
    const cx = x + w * .5, cy = y + h * 2.05, R = h * 1.4, air = { dawn: ["#f3c58c", "#8a4a35"], day: ["#cfe8ea", "#4b8794"], night: ["#7fa7a4", "#1b3a42"], station: ["#cfe8ea", "#4b8794"] }[kind];
    if (air) { P.glow(g, cx, cy, R * 1.12, R * 1.12, [[.86, air[1]], [.9, air[0]], [.93, air[1] + "66"], [1, "rgba(0,0,0,0)"]]); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); if (kind === "night" || kind === "dawn") { P.box(g, ...b, "#07121a"); const q = P.rng(31); for (let i = 0; i < 260; i++) { const a = q() * w, c = P.noise(a / 40, i * .02); P.dot(g, x + a, y + h * (.66 + q() * .36), .5 + q() * .9, `rgba(255,214,150,${c * c})`); } if (kind === "night") for (let i = 0; i < 3; i++) P.glow(g, x + w * (.25 + i * .24), y + h * (.82 + i % 2 * .08), 46, 18, [[0, `rgba(190,220,235,${Math.max(0, Math.sin(m * (2.1 + i) + i * 2)) ** 14 * .8})`], [1, "rgba(120,170,200,0)"]]); } else { g.drawImage(sea("sea", [70, 92, 100], 0), x - 30 - m * 3 % 60, y + h * .55, w * 1.3, h * .9); P.box(g, ...b, "rgba(20,74,92,.35)"); } g.restore(); g.save(); g.beginPath(); g.rect(...b); g.clip(); }
    if (kind === "dawn") { g.globalCompositeOperation = "lighter"; P.glow(g, x + w * .64, y + h * .665, w * .35, h * .2, [[0, "#fff6df"], [.12, "rgba(255,214,150,.9)"], [1, "rgba(255,150,90,0)"]]); }
    if (kind === "station") { g.translate(x + w * .55, y + h * .33 + Math.sin(m * .4) * 3); g.rotate(-.12); P.box(g, -70, -3, 140, 6, "#b9c6c5"); for (const s of [-1, 1]) for (const v of [-1, 1]) for (const u of [34, 56]) P.box(g, s * u - 8, v > 0 ? 6 : -46, 16, 40, "#c08a4d"); P.box(g, -16, -12, 32, 24, "#dfe6e2"); P.box(g, -7, -26, 14, 52, "#9fb0b0"); P.dot(g, 0, 0, 4, "#25404a"); }
    if (kind === "mug") { P.box(g, ...b, "#121d21"); P.dot(g, x + w * .32, y + h * .45, h * .3, "#5d6c6e"); P.dot(g, x + w * .32, y + h * .45, h * .255, "#0a1a22"); g.save(); g.beginPath(); g.arc(x + w * .32, y + h * .45, h * .25, 0, 7); g.clip(); P.glow(g, x + w * .3, y + h * .98, h * .5, h * .5, [[0, "#6fa9b4"], [.8, "#a9d6da"], [1, "rgba(0,0,0,0)"]]); g.restore(); g.translate(x + w * .68, y + h * .5 + Math.sin(m * .7) * 6); g.rotate(.35 + Math.sin(m * .3) * .15); P.box(g, -22, -26, 44, 52, "#d9d2c2"); P.box(g, 8, -26, 14, 52, "#b3ab9b"); P.ring(g, 29, 0, 12, "#c9c1b0", 6); P.text(g, "T.R.", -4, 5, 13, "#4d5a5c", { w: 700, a: "center" }); }
    g.restore();
  }
  // The large noises are made ahead, one at a time, while the visitor reads the first sentence.
  const AHEAD = [pale, puff, () => sea("sea", [70, 92, 100], 0), () => sea("coast", [62, 84, 92], 1)];
  return { AHEAD, pad, flight, cabin, engines, arm, hull, down, clouds, record };
})();
