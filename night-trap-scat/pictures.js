"use strict";
/* The eight rooms and everybody in them, drawn on a picture of 570 x 417, the size of the tube in the reference.
   paint(g, room, t, …) draws any second of the evening again. Walls and furniture are kept; people are drawn each time. */
(function (root) {
  const P = root.PARTY, W = 570, H = 417, TAU = Math.PI * 2, rad = Math.PI / 180;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k);
  const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

  /* ---- small tools ---- */
  const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  const oval = (g, c, x, y, rx, ry = rx, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
  const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const round = (g, c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const down = (g, y0, y1, ...c) => { const l = g.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => l.addColorStop(i / (c.length - 1), v)); return l; };
  const across = (g, x0, x1, ...c) => { const l = g.createLinearGradient(x0, 0, x1, 0); c.forEach((v, i) => l.addColorStop(i / (c.length - 1), v)); return l; };
  const glow = (g, x, y, r, c, a = 1) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, c); l.addColorStop(1, c + "00"); g.save(); g.globalAlpha = a; g.globalCompositeOperation = "screen"; g.fillStyle = l; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); };
  const shade = (g, c, a, f) => { g.save(); g.globalAlpha = a; g.fillStyle = c; f(); g.restore(); };
  const frame = (g, x, y, w, h, c, f) => { box(g, x + 3, y + 4, w, h, "#0004"); box(g, x, y, w, h, c); box(g, x + 5, y + 5, w - 10, h - 10, "#e9dfc9"); g.save(); g.beginPath(); g.rect(x + 8, y + 8, w - 16, h - 16); g.clip(); f(); g.restore(); };
  /* floor boards that run to one point */
  const boards = (g, y, c0, c1, n = 12, cx = 285, gap = "#0003") => { box(g, 0, y, W, H - y, down(g, y, H, c0, c1)); for (let i = -n; i <= n; i++) line(g, gap, 1.4, cx + i * 34, y, cx + i * 78, H); };

  /* ---- the rooms: what never moves ---- */
  const BACK = [
    function boot(g) {
      box(g, 0, 0, W, 300, down(g, 0, 300, "#5a3a24", "#7d5534")); for (let x = 0; x < W; x += 38) { box(g, x, 0, 1.5, 300, "#2a180c88"); box(g, x + 2, 0, 1, 300, "#c08b5a33"); }
      boards(g, 298, "#6b4a30", "#38241a", 10); box(g, 0, 288, W, 11, "#3a2415"); box(g, 0, 288, W, 2, "#a37a50");
      box(g, 0, 40, 92, 330, "#3b2416"); box(g, 10, 52, 70, 318, down(g, 52, 370, "#1c2a3c", "#10151e")); box(g, 42, 52, 4, 318, "#3b2416"); box(g, 10, 190, 70, 5, "#3b2416"); poly(g, "#c9b48c", 0, 40, 34, 40, 20, 210, 26, 360, 0, 366); poly(g, "#ad966c", 12, 40, 20, 40, 10, 210, 14, 362, 6, 364);
      frame(g, 128, 70, 62, 78, "#8a6a35", () => { box(g, 0, 0, W, 200, "#8fb0b8"); poly(g, "#4d6a48", 130, 140, 160, 96, 192, 140); poly(g, "#6d8a5a", 130, 142, 146, 112, 176, 142); });
      box(g, 226, 92, 316, 14, "#3a2314"); box(g, 226, 92, 316, 3, "#9a6b3e"); for (let i = 0; i < 9; i++) { line(g, "#c9a45c", 4, 244 + i * 35, 104, 244 + i * 35, 114, 251 + i * 35, 116); }
      box(g, 330, 286, 214, 14, "#8d6238"); box(g, 330, 286, 214, 3, "#d29a5f"); box(g, 344, 300, 12, 62, "#5a3a20"); box(g, 518, 300, 12, 62, "#5a3a20"); shade(g, "#000", .35, () => g.fillRect(356, 300, 162, 40));
      ["#2f5a3a", "#8c2f2a", "#d8b13a", "#30466e"].forEach((c, i) => { const x = 366 + i * 38; for (const d of [0, 15]) { round(g, c, x + d, 322, 12, 34, 4); round(g, c, x + d - 5, 346, 18, 11, 5); box(g, x + d + 2, 324, 3, 24, "#fff3"); box(g, x + d - 5, 355, 18, 3, "#0007"); } });
      round(g, "#4f6f6a", 214, 262, 34, 90, 5); box(g, 214, 262, 34, 5, "#87aaa2"); line(g, "#222", 5, 224, 264, 220, 206); line(g, "#a0303a", 6, 234, 264, 238, 200); line(g, "#c9a45c", 4, 238, 200, 246, 196, 248, 204);
    },
    function kitchen(g) {
      box(g, 0, 0, W, 290, down(g, 0, 290, "#c99a5c", "#e0b878")); box(g, 0, 150, W, 120, "#ead9b4"); g.fillStyle = "#b9935b66"; for (let x = 0; x < W; x += 24) g.fillRect(x, 150, 1.4, 120); for (let y = 150; y < 271; y += 24) g.fillRect(0, y, W, 1.4);
      const y0 = 286; box(g, 0, y0, W, H, "#8a4a34"); for (let r = 0; r < 7; r++) { const a = y0 + 131 * (r / 7) ** 1.5, b = y0 + 131 * ((r + 1) / 7) ** 1.5; for (let c = -14; c < 14; c++) if ((c + r) & 1) { const s = (y) => 26 + (y - y0) * .34; poly(g, "#e8d5b0", 285 + c * s(a), a, 285 + (c + 1) * s(a), a, 285 + (c + 1) * s(b), b, 285 + c * s(b), b); } }
      for (const x of [0, 96, 370, 466]) { box(g, x, 22, 94, 96, "#5d7f7a"); box(g, x + 6, 28, 82, 84, "#76998f"); box(g, x + 12, 34, 70, 72, "#6a8d85"); box(g, x + 6, 28, 82, 2, "#a5c4b6"); oval(g, "#e6c870", x + 82, 98, 3.4); }
      frame(g, 226, 34, 112, 100, "#8b5b30", () => { box(g, 226, 34, 112, 100, down(g, 34, 134, "#182444", "#3a3c5c")); oval(g, "#f3ecca", 308, 62, 9); poly(g, "#101a1e", 226, 134, 240, 100, 262, 112, 290, 94, 338, 120, 338, 134); }); box(g, 280, 40, 4, 90, "#8b5b30"); poly(g, "#d8573f", 220, 28, 344, 28, 338, 58, 316, 50, 292, 60, 268, 50, 246, 60, 226, 52); for (let i = 0; i < 9; i++) oval(g, "#f6e6c4", 232 + i * 13, 40 + (i % 2) * 7, 2.4);
      box(g, 0, 196, 116, 12, "#6b4327"); box(g, 0, 196, 116, 3, "#c08850"); box(g, 0, 208, 112, 96, "#567670"); box(g, 6, 214, 46, 84, "#6a8d85"); box(g, 58, 214, 48, 84, "#6a8d85");
      [["#c14a35", 14, 26], ["#e6b83c", 40, 32], ["#3f6d8a", 68, 22]].forEach(([c, x, h]) => { round(g, c, x, 196 - h, 20, h, 4); box(g, x + 3, 196 - h + 3, 3, h - 6, "#fff5"); });
      round(g, "#e9e4d6", 452, 150, 118, 170, 8); box(g, 452, 216, 118, 3, "#8c8674"); round(g, "#bdb6a4", 462, 162, 7, 44, 3); round(g, "#bdb6a4", 462, 228, 7, 60, 3); shade(g, "#5a3a20", .25, () => g.fillRect(540, 150, 30, 170)); oval(g, "#d84f3c", 510, 184, 7); box(g, 520, 172, 24, 30, "#f5e7a6"); box(g, 494, 238, 30, 22, "#cfe0e8");
      round(g, "#35322e", 372, 196, 78, 118, 5); box(g, 372, 196, 78, 9, "#5d5952"); round(g, "#17130f", 382, 224, 58, 56, 5); round(g, "#d8772e", 388, 232, 46, 38, 4); shade(g, "#000", .45, () => g.fillRect(388, 232, 46, 20)); for (let i = 0; i < 4; i++) oval(g, "#c9c2b2", 386 + i * 17, 215, 4); round(g, "#2f5f7a", 392, 170, 40, 26, 6); line(g, "#2f5f7a", 5, 430, 178, 446, 174);
    },
    function stairs(g) {
      box(g, 0, 0, W, 306, down(g, 0, 306, "#4d5f8f", "#7f8fb8")); for (let x = 8; x < W; x += 26) box(g, x, 0, 8, 306, "#ffffff0c"); box(g, 0, 292, W, 14, "#e6dfd0"); box(g, 0, 292, W, 2, "#fff"); boards(g, 306, "#8a5a38", "#4b2c1c", 11);
      box(g, 8, 48, 112, 262, "#e6dfd0"); box(g, 18, 92, 92, 218, down(g, 92, 310, "#7d2f2a", "#5a1f1d")); for (const [x, y, w, h] of [[28, 104, 32, 70], [68, 104, 32, 70], [28, 190, 32, 104], [68, 190, 32, 104]]) { box(g, x, y, w, h, "#3d1211"); box(g, x + 3, y + 3, w - 3, h - 3, "#8c3a33"); } g.fillStyle = down(g, 52, 90, "#1a2748", "#43527c"); g.beginPath(); g.moveTo(18, 88); g.arc(64, 88, 46, Math.PI, TAU, false); g.fill(); g.save(); g.beginPath(); g.rect(18, 52, 92, 36); g.clip(); for (let a = 200; a < 350; a += 28) line(g, "#e6dfd0", 3, 64, 88, 64 + 60 * Math.cos(a * rad), 88 + 60 * Math.sin(a * rad)); g.restore(); oval(g, "#e6c870", 104, 204, 4);
      /* the flight goes up to the right, out of the picture */
      g.save(); g.beginPath(); g.rect(0, 0, W, 336); g.clip(); for (let i = 0; i < 11; i++) { const x = 214 + i * 36, y = 330 - i * 27; poly(g, "#efe8da", x, y, W, y, W, y + 200, x, 330 + 6); box(g, x, y, W, 27, "#d8cfbd"); box(g, x - 6, y - 4, W, 7, "#7a4528"); box(g, x - 6, y - 4, W, 2, "#c98a58"); } g.restore();
      poly(g, "#c7bda9", 214, 336, 570, 336, 570, 66); poly(g, "#efe8da", 214, 336, 236, 336, 570, 82, 570, 66); g.save(); g.beginPath(); g.moveTo(250, 334); g.lineTo(570, 334); g.lineTo(570, 96); g.fill(); g.clip(); box(g, 0, 0, W, H, "#b0a48e"); for (let x = 300; x < W; x += 74) { poly(g, "#8d816c", x, 324, x + 58, 324, x + 58, 336 - (x + 58 - 250) * .74 + 26, x, 336 - (x - 250) * .74 + 26); poly(g, "#c4b9a3", x + 4, 320, x + 54, 320, x + 54, 336 - (x + 54 - 250) * .74 + 32, x + 4, 336 - (x + 4 - 250) * .74 + 32); } g.restore();
      frame(g, 150, 84, 58, 72, "#a88240", () => { box(g, 150, 84, 58, 72, "#caa27a"); oval(g, "#3a2a22", 179, 112, 11, 13); oval(g, "#e8c09a", 179, 115, 8, 10); poly(g, "#304a3c", 156, 156, 166, 130, 192, 130, 202, 156); });
      poly(g, "#8a2f34", 40, 356, 210, 356, 244, 400, 10, 400); poly(g, "#d9a94f", 52, 360, 200, 360, 222, 390, 32, 390); poly(g, "#8a2f34", 60, 363, 192, 363, 210, 386, 44, 386);
    },
    function lounge(g) {
      box(g, 0, 0, W, 296, down(g, 0, 296, "#b06a58", "#cf8f74")); for (let x = 0; x < W; x += 46) box(g, x, 0, 20, 296, "#ffe0c012"); boards(g, 296, "#7c4c34", "#3c211a", 12); box(g, 0, 286, W, 11, "#e8d6bd"); poly(g, "#d9c2a0", 70, 338, 500, 338, 560, 417, 10, 417); poly(g, "#9b3f3a", 92, 346, 478, 346, 524, 408, 46, 408); poly(g, "#c98a52", 110, 352, 460, 352, 496, 400, 74, 400); poly(g, "#9b3f3a", 122, 356, 448, 356, 478, 395, 92, 395);
      box(g, 168, 44, 210, 178, "#e8d6bd"); box(g, 176, 52, 194, 162, down(g, 52, 214, "#141f42", "#3b3f68")); oval(g, "#f3ecca", 330, 84, 11); poly(g, "#0e1724", 176, 214, 176, 176, 204, 160, 236, 180, 268, 168, 300, 186, 340, 166, 370, 184, 370, 214); box(g, 270, 52, 5, 162, "#e8d6bd"); box(g, 176, 130, 194, 4, "#e8d6bd");
      for (const [a, b, s] of [[140, 206, 1], [342, 410, -1]]) { box(g, a, 34, b - a, 236, across(g, a, b, "#8f9a6a", "#b9c08a", "#7f8a5c", "#b4bb84", "#8a9464")); for (let x = a + 6; x < b; x += 11) box(g, x, 34, 2, 236, "#4d563a55"); shade(g, "#ffd", .15, () => g.fillRect(s > 0 ? b - 10 : a, 34, 10, 236)); } box(g, 128, 26, 296, 10, "#6b4327"); oval(g, "#c9a45c", 128, 31, 7); oval(g, "#c9a45c", 424, 31, 7);
      frame(g, 34, 70, 78, 62, "#7a4a2a", () => { box(g, 34, 70, 78, 62, "#d8c07a"); oval(g, "#c1533a", 74, 100, 15); oval(g, "#3f6d5a", 60, 110, 11); });
      /* sofa */
      round(g, "#ded3bd", 8, 208, 196, 92, 20); round(g, "#f0e7d4", 14, 212, 184, 60, 16); line(g, "#c5b89c", 2, 106, 218, 106, 270); round(g, "#f3ebd9", 26, 262, 160, 34, 10); round(g, "#e8dec8", 0, 236, 34, 72, 14); round(g, "#e8dec8", 178, 236, 34, 72, 14); poly(g, "#c1533a", 44, 226, 78, 220, 84, 256, 50, 262); poly(g, "#4d7a78", 132, 222, 166, 228, 160, 262, 126, 256); box(g, 14, 304, 10, 10, "#3c211a"); box(g, 188, 304, 10, 10, "#3c211a");
      box(g, 500, 224, 70, 9, "#8a5a34"); box(g, 500, 224, 70, 2, "#d29a5f"); box(g, 506, 233, 8, 92, "#5a3820"); box(g, 556, 233, 8, 92, "#5a3820"); round(g, "#3a2a26", 512, 188, 50, 36, 4); oval(g, "#c9a45c", 527, 206, 9); box(g, 542, 196, 14, 3, "#c9a45c"); box(g, 542, 204, 14, 3, "#c9a45c");
      ["7", "0"].forEach((c, i) => { oval(g, "#f0c34a", 236 + i * 50, 24 + 8, 0); });
    },
    function laundry(g) {
      box(g, 0, 0, W, 290, down(g, 0, 290, "#c98f90", "#e2b3ac")); g.fillStyle = "#a8686a55"; for (let x = 0; x < W; x += 32) g.fillRect(x, 96, 1.5, 194); for (let y = 96; y < 290; y += 32) g.fillRect(0, y, W, 1.5); box(g, 0, 90, W, 7, "#8c4d55"); box(g, 0, 286, W, 131, down(g, 286, 417, "#8fa0a0", "#53605f")); for (let i = -9; i < 10; i++) line(g, "#3c4a4a55", 1.4, 285 + i * 40, 286, 285 + i * 84, 417); for (const y of [304, 332, 372]) box(g, 0, y, W, 1.4, "#3c4a4a55");
      box(g, 300, 118, 240, 9, "#7a4a2e"); box(g, 300, 118, 240, 2, "#d29a5f"); [["#e4d04c", 312, 34, 24], ["#5a86b0", 344, 42, 20], ["#d8583f", 372, 30, 28], ["#e9e2d2", 410, 38, 22], ["#4f9072", 440, 26, 30], ["#b06ab0", 480, 40, 18], ["#e9e2d2", 506, 28, 26]].forEach(([c, x, h, w]) => { round(g, c, x, 118 - h, w, h, 4); box(g, x + 4, 118 - h * .62, w - 8, h * .34, "#fff8"); box(g, x + w / 2 - 4, 118 - h - 5, 8, 6, "#3338"); });
      line(g, "#e8e0d0", 1.6, 0, 74, 285, 88, 570, 66);
      [["#d8583f", 18], ["#4d7a78", 52], ["#e6b83c", 86], ["#e9e2d2", 128]].forEach(([c, x], i) => { const y = 75 + i * 1.6; if (i < 3) { round(g, c, x, y, 12, 44, 4); round(g, c, x, y + 34, 25, 12, 6); box(g, x, y + 6, 12, 5, "#fff7"); } else { poly(g, c, x, y, x + 64, y + 2, x + 60, y + 86, x + 4, y + 84); box(g, x + 5, y + 66, 54, 5, "#c1533a"); } });
      round(g, "#c59a5c", 26, 300, 118, 62, 10); g.strokeStyle = "#7d5a2e88"; g.lineWidth = 2; for (let y = 312; y < 360; y += 11) { g.beginPath(); g.moveTo(28, y); g.lineTo(142, y); g.stroke(); } for (let x = 40; x < 140; x += 14) { g.beginPath(); g.moveTo(x, 304); g.lineTo(x, 360); g.stroke(); } oval(g, "#e9e2d2", 60, 298, 30, 14); oval(g, "#7fa3c0", 100, 296, 32, 15); oval(g, "#d8809a", 80, 290, 20, 10);
      box(g, 520, 150, 50, 12, "#e9e2d2"); round(g, "#dcd4c2", 508, 162, 62, 50, 8); box(g, 534, 212, 20, 108, "#cfc6b2"); line(g, "#9aa2a4", 6, 540, 152, 540, 124, 522, 124, 522, 134);
    },
    function study(g) {
      box(g, 0, 0, W, 296, down(g, 0, 296, "#2f4a3c", "#44624c")); for (let y = 12; y < 290; y += 34) for (let x = (y % 68 < 34 ? 10 : 30); x < W; x += 40) { oval(g, "#6f8a5a55", x, y, 5, 8); box(g, x - .7, y + 7, 1.4, 9, "#6f8a5a55"); } box(g, 0, 212, W, 84, "#5a3823"); box(g, 0, 212, W, 5, "#a8764a"); for (let x = 10; x < W; x += 80) { box(g, x, 226, 64, 58, "#432816"); box(g, x + 3, 229, 61, 55, "#643f28"); } boards(g, 296, "#6a4128", "#33201a", 12);
      box(g, 4, 30, 176, 272, "#4a2c1a"); for (let r = 0; r < 4; r++) { const y = 40 + r * 64; box(g, 12, y, 160, 56, "#22120a"); let x = 14; for (let i = 0; x < 160; i++) { const w = 7 + rnd(i + r * 31) * 9, h = 36 + rnd(i * 3 + r) * 17, c = ["#8c3a30", "#c79a4a", "#3e5f74", "#5b7a4e", "#d9caa6", "#6a3f5c", "#a8572f"][Math.floor(rnd(i * 7 + r * 13) * 7)]; if (rnd(i * 5 + r * 3) > .12) { box(g, x, y + 56 - h, w, h, c); box(g, x + 1, y + 56 - h + 6, w - 2, 2, "#fff5"); } x += w + 1; } box(g, 8, y + 56, 168, 8, "#7a4d2e"); }
      frame(g, 208, 40, 92, 116, "#a88240", () => { box(g, 208, 40, 92, 116, "#5f7f8a"); poly(g, "#e6dfd0", 236, 120, 252, 60, 266, 120); poly(g, "#b8553a", 226, 122, 280, 122, 272, 134, 234, 134); box(g, 208, 134, 92, 30, "#2f5564"); });
      /* a tall lamp and an armchair */
      line(g, "#c9a45c", 4, 536, 330, 536, 150); oval(g, "#8a6a2f", 536, 332, 24, 6); poly(g, down(g, 100, 152, "#f6d58a", "#e8a94f"), 512, 100, 560, 100, 570, 152, 502, 152);
    },
    function landing(g) {
      const v = [285, 176]; box(g, 0, 0, W, H, "#4c4378"); poly(g, "#2c2752", 0, 0, W, 0, 358, 96, 212, 96); poly(g, across(g, 0, 212, "#7d6fb0", "#4a427c"), 0, 0, 212, 96, 212, 262, 0, 417); poly(g, across(g, 358, 570, "#443c76", "#7465a8"), W, 0, 358, 96, 358, 262, W, 417); box(g, 212, 96, 146, 166, "#5d539a"); poly(g, down(g, 262, 417, "#4a3550", "#2c1c30"), 212, 262, 358, 262, W, 417, 0, 417); poly(g, down(g, 262, 417, "#7a3350", "#a04462"), 254, 262, 316, 262, 410, 417, 160, 417); poly(g, "#d9a94f", 260, 262, 264, 262, 186, 417, 176, 417); poly(g, "#d9a94f", 306, 262, 310, 262, 394, 417, 384, 417);
      box(g, 250, 116, 70, 84, "#cfc6e6"); box(g, 255, 121, 60, 74, down(g, 121, 195, "#141b44", "#4a4f86")); oval(g, "#f3ecca", 298, 140, 8); box(g, 283, 121, 3, 74, "#cfc6e6"); poly(g, "#9a8fd0", 212, 256, 358, 256, 358, 262, 212, 262);
      for (const s of [1, -1]) { const X = (x) => s > 0 ? x : W - x, f = (x, k) => mix([0, 417][k], [96, 262][k], x / 212); const at = (x, k) => mix(f(x, 0), f(x, 1), k); for (const [a, b] of [[24, 92], [130, 172]]) { poly(g, "#cfc6e6", X(a - 7), at(a - 7, .2), X(b + 5), at(b + 5, .2), X(b + 5), at(b + 5, 1), X(a - 7), at(a - 7, 1)); poly(g, s > 0 ? "#6a3f3a" : "#5a3430", X(a), at(a, .23), X(b), at(b, .23), X(b), at(b, 1), X(a), at(a, 1)); for (const [k0, k1] of [[.29, .55], [.62, .92]]) poly(g, "#3a1f22", X(mix(a, b, .2)), at(mix(a, b, .2), k0), X(mix(a, b, .8)), at(mix(a, b, .8), k0), X(mix(a, b, .8)), at(mix(a, b, .8), k1), X(mix(a, b, .2)), at(mix(a, b, .2), k1)); oval(g, "#e6c870", X(mix(a, b, .9)), at(b, .6), 3); } }
      frame(g, 330, 128, 20, 28, "#a88240", () => box(g, 330, 128, 20, 28, "#8a7fb8"));
    },
    function garden(g) {
      box(g, 0, 0, W, 300, down(g, 0, 300, "#0b1230", "#1d2c55", "#3a4a72")); for (let i = 0; i < 60; i++) oval(g, "#fff" + (rnd(i) > .6 ? "c" : "6"), rnd(i * 3) * W, rnd(i * 5) * 170, .6 + rnd(i * 9) * .8); oval(g, "#f3ecca", 468, 56, 19); oval(g, "#1a2850", 460, 51, 16);
      for (let i = 0; i < 34; i++) oval(g, i % 2 ? "#12261f" : "#173027", i * 18, 248 + rnd(i) * 22, 26, 34); box(g, 0, 262, W, 40, "#122a20"); box(g, 0, 292, W, 125, down(g, 292, 417, "#24472c", "#122417")); for (let i = 0; i < 150; i++) line(g, i % 3 ? "#3a683c99" : "#0e1f1499", 1.3, rnd(i) * W, 300 + rnd(i * 2.3) * 114, rnd(i) * W + 3, 293 + rnd(i * 2.3) * 114);
      box(g, 0, 60, 118, 246, "#3c3340"); for (let y = 66; y < 300; y += 11) box(g, 0, y, 118, 1.4, "#231c28"); poly(g, "#241c26", 0, 26, 0, 66, 140, 66, 112, 26); box(g, 22, 116, 62, 82, "#cfc0a0"); box(g, 27, 121, 52, 72, "#f0c46a"); box(g, 51, 121, 4, 72, "#cfc0a0"); box(g, 27, 155, 52, 4, "#cfc0a0"); box(g, 100, 232, 16, 20, "#d8d2c4"); oval(g, "#222", 105, 242, 1.6); oval(g, "#222", 111, 242, 1.6);
      poly(g, "#2a1d18", 508, 306, 516, 150, 536, 150, 548, 306); line(g, "#2a1d18", 11, 526, 180, 482, 112); line(g, "#2a1d18", 9, 526, 160, 560, 96); for (let i = 0; i < 26; i++) oval(g, i % 2 ? "#1d3d2a" : "#2a5236", 450 + rnd(i * 2) * 130, 60 + rnd(i * 3 + 1) * 86, 22 + rnd(i) * 14, 16 + rnd(i * 4) * 10);
    },
  ];

  /* A string of paper lamps in every room: their colour is the one the filter has to follow. */
  const STRING = [[[232, 24], [540, 30]], [[104, 8], [462, 8]], [[128, 40], [430, 18]], [[424, 40], [570, 8]], [[0, 26], [300, 30]], [[190, 14], [500, 30]], [[214, 106], [356, 106]], [[112, 84], [506, 116]]];
  function lamps(g, room, colour, lit) {
    const [[x0, y0], [x1, y1]] = STRING[room], n = room === 6 ? 4 : room === 7 ? 8 : 6, r = room === 6 ? 6 : 12, sag = room === 6 ? 8 : 26, at = (k) => [mix(x0, x1, k), mix(y0, y1, k) + sag * 4 * k * (1 - k)];
    g.strokeStyle = "#1b1410"; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i <= 20; i++) g.lineTo(...at(i / 20)); g.stroke();
    for (let i = 0; i < n; i++) { const [x, y] = at((i + .5) / n); if (lit) glow(g, x, y + r, r * 5, colour, .5); oval(g, lit ? colour : "#4a4652", x, y + r, r, r * .92); g.strokeStyle = "#0004"; g.lineWidth = 1; for (const k of [.35, .75]) { g.beginPath(); g.ellipse(x, y + r, r * k, r * .92, 0, 0, TAU); g.stroke(); } if (lit) oval(g, "#ffffff88", x - r * .2, y + r * .9, r * .42, r * .5); box(g, x - 3, y - 1, 6, 2.5, "#1b1410"); }
  }

  /* ---- things ---- */
  function cake(g, x, y, s = 1, candles = 0) {
    g.save(); g.translate(x, y); g.scale(s, s); oval(g, "#0003", 0, 1, 36, 5); oval(g, "#e9e2d2", 0, -2, 35, 5); round(g, across(g, -28, 28, "#c9627c", "#f3a3b4", "#b34e6a"), -28, -24, 56, 22, 4); round(g, across(g, -18, 18, "#d9c9a8", "#fff6e0", "#c5b088"), -18, -44, 36, 21, 4); g.fillStyle = "#fff6e0"; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(-24 + i * 8, -23, 4.4, 0, Math.PI); g.fill(); } g.fillStyle = "#e58aa0"; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-14 + i * 7, -43, 3.8, 0, Math.PI); g.fill(); } if (!candles) for (const i of [-10, 0, 10]) oval(g, "#b3202c", i, -47, 3.6);
    for (let i = 0; i < candles; i++) { const cx = -20 + i * 40 / Math.max(1, candles - 1), cy = Math.abs(cx) < 17 ? -44 : -24; box(g, cx - 1.2, cy - 11, 2.4, 11, i % 2 ? "#5a86b0" : "#f0c34a"); oval(g, "#ffe08a", cx, cy - 14, 1.8, 3.4); } g.restore();
  }
  function hatBox(g, x, y, c0 = "#e6b83c", c1 = "#fff1c4", ribbon = "#b3202c", s = 1, open = 0) {
    g.save(); g.translate(x, y); g.scale(s, s); oval(g, "#0004", 0, 0, 33, 5); g.save(); g.beginPath(); g.roundRect(-30, -36, 60, 36, [0, 0, 9, 9]); g.clip(); box(g, -30, -36, 60, 36, c0); for (let i = -30; i < 30; i += 15) box(g, i, -36, 7, 36, c1); box(g, -30, -36, 60, 40, across(g, -30, 30, "#0005", "#0000", "#0000", "#0006")); g.restore(); if (open) { oval(g, "#5a4210", 0, -36, 29, 5); cake(g, 0, -20, .6); g.translate(0, -26 * open); } round(g, c0, -33, -46, 66, 12, 4); box(g, -33, -38, 66, 4, "#0003"); if (ribbon) { box(g, -4, open ? -46 : -46, 8, open ? 12 : 46, ribbon); oval(g, ribbon, -8, -49, 8, 4.6, -.4); oval(g, ribbon, 8, -49, 8, 4.6, .4); } g.restore();
  }
  function heap(g, x, y, k) { /* coats on the floor */ [["#5b6f8a", -40, 26, 40, 24], ["#8a3f35", 34, 24, 44, 25], ["#6a7a4a", -8, 30, 52, 30], ["#c08a3f", 20, 44, 34, 18], ["#4a3a5a", -28, 48, 32, 18]].forEach(([c, dx, dy, rx, ry]) => { oval(g, "#0004", x + dx * k + 3, y - dy * k + 4, rx * k, ry * k); oval(g, c, x + dx * k, y - dy * k, rx * k, ry * k, dx * .004); line(g, "#0003", 2, x + (dx - 14) * k, y - (dy + 4) * k, x + (dx + 10) * k, y - (dy - 8) * k); }); }
  const coat = (g, x, y, c, l) => { poly(g, c, x - 9, y, x + 9, y, x + 17, y + l, x + 5, y + l + 4, x - 4, y + l, x - 17, y + l + 3); poly(g, "#0003", x + 2, y + 4, x + 9, y, x + 17, y + l, x + 5, y + l + 4); line(g, "#fff3", 1.4, x - 7, y + 8, x - 12, y + l - 6); };

  /* ---- people ---- */
  /* s: height, w: width of the body; the rest is colour and what makes each of them easy to know at a size of a stamp. */
  const LOOKS = {
    otis: { s: 1.06, w: 25, skin: "#e2a988", top: "#6a2f6e", under: "#f2ead8", legs: "#2f2b3c", hair: "tufts", hc: "#efeae0", extra: ["moustache", "bow", "crown"] },
    bea: { s: .88, w: 33, skin: "#8f5a3c", top: "#3f8a5c", under: "#f2ead8", skirt: "#3f8a5c", legs: "#5a3a2c", hair: "bun", hc: "#b9b4b4", extra: ["glasses", "apron"] },
    hugo: { s: 1.02, w: 38, skin: "#d29468", top: "#d97a2e", under: "#f0c98a", legs: "#3f4a66", hair: "short", hc: "#2a1c18", extra: ["beard", "dots"] },
    mags: { s: 1.03, w: 25, skin: "#edbd9e", top: "#1f9a9a", under: "#1f9a9a", legs: "#1f9a9a", hair: "curls", hc: "#c9482a", extra: ["earrings"] },
    len: { s: .9, w: 27, skin: "#e8b592", top: "#c99a2e", under: "#dfe6ea", legs: "#6a5a48", hair: "bald", hc: "#8c8074", extra: ["glasses"] },
    prue: { s: .96, w: 24, skin: "#c98a68", top: "#f0ece2", under: "#f0ece2", legs: "#35588a", hair: "bob", hc: "#211d26", extra: ["braces"] },
    ida: { s: .78, w: 25, skin: "#e9bfa4", top: "#b79ad8", under: "#fff", skirt: "#b79ad8", legs: "#8a7a92", hair: "bun", hc: "#f6f3ee", extra: ["pearls"] },
    ivo: { s: .8, w: 26, skin: "#e9bfa4", top: "#b79ad8", under: "#fff", legs: "#8a72b0", hair: "short", hc: "#f6f3ee", extra: ["bow"] },
  };
  /* Angles in degrees, 0 is down, positive is the way the figure looks. a: near arm, b: far arm (shoulder, elbow); l, m: legs (hip, knee). */
  const pose = (name, t, ph) => {
    const s = Math.sin, base = { lean: 0, drop: 0, a: [8, 14], b: [-6, 12], l: [4, 0], m: [-4, 0], tilt: 0, mouth: "smile", up: 0 }, sw = s(t * 1.7 + ph), w = s(t * 8), q = s(t * 5.2 + ph);
    const P = {
      stand: { a: [8 + 3 * sw, 16], b: [-6 + 2 * sw, 14], tilt: 2 * sw }, walk: { a: [30 * w, 22], b: [-30 * w, 22], l: [24 * w, w > 0 ? 0 : -24], m: [-24 * w, w > 0 ? -24 : 0], up: 3 * Math.abs(w) },
      reach: { a: [150, 10], b: [140, 14], lean: 6, tilt: -10 }, buried: {}, carry: { a: [38, 62], b: [30, 66] }, lift: { a: [104, 34], b: [98, 36], lean: -6, tilt: -8, mouth: "o" },
      bend: { a: [46, 12], b: [36, 16], lean: 34, drop: 6, l: [14, -14], m: [-10, -8] }, bowed: { a: [50, 80], b: [-40, 20], lean: 48, tilt: 10 }, shock: { a: [104, 58], b: [-92, -56], lean: -10, tilt: -8, mouth: "o", drop: 3 },
      shout: { a: [118, 56], b: [-10, 20], lean: 6, mouth: "o" }, think: { a: [36, 122], b: [22, 84], tilt: 8, mouth: "flat" }, sneak: { a: [58, 60], b: [44, 70], lean: 14, drop: 10, l: [30, -44], m: [-16, -30], mouth: "flat" },
      slide: { a: [-70, -20], b: [100, 16], lean: -12, l: [62, -14], m: [50, -10], mouth: "o", drop: 30 }, cheer: { a: [-152 + 8 * q, -14], b: [150 + 8 * q, 14], up: 3 * Math.abs(q), mouth: "o" }, teeter: { a: [38, 62], b: [30, 66], lean: 15 * s(t * 3.1), l: [26 * Math.max(0, s(t * 3.1)), 0], m: [-20, -20], mouth: "o" },
      sit: { a: [30, 40], b: [20, 40], l: [84, -84], m: [78, -80], drop: 52, mouth: "o", tilt: -10 }, jump: { a: [-146, -18], b: [142, 18], l: [24, -44], m: [-20, -40], up: 62 * Math.abs(s(clamp(((t - 92) % 1.5) / 1.5) * Math.PI)), mouth: "o" }, dance: { a: [60 + 50 * q, 60], b: [-50 + 50 * q, -50], lean: 8 * q, l: [12 + 10 * q, -14], m: [-12 + 10 * q, -10], up: 5 * Math.abs(q), tilt: 8 * q },
      play: { a: [34, 78], b: [24, 84], lean: 4 * s(t * 3.6), tilt: 6 * s(t * 3.6) }, clap: { a: [56 + 8 * q, 56], b: [52 - 8 * q, 60] }, waltz: { a: [86, 18], b: [72, 30], lean: 10 * s(t * 2.4), l: [14 * s(t * 2.4), -8], m: [-14 * s(t * 2.4), -8], up: 4 * Math.abs(s(t * 2.4)) },
      catch: { a: [92, 26], b: [84, 30], lean: 22, l: [44, -30], m: [-40, -8], drop: 14, mouth: "o" }, innocent: { a: [-28, -30], b: [-34, -26], tilt: -24, mouth: "whistle" }, heave: { a: [40, 40], b: [32, 46], lean: -16, l: [16, -20], m: [-16, -16], drop: 8, mouth: "o" },
      torch: { a: [78, 8], b: [-10, 24], lean: 6, l: [10, -14], m: [-10, -14], drop: 3, mouth: "flat" }, start: { a: [-120, -30], b: [96, 24], up: t < 173 ? 20 : 0, mouth: "o", lean: 8 }, shelter: { a: [96, 30], b: [20, 40], lean: 14 }, blow: { a: [30, 40], b: [20, 40], lean: 14, mouth: "whistle" },
    };
    return { ...base, ...P[name] };
  };
  const blend = (p, q, k) => { const o = { ...q }; for (const n in q) if (Array.isArray(q[n])) o[n] = q[n].map((v, i) => mix(p[n][i], v, k)); else if (typeof q[n] === "number") o[n] = mix(p[n], q[n], k); return o; };
  const limb = (g, x, y, a, b, l1, l2, w, c) => { const x1 = x + Math.sin(a * rad) * l1, y1 = y + Math.cos(a * rad) * l1, x2 = x1 + Math.sin((a + b) * rad) * l2, y2 = y1 + Math.cos((a + b) * rad) * l2; line(g, "#1a1016", w + 2.4, x, y, x1, y1, x2, y2); line(g, c, w, x, y, x1, y1, x2, y2); return [x2, y2, a + b]; };

  function held(g, what, x, y, t, dir) {
    if (what === "cake") cake(g, x + 12, y + 2, .92); else if (what === "box") hatBox(g, x + 12, y + 12); else if (what === "coat") { coat(g, x + 4, y - 4, "#8a3f35", 58); }
    else if (what === "cover") { g.fillStyle = "#cfe4ea99"; g.beginPath(); g.arc(x + 4, y + 14, 27, Math.PI, 0); g.fill(); line(g, "#ffffffcc", 2, x - 23, y + 14, x + 31, y + 14); oval(g, "#e6c870", x + 4, y - 14, 4); }
    else if (what === "plates") for (let i = 0; i < 20; i++) { const k = i / 19, lean = t > 132 && t < 136 ? Math.sin(t * 3.1 - .5) * 26 * k * k : Math.sin(t * 3) * 3 * k; oval(g, i % 2 ? "#e9e2d2" : "#b9c8d0", x + 10 + lean, y - 2 - i * 5.2, 23, 4.2); }
    else if (what === "candle") { box(g, x, y - 14, 3, 14, "#f0c34a"); oval(g, "#ffe08a", x + 1.5, y - 17, 2.4, 4); }
    else if (what === "torch") { round(g, "#2d3340", x - 4, y - 5, 22, 9, 3); round(g, "#c9ced6", x + 16, y - 7, 8, 13, 2); g.save(); g.globalCompositeOperation = "screen"; g.fillStyle = across(g, x + 22, x + 210, "#fff3b8cc", "#fff3b800"); g.beginPath(); g.moveTo(x + 24, y - 5); g.lineTo(x + 210, y - 62); g.lineTo(x + 210, y + 62); g.lineTo(x + 24, y + 5); g.fill(); g.restore(); }
    else if (what === "umbrella") { line(g, "#3a2a20", 3.4, x, y + 6, x + 4, y - 92); g.fillStyle = "#b3202c"; g.beginPath(); g.arc(x + 4, y - 80, 62, Math.PI, 0); for (let i = 0; i < 4; i++) g.quadraticCurveTo(x + 66 - i * 31 - 15.5, y - 92, x + 66 - (i + 1) * 31, y - 80); g.fill(); for (const k of [-31, 0, 31]) line(g, "#7d1018", 1.4, x + 4, y - 142, x + 4 + k, y - 82); }
    else if (what === "plug") { line(g, "#1a1a1a", 3, x - 60, 26, x - 20, 12, x, y); round(g, "#e9e2d2", x - 3, y - 5, 13, 10, 2); box(g, x + 10, y - 3.4, 6, 2, "#c9a45c"); box(g, x + 10, y + 1.4, 6, 2, "#c9a45c"); }
    else if (what === "soap") { g.save(); g.translate(x, y); g.rotate(1.9); round(g, "#e4d04c", -14, -34, 30, 40, 3); box(g, -10, -24, 22, 14, "#c1533a"); g.restore(); for (let i = 0; i < 9; i++) oval(g, "#ffffffcc", x + 26 + rnd(i) * 8, y + 4 + ((t * 60 + i * 9) % 46), 2); }
    else if (what === "accordion") accordion(g, x - 4, y - 10, 1 + .28 * Math.sin(t * 3.6)); else if (what === "lamp") standing(g, x + 8, y + 100, true);
  }
  function accordion(g, x, y, k = 1) { const w = 34 * k; g.fillStyle = "#f2ead8"; for (let i = 0; i < 7; i++) box(g, x - w / 2 + i * w / 7, y - 22, w / 14, 44, "#1d1a22"); round(g, "#b3202c", x - w / 2 - 17, y - 25, 18, 50, 4); round(g, "#b3202c", x + w / 2 - 1, y - 25, 18, 50, 4); box(g, x + w / 2 + 6, y - 21, 9, 42, "#f7f3e8"); for (let i = 0; i < 6; i++) box(g, x + w / 2 + 6, y - 17 + i * 7, 5, 2.4, "#1d1a22"); for (let i = 0; i < 8; i++) oval(g, "#f0e0a0", x - w / 2 - 12 + (i % 2) * 7, y - 16 + (i >> 1) * 10, 1.9); }
  function standing(g, x, y, lit) { line(g, "#c9a45c", 5, x, y, x, y - 170); oval(g, "#8a6a2f", x, y + 2, 25, 6); poly(g, down(g, y - 214, y - 166, "#fff0b8", "#f0b85a"), x - 20, y - 214, x + 20, y - 214, x + 32, y - 166, x - 32, y - 166); for (let i = -28; i <= 28; i += 8) line(g, "#c1533a", 2, x + i, y - 165, x + i, y - 159); if (lit) glow(g, x, y - 180, 130, "#ffb84a", .5); }

  function person(g, who, x, y, dir, p, hold, t, only) {
    const k = LOOKS[who], body = k.w; g.save(); if (!only) { oval(g, "#0005", x, y + 2, body * 1.25, 8); } g.translate(x, y - p.up); g.scale(dir * k.s, k.s);
    const hy = -92 + p.drop, leg = (d, a) => { const [fx, fy, an] = limb(g, d, hy, a[0], a[1], 46, 44, body > 34 ? 21 : 17, k.legs); g.save(); g.translate(fx, fy); g.rotate(-an * rad * .6); round(g, "#1a1016", -8, -4, 27, 12, 6); round(g, "#4a2c22", -6, -3, 24, 8, 4); g.restore(); };
    leg(-body * .28, p.m); leg(body * .28, p.l);
    g.save(); g.translate(0, hy); g.rotate(p.lean * rad); const sy = -68, arm = (d, a, c) => limb(g, d, sy + 9, a[0] - p.lean * .3, a[1], 34, 32, 13, c), dark = "#0003";
    /* far arm */ const B = arm(body * .35, p.b, k.top); oval(g, "#1a1016", B[0], B[1], 8.4); oval(g, k.skin, B[0], B[1], 7);
    /* skirt, body */ if (k.skirt) { poly(g, "#1a1016", -body - 3, -14, body + 3, -14, body + 15, 53, -body - 15, 53); poly(g, k.skirt, -body, -14, body, -14, body + 12, 50, -body - 12, 50); poly(g, dark, 2, -14, body, -14, body + 12, 50, 14, 50); }
    const path = (o) => { g.beginPath(); g.moveTo(-body * .78 - o, sy + 6); g.quadraticCurveTo(0, sy - 13 - o, body * .78 + o, sy + 6); g.quadraticCurveTo(body * 1.14 + o, -30, body + o, 7 + o); g.lineTo(-body - o, 7 + o); g.quadraticCurveTo(-body * 1.14 - o, -30, -body * .78 - o, sy + 6); g.fill(); };
    g.fillStyle = "#1a1016"; path(2); g.fillStyle = k.top; path(0); g.save(); path(0); g.clip(); box(g, -60, sy - 14, 120, 100, across(g, -body * 1.1, body * 1.1, "#0005", "#0000", "#ffffff22", "#0000"));
    if (k.under !== k.top) poly(g, k.under, body * .12, sy - 12, body * .74, sy - 6, body * .5, 10, body * .28, 10); if (k.extra.includes("dots")) for (let i = 0; i < 26; i++) oval(g, i % 2 ? "#fff1c4" : "#8a2f2a", -body + rnd(i) * body * 2, sy + rnd(i * 3) * 78, 3.1); if (k.extra.includes("braces")) { box(g, body * .5, sy - 8, 5, 90, "#c1272d"); box(g, -body * .4, sy - 8, 5, 90, "#c1272d"); } g.restore();
    if (k.extra.includes("apron")) { poly(g, "#fff6e0", -4, sy + 22, body * .9, sy + 22, body + 9, 40, -2, 40); line(g, "#c1533a", 2.4, 0, 32, body + 6, 32); line(g, "#fff6e0", 3, 0, sy + 22, -4, sy); }
    /* neck, head */ box(g, -7, sy - 16, 14, 16, k.skin); if (k.extra.includes("pearls")) for (let i = -2; i < 3; i++) oval(g, "#fff", i * 5 + 3, sy - 1 + (2 - Math.abs(i)) * 1.6, 2.6); if (k.extra.includes("bow")) { poly(g, "#c1272d", 6, sy, -4, sy - 7, -4, sy + 7); poly(g, "#c1272d", 6, sy, 16, sy - 7, 16, sy + 7); oval(g, "#8a1218", 6, sy, 3); }
    g.save(); g.translate(3, sy - 32); g.rotate(p.tilt * rad); const c = k.hc;
    if (k.hair === "curls") for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU; oval(g, i % 2 ? c : "#a83820", -6 + Math.cos(a) * 21, -7 + Math.sin(a) * 21, 11); } if (k.hair === "bob") { round(g, c, -26, -26, 40, 46, 16); } if (k.hair === "bun") { oval(g, c, -19, -23, 12); }
    oval(g, "#1a1016", 0, 0, 22.4, 24.4); oval(g, k.skin, 0, 0, 20.5, 22.5); shade(g, "#5a2a1a", .16, () => { g.beginPath(); g.ellipse(-8, 3, 13, 20, 0, 0, TAU); g.fill(); }); oval(g, k.skin, -8, 3, 4.6, 6); oval(g, "#0002", -8, 3, 2.6, 4);
    if (k.hair === "tufts") { oval(g, c, -15, -2, 7, 9); oval(g, c, -19, 5, 5, 6); } else if (k.hair === "bald") { oval(g, c, -16, 1, 5.4, 9); } else { g.fillStyle = c; g.beginPath(); g.moveTo(-20, 8); g.quadraticCurveTo(-30, -27, 0, -27); g.quadraticCurveTo(20, -26, 19, -8); g.quadraticCurveTo(6, -17, -6, -10); g.quadraticCurveTo(-10, 0, -14, 9); g.fill(); if (k.hair === "bob") { box(g, 2, -26, 4, 13, "#d9d4d0"); } }
    if (k.extra.includes("beard")) { g.fillStyle = c; g.beginPath(); g.moveTo(-12, 2); g.quadraticCurveTo(-14, 27, 7, 28); g.quadraticCurveTo(22, 24, 20, 8); g.quadraticCurveTo(8, 4, -2, 9); g.fill(); }
    /* face */ const wide = p.mouth === "o"; oval(g, "#fff", 9, -5, 4.2, wide ? 5.4 : 4.2); oval(g, "#fff", 18, -5, 3, wide ? 5 : 4); oval(g, "#17121a", 10.6, -5, 2.1, 2.5); oval(g, "#17121a", 18.8, -5, 1.8, 2.4); line(g, k.hair === "bald" ? "#8c8074" : c, 2.6, 4, wide ? -15 : -12, 12, wide ? -16 : -12.6); oval(g, "#0002", 18, 5, 7.6, 6); oval(g, k.skin, 18, 3.4, 7.6, 6); shade(g, "#ff5a4a", .22, () => { g.beginPath(); g.arc(20, 4, 5, 0, TAU); g.fill(); });
    if (p.mouth === "o") oval(g, "#5a1418", 11, 14, 4.6, 5.6); else if (p.mouth === "whistle") oval(g, "#5a1418", 15, 14, 2.4, 2.6); else if (p.mouth === "flat") line(g, "#5a1418", 2.4, 6, 14, 15, 14); else { g.strokeStyle = "#5a1418"; g.lineWidth = 2.6; g.beginPath(); g.arc(9, 9, 7, .25, 2.2); g.stroke(); }
    if (k.extra.includes("moustache")) { oval(g, c, 9, 10.4, 8, 3.6, .15); oval(g, c, 18, 10.4, 6, 3.2, -.2); } if (k.extra.includes("glasses")) { g.strokeStyle = "#1d1a22"; g.lineWidth = 2; g.beginPath(); g.arc(9, -4.6, 6.6, 0, TAU); g.moveTo(24, -4.6); g.arc(19, -4.6, 5, 0, TAU); g.moveTo(2.6, -5); g.lineTo(-10, -3); g.stroke(); } if (k.extra.includes("earrings")) oval(g, "#f0c34a", -8, 12, 3.6);
    if (k.extra.includes("crown") && t > 60) { poly(g, "#f0c34a", -17, -17, -20, -36, -10, -27, -3, -40, 5, -28, 15, -36, 14, -17); poly(g, "#0002", -17, -17, -17.6, -21, 14.2, -21, 14, -17); for (const [a, b] of [[-20, -37], [-3, -41], [15, -37]]) oval(g, "#c1272d", a, b, 2.6); } g.restore();
    /* near arm and what it holds */ const A = hold ? [Math.sin((p.a[0] - p.lean * .3) * rad), 0] : null, hx = A ? -body * .2 + Math.sin((p.a[0] - p.lean * .3) * rad) * 34 + Math.sin((p.a[0] - p.lean * .3 + p.a[1]) * rad) * 32 : 0, hh = A ? sy + 9 + Math.cos((p.a[0] - p.lean * .3) * rad) * 34 + Math.cos((p.a[0] - p.lean * .3 + p.a[1]) * rad) * 32 : 0;
    if (hold) { g.save(); g.translate(hx, hh); g.rotate(-p.lean * rad); held(g, hold, 0, 0, t, dir); g.restore(); } const [ax, ay] = arm(-body * .2, p.a, k.top); oval(g, "#1a1016", ax, ay, 8.6); oval(g, k.skin, ax, ay, 7.2); g.restore(); g.restore();
  }
  function dog(g, x, y, dir, name, hold, t, moving) {
    g.save(); oval(g, "#0005", x, y + 2, 46, 6); g.translate(x, y); g.scale(dir, 1); const w = moving ? Math.sin(t * 11) : 0, sit = name === "sit", beg = name === "beg", tan = "#c98a4a", white = "#f2ead8", K = "#1a1016", tail = Math.sin(t * 9) * 14; g.translate(0, -Math.abs(w) * 3); if (sit) g.rotate(-26 * rad); if (beg) g.rotate(-34 * rad);
    line(g, K, 10, -34, -44, -50, -66 + tail * .3); line(g, tan, 7, -34, -44, -50, -66 + tail * .3); oval(g, white, -50, -67 + tail * .3, 4);
    for (const [lx, s] of [[-26, 1], [-18, -1], [24, -1], [32, 1]]) { const a = sit && lx < 0 ? 50 : beg && lx > 0 ? 60 : s * w * 24, len = beg && lx < 0 ? 36 : 28; const ex = lx + Math.sin(a * rad) * len, ey = -28 + Math.cos(a * rad) * len; line(g, K, 13, lx, -28, ex, ey - 3); line(g, lx > 0 ? white : tan, 10, lx, -28, ex, ey - 3); }
    round(g, K, -42, -54, 86, 34, 17); round(g, white, -40, -52, 82, 30, 15); g.save(); g.beginPath(); g.roundRect(-40, -52, 82, 30, 15); g.clip(); oval(g, tan, -22, -50, 26, 18); oval(g, "#5a3a26", 10, -56, 17, 12); g.restore();
    g.save(); g.translate(46, -62); if (name === "sniff") { g.translate(4, 24); g.rotate(24 * rad); } if (sit) g.rotate(26 * rad); round(g, K, -18, -20, 36, 36, 16); round(g, tan, -16, -18, 32, 32, 14); round(g, K, 4, -6, 32, 20, 9); round(g, white, 6, -4, 28, 16, 7); oval(g, K, 34, -2, 5, 4); oval(g, "#fff", 8, -8, 4); oval(g, K, 9.4, -8, 2.4); round(g, "#7a4a28", -18, -16, 13, 34, 6); line(g, K, 1.8, 14, 8, 28, 7); box(g, -14, 14, 26, 5, "#c1272d"); oval(g, "#f0c34a", 2, 21, 4); if (beg) oval(g, "#d8606a", 26, 13, 4, 6);
    if (hold === "hat") { oval(g, K, 0, -17, 31, 7); oval(g, "#6a4a2e", 0, -18, 29, 5.4); round(g, "#6a4a2e", -16, -40, 32, 22, 7); box(g, -16, -25, 32, 5, "#2f1d12"); } g.restore(); g.restore();
  }

  /* ---- where somebody is at a second ---- */
  function find(track, t) {
    const k = track.keys; if (t < k[0][0] || t >= k.at(-1)[0]) return null; let i = 0; while (k[i + 1][0] <= t) i++;
    const [t0, x0, name = "stand", hold = "", d, way] = k[i], [t1, x1] = k[i + 1], go = Math.abs(x1 - x0) > 4, u = clamp((t - t0) / (t1 - t0)), x = mix(x0, x1, name === "slide" ? u * u : u); let dir = way === "back" ? d : go ? Math.sign(x1 - x0) : d ?? 1; for (let j = i; !go && d === undefined && j > 0; j--) if (Math.abs(k[j][1] - k[j - 1][1]) > 4) { dir = k[j - 1][5] === "back" ? k[j - 1][4] : Math.sign(k[j][1] - k[j - 1][1]); break; }
    return { x, dir, hold, go, way, name: go && ["stand", "bowed", "shout", "think"].includes(name) ? "walk" : name, since: t - t0, before: i ? k[i - 1] : null, u };
  }
  function figure(g, track, t, calm) {
    const f = find(track, t); if (!f || f.name === "buried") return; if (track.who === "dog") return dog(g, f.x, 390, f.dir, f.name, f.hold, calm ? 0 : t, f.go);
    let y = 392, ph = track.who.charCodeAt(0), p = pose(f.name, t, ph); if (f.go && ["carry", "torch"].includes(f.name)) { const w = pose("walk", t, ph); p.l = w.l; p.m = w.m; p.up = w.up; } if (f.before && f.since < .3 && !calm) { const b = f.before, was = Math.abs(b[1] - track.keys.find((k) => k[0] > b[0])[1]) > 4 && (b[2] ?? "stand") === "stand" ? "walk" : b[2] ?? "stand"; if (was !== "buried") p = blend(pose(was, t, ph), p, ease(f.since / .3)); }
    if (f.way === "up") y = 330 - (f.x - 214) * .75 - 2; if (f.way === "rail") y = mix(330 - (380 - 214) * .75 - 2, 386, clamp((380 - f.x) / 180)) + 4; if (f.way === "rail" && f.x < 200) p = blend(p, pose("cheer", t, ph), clamp((200 - f.x) / 40));
    person(g, track.who, f.x, y, f.dir, p, f.hold, t);
  }

  /* ---- what moves in a room, behind and before the people ---- */
  const MID = {
    0(g, t) { const cs = ["#5b6f8a", "#6a7a4a", "#4a3a5a", "#c08a3f", "#8c5a3a", "#3f6a6a", "#a05a4a", "#5a5a68", "#7a6a3a"]; const fall = clamp((t - 11.6) / .5); if (fall < 1) cs.forEach((c, i) => coat(g, 250 + i * 35, mix(114, 300, fall * fall), c, 108 + rnd(i) * 26)); else [0, 7, 8].forEach((i) => coat(g, 250 + i * 35, 114, cs[i], 108)); if (t >= 12) { if (t >= 217.6 && t < 500) hatBox(g, 322, 350); heap(g, 300, 384, clamp((t - 11.7) / .4) * (t < 17 ? 1.35 : t < 217.6 ? 1 : .86)); if (t < 17) { const s = Math.sin(t * 6) * 5; oval(g, LOOKS.hugo.skin, 262, 300 + s, 8); line(g, LOOKS.hugo.top, 13, 262, 330, 262, 311 + s); } } },
    3(g, t) { if (!(t >= 213 && t < 226)) standing(g, 478, 334, true); },
    4(g, t) { const spin = t > 55 && t < 206, j = spin ? Math.sin(t * 31) * (t > 80 && t < 93 ? 3.4 : t > 186 ? 4 : 1) : 0, x = 330 + j; oval(g, "#0004", 396, 352, 78, 8); round(g, across(g, x, x + 132, "#c9ced0", "#f4f3ee", "#a9b0b4"), x, 226, 132, 126, 7); box(g, x, 226, 132, 22, "#d8dcdc"); box(g, x, 247, 132, 2, "#8c9498"); oval(g, "#5a6468", x + 20, 237, 6.5); oval(g, spin ? "#e04a2a" : "#6a2a22", x + 40, 237, 3.4); round(g, "#5a6468", x + 74, 231, 48, 11, 3); oval(g, "#7d868a", x + 66, 302, 42); oval(g, "#2b3a48", x + 66, 302, 35); g.save(); g.beginPath(); g.arc(x + 66, 302, 33, 0, TAU); g.clip(); g.translate(x + 66, 302); if (spin) g.rotate(t * 9); ["#d8583f", "#e6b83c", "#7fa3c0", "#e9e2d2"].forEach((c, i) => oval(g, c, Math.cos(i * 1.6) * 17, Math.sin(i * 1.6) * 17, 13, 8, i)); g.restore(); oval(g, "#ffffff2e", x + 54, 288, 12, 8, -.6); if (t >= 51.6 && t < 91) cake(g, mix(396, 344, clamp((t - 80) / 11)) + j * 1.6, 227, .92); },
    5(g, t) { const y = 330; oval(g, "#0004", 420, y + 2, 76, 7); box(g, 330, 262, 148, 9, "#8a5a34"); box(g, 330, 262, 148, 2, "#d29a5f"); box(g, 338, 271, 9, 62, "#5a3820"); box(g, 460, 271, 9, 62, "#5a3820"); hatBox(g, 442, 262, "#6a4a7a", "#a98ac0", "#e6c870"); hatBox(g, 442, 216, "#3f6d8a", "#8fb8cc", "", .86); hatBox(g, 442, 176, "#a8483c", "#e0a090", "#fff1c4", .72); if (t < 152) hatBox(g, 366, 262, undefined, undefined, undefined, 1, t > 108 && t < 112.6 ? .9 : 0); },
  };
  const FRONT = {
    1(g, t) { const y = 338; box(g, 150, y + 14, 14, 80, "#5a3820"); box(g, 414, y + 14, 14, 80, "#5a3820"); poly(g, "#fff6e0", 158, y - 14, 420, y - 14, 446, y + 8, 132, y + 8); poly(g, down(g, y + 8, y + 40, "#d8c8a4", "#b8a680"), 132, y + 8, 446, y + 8, 440, y + 38, 138, y + 38); for (let x = 140; x < 440; x += 24) box(g, x, y + 8, 12, 30, "#c1533a55"); const cx = 300; if (t < 30.9) cake(g, cx, y - 6, 1.05); else if (t < 131) { oval(g, "#e9e2d2", cx, y - 6, 35, 5); } if (t > 40 && t < 132) { g.fillStyle = "#cfe4ea66"; g.beginPath(); g.arc(cx, y - 6, 36, Math.PI, 0); g.fill(); line(g, "#ffffffaa", 2, cx - 20, y - 26, cx - 26, y - 12); oval(g, "#e6c870", cx, y - 43, 4); } if (t >= 131) oval(g, "#e9e2d2", cx, y - 6, 35, 5);
      [["#e08a2e", 186, 9], ["#c1272d", 204, 8], ["#e6c23c", 196, 7]].forEach(([c, x, r], i) => oval(g, c, x, y - 6 - (i === 2 ? 10 : 0), r)); round(g, "#4f9072", 386, y - 40, 15, 38, 4); box(g, 390, y - 50, 7, 12, "#4f9072"); if (t > 221) { for (const [r, c] of [[29, "#4f8a4a"], [23, "#6fae5c"], [16, "#a0cf7c"]]) oval(g, c, cx + (29 - r) * .3, y - 32, r, r * .92); for (let i = 0; i < 5; i++) line(g, "#dff0b8", 1.4, cx, y - 12, cx + Math.cos(-.5 - i * .52) * 24, y - 34 + Math.sin(-.5 - i * .52) * 22); const n = clamp(Math.floor((t - 235.4) * 4), 0, 9); for (let i = 0; i < n; i++) { const a = (-160 + i * 17.5) * rad, px = cx + Math.cos(a) * 28, py = y - 32 + Math.sin(a) * 26; line(g, i % 2 ? "#f0c34a" : "#e58aa0", 3, px, py, px + Math.cos(a) * 11, py + Math.sin(a) * 11); oval(g, "#ffe08a", px + Math.cos(a) * 15, py + Math.sin(a) * 15, 2.2, 3.4); } } },
    2(g) { /* the banister stands before the flight */ for (let i = 0; i < 10; i++) { const x = 226 + i * 36, y = 330 - i * 27; box(g, x - 4, y - 74, 8, 74, "#f6f0e2"); oval(g, "#f6f0e2", x, y - 46, 6, 9); box(g, x + 2, y - 74, 2, 74, "#b8ac94"); } line(g, "#5a2f1a", 12, 208, 262, 570, -10); line(g, "#a8643a", 4, 208, 258, 570, -14); round(g, "#f6f0e2", 194, 244, 22, 96, 3); box(g, 210, 244, 6, 96, "#c4b89e"); oval(g, "#7a4528", 205, 236, 14); oval(g, "#c98a58", 201, 231, 4); },
    3(g, t) { if (t < 36) { oval(g, "#0004", 300, 378, 36, 5); round(g, "#4d7a78", 270, 344, 58, 34, 10); round(g, "#6a9a96", 270, 340, 58, 14, 7); const sat = t >= 31.8; if (t < 31.8 && t > 21) accordion(g, 299, 324, .7); else if (sat && t < 33.4) for (let i = 0; i < 3; i++) { g.save(); g.globalAlpha = clamp(1 - (t - 31.8 - i * .2) * .7); line(g, "#fff1c4", 3, 330 + i * 22, 262 - i * 26, 330 + i * 22, 284 - i * 26); oval(g, "#fff1c4", 325 + i * 22, 285 - i * 26, 6, 4.4); g.restore(); } } },
    4(g, t) { if (t < 190.5) return; const h = clamp((t - 190.5) / 9) * 190; for (let r = 0; r < 4; r++) for (let i = 0; i < 17; i++) { const a = i * 38 - 20 + (r % 2) * 18, y = 425 - h * (.25 + r * .25) + Math.sin(i * 1.7 + r + t * .8) * 6, q = 24 + rnd(i + r * 20) * 16; if (y > 440) continue; oval(g, "#b8cbe0", a + 2, y + 5, q); oval(g, i % 3 ? "#f2f6fb" : "#e2ecf6", a, y, q); oval(g, "#ffffff", a - q * .3, y - q * .35, q * .3, q * .22); } box(g, 0, 436 - h * .25, W, 200, "#eaf1f8"); },
    7(g, t, calm) { const y = 334; for (const x of [292, 404]) line(g, "#0c1210", 6, x + 8, y, x - 4, y + 56); oval(g, "#0004", 350, y + 58, 80, 7); if (t >= 170 && t < 197) hatBox(g, 326, y - 4, undefined, undefined, undefined, 1, t >= 171.7 && t < 173.6 ? 1 : 0); if (t < 164) { round(g, "#cfe0e8aa", 372, y - 34, 20, 30, 4); round(g, "#d8583f", 374, y - 24, 16, 20, 3); }
      if (t >= 186) { g.save(); g.strokeStyle = "#a8c4e888"; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 110; i++) { const u = calm ? rnd(i * 7) : (rnd(i * 7) + t * 1.9) % 1, x = rnd(i * 3) * 620 - 20 - u * 30, yy = u * 450 - 20; g.moveTo(x, yy); g.lineTo(x - 5, yy + 20); } g.stroke(); g.restore(); } },
  };
  const table = (g) => { const y = 334; poly(g, "#d8cdb4", 270, y - 12, 432, y - 12, 452, y + 6, 250, y + 6); box(g, 250, y + 6, 202, 7, "#8c8068"); };

  /* ---- what stands still is kept, also with its light; only the strips with something that moves are painted again ---- */
  const sheet = (k) => { const c = document.createElement("canvas"); c.width = Math.ceil(W * k); c.height = Math.ceil(H * k); const g = c.getContext("2d", { alpha: false }); g.scale(k, k); return [c, g]; };
  const keep = (map, id, most, make) => { let v = map.get(id); if (v) { map.delete(id); } else { v = make(); if (map.size >= most) map.delete(map.keys().next().value); } map.set(id, v); return v; };
  const walls = new Map(), scenes = new Map(), shades = new Map(), lay = (g, c, k) => g.drawImage(c, 0, 0, c.width / k, c.height / k);
  const wall = (room, k) => keep(walls, room + "/" + k, 26, () => { const [c, g] = sheet(k); BACK[room](g); return c; });
  const corners = (dark, k) => keep(shades, dark + "/" + k, 6, () => { const c = document.createElement("canvas"); c.width = Math.ceil(W * k); c.height = Math.ceil(H * k); const g = c.getContext("2d"); g.scale(k, k); const v = g.createRadialGradient(285, 210, 150, 285, 210, 380); v.addColorStop(0, "#0000"); v.addColorStop(1, dark ? "#05070fdd" : "#0a0508a6"); box(g, 0, 0, W + 1, H + 1, v); return c; });
  /* The state of the furniture at a second, behind and before the people; null while it moves. */
  const BEHIND = { 0: (t) => t < 11.6 ? 0 : t < 17 ? null : t < 217.6 ? 1 : t < 500 ? 2 : 3, 3: (t) => +(t >= 213 && t < 226), 4: (t) => t > 55 && t < 206 ? null : t < 51.6 ? 0 : t < 91 ? 1 : 2, 5: (t) => t >= 152 ? 2 : +(t > 108 && t < 112.6) };
  const BEFORE = { 1: (t) => [t < 30.9, t < 131, t > 40 && t < 132, t > 221, clamp(Math.floor((t - 235.4) * 4), 0, 9)].join(), 3: (t) => t >= 36 ? 2 : t >= 31.8 && t < 33.4 ? null : +(t < 31.8 && t > 21), 4: (t) => t < 190.5 ? 0 : null, 7: (t) => t >= 186 ? null : [t >= 170, t >= 171.7 && t < 173.6, t < 164].join() };
  const ALL = [0, 0, W, H], MACHINE = [292, 150, 196, 216];
  const reach = (who, f) => { if (who === "dog") return [f.x - 110, 210, 220, 207]; const wide = f.hold === "torch" ? 300 : f.hold === "lamp" ? 240 : 165, top = f.way || f.hold === "umbrella" || f.hold === "lamp" || f.hold === "torch" ? 0 : 45; return [f.x - wide, top, wide * 2, H - top]; };
  function scene(room, t, party) {
    const behind = BEHIND[room] ? BEHIND[room](t) : 0, before = party || !BEFORE[room] ? 0 : BEFORE[room](t), moves = [];
    if (party || before === null || (behind === null && room !== 4)) moves.push(ALL); else { if (behind === null) moves.push(MACHINE); for (const w of P.TRACKS) if (w.room === room) { const f = find(w, t); if (f && f.name !== "buried") moves.push(reach(w.who, f)); } }
    return { behind, before, moves };
  }
  /* A name for a picture in which nothing moves, or "" */
  const still = (room, t, party = false) => { const s = scene(room, t, party); return s.moves.length ? "" : [room, P.lampAt(t), room === 7 && t < 72, s.behind, s.before].join("/"); };

  function people(g, room, t, calm, party) {
    if (party) { g.save(); GROUPS(g, t); g.restore(); return; }
    const who = P.TRACKS.filter((w) => w.room === room); if (room === 7) table(g);
    if (room === 2) { for (const w of who) { const f = find(w, t); if (f?.way) figure(g, w, t, calm); } FRONT[2](g, t); for (const w of who) { const f = find(w, t); if (f && !f.way) figure(g, w, t, calm); } return; }
    if (room === 3 && t >= P.CONGA[0] && t < P.CONGA[1]) conga(g, t, who); else who.forEach((w) => figure(g, w, t, calm)); FRONT[room]?.(g, t, calm);
  }
  function paint(g, room, t, { k = 1, calm = false, party = false, colour = P.LAMPS[party ? 0 : P.lampAt(t)][1] } = {}) {
    const dark = room === 7 && t < 72 && !party, { behind, before, moves } = scene(room, t, party), key = [colour, dark, behind, before, party].join(), id = room + "/" + k;
    let s = keep(scenes, id, 14, () => ({})); if (s.key !== key) { s.key = key; s.lit = false; s.c ??= sheet(k); s.d ??= sheet(k); const q = s.c[1]; lay(q, wall(room, k), k); if (behind !== null) MID[room]?.(q, t); if (behind !== null || room === 4) lamps(q, room, colour, !dark); }
    /* the light of the paper lamps lies over everything */
    const light = (q) => { if (!dark) { q.globalCompositeOperation = "soft-light"; q.globalAlpha = room === 7 ? .3 : .34; box(q, 0, 0, W, H, colour); q.globalCompositeOperation = "source-over"; q.globalAlpha = 1; } lay(q, corners(dark, k), k); };
    const whole = moves.includes(ALL) || moves.reduce((a, m) => a + m[2] * m[3], 0) > W * H * 1.6; g.save();
    if (!whole) {
      if (!s.lit) { s.lit = true; const q = s.d[1]; q.save(); lay(q, s.c[0], k); if (room === 7) table(q); FRONT[room]?.(q, t, calm); light(q); q.restore(); }
      lay(g, s.d[0], k); if (!moves.length) return g.restore();
      const m = g.getTransform(), X = (x) => (Math.round(x * m.a + m.e) - m.e) / m.a, Y = (y) => (Math.round(y * m.d + m.f) - m.f) / m.d; g.beginPath(); for (const [x, y, w, h] of moves) { const a = X(x), b = Y(y); g.rect(a, b, X(x + w) - a, Y(y + h) - b); } g.clip();
    }
    lay(g, s.c[0], k); if (behind === null) { MID[room](g, t); if (room !== 4) lamps(g, room, colour, !dark); } people(g, room, t, calm, party); light(g); g.restore();
  }
  function conga(g, t, who) {
    const line = P.LINE.map((w, i) => { const a = -(t - P.CONGA[0]) * .62 - Math.PI * .7 + i * .5, x = 285 + Math.cos(a) * 205, far = Math.sin(a); return { w, x, y: 372 + far * 24, s: far, dir: Math.sin(a) > 0 ? -1 : 1 }; }); const rest = who.filter((w) => !P.LINE.includes(w.who)); for (const o of line.sort((a, b) => a.s - b.s)) { if (o.s > 0 && rest.length) { rest.splice(0).forEach((w) => figure(g, w, t)); } const w = Math.sin(t * 7); person(g, o.w, o.x, o.y, o.dir, { ...pose("walk", t * .9, 0), a: [92, 6], b: [84, 8], l: [26 * w, w > 0 ? -20 : 0], up: 5 * Math.abs(w), mouth: "o" }, "", t); } rest.forEach((w) => figure(g, w, t));
  }
  function GROUPS(g, t) { const y = 392; for (const [w, x, p, d] of P.GROUP) if (w !== "dog") person(g, w, x, ["bea", "ida", "ivo"].includes(w) ? 392 : 382, d, pose(p, t, x), "", t); box(g, 214, 352, 142, 12, "#fff6e0"); poly(g, "#d8c8a4", 214, 364, 356, 364, 350, 417, 220, 417); for (let x = 222; x < 350; x += 24) box(g, x, 364, 12, 53, "#c1533a55"); cake(g, 285, 353, 1.1, 9); glow(g, 285, 300, 110, "#ffb84a", .45); dog(g, 140, 404, 1, "sit", "hat", t, false); }

  /* Snow on a tube. */
  let flakes = null; const snow = (g, x, y, w, h, n = 0) => { if (!flakes) { flakes = document.createElement("canvas"); flakes.width = flakes.height = 256; const q = flakes.getContext("2d"), d = q.createImageData(256, 256); let s = 7; for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 256 < 120 ? s % 70 : 60 + s % 170; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } q.putImageData(d, 0, 0); } g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.imageSmoothingEnabled = false; const ox = Math.floor(rnd(n) * 200), oy = Math.floor(rnd(n + 9) * 200); for (let a = -ox; a < w; a += 256) for (let b = -oy; b < h; b += 256) g.drawImage(flakes, x + a, y + b); g.restore(); };
  root.PICTURES = { W, H, paint, still, wall, snow, box, poly, oval, line, round, down, across, glow, rnd, clamp, mix, person, pose, dog };
})(globalThis);
