"use strict";
/* What is painted on the glass and the monitor: the room, the head with its brain, slices, waves and the face.
   Every shape is generated or drawn here for this tribute. Units of the glass: 1280 x 720. */
(function (root) {
  const { noise, fbm, hash, clamp } = root.GROUND, TAU = Math.PI * 2;
  const make = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lcg = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  function glow(c, x, y, r, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.45, `rgba(${rgb},${a * .42})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }

  /* The room behind the glass, out of focus. */
  function room(k) {
    const cv = make(1280 * k, 720 * k), c = cv.getContext("2d"); c.scale(k, k);
    let g = c.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, "#0f232e"); g.addColorStop(.35, "#1b3640"); g.addColorStop(.6, "#0a171f"); g.addColorStop(1, "#060d13"); c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
    c.filter = `blur(${5 * k}px)`; const r = lcg(7);
    for (const [x, y, w, h, a] of [[10, -20, 190, 100, .08], [250, -20, 130, 110, .06], [850, 10, 150, 105, -.04], [1010, 0, 100, 95, -.07], [1130, -10, 160, 90, -.10]]) {
      c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(a); c.fillStyle = "#081c50"; c.fillRect(-w / 2, -h / 2, w, h);
      for (let i = 0; i < 26; i++) { c.fillStyle = ["#1c4cb0", "#3c86d8", "#0f2c74", "#7fb4e8", "#a8583c"][r() * 5 | 0]; c.globalAlpha = .55; c.fillRect(-w / 2 + r() * w * .9, -h / 2 + r() * h * .9, 4 + r() * 22, 3 + r() * 9); } c.restore();
    }
    c.lineCap = "butt"; c.strokeStyle = "#233a44"; c.lineWidth = 60; c.beginPath(); c.ellipse(640, -170, 1010, 350, 0, 0, Math.PI); c.stroke();
    c.filter = `blur(${2.5 * k}px)`; c.strokeStyle = "#dff6f2"; c.lineWidth = 27; c.setLineDash([300, 7]); c.beginPath(); c.ellipse(640, -160, 1010, 372, 0, 0, Math.PI); c.stroke(); c.setLineDash([]);
    c.filter = `blur(${8 * k}px)`; c.fillStyle = "#1a262d"; c.beginPath(); c.moveTo(130, 720); c.lineTo(150, 330); c.quadraticCurveTo(290, 250, 470, 330); c.lineTo(520, 720); c.fill();
    c.fillStyle = "#060b10"; c.beginPath(); c.ellipse(300, 410, 150, 62, 0, 0, TAU); c.fill(); c.fillStyle = "#5c6d74"; c.fillRect(255, 378, 40, 10);
    c.fillStyle = "#020508"; c.beginPath(); c.ellipse(60, 420, 62, 80, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-60, 720); c.quadraticCurveTo(0, 500, 90, 500); c.quadraticCurveTo(230, 520, 260, 720); c.fill();
    c.beginPath(); c.ellipse(1194, 500, 45, 58, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(1100, 720); c.quadraticCurveTo(1120, 555, 1194, 548); c.quadraticCurveTo(1270, 555, 1290, 720); c.fill();
    c.fillStyle = "#0c2a66"; c.fillRect(185, 478, 145, 125); for (let i = 0; i < 40; i++) { c.fillStyle = "#2f66b4"; c.globalAlpha = .4; c.fillRect(190 + r() * 125, 484 + r() * 110, 3, 3 + r() * 16); } c.globalAlpha = 1;
    c.fillStyle = "#17626e"; c.fillRect(1095, 450, 70, 100); c.fillRect(1230, 450, 60, 60);
    c.filter = "none"; return cv;
  }

  /* Outline of the head: a woman's profile looking right, drawn for this tribute. */
  const HEAD = new Path2D("M560 720C548 652 520 604 497 540C474 474 466 392 474 300C486 142 590 30 742 24C872 22 962 92 986 196C992 226 992 248 998 270C1008 304 1032 344 1042 372C1046 386 1036 392 1018 396C1012 404 1020 414 1024 426C1026 436 1014 440 1012 446C1018 452 1020 462 1012 472C1000 480 1004 494 1004 512C1002 540 976 550 944 552C900 556 866 570 846 604C834 636 836 680 842 720Z");
  const FACE = new Path2D("M986 196C992 226 992 248 998 270C1008 304 1032 344 1042 372C1046 386 1036 392 1018 396C1012 404 1020 414 1024 426C1026 436 1014 440 1012 446C1018 452 1020 462 1012 472C1000 480 1004 494 1004 512C1002 540 976 550 944 552C900 556 866 570 846 604");
  /* Edge of the brain around (722, 212), one radius every 15 degrees from the brow, clockwise. */
  const EDGE = [240, 232, 214, 176, 150, 142, 146, 156, 178, 204, 226, 236, 234, 226, 214, 200, 186, 176, 170, 174, 186, 204, 222, 236];
  const edge = (a) => { const t = ((a / TAU) % 1 + 1) % 1 * 24, i = t | 0, f = t - i, p = EDGE[(i + 23) % 24], q = EDGE[i], r = EDGE[(i + 1) % 24], s = EDGE[(i + 2) % 24]; return q + .5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p))); };
  const BX = 722, BY = 212;

  /** Folds of the brain: warped ridges, lit from above; the rim is bright, the inside deep blue. */
  function brain(k) {
    const x0 = 466, y0 = 20, w = 510 * k | 0, h = 400 * k | 0, cv = make(w, h), c = cv.getContext("2d"), im = c.createImageData(w, h), px = im.data, H = new Float32Array(w * h), D = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = i / k + x0 - BX, y = j / k + y0 - BY, a = Math.atan2(y, x), d = Math.hypot(x, y) / edge(a); D[j * w + i] = d; if (d > 1.04) continue;
      const wx = x / 21 + 2.6 * noise(x / 44 + 5, y / 44 + 9), wy = y / 21 + 2.6 * noise(x / 44 + 31, y / 44 + 2), n = noise(wx, wy), m = noise(x / 11 + 60, y / 11 + 8);
      H[j * w + i] = Math.min(1, Math.pow(Math.abs(2 * n - 1), .5) * 1.25) + .34 * Math.pow(Math.abs(2 * m - 1), .6) + .26 * noise(x / 4.5, y / 4.5) + .16 * noise(x / 1.9, y / 1.9) - .35;
    }
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const q = j * w + i, d = D[q]; if (d > 1.02) continue;
      const lit = clamp(.5 + (H[q + w] - H[q - w]) * 1.5 * k + (H[q + 1] - H[q - 1]) * .8 * k), f = clamp(H[q]), rim = smooth(.55, .97, d), deep = fbm(i / k / 70, j / k / 70, 3);
      const v = clamp(f * .55 + lit * .62 - .16), p = q * 4, m = mix(.52, 1.05, rim);
      const lip = smooth(.80, .985, d); px[p] = mix(8, mix(36, 116, rim), v * m) + 10 * deep + 34 * lip * v; px[p + 1] = mix(36, mix(126, 244, rim), v * m) + 36 * deep + 46 * lip * v; px[p + 2] = mix(72, mix(166, 240, rim), v * m) + 40 * deep + 30 * lip * v;
      px[p + 3] = 255 * smooth(1.02, .97, d + (f - .5) * .05) * mix(.86, .95, rim);
    }
    c.putImageData(im, 0, 0); return { cv, x: x0, y: y0, w: w / k, h: h / k };
  }
  /** Skull, jaw, ear and the net of fine vessels of the neck. */
  function head(k) {
    const cv = make(1280 * k, 720 * k), c = cv.getContext("2d"); c.scale(k, k);
    let g = c.createLinearGradient(480, 0, 1040, 0); g.addColorStop(0, "rgba(84,166,182,.52)"); g.addColorStop(.3, "rgba(50,112,140,.42)"); g.addColorStop(.75, "rgba(76,140,166,.40)"); g.addColorStop(1, "rgba(130,195,212,.52)");
    c.fillStyle = g; c.fill(HEAD); g = c.createLinearGradient(0, 380, 0, 720); g.addColorStop(0, "rgba(60,150,190,0)"); g.addColorStop(1, "rgba(70,160,200,.30)"); c.fillStyle = g; c.fill(HEAD); c.save(); c.clip(HEAD);
    /* wisps under the skin, brighter low in the neck and along the jaw */
    const w = 600, h = 470, t = make(w, h), tc = t.getContext("2d"), im = tc.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = i / 1.0, y = j / 1.0, n = 1 - Math.abs(2 * noise(x / 17 + 2.6 * noise(x / 40, y / 40 + 7), y / 23 + 2.6 * noise(x / 40 + 9, y / 40)) - 1), m = 1 - Math.abs(2 * noise(x / 7 + 40, y / 9) - 1), a = Math.pow(n, 9) * .9 + Math.pow(m, 10) * .45, where = smooth(250, 60, Math.abs(x - 300)) * smooth(40, 140, y), p = (j * w + i) * 4; im.data[p] = 120; im.data[p + 1] = 226; im.data[p + 2] = 226; im.data[p + 3] = 250 * a * where * smooth(.35, .62, fbm(x / 80, y / 80 + 4, 2)); }
    tc.putImageData(im, 0, 0); c.drawImage(t, 470, 280, 600, 470);
    c.strokeStyle = "rgba(170,235,240,.55)"; c.lineWidth = 1.6; c.shadowColor = "#7fe8f0"; c.shadowBlur = 8 * k;
    for (const d of ["M700 352C684 392 690 446 716 470C742 484 758 458 748 430C770 404 760 356 730 346C716 342 706 344 700 352", "M716 372C708 398 712 430 726 446", "M930 286C960 280 984 292 990 312C976 332 938 336 922 316C916 302 920 290 930 286", "M900 330C930 352 968 366 1012 378", "M768 470C820 508 884 530 960 534", "M860 420C900 414 960 418 1006 424", "M862 448C902 458 958 460 1004 456", "M890 350C880 390 868 420 846 470", "M640 470C652 540 660 620 656 720", "M790 520C784 590 790 660 796 720", "M620 440C590 480 570 520 566 580"]) c.stroke(new Path2D(d));
    c.shadowBlur = 0; c.restore();
    /* the skin: a thick pale rim, a thin bright line */
    c.save(); c.clip(HEAD); c.lineJoin = "round"; for (const [lw, a] of [[30, .10], [18, .13], [8, .20]]) { c.lineWidth = lw; c.strokeStyle = `rgba(150,220,215,${a})`; c.stroke(HEAD); } c.restore();
    c.shadowColor = "#a8f4f4"; c.shadowBlur = 7 * k; c.lineWidth = 1.7; c.strokeStyle = "rgba(190,240,238,.80)"; c.stroke(HEAD); c.lineWidth = 2.6; c.strokeStyle = "rgba(200,246,248,.75)"; c.stroke(FACE);
    c.shadowBlur = 0; c.save(); c.clip(HEAD); glow(c, 984, 290, 44, "190,255,250", .6); c.restore(); return cv;
  }
  /* A bright area: clouds of green and white, and sparks. */
  function area(a, i, k) {
    const s = a.r * 3.1, cv = make(s * k, s * k), c = cv.getContext("2d"), w = cv.width, im = c.createImageData(w, w), r = lcg(91 + i * 17), warm = i % 2;
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const X = x / k - s / 2, Y = y / k - s / 2, n = fbm(X / 26 + i * 9, Y / 26 + 50, 4), d = Math.hypot(X, Y) / (a.r * 1.5) + (n - .5) * 1.5, f = clamp(1 - d), vein = Math.pow(1 - Math.abs(2 * noise(X / 7 + i, Y / 7) - 1), 3), p = (y * w + x) * 4, hot = f * f; im.data[p] = mix(56, warm ? 226 : 196, hot * 1.5 + vein * .3 * f); im.data[p + 1] = mix(158, 255, hot * 1.6); im.data[p + 2] = mix(118, warm ? 178 : 220, hot * 1.4); im.data[p + 3] = 235 * clamp(f * 1.5 * (.55 + .5 * vein)) * smooth(1, .86, Math.hypot(X + a.x - BX, Y + a.y - BY) / edge(Math.atan2(Y + a.y - BY, X + a.x - BX))) * smooth(s / 2, s / 2 - 16, Math.max(Math.abs(X), Math.abs(Y))); }
    c.putImageData(im, 0, 0); c.scale(k, k); c.translate(s / 2, s / 2);
    for (let n = 0; n < 150; n++) { const q = r() * TAU, d = a.r * .92 * r(), ox = a.x + Math.cos(q) * d - BX, oy = a.y + Math.sin(q) * d - BY; if (Math.hypot(ox, oy) > .96 * edge(Math.atan2(oy, ox))) continue; c.fillStyle = ["#fff6c8", "#ffc070", "#ffffff", "#ff9a58", "#eaffd8"][r() * 5 | 0]; c.globalAlpha = .35 + r() * .65; c.beginPath(); c.arc(Math.cos(q) * d, Math.sin(q) * d, .5 + r() * 1.2, 0, TAU); c.fill(); }
    return { cv, x: a.x - s / 2, y: a.y - s / 2, s };
  }
  /* Red threads: up the neck as a cord, then a burst that branches towards each area. */
  function threads(areas) {
    const r = lcg(2154), cord = [], burst = [], to = areas.map(() => []);
    const wander = (x, y, a, len, step, bend) => { const p = [[x, y]]; for (let i = 0; i < len; i++) { a += (r() - .5) * bend; x += Math.cos(a) * step; y += Math.sin(a) * step; p.push([x, y]); } return p; };
    for (let i = 0; i < 120; i++) { const p = [], a = r() * 9, b = (r() - .5) * 2, top = 250 + r() * 120; for (let y = 740; y >= top; y -= 9) { const t = (740 - y) / 404, wide = mix(44, 6, smooth(0, .42, t)) + 13 * Math.exp(-(((y - 486) / 60) ** 2)) + 22 * smooth(350, 270, y); p.push([718 - 24 * Math.sin(t * 1.5) + 34 * t * t - 20 * smooth(340, 250, y) + b * wide * .6 + Math.sin(a + y / 22) * wide * .30 + (r() - .5) * 2.4, y]); } cord.push(p); }
    for (let i = 0; i < 230; i++) { const a = r() * TAU, p = wander(728 + (r() - .5) * 90, 214 + (r() - .5) * 74, a, 9 + r() * 17 | 0, 5, 1.0); burst.push(p); for (let n = 0; n < 2; n++) if (r() < .7) { const q = p[p.length * (.3 + r() * .5) | 0]; burst.push(wander(q[0], q[1], a + (r() - .5) * 2.2, 5 + r() * 8 | 0, 4.5, 1.2)); } }
    areas.forEach((A, n) => { for (let i = 0; i < 16; i++) { const p = []; const sx = 728 + (r() - .5) * 30, sy = 300 + (r() - .5) * 40, bx = (r() - .5) * 90, by = (r() - .5) * 90, ex = A.x + (r() - .5) * A.r, ey = A.y + (r() - .5) * A.r; for (let t = 0; t <= 1.001; t += .05) p.push([(1 - t) ** 2 * sx + 2 * t * (1 - t) * ((sx + ex) / 2 + bx) + t * t * ex + (r() - .5) * 5, (1 - t) ** 2 * sy + 2 * t * (1 - t) * ((sy + ey) / 2 + by) + t * t * ey + (r() - .5) * 5]); to[n].push(p); } });
    return { cord, burst, to };
  }
  function lines(c, list, part, colors, width, alpha) {
    c.lineJoin = "round"; list.forEach((p, i) => { const n = Math.max(0, Math.ceil((p.length - 1) * part)); if (!n) return; c.strokeStyle = colors[i % colors.length]; c.globalAlpha = alpha * (.45 + .55 * hash(i, 5)); c.lineWidth = width * (.5 + hash(i, 9)); c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let q = 1; q <= n; q++) c.lineTo(p[q][0], p[q][1]); c.stroke(); }); c.globalAlpha = 1;
  }

  /** Slices of the brain in heat colours: 0 from the front, 1 side, 2 other side, 3 from above. */
  function slice(kind, w, h, style = "heat", lively = 1) {
    const cv = make(w, h), c = cv.getContext("2d"), im = c.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let x = (i / w - .5) * 2.25, y = (j / h - .5) * 2.25, d, gap = 1; if (w > h) x *= w / h / 1.12;
      if (kind === 0) { d = Math.hypot(x / (.95 - .10 * y), (y + .05) / .95) + (y > .3 ? (y - .3) * (1 - Math.abs(x)) * 1.1 : 0); gap = smooth(.02, .10, Math.abs(x)); }
      else if (kind === 3) { d = Math.hypot(x, y / .82); gap = smooth(.02, .09, Math.abs(y + .03 * Math.sin(x * 4))); }
      else { const s = kind === 1 ? 1 : -1; d = Math.hypot(x * .97, (y + .10) / .80) + (y > .22 ? clamp(x * s + .30) * (y - .1) * 1.3 : 0); }
      const n = fbm(x * 1.35 + kind * 13, y * 1.35 + 3, 3), m = fbm(x * 1.5 + kind * 7 + 20, y * 1.5, 3), fold = .72 + .5 * Math.abs(2 * noise(x * 9 + kind, y * 9) - 1), a = smooth(1, .90, d) * gap, p = (j * w + i) * 4; let q;
      if (style === "heat") { const t = clamp((n - .30) * 2.4 * lively); q = t > .55 ? [226, mix(120, 52, (t - .55) * 2.2), 34] : t > .34 ? [mix(110, 226, (t - .34) * 4.7), 136, 60] : [48, 70, mix(210, 90, t * 2.8)]; }
      else if (style === "rain") { const t = clamp((n - .28) * 2.3); q = t < .3 ? [30, mix(110, 200, t * 3), 224] : t < .6 ? [mix(40, 230, (t - .3) * 3.3), 228, 80] : [255, mix(225, 90, (t - .6) * 2.5), 60]; }
      else if (style === "flakes") q = m > .60 ? [250, 178, 70] : n > .58 ? [255, 122, 112] : [84, 176, 238];
      else q = [mix(20, 190, n * n * 2), mix(150, 255, n), mix(170, 250, n)];
      im.data[p] = q[0] * fold; im.data[p + 1] = q[1] * fold; im.data[p + 2] = q[2] * fold; im.data[p + 3] = 235 * a;
    }
    c.putImageData(im, 0, 0); return cv;
  }

  /** Ada: a face from the front, painted with soft shapes. Box 0..100 x 0..130. */
  function face(c, o) {
    const { skin, shade, light, hair, eye, open = 1, look = 0, breath = 0 } = o, blur = (n) => { c.filter = n ? `blur(${n * o.k}px)` : "none"; };
    const fill = (d, s, b = 0, a = 1) => { blur(b); c.globalAlpha = a; c.fillStyle = s; c.fill(typeof d === "string" ? new Path2D(d) : d); c.globalAlpha = 1; };
    const line = (d, s, w, b = 0, a = 1) => { blur(b); c.globalAlpha = a; c.strokeStyle = s; c.lineWidth = w; c.lineCap = "round"; c.stroke(new Path2D(d)); c.globalAlpha = 1; };
    c.save(); fill("M12 60C8 22 26 1 50 1C74 1 92 22 88 60C90 84 92 100 84 112L16 112C8 100 10 84 12 60Z", hair, 1.2);
    fill("M34 92C34 108 30 114 6 122L-8 134L108 134L94 122C70 114 66 108 66 92Z", shade, 1); fill("M-8 134C4 118 24 116 34 114C42 126 58 126 66 114C76 116 96 118 108 134Z", o.cloth, .8);
    const skull = new Path2D("M20 50C20 24 32 12 50 12C68 12 80 24 80 50C80 66 77 80 68 92C62 101 56 105 50 105C44 105 38 101 32 92C23 80 20 66 20 50Z"); fill(skull, skin, .4);
    c.save(); c.clip(skull);
    fill("M50 8C64 8 84 20 84 54C84 80 72 100 56 108C70 88 74 70 72 54C70 36 62 24 50 22Z", shade, 4, .85); fill("M50 8C36 8 16 20 16 54C16 80 28 100 44 108C30 88 26 70 28 54C30 36 38 24 50 22Z", shade, 5, .55);
    fill("M38 24C46 20 56 20 62 26C60 36 42 36 38 24Z", light, 4, .55); fill("M27 62C32 58 40 60 41 66C39 74 30 74 27 62Z", light, 3.5, .60); fill("M73 62C68 58 60 60 59 66C61 74 70 74 73 62Z", light, 3.5, .35); fill("M47 46C49 44 52 44 53 47L53.5 66C52 70 48 70 47 66Z", light, 1.6, .60); fill("M44 95C48 92 53 92 56 95C54 101 46 101 44 95Z", light, 2, .45);
    fill("M27 46C32 41 42 42 45 48C42 54 31 55 27 46Z", shade, 2, .95); fill("M73 46C68 41 58 42 55 48C58 54 69 55 73 46Z", shade, 2, .95); fill("M43 68C46 73 54 73 57 68C58 74 54 76 50 76C46 76 42 74 43 68Z", shade, 1.2, .95); fill("M42 90C47 94 53 94 58 90C56 95 44 95 42 90Z", shade, 1.6, .8);
    c.restore();
    line("M26.5 41C31 37 38 37.4 44 40.4", hair, 2.1, .5); line("M73.5 41C69 37 62 37.4 56 40.4", hair, 2.1, .5);
    for (const s of [-1, 1]) {
      const x = 50 + s * 14.4, y = 49.5, h = 3.1 * open;
      if (open > .08) { const e = new Path2D(`M${x - 6.4} ${y + .5}Q${x} ${y - h * 1.7} ${x + 6.4} ${y + .5}Q${x} ${y + h * 1.25} ${x - 6.4} ${y + .5}Z`); fill(e, o.white, .2); c.save(); c.clip(e); fill(new Path2D(`M${x + look - 2.9} ${y}a2.9 2.9 0 1 0 5.8 0a2.9 2.9 0 1 0 -5.8 0`), eye, .15); fill(new Path2D(`M${x + look - 1.3} ${y}a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0`), "#04100f", 0); c.restore(); fill(new Path2D(`M${x + look + .4} ${y - 1.4}a.7 .7 0 1 0 1.4 0a.7 .7 0 1 0 -1.4 0`), "#f4ffff", 0, open); }
      line(`M${x - 6.6} ${y + .7}Q${x} ${y + (open > .08 ? -h * 1.8 : 2.9)} ${x + 6.6} ${y + .7}`, "#06100f", 1.05, .15); line(`M${x - 6} ${y - 1.8}Q${x} ${y - 5.4} ${x + 6} ${y - 1.6}`, shade, .8, .4);
    }
    line("M45.4 69.6Q44 71.4 45.6 72.6M54.6 69.6Q56 71.4 54.4 72.6", "#0a1614", .9, .5); line("M46.8 73.4Q50 75 53.2 73.4", "#0a1614", .7, .6);
    const m = breath * .5; fill(`M39.5 83C44 80 47.6 79.4 50 80.4C52.4 79.4 56 80 60.5 83C56 ${84 + m} 44 ${84 + m} 39.5 83Z`, o.lip, .3); fill(`M40.5 ${83.6 + m}C45 ${90 + m} 55 ${90 + m} 59.5 ${83.6 + m}C55 85 45 85 40.5 ${83.6 + m}Z`, o.lip, .4); line(`M39.6 83.2Q50 ${84.6 + m} 60.4 83.2`, "#081312", .8, .25); fill(`M46 ${86 + m}C48 85.4 52 85.4 54 ${86 + m}C52 ${88 + m} 48 ${88 + m} 46 ${86 + m}Z`, light, .8, .45);
    fill("M17 58C11 24 28 4 50 4C72 4 89 24 83 58C81 42 75 31 63 25C57 22 52 19 49 16C47 20 43 22 37 25C25 31 19 42 17 58Z", hair, .9); fill("M18 34C11 52 12 86 25 100C22 84 21.5 62 24.5 42ZM82 34C89 52 88 86 75 100C78 84 78.5 62 75.5 42Z", hair, .9);
    blur(0); c.restore();
  }
  root.GLASS = { room, brain, head, area, threads, lines, slice, face, glow, HEAD, BX, BY, edge, make, lcg };
})(window);
