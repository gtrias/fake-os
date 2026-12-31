// CUTAWAY: the pen. Draws flat measures on a panel that the frame shows at an angle, and the letters of the slates.
"use strict";
const PEN = (() => {
  /** The same "random" numbers on every visit. */
  const dice = (seed) => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /** A panel: four corners in the picture (clockwise from top left) and its own flat size. */
  function panel(q, w, h) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
    const det = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / det, k = (dx1 * sy - sx * dy1) / det;
    const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
    const at = (x, y) => { const u = x / w, v = y / h, z = g * u + k * v + 1; return [(a * u + b * v + x0) / z, (d * u + e * v + y0) / z]; };
    const me = {
      w, h, at,
      /** Path through flat points. */
      path(c, pts) { c.beginPath(); pts.forEach((p, i) => { const [x, y] = at(p[0], p[1]); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); },
      /** Rectangle with round corners. */
      rect(c, x, y, rw, rh, r = 0) {
        const pts = [];
        for (const [cx, cy, from] of [[x + r, y + r, 2], [x + rw - r, y + r, 3], [x + rw - r, y + rh - r, 0], [x + r, y + rh - r, 1]]) for (let i = 0; i <= (r ? 5 : 0); i++) { const t = (from + i / 5) * Math.PI / 2; pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); }
        me.path(c, pts);
      },
      circle(c, x, y, r) { const pts = []; for (let i = 0; i < 24; i++) { const t = i / 12 * Math.PI; pts.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); } me.path(c, pts); },
      line(c, ...pts) { c.beginPath(); pts.forEach((p, i) => { const [x, y] = at(p[0], p[1]); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); },
      /** Draws something flat as if it lay on the panel: work gets (0, 0) at the given point. */
      lie(c, x, y, work) {
        const o = at(x, y), i = at(x + 1, y), j = at(x, y + 1);
        c.save(); c.transform(i[0] - o[0], i[1] - o[1], j[0] - o[0], j[1] - o[1], o[0], o[1]); work(c); c.restore();
      },
      box(x, y, rw, rh) { const p = [at(x, y), at(x + rw, y), at(x + rw, y + rh), at(x, y + rh)], xs = p.map((v) => v[0]), ys = p.map((v) => v[1]); const l = Math.min(...xs), t = Math.min(...ys); return [l, t, Math.max(...xs) - l, Math.max(...ys) - t]; },
    };
    return me;
  }

  const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
  const round = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const ramp = (c, x0, y0, x1, y1, ...stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const glow = (c, x, y, r, color, power = 1) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, "transparent"); c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = power; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };

  /** A board of wood: long streaks from side to side, or from top to bottom. */
  function wood(c, pts, color, { up = false, seed = 1, dark = .34, light = .13 } = {}) {
    const r = dice(seed), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), l = Math.min(...xs), t = Math.min(...ys), w = Math.max(...xs) - l, h = Math.max(...ys) - t;
    c.save(); poly(c, pts); c.fillStyle = color; c.fill(); c.clip();
    const n = Math.min(260, Math.round((up ? w : h) * 1.1)), long = up ? h : w;
    for (let i = 0; i < n; i++) {
      const at = r(), from = r() * long * .8, len = long * (.15 + r() * .8), bend = (r() - .5) * 5;
      c.strokeStyle = r() < .68 ? `rgba(12,6,8,${dark * r()})` : `rgba(255,214,170,${light * r()})`; c.lineWidth = .5 + r() * 1.7;
      c.beginPath();
      if (up) { const x = l + at * w; c.moveTo(x, t + from); c.quadraticCurveTo(x + bend, t + from + len / 2, x + bend / 2, t + from + len); } else { const y = t + at * h; c.moveTo(l + from, y); c.quadraticCurveTo(l + from + len / 2, y + bend, l + from + len, y + bend / 2); }
      c.stroke();
    }
    c.restore();
  }
  /** Small spots of wear or dust inside a path that is already clipped. */
  function dust(c, x, y, w, h, n, seed, color = "rgba(0,0,0,.1)", size = 1.6) { const r = dice(seed); c.fillStyle = color; for (let i = 0; i < n; i++) { const s = r() * size; c.fillRect(x + r() * w, y + r() * h, s, s); } }

  /* Slate letters: our own, 5 x 7 points, drawn as thick connected strokes. */
  const L = {
    A: "0E11111F111111", B: "1E11111E11111E", C: "0E11101010110E", D: "1E11111111111E", E: "1F10101E10101F", F: "1F10101E101010", G: "0E11101711110F", H: "1111111F111111", I: "0E04040404040E", J: "0702020202120C", K: "11121418141211", L: "1010101010101F", M: "111B1515111111", N: "11191513111111",
    O: "0E11111111110E", P: "1E11111E101010", Q: "0E11111115120D", R: "1E11111E141211", S: "0F10100E01011E", T: "1F040404040404", U: "1111111111110E", V: "11111111110A04", W: "11111115151B11", X: "11110A040A1111", Y: "11110A04040404", Z: "1F01020408101F",
    0: "0E11131519110E", 1: "040C040404040E", 2: "0E11010204081F", 3: "1F02040201110E", 4: "02060A121F0202", 5: "1F101E0101110E", 6: "0608101E11110E", 7: "1F010204080808", 8: "0E11110E11110E", 9: "0E11110F01020C", ":": "00040400040400", ".": "00000000000404", "'": "04040000000000", "-": "0000000E000000", "/": "01010204081010", "!": "04040404040004", "?": "0E110102040004", ",": "00000000040408", "&": "0C12140814120D",
  };
  function letters(c, text, x, y, size, color, align = "left") {
    const u = size / 7, step = u * 6.2; let left = align === "center" ? x - (text.length * step - u * 1.2) / 2 : x; c.fillStyle = color;
    for (const ch of text) { const g = L[ch]; if (g) for (let row = 0; row < 7; row++) { const bits = parseInt(g.slice(row * 2, row * 2 + 2), 16); for (let k = 0; k < 5; k++) if (bits >> (4 - k) & 1) { let run = 1; while (k + run < 5 && bits >> (4 - k - run) & 1) run++; c.fillRect(left + k * u, y + row * u, run * u + .3, u * 1.08); k += run; } } left += step; }
  }
  const known = (text) => [...text].every((ch) => ch === " " || L[ch]);
  return { dice, mix, clamp, panel, poly, round, ramp, glow, wood, dust, letters, known };
})();
if (typeof module !== "undefined") module.exports = PEN;
