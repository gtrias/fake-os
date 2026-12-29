"use strict";
/* The people of the quay. Nobody here is real: every face comes from the numbers
   of its entry, first as a relief, then as a picture or as a net of lines.
   Units are pixels of the corrected frame, 1280 x 536; the photo starts at 102, 5
   and one cell of its grid is 57 x 50.2 (fg_24_search, A-). */

const FACES = (() => {
  const CELL = [57, 50.2], LEFT = 102, TOP = 5;
  const line = (n) => TOP + CELL[1] * (n - 17);   // the line under the number n
  const col = (c) => LEFT + CELL[0] * c;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const bell = (x, s) => Math.exp(-x * x / (2 * s * s));
  const rise = (t, k) => Math.pow(1 - (1 - clamp(t)) ** 2, k);   // up to 1 without a corner, so that no band shows on the skin
  const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  function dice(seed) { let s = seed * 7919 + 17; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const css = (c, k = 1, a = 1) => `rgba(${c.map((v) => Math.round(clamp(v * k, 0, 255))).join()},${a})`;

  /* Where things are on a face. hair, eyes and mouth are the numbers of the grid. */
  function shape(p) {
    const cx = 332, W = p.wide ?? 166, eyeY = line(p.eyes), mouthY = line(p.mouth) - 25, hairY = line(p.hair);
    const chinY = mouthY + (p.chin ?? 92), topY = Math.min(hairY - 62, eyeY - 205), cheekY = eyeY + 24;
    const half = (y) => {
      if (y <= topY || y >= chinY) return 0;
      if (y < cheekY) return W * Math.pow(1 - Math.pow((cheekY - y) / (cheekY - topY), 2.5), .42);
      return W * Math.pow(1 - Math.pow((y - cheekY) / (chinY - cheekY), p.jaw ?? 2.5), .47);
    };
    return { cx, W, eyeY, mouthY, hairY, chinY, topY, cheekY, half, eyeX: p.gap ?? 82, noseY: eyeY + (mouthY - eyeY) * .64, nose: p.nose ?? 1, lips: p.lips ?? 1, smile: p.smile ?? 0, mouthW: p.mouthW ?? 66 };
  }

  /* Height of the face over the picture, in the same units. */
  function relief(g, x, y) {
    const w = g.half(y); if (!w) return 0;
    const u = (x - g.cx) / w; if (Math.abs(u) >= 1) return 0;
    const dx = x - g.cx, side = Math.abs(dx), down = clamp((y - g.eyeY) / (g.noseY - g.eyeY)), under = step(g.noseY + 15, g.noseY + 3, y);
    let z = 150 * Math.pow(1 - u * u, .5) * rise((y - g.topY) / 190, .3) * rise((g.chinY - y) / 130, .3);
    z += 46 * g.nose * down * down * under * bell(dx, 13 + 7 * down);             // nose
    z += 14 * g.nose * bell(y - g.noseY, 12) * bell(side - 21, 9);                // its wings
    z -= 17 * bell(side - g.eyeX, 36) * bell(y - g.eyeY - 2, 21);                 // eyes, sunk
    z += 12 * bell(side - g.eyeX, 21) * bell(y - g.eyeY, 12);
    z += 11 * bell(side - g.eyeX + 4, 48) * bell(y - g.eyeY + 36, 13);            // brow
    z += 10 * bell(side - g.W * .58, 32) * bell(y - g.noseY + 8, 28);             // cheeks
    z += 13 * bell(dx, g.mouthW * .55) * bell(y - g.mouthY, 24);                  // mouth
    z -= 7 * bell(dx, g.mouthW * .6) * bell(y - g.mouthY - 1, 4);
    z -= 5 * bell(dx, 6) * bell(y - (g.noseY + g.mouthY) / 2 - 4, 9);
    z += 9 * bell(dx, 36) * bell(y - g.chinY + 36, 17);                          // chin
    return z;
  }

  const outline = (g, c, grow = 0) => {
    c.beginPath();
    for (const s of [-1, 1]) for (let i = 0; i <= 60; i++) {
      const t = s < 0 ? i / 60 : 1 - i / 60, y = g.topY + (g.chinY - g.topY) * (.5 - .5 * Math.cos(Math.PI * t));
      c.lineTo(g.cx + s * (g.half(y) + grow), y + (y < g.cheekY ? -grow : grow) * Math.abs(2 * t - 1));
    }
    c.closePath();
  };
  const hairline = (g, c) => {   // from temple to temple; its middle is the number that counts
    const y = g.eyeY - 28, w = g.half(y) + 2;
    c.moveTo(g.cx - w, y);
    c.bezierCurveTo(g.cx - w * .94, g.hairY + 16, g.cx - w * .62, g.hairY, g.cx, g.hairY);
    c.bezierCurveTo(g.cx + w * .62, g.hairY, g.cx + w * .94, g.hairY + 16, g.cx + w, y);
  };

  /* The face below the hair, closed well under the edge of the clip: closed at the
     temples, half a row of hair showed across the forehead. */
  const face = (g, c) => { const y = g.eyeY + 40, w = g.half(g.eyeY - 28) + 2; hairline(g, c); c.lineTo(g.cx + w, y); c.lineTo(g.cx - w, y); c.closePath(); };

  function skin(g, p, c) {
    const S = 2, x0 = Math.floor(g.cx - g.W - 4), w = Math.ceil((2 * g.W + 8) / S), h = Math.ceil((g.chinY - g.topY) / S) + 1;
    const pic = document.createElement("canvas"); pic.width = w; pic.height = h;
    const k = pic.getContext("2d"), data = k.createImageData(w, h), base = rgb(p.skin), Z = new Float32Array((w + 1) * (h + 1));
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) Z[j * (w + 1) + i] = relief(g, x0 + i * S, g.topY + j * S);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const q = j * (w + 1) + i, nx = (Z[q] - Z[q + 1]) / S, ny = (Z[q] - Z[q + w + 1]) / S, n = 1 / Math.hypot(nx, ny, 1);
      const light = .36 + .78 * Math.max(0, (-.3 * nx - .42 * ny + .856) * n), o = (j * w + i) * 4, y = g.topY + j * S, dx = Math.abs(x0 + i * S - g.cx);
      const blush = .07 * bell(dx - g.W * .56, 34) * bell(y - g.noseY + 4, 26);
      data.data[o] = base[0] * light * (1 + blush); data.data[o + 1] = base[1] * light * (1 - blush); data.data[o + 2] = base[2] * light * (1 - blush); data.data[o + 3] = 255;
    }
    k.putImageData(data, 0, 0);
    c.save(); outline(g, c); c.clip(); c.imageSmoothingQuality = "high"; c.drawImage(pic, x0, g.topY, w * S, h * S); c.restore();
  }

  function eyes(g, p, c, r) {
    const hair = rgb(p.hairC), base = rgb(p.skin), brow = p.brow ?? 1, w = 31, open = p.open ?? 12;
    for (const s of [-1, 1]) {
      const x = g.cx + s * g.eyeX, y = g.eyeY, a0 = y + (s < 0 ? -1 : 4), a1 = y + (s < 0 ? 4 : -1), look = (p.look ?? 0) * 6;
      const lid = () => { c.moveTo(x - w, a0); c.bezierCurveTo(x - w * .5, y - open * 1.25, x + w * .4, y - open * 1.25, x + w, a1); };
      c.save(); c.beginPath(); lid(); c.bezierCurveTo(x + w * .45, y + open * .95, x - w * .45, y + open * .95, x - w, a0); c.fillStyle = "#e9e6e2"; c.fill(); c.clip();
      c.fillStyle = p.eyeC ?? "#4b3a2a"; c.beginPath(); c.arc(x + look, y - 1, 12.5, 0, 7); c.fill();
      c.lineWidth = 2; c.strokeStyle = "rgba(20,14,12,.75)"; c.stroke();
      c.fillStyle = "#0d0b0c"; c.beginPath(); c.arc(x + look, y - 1, 5.6, 0, 7); c.fill();
      c.fillStyle = "rgba(255,255,255,.95)"; c.beginPath(); c.arc(x + look - 4, y - 5, 2.6, 0, 7); c.fill();
      c.fillStyle = "rgba(30,20,20,.32)"; c.fillRect(x - w, y - open * 1.4, 2 * w, open * .62);
      c.restore();
      c.lineCap = "round"; c.strokeStyle = "rgba(26,17,16,.92)"; c.lineWidth = 3.6; c.beginPath(); lid(); c.stroke();
      c.strokeStyle = css(base, .5, .7); c.lineWidth = 2; c.beginPath(); c.moveTo(x - w * .85, y - open * .9); c.quadraticCurveTo(x, y - open * 2, x + w * .85, y - open * .9); c.stroke();
      c.strokeStyle = css(base, .55, .55); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - w * .8, y + open * .75); c.quadraticCurveTo(x, y + open * 1.35, x + w * .8, y + open * .6); c.stroke();
      if (p.lashes) { c.strokeStyle = "rgba(20,12,14,.9)"; c.lineWidth = 2.2; for (let i = 0; i < 4; i++) { const a = x + s * (w * .55 + i * 5.2), b = y - open * (.86 - i * .23); c.beginPath(); c.moveTo(a, b); c.lineTo(a + s * 6, b - 7); c.stroke(); } }
      for (let i = 0; i < 46 * brow; i++) {   // brow, hair by hair
        const t = r(), a = x + s * (-33 + 74 * t), arch = -34 - 11 * Math.sin(t * 2.5) + 8 * t * t, th = (1 - t * .75) * 9 * brow;
        c.strokeStyle = css(hair, .45 + .4 * r(), .75); c.lineWidth = 1.7; c.beginPath(); c.moveTo(a, y + arch + th * (r() - .5)); c.lineTo(a + s * (8 + 6 * r()), y + arch - 4 * (1 - t) + th * (r() - .5) + 5 * t); c.stroke();
      }
    }
  }

  function mouth(g, p, c) {
    const { cx, mouthY: y, mouthW: w } = g, up = g.smile * 11, fat = 13 * g.lips, base = rgb(p.skin), lip = rgb(p.lipC), n = g.nose ** .3;
    c.fillStyle = "rgba(28,14,14,.82)";
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * 12.5, g.noseY + 6, 7, 3.6, s * -.35, 0, 7); c.fill(); }
    c.strokeStyle = css(base, .45, .5); c.lineWidth = 2.4; c.lineCap = "round";
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 26 * n, g.noseY - 11); c.quadraticCurveTo(cx + s * 36 * n, g.noseY + 3, cx + s * 23, g.noseY + 7); c.stroke(); }
    const shade = c.createLinearGradient(0, y - fat, 0, y + fat * 1.6); for (const [at, k] of [[0, .78], [.38, .62], [.42, .95], [.7, 1.18], [1, .8]]) shade.addColorStop(at, css(lip, k));
    c.fillStyle = shade; c.beginPath(); c.moveTo(cx - w, y - up);
    c.bezierCurveTo(cx - w * .5, y - fat * .8, cx - 14, y - fat * 1.35, cx, y - fat * .85); c.bezierCurveTo(cx + 14, y - fat * 1.35, cx + w * .5, y - fat * .8, cx + w, y - up);
    c.bezierCurveTo(cx + w * .55, y + fat * 1.7, cx - w * .55, y + fat * 1.7, cx - w, y - up); c.fill();
    c.strokeStyle = "rgba(38,14,16,.88)"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - w, y - up); c.bezierCurveTo(cx - w * .4, y + 3, cx - 10, y - 1, cx, y + 2); c.bezierCurveTo(cx + 10, y - 1, cx + w * .4, y + 3, cx + w, y - up); c.stroke();
    c.strokeStyle = css(base, .5, .45); c.lineWidth = 2.2;
    if (g.smile > .4) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 38, g.noseY + 2); c.quadraticCurveTo(cx + s * (w + 14), y - 34, cx + s * (w + 12), y - up); c.stroke(); }
  }

  function strands(c, r, tone, n, path, wide = 2.4) {
    c.lineCap = "round";
    for (let i = 0; i < n; i++) { const t = r(), k = .5 + .95 * r() * r(); c.strokeStyle = css(tone, k, .8); c.lineWidth = wide * (.45 + r()); c.beginPath(); path(t, r); c.stroke(); }
  }

  function backHair(g, p, c, r) {
    const tone = rgb(p.hairC), y0 = g.topY - 16, w = g.W, end = { long: 640, bob: g.mouthY + 52, curls: g.mouthY - 10 }[p.style];
    if (!end) return;
    if (p.style === "curls") { curls(g, p, c, r, 420, true); return; }
    const long = p.style === "long", out = long ? 44 : 40, low = out * (long ? 1.2 : .8);
    c.fillStyle = css(tone, .5); c.beginPath(); c.moveTo(g.cx, y0);
    c.bezierCurveTo(g.cx + w * 1.15, y0 - 8, g.cx + w + out, g.eyeY - 60, g.cx + w + out, g.eyeY + 60); c.lineTo(g.cx + w + low, end);
    c.lineTo(g.cx - w - low, end); c.lineTo(g.cx - w - out, g.eyeY + 60); c.bezierCurveTo(g.cx - w - out, g.eyeY - 60, g.cx - w * 1.15, y0 - 8, g.cx, y0); c.fill();
    strands(c, r, tone, long ? 420 : 300, (t, q) => {
      const s = t < .5 ? -1 : 1, a = Math.abs(2 * t - 1), x = g.cx + s * (w * .62 + a * (w * .38 + out)), wave = (p.wave ?? 6) * (q() - .5) * 2;
      c.moveTo(g.cx + s * w * (.2 + .75 * a), g.topY + 10 + 60 * a); c.bezierCurveTo(x + s * 16, g.eyeY - 60, x + s * 10 + wave * 2, g.eyeY + 80, x + wave, (g.eyeY + end) / 2 + 30); c.quadraticCurveTo(x - wave * 2, end - 40, x + wave * 1.5 - (long ? 0 : s * 12), end - 12 * q());
    });
  }

  function curls(g, p, c, r, n, behind) {
    const tone = rgb(p.hairC);
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1 + (r() * 1.36 - .18)), k = behind ? .92 + .34 * r() : .6 + .52 * r();
      const x = g.cx + Math.cos(a) * g.W * 1.12 * k, y = g.eyeY - 10 + Math.sin(a) * (g.eyeY - g.topY + 6) * k;
      const w = g.half(g.eyeY - 28), u = Math.min(1, Math.abs(x - g.cx) / w), edge = g.hairY + (g.eyeY - 28 - g.hairY) * Math.pow(u, 5) - 8;
      if (!behind && y > edge) continue;
      c.strokeStyle = css(tone, .45 + 1.1 * r() * r(), .85); c.lineWidth = 3.2 + 2.4 * r(); c.beginPath(); c.arc(x, y, 6 + 9 * r(), r() * 6, r() * 6 + 3.6); c.stroke();
    }
  }

  function hat(g, p, c) {   // knitted: its edge is the line that counts
    const t = rgb(p.hatC);
    c.save(); c.beginPath(); c.rect(-200, -400, 1100, g.eyeY - 28 + 400); c.clip(); outline(g, c, 20); face(g, c); c.clip("evenodd");
    c.fillStyle = css(t, .8); c.fillRect(-200, -400, 1100, 1200);
    for (let x = -g.W - 30; x < g.W + 30; x += 13) for (const [d, k, w] of [[0, .5, 4], [5, 1.15, 3]]) { c.strokeStyle = css(t, k, .85); c.lineWidth = w; c.beginPath(); c.moveTo(g.cx + x * .35 + d, g.topY - 40); c.quadraticCurveTo(g.cx + x * 1.05 + d, g.topY + 30, g.cx + x + d, g.eyeY); c.stroke(); }
    c.restore();
    c.save(); c.translate(0, -12); c.lineCap = "butt"; c.strokeStyle = css(t, .62); c.lineWidth = 25; c.beginPath(); hairline(g, c); c.stroke(); c.strokeStyle = css(t, 1.1); c.lineWidth = 19; c.setLineDash([7, 4]); c.stroke(); c.restore();
  }

  function frontHair(g, p, c, r) {
    if (p.style === "hat") { hat(g, p, c); return; }
    const tone = rgb(p.hairC), crop = p.style === "crop", lift = crop ? 7 : 17;
    c.save(); c.beginPath(); c.rect(-200, -400, 1100, g.eyeY - 28 + 400); c.clip();
    outline(g, c, lift); face(g, c); c.fillStyle = css(tone, .62); c.fill("evenodd"); c.restore();
    if (p.style === "curls") { curls(g, p, c, r, 640, false); return; }
    const part = g.cx + (p.part ?? -.3) * g.W, yEnd = g.eyeY - 30, w = g.half(yEnd);
    strands(c, r, tone, crop ? 520 : 380, (t, q) => {
      const u = Math.abs(t - .5) * 2, rag = u > .93 ? 34 * q() : (q() - .4) * (crop ? 12 : 22), low = g.hairY - 4 + (yEnd - g.hairY) * Math.pow(u, 5) + rag;
      if (crop) { const y = g.topY - 4 + (low - 8 - g.topY) * q(), X = g.cx + (t - .5) * 2 * (g.half(Math.max(y, g.topY + 6)) + 5); c.moveTo(X, y); c.lineTo(X + (t < .5 ? -5 : 5), Math.max(y + 9, Math.min(low, y + 17))); return; }
      const x = g.cx + (t - .5) * 2 * (w + lift * .7), up = g.topY - lift * .8;
      c.moveTo(part + (x - part) * .12, up + 26 * u * q());
      c.bezierCurveTo(part + (x - part) * .55, up + 6 * q(), x + (x > part ? 5 : -5), up + (low - up) * .4, x + (x > part ? 1 : -1) * 9 * (1 - u), low);
    });
    if (p.style === "bun") { const X = g.cx + 8, Y = g.topY - 36; c.fillStyle = css(tone, .6); c.beginPath(); c.ellipse(X, Y, 62, 48, 0, 0, 7); c.fill(); strands(c, r, tone, 110, (t, q) => { const a = q() * 6.3, k = .3 + .7 * q(); c.ellipse(X, Y, 60 * k, 46 * k, 0, a, a + 1.6); }); }
  }

  function beard(g, p, c, r) {
    const tone = rgb(p.hairC), y0 = g.noseY + 18, w = g.W;
    c.save(); outline(g, c, 5); c.clip(); c.fillStyle = css(tone, .7, .8);
    c.beginPath(); c.moveTo(g.cx - w - 8, g.eyeY + 48); c.quadraticCurveTo(g.cx - w * .72, y0 + 14, g.cx - g.mouthW, y0 + 8); c.quadraticCurveTo(g.cx, y0 - 14, g.cx + g.mouthW, y0 + 8); c.quadraticCurveTo(g.cx + w * .72, y0 + 14, g.cx + w + 8, g.eyeY + 48); c.lineTo(g.cx + w + 8, g.chinY + 20); c.lineTo(g.cx - w - 8, g.chinY + 20); c.fill();
    strands(c, r, tone, 700, (t, q) => { const x = g.cx + (t - .5) * 2.1 * w, u = Math.abs(x - g.cx) / w, top = u > .5 ? y0 + 12 - (u - .5) * 110 : y0 - 3 + u * 22, y = top + (g.chinY + 6 - top) * q(); c.moveTo(x, y); c.lineTo(x + (x - g.cx) * .04 + 4 * (q() - .5), y + 13); }, 2);
    c.restore();
  }

  function glasses(g, c) {
    c.strokeStyle = "rgba(18,16,20,.95)"; c.lineWidth = 6; c.lineJoin = "round";
    for (const s of [-1, 1]) { const x = g.cx + s * g.eyeX; c.beginPath(); c.roundRect(x - 51, g.eyeY - 31, 102, 66, 26); c.stroke(); c.fillStyle = "rgba(220,235,245,.1)"; c.fill(); c.beginPath(); c.moveTo(x + s * 51, g.eyeY - 8); c.lineTo(g.cx + s * (g.W + 4), g.eyeY - 18); c.stroke(); }
    c.beginPath(); c.moveTo(g.cx - g.eyeX + 51, g.eyeY - 6); c.quadraticCurveTo(g.cx, g.eyeY - 20, g.cx + g.eyeX - 51, g.eyeY - 6); c.stroke();
  }

  function body(g, p, c) {
    const base = rgb(p.skin), coat = rgb(p.coat), y = g.chinY + 62, w = 330 + (g.W - 166) * 1.6, x = g.cx;
    c.fillStyle = css(base, .62); c.beginPath(); c.moveTo(x - g.W * .62, g.mouthY); c.lineTo(x - g.W * .66, g.chinY + 100); c.lineTo(x + g.W * .66, g.chinY + 100); c.lineTo(x + g.W * .62, g.mouthY); c.fill();
    c.fillStyle = css(coat, .82); c.beginPath(); c.moveTo(x - 96, y - 12); c.bezierCurveTo(x - 170, y + 34, x - w, y + 30, x - w - 26, y + 190); c.lineTo(x - w - 60, y + 900); c.lineTo(x + w + 60, y + 900); c.lineTo(x + w + 26, y + 190); c.bezierCurveTo(x + w, y + 30, x + 170, y + 34, x + 96, y - 12); c.quadraticCurveTo(x, y + 84, x - 96, y - 12); c.fill();
    c.strokeStyle = css(coat, .5); c.lineWidth = 9; c.beginPath(); c.moveTo(x - 96, y - 12); c.quadraticCurveTo(x, y + 84, x + 96, y - 12); c.moveTo(x, y + 40); c.lineTo(x - 6, y + 900);
    for (const s of [-1, 1]) { c.moveTo(x + s * (w - 62), y + 250); c.lineTo(x + s * (w - 82), y + 900); } c.stroke();
  }

  /* A person, in colour, in the units of the photo. The caller sets the transform. */
  function person(c, p) {
    const g = shape(p), r = dice(p.seed), base = rgb(p.skin);
    backHair(g, p, c, r); body(g, p, c);
    for (const s of [-1, 1]) {   // ears
      const x = g.cx + s * (g.half(g.eyeY + 20) + 3); c.fillStyle = css(base, .84); c.beginPath(); c.ellipse(x, g.eyeY + 24, 16, 36, s * .12, 0, 7); c.fill(); c.strokeStyle = css(base, .5, .8); c.lineWidth = 3; c.beginPath(); c.ellipse(x + s * 2, g.eyeY + 20, 8, 21, s * .12, 0, 7); c.stroke();
      if (p.rings) { c.strokeStyle = "#d9d2b0"; c.lineWidth = 4; c.beginPath(); c.arc(x + s * 4, g.eyeY + 74, 13, 0, 7); c.stroke(); }
    }
    skin(g, p, c);
    if (p.freckles) { c.fillStyle = css(base, .55, .55); for (let i = 0; i < 90; i++) { const s = r() < .5 ? -1 : 1; c.beginPath(); c.arc(g.cx + s * (20 + 80 * r()), g.noseY - 28 + 40 * (r() - .5) + 14 * r(), 1.2 + 1.5 * r(), 0, 7); c.fill(); } }
    if (p.age) {
      c.strokeStyle = css(base, .55, .5); c.lineWidth = 2;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(g.cx - 66 + i * 5, g.hairY + 34 + i * 15); c.quadraticCurveTo(g.cx, g.hairY + 26 + i * 15, g.cx + 66 - i * 7, g.hairY + 35 + i * 15); c.stroke(); }
      for (const s of [-1, 1]) for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(g.cx + s * (g.eyeX + 38), g.eyeY + i * 5); c.lineTo(g.cx + s * (g.eyeX + 56), g.eyeY + i * 13); c.stroke(); }
    }
    if (p.beard) beard(g, p, c, r);
    eyes(g, p, c, r); mouth(g, p, c); frontHair(g, p, c, r);
    if (p.glasses) glasses(g, c);
  }

  /* The cold black and white picture of the frames: bleached skin, hard darks (#a3b5cd, #303d44, A-). */
  function cold(c, w, h, skinTone = "#e0b090") {
    const pic = c.getImageData(0, 0, w, h), d = pic.data, [R, G, B] = rgb(skinTone), white = Math.max(.42, (.3 * R + .59 * G + .11 * B) / 255) * .98, noise = dice(5);
    for (let i = 0; i < d.length; i += 4) {
      const l = (.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]) / 255, t = clamp(Math.pow(step(.02, white, l), .85) + (noise() - .5) * .05);
      d[i] = 40 + 138 * t; d[i + 1] = 48 + 147 * t; d[i + 2] = 60 + 157 * t;
    }
    c.putImageData(pic, 0, 0);
  }

  /* The net over the face, as line segments [x1, y1, x2, y2, row]. Turned a little, like the frame. */
  function net(p) {
    const g = shape(p), ys = [], turn = -.14, depth = 2100, mid = relief(g, g.cx + g.eyeX, g.eyeY), cols = 34, seg = [];
    const place = (x, y) => { const z = relief(g, x, y) - mid, k = 1 + z / depth; return [g.cx + (x - g.cx) * k + z * turn, g.eyeY + (y - g.eyeY) * k]; };
    for (let y = Math.max(g.topY + 3, -60); y < g.chinY - 1; y += 19 - 8 * bell(y - g.eyeY, 26) - 9 * bell(y - g.mouthY, 30) - 6 * bell(y - g.noseY, 26)) ys.push(y);
    const lit = (x, y) => { const d = 4, z = relief(g, x, y), nx = (z - relief(g, x + d, y)) / d, ny = (z - relief(g, x, y + d)) / d; return clamp((.62 * nx - .3 * ny + .72) / Math.hypot(nx, ny, 1)); };
    const grid = ys.map((y, i) => Array.from({ length: cols + 1 }, (_, j) => { const x = g.cx + g.half(y) * .998 * Math.sin(clamp((j + (i % 2 ? .5 : 0)) / cols - .5, -.5, .5) * Math.PI); return [...place(x, y), lit(x, y)]; }));
    grid.forEach((row, i) => row.forEach((a, j) => { for (const b of [row[j + 1], grid[i + 1]?.[j], grid[i + 1]?.[i % 2 ? j + 1 : j - 1]]) if (b) seg.push([a[0], a[1], b[0], b[1], i, (a[2] + b[2]) / 2]); }));
    const spot = (a, k) => { const w = g.W * (.66 - .1 * Math.sin(k / 9 * 2)); return [g.cx + 14 - w * Math.cos(Math.PI * a / 14), g.mouthY + 14 + k * 18 + 24 * Math.sin(Math.PI * a / 14)]; };
    const hidden = ([x, y]) => { const w = g.half(y); return w && Math.abs(x - g.cx - 18) < w + 2; };
    for (let k = 0; k < 11; k++) for (let j = 0; j <= 14; j++) for (const [m, n] of [[j + 1, k], [j, k + 1]]) if (m <= 14 && !hidden(spot(j, k)) && !hidden(spot(m, n))) seg.push([...spot(j, k), ...spot(m, n), ys.length + k, .45]);   // neck
    const [rim] = place(g.cx + g.half(g.eyeY + 24) * .99, g.eyeY + 24); let last; for (let i = 0; i <= 14; i++) { const a = -1.9 + i / 14 * 3.9, e = [rim + 15 * Math.cos(a), g.eyeY + 28 + 46 * Math.sin(a)]; if (last) seg.push([...last, ...e, 14, 1]); seg.push([...e, e[0] - 13, e[1] + 5, 14, .7]); last = e; }   // ear
    return { seg, rows: ys.length + 11, g, place };
  }

  /* part: how much of the net is there, from the top, 0 to 1. */
  function drawNet(c, m, part = 1) {
    const { g, place } = m, last = m.rows * part;
    for (let k = 0; k < 5; k++) {   // brighter where the light falls, so that the nose and the brow show
      c.strokeStyle = `rgba(200,220,240,${.46 + .13 * k})`; c.lineWidth = 1.15 + .14 * k; c.beginPath();
      for (const [a, b, d, e, i, light] of m.seg) if (i <= last && Math.min(4, Math.floor(light * 5)) === k) { c.moveTo(a, b); c.lineTo(d, e); }
      c.stroke();
    }
    if (part < 1) return;
    c.lineWidth = 1; c.strokeStyle = "rgba(214,230,246,.92)"; c.beginPath();   // lips, line by line
    for (let y = -14; y <= 17; y += 1.7) {
      if (Math.abs(y) < 1.2) continue;
      const w = g.mouthW * Math.sqrt(1 - (y / 18) ** 2), Y = g.mouthY + y;
      c.moveTo(...place(g.cx - w, Y - g.smile * 5)); c.quadraticCurveTo(...place(g.cx, Y), ...place(g.cx + w, Y - g.smile * 5));
    }
    c.stroke();
    for (const s of [-1, 1]) {
      const [x, y] = place(g.cx + s * g.eyeX, g.eyeY);
      c.beginPath(); c.moveTo(x - 32, y); c.quadraticCurveTo(x, y - 15, x + 32, y); c.quadraticCurveTo(x, y + 14, x - 32, y); c.fillStyle = "#04050a"; c.fill(); c.strokeStyle = "rgba(226,238,250,.95)"; c.lineWidth = 2.2; c.stroke();
    }
    c.lineWidth = 1.5; c.strokeStyle = "rgba(214,230,246,.8)"; c.beginPath();   // sides and base of the nose
    for (const s of [-1, 1]) for (const [out, from] of [[1, .05], [1.45, .3], [1.9, .55]]) for (let i = 0; i <= 12; i++) { const t = from + (1 - from) * i / 12, q = place(g.cx + s * (9 + 15 * t * t) * out * g.nose ** .3, g.eyeY + (g.noseY - g.eyeY) * t); if (i) c.lineTo(...q); else c.moveTo(...q); }
    for (const d of [2, 6, 10]) { c.moveTo(...place(g.cx - 27, g.noseY - 3 + d * .4)); c.quadraticCurveTo(...place(g.cx, g.noseY + 9 + d), ...place(g.cx + 27, g.noseY - 3 + d * .4)); } c.stroke();
    c.strokeStyle = "rgba(226,238,250,.95)"; c.lineWidth = 2.6; c.lineJoin = "round"; c.beginPath();   // where the hair begins: a zigzag, so that it can be found
    const n = 18, w = g.half(g.hairY) * .86;
    for (let i = 0; i <= n; i++) c.lineTo(...place(g.cx + (i / n * 2 - 1) * w, g.hairY + (i % 2 ? -8 : 8)));
    c.stroke();
  }

  return { CELL, LEFT, TOP, line, col, shape, person, cold, net, drawNet, dice, rgb, css };
})();
if (typeof module !== "undefined") module.exports = FACES;
