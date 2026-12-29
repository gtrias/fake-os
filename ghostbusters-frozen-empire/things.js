"use strict";
/* What is made of dots: the three things of the household, the ball, and the three guests. Places are in the units of the
   straightened frame (screen.js). A dot is 7.1 × 6.4 units, measured on the ball of the design frame. */
const DOT = [7.1, 6.4];
const hash = (a, b = 0, c = 0) => { let n = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p, q) => hash(p, q, s); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
/* Shapes: P polygon, E ellipse, B box; then what the dots are: 1 body, 2 light, 3 dark, 0 nothing. */
const P = (what, ...p) => ({ what, box: [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))], has(x, y) { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; } });
const E = (what, x, y, rx, ry = rx) => ({ what, box: [x - rx, y - ry, x + rx, y + ry], has: (a, b) => ((a - x) / rx) ** 2 + ((b - y) / ry) ** 2 <= 1 });
const B = (what, x0, y0, x1, y1) => ({ what, box: [x0, y0, x1, y1], has: (a, b) => a >= x0 && a < x1 && b >= y0 && b < y1 });
const SHAPES = {
  toaster: [B(1, 226, 350, 354, 374), P(1, [192, 372], [388, 372], [399, 390], [411, 500], [405, 556], [382, 577], [204, 577], [178, 556], [169, 500], [182, 390]), B(1, 200, 577, 226, 590), B(1, 354, 577, 380, 590),
    B(3, 208, 374, 372, 387), B(2, 208, 387, 372, 393), B(3, 208, 404, 372, 411), B(3, 384, 428, 391, 520), B(2, 374, 450, 424, 463), E(3, 290, 524, 24, 22), E(2, 290, 524, 17, 16), B(3, 287, 508, 294, 526), B(2, 206, 455, 262, 461), B(2, 206, 468, 248, 474)],
  pot: [E(1, 280, 299, 13, 11), P(1, [226, 326], [240, 311], [320, 311], [336, 326]), P(1, [204, 330], [340, 330], [324, 446], [238, 446]), P(1, [338, 340], [388, 352], [388, 372], [376, 470], [360, 470], [370, 374], [338, 366]), P(1, [228, 446], [334, 446], [340, 474], [222, 474]), P(1, [216, 474], [346, 474], [378, 606], [378, 632], [184, 632], [184, 606]),
    B(3, 222, 326, 340, 331), B(3, 226, 452, 336, 458), B(3, 222, 470, 342, 476), P(3, [250, 476], [256, 476], [232, 632], [224, 632]), P(3, [308, 476], [314, 476], [336, 632], [328, 632]), P(2, [250, 336], [258, 336], [262, 440], [255, 440]), E(2, 357, 560, 8, 8), P(2, [262, 480], [270, 480], [258, 620], [248, 620])],
  clock: [E(1, 290, 326, 11, 11), E(1, 290, 432, 97, 96), B(1, 193, 432, 387, 602), P(1, [180, 600], [400, 600], [416, 618], [416, 636], [164, 636], [164, 618]), B(3, 180, 600, 400, 606),
    E(2, 290, 438, 68, 64), E(3, 290, 438, 59, 55), P(2, [287, 440], [287, 396], [294, 396], [294, 440]), P(2, [288, 434], [322, 452], [320, 460], [287, 444]), B(2, 286, 386, 295, 392), B(2, 286, 484, 295, 490), B(2, 234, 435, 242, 442), B(2, 338, 435, 346, 442), B(3, 258, 522, 322, 590), B(2, 288, 522, 293, 562), E(2, 290, 568, 13, 12)],
};
const GUEST = {
  toaster: { shape: [E(1, 868, 452, 46, 48), E(1, 944, 452, 46, 48), B(1, 836, 452, 976, 600), E(1, 856, 604, 22, 13), E(1, 956, 604, 22, 13), P(1, [836, 510], [806, 540], [812, 552], [838, 540]), P(1, [974, 510], [1006, 486], [1010, 498], [976, 536])], eyes: [[880, 492], [934, 492]], mouth: [907, 530], face: 1, mid: 510 },
  pot: { shape: [E(1, 905, 520, 86, 98), E(1, 903, 398, 66, 84), E(1, 926, 312, 36, 54), E(1, 950, 262, 21, 30), E(1, 968, 236, 14, 14), E(1, 850, 606, 20, 24), E(1, 900, 616, 18, 20), E(1, 952, 604, 22, 26)], eyes: [[880, 396], [932, 396]], mouth: [906, 432], face: 1, mid: 420 },
  clock: { shape: [E(1, 905, 500, 92, 98), P(1, [822, 470], [826, 384], [880, 420]), P(1, [988, 470], [984, 384], [930, 420]), P(1, [818, 480], [786, 560], [806, 580], [830, 550]), P(1, [992, 480], [1024, 560], [1004, 580], [980, 550]), E(1, 876, 602, 18, 12), E(1, 934, 602, 18, 12)], eyes: [[872, 474], [938, 474]], mouth: [905, 506], face: 1.35, mid: 495 },
};
const dots = (shape, seed) => {
  const x0 = Math.min(...shape.map((s) => s.box[0])), y0 = Math.min(...shape.map((s) => s.box[1])), x1 = Math.max(...shape.map((s) => s.box[2])), y1 = Math.max(...shape.map((s) => s.box[3])), out = [], [w, h] = DOT;
  for (let j = 0; y0 + j * h < y1; j++) for (let i = 0; x0 + i * w < x1; i++) { const x = x0 + (i + .5) * w, y = y0 + (j + .5) * h; let what = 0; for (const s of shape) if (s.has(x, y)) what = s.what; if (what) out.push({ x, y, what, i, j, r: hash(i, j, seed), n: noise(x / 34, y / 30, seed), low: (y - y0) / (y1 - y0) }); }
  return out;
};
const BALL = dots([E(1, 290, 465, 128, 146)], 5);
const DOTS = Object.fromEntries(Object.entries(SHAPES).map(([k, s], i) => [k, dots(s, 11 + i)])), GHOST = Object.fromEntries(Object.entries(GUEST).map(([k, g], i) => [k, { ...g, dots: dots(g.shape, 31 + i) }]));
if (typeof module !== "undefined") module.exports = { DOT, DOTS, GHOST, BALL, hash, noise };
