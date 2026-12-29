"use strict";
/* NIGHTJAR — a pen for the lit screens: warm white and dark red lines on black, with the soft halo of the design.
   Every screen draws in the pixels of its frame; the pen puts them into a canvas of any size. */
window.PEN = (() => {
  const WHITE = "#f6f3e6", SOFT = "#c9c6bb", GREY = "#a19f9a", DIM = "#8b8983", KEY = "#a4a4a2", INK = "#454441", RED = "#a01e1e", BLOOD = "#6e0b0b", FACE = '"Deck", "Saira", "DIN Alternate", sans-serif';
  const fonts = new Map(), RAD = Math.PI / 180; let capOf = 0;
  const cap = (g) => { if (!capOf) { g.font = `500 100px ${FACE}`; capOf = g.measureText("H").actualBoundingBoxAscent / 100 || .7; } return capOf; };
  const width = (g, key, s) => { let m = fonts.get(key); if (!m) fonts.set(key, m = new Map()); let w = m.get(s); if (w === undefined) m.set(s, w = g.measureText(s).width / 10); return w; };
  const make = (canvas) => {
    const g = canvas.getContext("2d"), halo = [document.createElement("canvas"), document.createElement("canvas")], hg = halo.map((c) => c.getContext("2d")); let U = 1, W = 1, H = 1;
    const p = { g, WHITE, SOFT, GREY, DIM, KEY, INK, RED, BLOOD, RAD,
      /* The frame's pixels [x, y, w, h] fill the canvas. */
      begin(x, y, w, h, clear = "#000") { W = canvas.width; H = canvas.height; U = Math.min(W / w, H / h); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; if (clear) { g.fillStyle = clear; g.fillRect(0, 0, W, H); } else g.clearRect(0, 0, W, H); g.setTransform(U, 0, 0, U, (W - w * U) / 2 - x * U, (H - h * U) / 2 - y * U); g.lineCap = "butt"; g.lineJoin = "miter"; return U; },
      get unit() { return U; },
      alpha(a) { g.globalAlpha = a; return p; }, 
      line(pts, w = 2, c = WHITE, close = false) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); if (close) g.closePath(); g.lineWidth = Math.max(w, .7 / U); g.strokeStyle = c; g.stroke(); return p; },
      fill(pts, c = WHITE) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = c; g.fill(); return p; },
      box(x, y, w, h, s = 2.5, c = GREY, f = null) { if (f) { g.fillStyle = f; g.fillRect(x, y, w, h); } if (s) { g.lineWidth = Math.max(s, .7 / U); g.strokeStyle = c; g.strokeRect(x + s / 2, y + s / 2, w - s, h - s); } return p; },
      /* Angles in degrees, clockwise from the top, as on a dial. */
      arc(x, y, r, a = 0, b = 360, w = 2, c = WHITE, dash = null) { g.beginPath(); g.arc(x, y, r, (a - 90) * RAD, (b - 90) * RAD); g.lineWidth = Math.max(w, .7 / U); g.strokeStyle = c; if (dash) g.setLineDash(dash); g.stroke(); if (dash) g.setLineDash([]); return p; },
      band(x, y, r0, r1, a, b, c = WHITE) { g.beginPath(); g.arc(x, y, r1, (a - 90) * RAD, (b - 90) * RAD); g.arc(x, y, r0, (b - 90) * RAD, (a - 90) * RAD, true); g.closePath(); g.fillStyle = c; g.fill(); return p; },
      disc(x, y, r, c = WHITE) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); return p; },
      ray(x, y, a, r0, r1, w = 2, c = WHITE) { const s = Math.sin(a * RAD), k = -Math.cos(a * RAD); return p.line([x + s * r0, y + k * r0, x + s * r1, y + k * r1], w, c); },
      /* Many rays in one stroke. */
      rays(x, y, list, r0, r1, w, c) { g.beginPath(); for (const a of list) { const s = Math.sin(a * RAD), k = -Math.cos(a * RAD); g.moveTo(x + s * r0, y + k * r0); g.lineTo(x + s * r1, y + k * r1); } g.lineWidth = Math.max(w, .7 / U); g.strokeStyle = c; g.stroke(); return p; },
      ticks(list, w, c) { g.beginPath(); for (const [a, b, e, f] of list) { g.moveTo(a, b); g.lineTo(e, f); } g.lineWidth = Math.max(w, .7 / U); g.strokeStyle = c; g.stroke(); return p; },
      chevron(x, y, w, h, dir, s = 3, c = RED) { const [a, b] = [w / 2, h / 2]; return p.line({ up: [x - a, y + b, x, y - b, x + a, y + b], down: [x - a, y - b, x, y + b, x + a, y - b], right: [x - a, y - b, x + a, y, x - a, y + b], left: [x + a, y - b, x - a, y, x + a, y + b] }[dir], s, c); },
      /* Text by the height of its capitals; y is their middle. gap: more room between letters. */
      text(s, x, y, h, { a = "l", w = 500, c = WHITE, gap = 0, rot = 0 } = {}) {
        s = String(s); const size = h / cap(g), key = `${w} ${Math.round(size * 100) / 100}`; g.font = `${w} ${size * 10}px ${FACE}`; let total = 0; if (gap) { for (const ch of s) total += width(g, key, ch) + gap; total -= gap; } else total = width(g, key, s);
        g.font = `${w} ${size}px ${FACE}`; g.fillStyle = c; if (rot) { g.save(); g.translate(x, y); g.rotate(rot * RAD); x = y = 0; } let q = a === "l" ? x : a === "c" ? x - total / 2 : x - total; if (gap) for (const ch of s) { g.fillText(ch, q, y + h / 2); q += width(g, key, ch) + gap; } else g.fillText(s, q, y + h / 2); if (rot) g.restore(); return total; },
      /* Letters along a circle, from the middle angle. */
      curve(s, x, y, r, mid, h, { w = 500, c = WHITE, gap = 1 } = {}) { const size = h / cap(g), key = `${w} ${Math.round(size * 100) / 100}`; g.font = `${w} ${size * 10}px ${FACE}`; const ws = [...s].map((ch) => width(g, key, ch) + gap), all = ws.reduce((a, b) => a + b, 0); g.font = `${w} ${size}px ${FACE}`; g.fillStyle = c; let a = mid - all / r / RAD / 2; [...s].forEach((ch, i) => { const m = a + ws[i] / r / RAD / 2; g.save(); g.translate(x + Math.sin(m * RAD) * r, y - Math.cos(m * RAD) * r); g.rotate(m * RAD); g.fillText(ch, -(ws[i] - gap) / 2, h / 2); g.restore(); a += ws[i] / r / RAD; }); return p; },
      /* The halo: the picture again, small and soft, only where it is brighter than what is there. */
      glow(near = .5, far = .4) { let from = canvas; halo.forEach((c, i) => { const k = i ? 4 : 3, w = Math.max(1, Math.round(from.width / k)), h = Math.max(1, Math.round(from.height / k)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else hg[i].clearRect(0, 0, w, h); hg[i].imageSmoothingQuality = "medium"; hg[i].drawImage(from, 0, 0, w, h); from = c; }); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "lighten"; g.globalAlpha = near; g.drawImage(halo[0], 0, 0, W, H); g.globalAlpha = far; g.drawImage(halo[1], 0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; return p; },
    };
    return p;
  };
  return { make, WHITE, RED };
})();
