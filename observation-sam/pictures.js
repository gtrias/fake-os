"use strict";
/* The pictures on the walls, painted at the start: colour, and height in the fourth channel (or the cut of a sign).
   The order is the number that a kind of surface has in `pic`. */
const Pictures = (() => {
  const NAMES = ["plain", "panel", "quilt", "cloth", "blue", "hull", "signs", "screens", "gear", "metal"];
  const PIC = Object.fromEntries(NAMES.map((n, i) => [n, i]));
  /* signs: 4 × 4 on their picture; cell(n) gives the corners for a sheet */
  const SIGNS = ["way", "stripes", "yellow", "DECK", "OVHD", "PORT", "STBD", "paper", "orange", "mark1", "mark2", "eye", "switches", "keys", "note", "patch"];
  const cell = (name) => { const i = SIGNS.indexOf(name), x = i % 4 / 4, y = (i >> 2) / 4, e = .004; return [x + e, y + e, x + .25 - e, y + .25 - e]; };
  const SCREENS = ["desk", "keyboard", "tape", "radio"], part = (name) => { const i = SCREENS.indexOf(name), x = i % 2 / 2, y = (i >> 1) / 2, e = .002; return [x + e, y + e, x + .5 - e, y + .5 - e]; };

  /* wait: called after each picture, so that the page can breathe */
  async function paint(S, wait) {
    const { luck } = Solid, page = () => { const c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d", { willReadFrequently: true }); g.scale(S / 1024, S / 1024); return g; };
    const out = new Uint8Array(S * S * 4 * NAMES.length);
    for (const [n, name] of NAMES.entries()) {
      const r = luck(n * 77 + 5), a = page(), b = page(), sign = name === "signs";
      const fill = (g, c, x = 0, y = 0, w = 1024, h = 1024) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, grey = (v) => `rgb(${v},${v},${v})`;
      const dot = (g, x, y, R, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); };
      const line = (g, x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
      const grime = (k, dark, big = 90) => { for (let i = 0; i < k; i++) { const x = r() * 1024, y = r() * 1024, R = 10 + r() * big, G = a.createRadialGradient(x, y, 0, x, y, R); G.addColorStop(0, `rgba(${dark},${.02 + r() * .06})`); G.addColorStop(1, `rgba(${dark},0)`); a.fillStyle = G; a.fillRect(x - R, y - R, R * 2, R * 2); } };
      const screw = (x, y, R = 6) => { dot(a, x, y, R + 2, "rgba(20,20,24,.75)"); dot(a, x, y, R, "#a8a8a4"); line(a, x - R * .6, y - R * .4, x + R * .6, y + R * .4, 2, "#333"); dot(b, x, y, R + 2, grey(60)); dot(b, x, y, R, grey(170)); };
      const seam = (x, y, w, h, R = 10) => { for (const [g, c, W] of [[a, "rgba(24,24,30,.8)", 4], [b, grey(40), 7]]) { g.strokeStyle = c; g.lineWidth = W; g.beginPath(); g.roundRect(x, y, w, h, R); g.stroke(); } };
      if (!sign) { fill(a, "#fff"); fill(b, grey(128)); }
      if (name === "plain") grime(90, "60,56,50");
      if (name === "panel") {
        grime(110, "70,62,54", 130); seam(3, 3, 1018, 1018, 14); seam(60, 60, 420, 560); seam(540, 60, 424, 260); seam(540, 380, 424, 584); seam(60, 680, 420, 284); fill(b, grey(150), 560, 400, 384, 544);
        for (const [x, y, w, h] of [[60, 60, 420, 560], [540, 60, 424, 260], [540, 380, 424, 584], [60, 680, 420, 284]]) for (const p of [0, 1]) for (const q of [0, 1]) screw(x + 24 + p * (w - 48), y + 24 + q * (h - 48));
        for (let i = 0; i < 7; i++) screw(30, 90 + i * 140, 5), screw(994, 90 + i * 140, 5);
        for (const [x, y, w, h] of [[120, 240, 90, 90], [620, 160, 60, 60], [820, 820, 70, 70], [250, 800, 80, 80]]) { a.fillStyle = "rgba(90,86,78,.38)"; a.beginPath(); a.roundRect(x, y, w, h, 10); a.fill(); }
        a.fillStyle = "rgba(30,30,34,.7)"; for (let i = 0; i < 9; i++) a.fillRect(640, 430 + i * 5, 60 + r() * 90, 2.5);
      }
      if (name === "quilt") { const I = b.createImageData(S, S), k = 4, c = a.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = Math.abs(Math.sin(x / S * k * Math.PI)), v = Math.abs(Math.sin(y / S * k * 1.5 * Math.PI)), h = Math.pow(u * v, .38), w = Math.sin(x / S * 70 + Math.sin(y / S * 31) * 3) * Math.sin(y / S * 83 + Math.sin(x / S * 23) * 3) * .06 * (1.2 - h), o = (y * S + x) * 4, q = Math.max(0, Math.min(255, (h + w) * 215)), t = 178 + 77 * Math.min(1, h * 1.12 + w); I.data.set([q, q, q, 255], o); c.data.set([t, t, t, 255], o); } b.putImageData(I, 0, 0); a.putImageData(c, 0, 0); }
      if (name === "cloth") { const I = b.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x / S * 2 * Math.PI, Y = y / S * 2 * Math.PI, w = Math.sin(X * 5 + Math.sin(Y * 3) * 2) * Math.sin(Y * 4 + Math.sin(X * 2) * 2) * 34 + Math.sin(X * 13 + Math.sin(Y * 9) * 1.5) * 16 + ((x + y) % 4 < 2 ? 7 : -7), q = 128 + w; I.data.set([q, q, q, 255], (y * S + x) * 4); } b.putImageData(I, 0, 0); grime(60, "40,36,30"); }
      if (name === "blue") {
        fill(a, "#184f98"); grime(120, "6,16,44", 200); seam(2, 2, 1020, 1020, 6); line(a, 0, 512, 1024, 512, 3, "rgba(8,20,50,.7)"); line(b, 0, 512, 1024, 512, 6, grey(60));
        const spots = [[150, 130], [380, 210], [700, 120], [890, 260], [220, 400], [560, 380], [820, 460], [120, 640], [420, 700], [690, 620], [900, 780], [260, 880], [560, 900], [780, 930]];
        spots.forEach(([x, y], i) => { if (i % 3 !== 2) { a.fillStyle = "#d9d6cc"; a.beginPath(); a.roundRect(x - 26, y - 26, 52, 52, 8); a.fill(); b.fillStyle = grey(175); b.fillRect(x - 26, y - 26, 52, 52); } else { a.strokeStyle = "#0c1a34"; a.lineWidth = 6; a.beginPath(); a.arc(x, y, 18, .4, 5.4); a.stroke(); dot(a, x, y, 7, "#cfd4da"); } });
        for (let i = 0; i < 26; i++) dot(a, 20 + r() * 980, r() < .5 ? 20 : 494, 5, "#0d2450");
      }
      if (name === "hull") {
        fill(a, "#e8e2da"); grime(220, "80,58,44", 150); const X = [0, 270, 410, 760, 1024], Y = [0, 180, 420, 560, 830, 1024];
        for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const v = r(); fill(a, `rgba(${v < .5 ? "40,34,34" : "255,250,240"},${r() * .16})`, X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j]); fill(b, grey(105 + r() * 50), X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j]); seam(X[i] + 1, Y[j] + 1, X[i + 1] - X[i] - 2, Y[j + 1] - Y[j] - 2, 5); for (let k = 12; k < X[i + 1] - X[i]; k += 26) dot(a, X[i] + k, Y[j] + 13, 3.4, "rgba(30,24,24,.75)"), dot(b, X[i] + k, Y[j] + 13, 4, grey(200)); for (let k = 26; k < Y[j + 1] - Y[j]; k += 26) dot(a, X[i] + 12, Y[j] + k, 3.4, "rgba(30,24,24,.75)"); }
        for (let i = 0; i < 16; i++) { const x = r() * 960, y = r() * 960; a.fillStyle = "rgba(26,22,24,.82)"; a.beginPath(); r() < .5 ? a.arc(x, y, 9 + r() * 10, 0, 7) : a.roundRect(x, y, 20 + r() * 40, 14 + r() * 30, 5); a.fill(); } for (let i = 0; i < 9; i++) { const x = r() * 900, y = r() * 1000; line(a, x, y, x + 90, y, 8, "rgba(250,248,240,.8)"); line(b, x, y, x + 90, y, 10, grey(240)); line(a, x, y + 7, x + 90, y + 7, 4, "rgba(10,8,10,.7)"); }
      }
      if (name === "gear") {
        fill(a, "#3a3b40"); fill(b, grey(110)); grime(40, "0,0,0"); for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) { const X = 16 + x * 504, Y = 16 + y * 252, k = (x * 3 + y * 5) % 4; seam(X, Y, 488, 236, 8); for (const p of [18, 470]) for (const q of [18, 218]) screw(X + p, Y + q, 5);
          if (k === 0) for (let i = 0; i < 9; i++) { fill(a, "#0b0b0d", X + 60, Y + 40 + i * 18, 370, 9); fill(b, grey(30), X + 60, Y + 40 + i * 18, 370, 9); }
          if (k === 1) for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { dot(a, X + 60 + i * 41, Y + 60 + j * 56, 11, "#17181b"); dot(a, X + 60 + i * 41, Y + 57 + j * 56, 6, ["#c9c6ba", "#b04a2c", "#c9c6ba", "#5d6166"][Math.floor(r() * 4)]); dot(b, X + 60 + i * 41, Y + 60 + j * 56, 9, grey(220)); }
          if (k === 2) { fill(a, "#111316", X + 50, Y + 40, 180, 130); fill(a, "#2f5240", X + 60, Y + 50, 160, 110); for (let i = 0; i < 6; i++) fill(a, "#93c0a0", X + 70, Y + 62 + i * 16, 30 + r() * 100, 4); for (let i = 0; i < 4; i++) dot(a, X + 300 + (i % 2) * 90, Y + 75 + (i >> 1) * 80, 28, "#1a1b1e"), dot(b, X + 300 + (i % 2) * 90, Y + 75 + (i >> 1) * 80, 28, grey(230)), dot(a, X + 300 + (i % 2) * 90, Y + 75 + (i >> 1) * 80, 20, "#585b60"); }
          if (k === 3) { a.fillStyle = "#c9c6ba"; for (let i = 0; i < 5; i++) a.fillRect(X + 60, Y + 50 + i * 26, 60 + r() * 240, 5); fill(a, "#a88f2e", X + 360, Y + 60, 70, 100); } }
      }
      if (name === "metal") { fill(a, "#e6e6e6"); for (let i = 0; i < 700; i++) line(a, 0, r() * 1024, 1024, r() * 0 + (i * 1.47) % 1024, .8, `rgba(${r() < .5 ? "0,0,0" : "255,255,255"},.05)`); grime(40, "30,26,22"); }
      if (sign) {
        const G = (k, work) => { const i = SIGNS.indexOf(k); a.save(); b.save(); for (const g of [a, b]) { g.translate(i % 4 * 256, (i >> 2) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); } work(); a.restore(); b.restore(); }; fill(b, "#000");
        const card = (c, x, y, w, h, R = 6) => { a.fillStyle = c; b.fillStyle = "#fff"; for (const g of [a, b]) { g.beginPath(); g.roundRect(x, y, w, h, R); g.fill(); } };
        const say = (t, x, y, px, c, w = 700, align = "center") => { a.font = `${w} ${px}px Caretaker`; a.textAlign = align; a.textBaseline = "alphabetic"; a.fillStyle = c; a.fillText(t, x, y); };
        const bars = (x, y, w, h, c) => { a.save(); a.beginPath(); a.rect(x, y, w, h); a.clip(); a.strokeStyle = c; a.lineWidth = 13; for (let i = -h; i < w + h; i += 30) { a.beginPath(); a.moveTo(x + i, y + h); a.lineTo(x + i + h, y); a.stroke(); } a.restore(); };
        G("way", () => { card("#e9e6da", 6, 70, 244, 116); bars(6, 70, 244, 22, "#b5271c"); bars(6, 164, 244, 22, "#b5271c"); say("WAY OUT", 128, 147, 54, "#b5271c"); });
        G("stripes", () => { card("#e9e4da", 36, 6, 184, 244); bars(36, 6, 184, 244, "#c23a2c"); a.fillStyle = "#e9e4da"; a.fillRect(62, 36, 132, 184); say("HOT", 128, 96, 40, "#1c1c1c"); say("DO NOT", 128, 142, 30, "#1c1c1c"); say("PAINT", 128, 180, 30, "#1c1c1c"); });
        G("yellow", () => { card("#e2b21c", 14, 60, 228, 136); a.strokeStyle = "#16140c"; a.lineWidth = 12; a.setLineDash([20, 14]); a.strokeRect(24, 70, 208, 116); a.setLineDash([]); say("MIND THE", 128, 122, 32, "#16140c"); say("LATCH", 128, 160, 36, "#16140c"); });
        for (const w of ["DECK", "OVHD", "PORT", "STBD"]) G(w, () => { card("#143d86", 14, 78, 228, 100); a.strokeStyle = "#f0eee4"; a.lineWidth = 6; a.strokeRect(22, 86, 212, 84); say(w, 128, 153, 74, "#f0eee4"); });
        G("paper", () => { card("#dcd8cc", 30, 6, 196, 244, 2); a.fillStyle = "#4a4a52"; for (let i = 0; i < 17; i++) a.fillRect(48, 26 + i * 12, i % 5 ? 90 + r() * 70 : 60, i % 5 ? 3 : 5); });
        G("orange", () => { card("#e08a24", 20, 6, 216, 244, 4); a.fillStyle = "#3a1c08"; for (let i = 0; i < 13; i++) a.fillRect(38, 60 + i * 13, 100 + r() * 76, 4); say("IN CASE OF", 128, 34, 26, "#3a1c08"); say("SMOKE", 128, 54, 22, "#3a1c08"); });
        for (const [w, s] of [["mark1", 3], ["mark2", 9]]) G(w, () => { const q = luck(s * 91); card("#0c0c0e", 8, 8, 240, 240, 4); a.fillStyle = "#e6e4dc"; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if (q() < .48) a.fillRect(38 + x * 30, 38 + y * 30, 30, 30); });
        G("eye", () => { for (const [g, c] of [[a, "#16161a"], [b, "#fff"]]) { g.strokeStyle = c; g.lineWidth = 20; g.beginPath(); g.arc(128, 128, 70, .5, 5.2); g.stroke(); } card("#16161a", 116, 100, 24, 90, 8); a.fillStyle = "#c8c8c4"; a.beginPath(); a.arc(128, 118, 14, 0, 7); a.fill(); });
        G("switches", () => { card("#26272b", 6, 6, 244, 244, 12); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { dot(a, 40 + x * 44, 40 + y * 44, 13, "#0d0d10"); dot(a, 40 + x * 44, 36 + y * 44, 7, (x + y * 2) % 7 ? "#c8c5ba" : "#cc3a22"); } });
        G("keys", () => { card("#101216", 46, 6, 164, 244, 14); card("#27313a", 62, 24, 132, 80, 6); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { a.fillStyle = "#c9ccd0"; a.beginPath(); a.roundRect(64 + x * 33, 118 + y * 30, 27, 24, 4); a.fill(); } });
        G("note", () => { card("#a9c46a", 28, 28, 200, 200, 2); a.strokeStyle = "#2c3a18"; a.lineWidth = 5; for (let i = 0; i < 4; i++) { a.beginPath(); for (let x = 0; x < 9; x++) a.lineTo(52 + x * 18, 74 + i * 38 + Math.sin(x * 2.1 + i * 3) * 7); a.stroke(); } });
        G("patch", () => { for (const [g, c] of [[a, "#e9e3cf"], [b, "#fff"]]) dot(g, 128, 128, 118, c); dot(a, 128, 128, 106, "#1d3f63"); a.fillStyle = "#d9a441"; a.beginPath(); a.moveTo(46, 164); a.lineTo(128, 74); a.lineTo(210, 164); a.fill(); fill(a, "#e9e3cf", 86, 140, 84, 56); fill(a, "#1d3f63", 116, 160, 24, 36); dot(a, 178, 66, 9, "#e9e3cf"); });
      }
      if (name === "screens") {
        fill(a, "#000"); fill(b, "#808080"); const at = (k, w) => { const i = SCREENS.indexOf(k); a.save(); a.translate(i % 2 * 512, (i >> 1) * 512); a.beginPath(); a.rect(0, 0, 512, 512); a.clip(); w(); a.restore(); };
        at("desk", () => { const G = a.createLinearGradient(0, 0, 0, 512); G.addColorStop(0, "#cfe4f6"); G.addColorStop(1, "#8fb6da"); fill(a, G, 0, 0, 512, 512); fill(a, "#2b5c94", 0, 0, 512, 34); fill(a, "#f4f8fb", 26, 60, 280, 200); fill(a, "#2b5c94", 26, 60, 280, 26); fill(a, "#f4f8fb", 330, 60, 156, 420); fill(a, "#e2ecf4", 26, 284, 280, 196); a.fillStyle = "#4c6f92"; for (let i = 0; i < 13; i++) a.fillRect(42, 104 + i * 11, 60 + r() * 180, 4); for (let i = 0; i < 32; i++) a.fillRect(344, 80 + i * 12, 30 + r() * 90, 4); a.strokeStyle = "#c8502c"; a.lineWidth = 5; a.beginPath(); for (let i = 0; i < 30; i++) a.lineTo(40 + i * 8.6, 390 - Math.sin(i * .5) * 40 * Math.exp(-i * .05) - i); a.stroke(); });
        at("keyboard", () => { fill(a, "#17181b", 0, 0, 512, 512); for (let y = 0; y < 6; y++) for (let x = 0; x < 15; x++) { const w = y === 5 && x > 3 && x < 9; if (w && x > 4) continue; a.fillStyle = "#2c2e33"; a.beginPath(); a.roundRect(14 + x * 32.4, 20 + y * 42, w ? 156 : 27, 34, 5); a.fill(); a.fillStyle = "#8d9096"; if (!w) a.fillRect(20 + x * 32.4, 28 + y * 42, 6, 8); } a.fillStyle = "#0e0f11"; a.beginPath(); a.roundRect(170, 300, 170, 150, 8); a.fill(); });
        at("tape", () => { const G = a.createLinearGradient(0, 0, 0, 512); G.addColorStop(0, "#fff2f8"); G.addColorStop(.56, "#ffd9ee"); G.addColorStop(.6, "#f184dc"); G.addColorStop(1, "#ef8be0"); fill(a, G, 0, 0, 512, 512); for (let i = 0; i < 60; i++) fill(a, "rgba(255,255,255,.12)", 0, r() * 512, 512, 3); });
        at("radio", () => { fill(a, "#0b1a1a", 0, 0, 512, 512); a.fillStyle = "#e08a5a"; for (let i = 0; i < 34; i++) a.fillRect(24 + i * 14, 360, 9, -30 - Math.abs(Math.sin(i * .7)) * 170 * r()); a.font = "700 60px Caretaker"; a.textAlign = "left"; a.fillText("NO LINK", 40, 90); });
      }
      a.getImageData(0, 0, 1, 1); await wait?.(n); b.getImageData(0, 0, 1, 1); await wait?.(n); // the browser really draws when it is asked for a dot: one picture at a time, so that the page can answer in between
      const p = a.getImageData(0, 0, S, S).data, h = b.getImageData(0, 0, S, S).data, o = S * S * 4 * n; for (let i = 0; i < p.length; i += 4) { out[o + i] = p[i]; out[o + i + 1] = p[i + 1]; out[o + i + 2] = p[i + 2]; out[o + i + 3] = h[i]; }
      await wait?.(n);
    }
    return out;
  }
  return { NAMES, PIC, cell, part, paint };
})();
if (typeof module === "object") module.exports = Pictures;
