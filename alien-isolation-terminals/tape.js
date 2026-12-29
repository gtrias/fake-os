"use strict";
/* The opening: two marks on a worn tape. Order and lengths after the dossier's S5; the marks are ours.
   0 noise, 1 outline with two ghosts, 2 still mark, 5 band across, 5.3 strips come together, 6.8 still title. */
const RustleTape = (() => {
  const W = 960, H = 540, END = 6.8;
  const random = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  function layer(paint) { const c = document.createElement("canvas"); c.width = W; c.height = H; paint(c.getContext("2d")); return c; }
  /* the mark of the depot: an orange cut in half, seen by somebody who listens */
  function depot(g, outline) {
    g.translate(W / 2, H / 2 - 14); g.lineWidth = outline ? 2 : 13; g.strokeStyle = g.fillStyle = "#f8f8f0";
    const ring = (r, a, b) => { g.beginPath(); g.arc(0, 0, r, a, b); g.stroke(); };
    if (outline) { ring(74, 2.5, 7); ring(61, 2.5, 7); ring(48, 2.5, 7); ring(35, 2.5, 7); ring(15, 0, 7); } else { ring(67, 2.5, 7); ring(41, 2.5, 7); g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); }
    if (!outline) { g.font = "30px RustleBold"; g.textAlign = "center"; g.fillText("MYRTLE DEPOT", 0, 112); }
  }
  function title(g) {
    g.font = "150px RustleBold"; g.textAlign = "center"; g.fillStyle = "#f8f8f0"; g.save(); g.transform(1, 0, -.18, 1, W / 2 - 10, H / 2 + 40); g.fillText("RUSTLE", 0, 0); g.restore();
    g.globalCompositeOperation = "destination-out"; for (const y of [204, 222, 240, 258, 276, 294]) g.fillRect(0, y, W, 5); g.globalCompositeOperation = "source-over";
  }
  function make(canvas) {
    canvas.width = W; canvas.height = H; const g = canvas.getContext("2d"), line = layer((c) => depot(c, true)), mark = layer((c) => depot(c, false)), name = layer(title);
    const noise = (f, a) => { for (let y = 0; y < H; y += 6) { const v = random(y + f * 17), x = random(y * 3 + f) * W; g.fillStyle = `rgba(20,80,45,${a * v})`; g.fillRect(0, y, W, 5); if (v > .7) { g.fillStyle = `rgba(130,190,140,${a * .5})`; g.fillRect(x, y, 20 + v * 180, 1); } } g.fillStyle = `rgba(0,0,0,.35)`; for (let x = 0; x < W; x += 4) g.fillRect(x, 0, 1, H); };
    const halo = (pic, a) => { g.globalAlpha = a; g.filter = "blur(26px)"; g.drawImage(pic, 0, 0); g.filter = "none"; g.globalCompositeOperation = "multiply"; g.globalAlpha = 1; g.fillStyle = "#1d4a34"; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over"; };
    const tear = (pic, f, k) => { for (let y = 0; y < H; y += 9) { const r = random(y + f * 31); if (r < k * .55) continue; g.drawImage(pic, 0, y, W, 9, (r - .5) * 260 * k * (random(f + y * 7) > .45 ? 1 : 0), y, W, 9); } };
    return function draw(t) {
      const f = Math.floor(t * 12); g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
      if (t < 1) return noise(f, .35 * Math.min(1, t * 2));
      if (t < 1.7) { const k = 1 - (t - 1) / .7; noise(f, .12); g.globalAlpha = .55; g.drawImage(line, -190 * k, 0); g.globalAlpha = .3; g.drawImage(line, -300 * k, 0); if (k < .6) { g.globalAlpha = 1; g.drawImage(mark, 150 * Math.max(0, k - .3), 0); } g.globalAlpha = 1; return; }
      if (t < 4.6) { halo(mark, .8); g.drawImage(mark, 0, 0); return; }
      if (t < 5) { const y = (t - 4.6) / .4 * H; noise(f, .8); tear(mark, f, .7); g.fillStyle = "#87a582"; g.fillRect(0, y - 34, W, 22); g.fillRect(0, y - 6, W, 5); g.fillStyle = "#10201a"; g.font = "18px Rustle"; for (let i = 0; i < 9; i++) g.fillText("RUSTLE MYRTLE", i * 143 - 60 * random(f + i), y - 16); return; }
      if (t < END) { const k = 1 - (t - 5) / (END - 5); noise(f, .95 * k); if (k < .5) halo(name, .6 - k); tear(name, f, k); return; }
      halo(name, .7); g.drawImage(name, 0, 0);
    };
  }
  return { make, END };
})();
if (typeof module !== "undefined") module.exports = RustleTape;
