"use strict";
/* What the camera on the ground sees, and the receiver that shows it. The ground, the signs and the board
   are made here from noise and strokes; no photograph is used. */
(function (root) {
  const W = 3604, H = 340, STEP = W / 17;             /* the whole turn, and one place of the ring */
  const HAND = '"Rovell Hand", "Comic Sans MS", cursive', LOG = '"Rovell Log", "Courier New", monospace';
  const HEX = "0123456789ABCDEF";
  const surface = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  let land = null;

  function make() {
    if (land) return land;
    const c = surface(W, H), g = c.getContext("2d"), im = g.createImageData(W, H), d = im.data;
    let seed = 91; const r = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const lattice = Float32Array.from({ length: 1 << 18 }, r), at = (i, j) => lattice[(j & 255) << 10 | i & 1023];
    const noise = (x, y, wrap) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, i0 = i % wrap, i1 = (i + 1) % wrap; return (at(i0, j) * (1 - a) + at(i1, j) * a) * (1 - b) + (at(i0, j + 1) * (1 - a) + at(i1, j + 1) * a) * b; };
    for (let y = 0; y < H; y++) {
      const t = y / H;                                  /* one scale across, so that nothing slants; coarser grain takes over towards the camera */
      for (let x = 0; x < W; x++) {
        const f = noise(x / W * 1600, y / 1.2, 1600), s = noise(x / W * 800 + 40, y / 2 + 9, 800), l = noise(x / W * 330 + 10, y / 4.5 + 70, 330), m = s + (l - s) * (.15 + .65 * t), b = noise(x / W * 60 + 80, y / 20 + 3, 60);
        let v = 124 + 118 * (f - .5) * (.8 + .4 * t) + 84 * (m - .5) + 34 * (b - .5) + 62 * (r() - .5) + 12 * (1 - t);
        if (m > .74 && f < .42) v -= 62;                /* the shaded side of the pebbles */
        const k = (y * W + x) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    for (let i = 0; i < 1700; i++) {                    /* stones, light from the right */
      const t = Math.pow(r(), .7), y = t * H, x = r() * W, s = (.7 + 3.4 * t * t) * (.35 + r() * r() * 2);
      g.fillStyle = "rgba(22,22,22,.8)"; g.beginPath(); g.ellipse(x - s * 1.1, y + s * .3, s * 2, s * .6, 0, 0, 7); g.fill();
      g.fillStyle = `hsl(0 0% ${26 + r() * 16 | 0}%)`; g.beginPath(); g.ellipse(x, y, s * 1.2, s * .85, 0, 0, 7); g.fill();
      g.fillStyle = "rgba(214,214,214,.75)"; g.beginPath(); g.ellipse(x + s * .35, y - s * .3, s * .6, s * .3, 0, 0, 7); g.fill();
    }
    for (let i = 0; i < 16; i++) sign(g, (i + .5) * STEP, HEX[i], i);
    return land = c;
  }
  const rock = (i) => ((i * 47) % 13 - 6) / 60;
  function sign(g, x, s, i) {
    const top = 58 + (i * 29) % 24, foot = 236 + (i * 31) % 26, a = rock(i);
    shadow(g, x + 10, foot, 170); g.save(); g.translate(x, foot); g.rotate(a);
    g.fillStyle = "#3b3b3b"; g.fillRect(-5, top - foot + 80, 11, foot - top - 80); g.fillStyle = "#858585"; g.fillRect(1, top - foot + 80, 5, foot - top - 80);
    const y = top - foot; g.fillStyle = "#6f6f6f"; box(g, -44, y - 3, 93, 113, 9); g.fillStyle = "#c2c2c2"; box(g, -46, y - 6, 92, 112, 9); g.fillStyle = "#7d7d7d"; box(g, -39, y + 2, 78, 96, 5); g.fillStyle = "#b4b4b4"; box(g, -36, y + 5, 72, 90, 4);
    g.fillStyle = "#8d8d8d"; box(g, -14, y - 2, 28, 5, 2);
    g.fillStyle = "#1c1c1c"; g.font = `62px ${HAND}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, 0, y + 53); g.lineWidth = 1.2; g.strokeStyle = "#1c1c1c"; g.strokeText(s, 0, y + 53); g.restore();
  }
  const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  function shadow(g, x, y, len) { g.strokeStyle = "rgba(14,14,14,.86)"; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); for (let k = 1; k <= 9; k++) g.lineTo(x - len * k / 9, y + 54 * k / 9 + (k % 2 ? 2.5 : -2)); g.stroke(); }
  function board(g, x, lines) {                         /* a lid from a crate, with two latches */
    shadow(g, x + 4, 306, 230); g.fillStyle = "#4b4b4b"; g.fillRect(x - 5, 200, 10, 106); g.fillStyle = "#8d8d8d"; g.fillRect(x, 200, 5, 106);
    g.fillStyle = "#6a6a6a"; box(g, x - 129, 81, 264, 136, 14); g.fillStyle = "#cfcfcf"; box(g, x - 132, 77, 264, 136, 14); g.fillStyle = "#8b8b8b"; box(g, x - 118, 89, 236, 112, 10); g.fillStyle = "#bcbcbc"; box(g, x - 115, 92, 230, 106, 8);
    for (const s of [-1, 1]) { g.fillStyle = "#777"; box(g, x + s * 124 - 7, 122, 14, 44, 4); g.fillStyle = "#dedede"; box(g, x + s * 124 - 4, 128, 8, 32, 3); }
    g.fillStyle = "#151515"; g.textAlign = "center"; g.textBaseline = "middle"; const z = Math.min(29, 372 / Math.max(...lines.map((s) => s.length)) * .98); g.font = `${z}px ${HAND}`;
    lines.forEach((s, i) => { g.save(); g.translate(x, 145 + (i - (lines.length - 1) / 2) * 32); g.rotate(-.012 + i * .008); g.fillText(s, 0, 0); g.lineWidth = .7; g.strokeStyle = "#151515"; g.strokeText(s, 0, 0); g.restore(); });
  }
  /* A finished picture: place of the ring (it can be between two), size, words on the board */
  function picture(place, w, h, lines) {
    const all = make(), c = surface(w, h), g = c.getContext("2d"), k = lines ? Math.max(w / 306, h / H) : h / H * 1.02, x0 = (place + .5) * STEP;
    g.save(); g.scale(k, k); g.translate(w / k / 2 - x0, lines ? Math.max(h / k - H, Math.min(0, h / k * .45 - 145)) : h / k - H);
    for (const s of [-W, 0, W]) g.drawImage(all, s, 0);
    if (lines) board(g, x0, lines);
    g.restore(); return c;
  }

  /* ---- the receiver: a log window, or the pictures alone, as in the film ---- */
  const SLOTS = {   /* x, y, w, h of each window, back to front as they are filled; measured on the frames */
    log: { size: [1440, 1053], board: [536, 380, 280, 303], rest: [[60, 442, 180, 110], [236, 328, 300, 252], [834, 336, 214, 176], [1056, 336, 280, 266], [384, 268, 214, 220], [102, 355, 128, 152], [1168, 412, 130, 152], [448, 358, 130, 153], [522, 578, 270, 302], [380, 731, 130, 152]], big: [[42, 546, 280, 328], [784, 508, 338, 378], [1122, 600, 250, 302]] },
    wall: { size: [1280, 546], board: [464, 70, 383, 315], rest: [[150, 93, 292, 150], [244, 214, 253, 231], [569, 148, 316, 282]], big: [[846, 108, 321, 286], [154, 152, 276, 238]] },
    phone: { size: [720, 940], board: [190, 330, 340, 330], rest: [[30, 270, 210, 200], [470, 262, 220, 210], [250, 236, 210, 150]], big: [[24, 560, 300, 290], [396, 580, 300, 290]] },
  };
  const FILES = [["ARCHIVE.AA1", "13,065 .A..", "2-16-98", "12:58:46"], ["MAST.EXE", "30,102.02", "3-06-98", "03:54:12"], ["MAST_CFG.EXE", "56,345 .A..", "1-12-98", "15:45:54"], ["RING16.EXE", "19,135 .A..", "5-24-98", "19:27:38"], ["PEBBLE.HLP", "12759.17", "6-15-98", "19:42:49"]];
  const store = new Map();
  const get = (shot, w, h) => { const key = `${shot.n}/${w}/${h}`; if (!store.has(key)) { if (store.size > 60) store.delete(store.keys().next().value); store.set(key, picture(shot.place, w, h, shot.board)); } return store.get(key); };

  function windowOf(g, [x, y, w, h], shot, tint) {
    const bar = Math.round(Math.max(9, h * .034)), im = get(shot, Math.round(w - 4), Math.round(h - bar - 3)), rows = Math.round(im.height * Math.min(1, shot.lines / 100));
    g.fillStyle = tint ? "#9aa3c6" : "#7e7e7e"; g.fillRect(x, y, w, h); g.fillStyle = tint ? "#ccd3ee" : "#c9c9c9"; g.fillRect(x + 1, y + 1, w - 2, bar);
    g.fillStyle = "#050505"; g.fillRect(x + 2, y + bar + 1, w - 4, h - bar - 3);
    if (rows > 0) g.drawImage(im, 0, 0, im.width, rows, x + 2, y + bar + 1, im.width, rows);
    if (rows < im.height) { g.fillStyle = "#fff"; g.fillRect(x + 2, y + bar + 1 + rows, w - 4, 2); }
    if (tint) {                                        /* lost lines at the edge of a picture, as in the film's frame */
      g.fillStyle = "#050508"; const a = (shot.n * 37 % 50 + 30) / 100; if (shot.board || shot.n % 2) g.fillRect(x + 2, y + bar + 1, (w - 4) * a, h * .035); else g.fillRect(x + 2, y + h - 2 - h * .04, (w - 4) * a, h * .04);
      g.globalCompositeOperation = "multiply"; g.fillStyle = "#bcc4ea"; g.fillRect(x + 2, y + bar + 1, w - 4, h - bar - 3); g.globalCompositeOperation = "source-over"; }
    g.fillStyle = "#222"; g.font = `${bar - 1}px Arial, sans-serif`; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText(`D:\\FAR2\\${shot.board ? "BOARD" : "SIGN_" + (HEX[shot.place] ?? "X")}_${String(shot.n).padStart(3, "0")}.img`, x + 9, y + bar - .5, w * .7);
    g.textAlign = "right"; g.fillText("–  □  ×", x + w - 5, y + bar - .5);
  }
  /* The signs already sent fill the small windows; the last ones go to the large windows on top. */
  function arrange(photos, shot, slots) {
    const all = shot ? [...photos, shot] : photos, boards = all.filter((p) => p.board), signs = all.filter((p) => !p.board), out = [], n = slots.big.length;
    signs.forEach((p, i) => { const age = signs.length - i; if (age <= n) out.push([slots.big[i % n], p]); else if (age <= n + slots.rest.length) out.push([slots.rest[i % slots.rest.length], p]); });
    if (boards.length) out.push([slots.board, boards.at(-1)]);
    if (shot && !shot.board) { const i = out.findIndex(([, p]) => p === shot); out.push(...out.splice(i, 1)); }
    return out;
  }
  function draw(canvas, S, view) {
    const L = SLOTS[view], [w, h] = L.size, g = canvas.getContext("2d"), k = canvas.width / w;
    g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = view === "wall" ? "#000008" : "#000"; g.fillRect(0, 0, w, h);
    const text = (s, x, y, z, c = "#f2f2f2", a = "left") => { g.fillStyle = c; g.font = `${z}px ${LOG}`; g.textAlign = a; g.textBaseline = "alphabetic"; g.fillText(s, x, y); };
    const line = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    const word = S.text || S.digits ? (S.digits.length % 2 ? S.text + S.digits.at(-1) + "_" : S.text) : S.phase === "spell" ? (S.shot || S.queue.length ? "RECEIVING." : "SIGNAL FOUND.") : S.phase === "climb" ? "POD CLIMBS." : S.phase === "home" ? "POD CAUGHT." : "POD UP.";
    if (view === "log") {
      g.strokeStyle = "#fff"; g.lineWidth = 2.5; g.strokeRect(25, 26, 1393, 996); line(25, 77, 1418, 77); line(25, 254, 1418, 254); line(1374, 254, 1374, 1022); line(1374, 301, 1418, 301); line(1374, 401, 1418, 401); line(1374, 971, 1418, 971);
      g.fillStyle = "#fff"; g.beginPath(); g.moveTo(1395, 264); g.lineTo(1407, 288); g.lineTo(1383, 288); g.moveTo(1395, 1008); g.lineTo(1407, 984); g.lineTo(1383, 984); g.fill();
      text("FAR 2 LOG WINDOW", 52, 58, 23); text("0212790061", 1393, 58, 23, "#f2f2f2", "right"); g.fillStyle = "#808080"; g.fillRect(49, 208, 1345, 28);
      FILES.forEach((f, i) => { const y = 120 + i * 27; text("]" + f[0], 58, y, 23); text(f[1], 790, y, 23); text(f[2], 1024, y, 23); text(f[3], 1192, y, 23); });
      S.log.slice(-6).forEach((s, i) => text(s, 53, 304 + i * 37, 30));
      g.letterSpacing = "7px"; text(word, 328, 933, 80); g.fillStyle = "#fff"; for (let i = 0; i < word.length; i++) if (word[i] !== " " && word[i] !== ".") g.fillRect(328 + g.measureText(word.slice(0, i)).width, 952, 38, 4); g.letterSpacing = "0px";
    } else if (view === "phone") {
      g.strokeStyle = "#fff"; g.lineWidth = 3; g.strokeRect(10, 10, 700, 920); line(10, 66, 710, 66); text("FAR 2 LOG WINDOW", 28, 49, 28); S.log.slice(-4).forEach((s, i) => text(s.slice(0, 40), 28, 110 + i * 38, 25)); text(word, 60, 912, 50);
    } else { g.fillStyle = "#23232c"; g.fillRect(108, 0, 2, 546); }
    for (const [slot, p] of arrange(S.photos, S.shot, L)) windowOf(g, slot, p, view === "wall");
    if (view === "phone") { g.fillStyle = "#000"; g.fillRect(20, 862, 680, 60); text(word, 60, 912, 50); }
  }
  const GROUND = { SLOTS, HEX, draw, arrange, clear: () => { land = null; store.clear(); } };
  if (typeof module !== "undefined") module.exports = GROUND; else root.GROUND = GROUND;
})(globalThis);
