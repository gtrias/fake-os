/* SIXBAY — the workshop behind the case, painted once on a plain canvas: by day, and under the red lamp. The colours
   of the wall and the table come from the frames; the room and the things in it are ours. */
"use strict";

const ROOM = (() => {
  const W = 1568, H = 882;
  function paint(canvas, w, h, red) {
    canvas.width = w; canvas.height = h; const c = canvas.getContext("2d"), k = Math.max(w / W, h / H);
    c.setTransform(k, 0, 0, k, (w - W * k) / 2, h - H * k); // the table stays at the bottom
    let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const tone = (hex, m = 1) => { const [a, b, d] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) * m); if (!red) return `rgb(${a | 0},${b | 0},${d | 0})`; const l = (a * .4 + b * .4 + d * .2); return `rgb(${Math.min(255, l * 1.42 + 18) | 0},${l * (.34 + l * .0022) | 0},${l * (.30 + l * .0018) | 0})`; };
    const poly = (color, ...p) => { c.beginPath(); p.forEach((q, i) => c[i ? "lineTo" : "moveTo"](...q)); c.closePath(); c.fillStyle = color; c.fill(); };
    const fade = (x0, y0, x1, y1, a, b) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    const L = 386, R = 1140, FLOOR = 640, far = (x0, y) => 420 + (y - 420) * x0; // planks run to the eye on the side walls
    /* Boards, not bricks: long planks, each with its own tone, and a dark joint. */
    for (let i = -1; i < 16; i++) {
      const y0 = 10 + i * 42, y1 = y0 + 42, d = () => .88 + r() * .24, m = d();
      poly(fade(0, y0, 0, y1, tone("#393731", m), tone("#2c2a26", m)), [L, y0], [R, y0], [R, y1], [L, y1]);
      const n = d(); poly(fade(-60, 0, L, 0, tone("#191916", n), tone("#2a2923", n)), [-400, far(2.35, y0)], [L, y0], [L, y1], [-400, far(2.35, y1)]);
      const q = d(); poly(fade(R, 0, W + 60, 0, tone("#28261f", q), tone("#171512", q)), [R, y0], [W + 400, far(2.35, y0)], [W + 400, far(2.35, y1)], [R, y1]);
      c.strokeStyle = tone("#121210"); c.lineWidth = 2.5; c.beginPath(); c.moveTo(-400, far(2.35, y0)); c.lineTo(L, y0); c.lineTo(R, y0); c.lineTo(W + 400, far(2.35, y0)); c.stroke();
      c.lineWidth = 1.2; c.globalAlpha = .28; c.strokeStyle = tone("#6b675a"); c.beginPath(); c.moveTo(L, y0 + 2.5); c.lineTo(R, y0 + 2.5); c.stroke();
      for (let k = 0; k < 5; k++) { const x = L + r() * (R - L - 180), y = y0 + 8 + r() * 28, w2 = 60 + r() * 150; c.globalAlpha = .10; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w2 / 2, y + 6 * (r() - .5), x + w2, y); c.stroke(); } c.globalAlpha = 1;
      const x = L + 60 + r() * (R - L - 120); c.strokeStyle = tone("#141412"); c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke();
    }
    for (const x of [L, R]) { const g = c.createLinearGradient(x - 70, 0, x + 70, 0); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(.5, "rgba(0,0,0,.42)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - 70, -300, 140, FLOOR + 300); }
    /* A chalkboard. */
    poly(tone("#4a3a2c"), [440, 92], [1000, 92], [1000, 330], [440, 330]); poly(fade(440, 92, 1000, 330, tone("#22332c"), tone("#182620")), [452, 104], [988, 104], [988, 318], [452, 318]);
    c.globalAlpha = .55; LETTERS.draw(c, "LESSON 12", 486, 130, 44, { color: tone("#c9d2c4"), weight: 1.1 }); LETTERS.draw(c, "READ FIRST. TOUCH SECOND.", 486, 200, 22, { color: tone("#c9d2c4"), weight: 1.1 }); c.globalAlpha = 1;
    /* The lamp in its cage, and the pipe it hangs from. */
    c.lineCap = "round"; c.strokeStyle = tone("#4a342c"); c.lineWidth = 8; c.beginPath(); c.moveTo(1076, -40); c.lineTo(1076, 44); c.stroke(); c.strokeStyle = tone("#7a5a4a"); c.lineWidth = 2; c.beginPath(); c.moveTo(1074, -40); c.lineTo(1074, 40); c.stroke();
    poly(fade(1052, 0, 1100, 0, tone("#7b8085"), tone("#3c4044")), [1056, 42], [1096, 42], [1102, 56], [1050, 56]);
    c.fillStyle = fade(1058, 56, 1094, 100, red ? "#ffb09a" : "#a53228", red ? "#ff3a28" : "#4c100e"); c.beginPath(); c.moveTo(1058, 56); c.lineTo(1094, 56); c.lineTo(1094, 88); c.quadraticCurveTo(1092, 104, 1076, 104); c.quadraticCurveTo(1060, 104, 1058, 88); c.closePath(); c.fill();
    c.strokeStyle = tone("#9a9d9e"); c.lineWidth = 3; for (const x of [1054, 1069, 1083, 1098]) { c.beginPath(); c.moveTo(x, 56); c.lineTo(x, 92); c.quadraticCurveTo(x, 106, 1076, 110); c.stroke(); } for (const y of [70, 86]) { c.beginPath(); c.moveTo(1053, y); c.lineTo(1099, y); c.stroke(); }
    if (red) { const g = c.createRadialGradient(1076, 74, 10, 1076, 74, 620); g.addColorStop(0, "rgba(255,60,40,.55)"); g.addColorStop(.25, "rgba(200,20,16,.28)"); g.addColorStop(1, "rgba(120,0,0,0)"); c.fillStyle = g; c.fillRect(-400, -300, W + 800, H + 300); }
    /* A shelf with tins on the right wall; two aprons on pegs on the left one. */
    poly(tone("#57432f"), [1196, 268], [1700, 236], [1700, 256], [1196, 281]); poly(tone("#1c1712"), [1196, 281], [1700, 256], [1700, 268], [1196, 289]);
    for (let i = 0; i < 7; i++) { const x = 1214 + i * 58, t = 62 + r() * 38, y = 266 - i * 3.6, w2 = 40 + i, col = ["#5f7278", "#7a5d42", "#52634e", "#77725e"][i % 4]; poly(fade(x, 0, x + w2, 0, tone(col, .95), tone(col, .5)), [x, y - t], [x + w2, y - t - 3], [x + w2, y - 2], [x, y + 1]); poly(tone("#c6bfa4", .72), [x + 5, y - t * .68], [x + w2 - 6, y - t * .68 - 2], [x + w2 - 6, y - t * .32 - 2], [x + 5, y - t * .32]); poly(tone(col, 1.25), [x, y - t], [x + w2, y - t - 3], [x + w2, y - t + 3], [x, y - t + 5]); }
    for (const [x, m, k2] of [[96, 1, 1.15], [236, .86, 1]]) { c.save(); c.translate(x, 206); c.scale(k2, k2); poly(tone("#6b5138"), [-6, -14], [6, -14], [6, 2], [-6, 2]); poly(fade(-50, 0, 60, 0, tone("#3b4a52", m), tone("#1d262b", m)), [-16, 0], [18, -4], [34, 70], [62, 118], [58, 330], [4, 352], [-52, 338], [-54, 126], [-30, 76]); c.strokeStyle = tone("#121a1e"); c.lineWidth = 3; for (const f of [-26, 2, 30]) { c.beginPath(); c.moveTo(f * .5, 90); c.quadraticCurveTo(f * .9 - 4, 210, f, 334); c.stroke(); } poly(tone("#2b373d", m), [-34, 196], [34, 192], [32, 250], [-32, 256]); c.restore(); }
    /* The bench. */
    poly(fade(0, FLOOR, 0, H, tone("#ab7a60"), tone("#c99470")), [230, FLOOR], [1336, FLOOR], [2100, 1010], [-560, 1010]);
    const g = c.createRadialGradient(784, 700, 40, 784, 740, 820); g.addColorStop(0, red ? "rgba(255,150,120,.25)" : "rgba(255,205,170,.2)"); g.addColorStop(1, red ? "rgba(60,0,0,.45)" : "rgba(30,14,6,.5)"); poly(g, [230, FLOOR], [1336, FLOOR], [2100, 1010], [-560, 1010]);
    c.lineWidth = 2; for (let i = 0; i < 44; i++) { const t = r(), y = FLOOR + 8 + t * t * 250, x = r() * W, n = 60 + r() * 260; c.globalAlpha = .12; c.strokeStyle = r() < .5 ? tone("#5a3a28") : tone("#e0b090"); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + n / 2, y + 5 * (r() - .5), x + n, y + 1); c.stroke(); } c.globalAlpha = 1;
    poly(tone("#5c3f30"), [230, FLOOR], [1336, FLOOR], [1340, FLOOR + 5], [226, FLOOR + 5]);
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  return { paint };
})();
