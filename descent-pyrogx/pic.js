"use strict";
/* The picture of SHAFTLINE: 320 x 200 dots, as in the frames, with its own small letters. */
((root) => {
const W = 320, H = 200;
const col = (hex) => { const n = parseInt(hex.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
/* The same dot always gets the same number, so the grain does not crawl. */
const grain = (x, y, seed = 0) => { let h = (x | 0) * 374761393 + (y | 0) * 668265263 + seed * 1442695041 | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const mix = (seed, ...hex) => { const list = hex.map((h) => typeof h === "string" ? col(h) : h); return (x, y) => list[grain(x, y, seed) * list.length | 0]; };

/* Letters of our own: five dots high, one hexadecimal figure for a row; "w" in front when a sign is not four wide. */
const LETTERS = {};
const sign = (ch, w, rows) => { LETTERS[ch] = { w, rows }; };
for (const [ch, s] of Object.entries({ A: "69F99", B: "E9E9E", C: "78887", D: "E999E", E: "F8E8F", F: "F8E88", G: "78B97", H: "99F99", J: "31196", K: "9ACA9", L: "8888F", N: "9DB99", O: "69996", P: "E9E88", Q: "699A5", R: "E9EA9", S: "7861E", U: "99996", X: "99699", Z: "F168F", 0: "69996", 2: "E168F", 3: "E161E", 4: "99F11", 5: "F8E1E", 6: "78E96", 7: "F1244", 8: "69696", 9: "6971E", "?": "E1604", _: "0000F", "/": "11248" })) sign(ch, 4, [...s].map((c) => parseInt(c, 16)));
for (const [ch, s] of Object.entries({ I: "72227", T: "72222", 1: "26227", "-": "00700", "+": "02720" })) sign(ch, 3, [...s].map((c) => parseInt(c, 16)));
sign("M", 5, [17, 27, 21, 17, 17]); sign("W", 5, [17, 17, 21, 27, 17]); sign("V", 5, [17, 17, 10, 10, 4]); sign("Y", 5, [17, 10, 4, 4, 4]);
for (const [ch, s] of Object.entries({ ".": "00001", ":": "01010", "'": "11000", "!": "11101" })) sign(ch, 1, [...s].map(Number));
sign(",", 2, [0, 0, 0, 1, 2]);
const SPACE = 3;
const width = (s) => { let w = 0; for (const ch of s) w += (ch === " " ? SPACE : LETTERS[ch].w) + 1; return w - 1; };

class Pic {
  constructor(w = W, h = H) { this.w = w; this.h = h; this.px = new Uint32Array(w * h); }
  dot(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = typeof c === "function" ? c(x, y) : c; }
  rect(x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.dot(i, j, c); }
  frame(x, y, w, h, c) { this.rect(x, y, w, 1, c); this.rect(x, y + h - 1, w, 1, c); this.rect(x, y, 1, h, c); this.rect(x + w - 1, y, 1, h, c); }
  /* A filled shape; corners as x, y, x, y … A dot is in when its middle is in. */
  poly(q, c) {
    const n = q.length / 2; let top = Infinity, low = -Infinity; for (let i = 1; i < q.length; i += 2) { top = Math.min(top, q[i]); low = Math.max(low, q[i]); }
    for (let y = Math.max(0, Math.floor(top)); y <= Math.min(this.h - 1, low); y++) {
      const m = y + .5, cut = []; for (let i = 0; i < n; i++) { const a = i * 2, b = (i + 1) % n * 2, y0 = q[a + 1], y1 = q[b + 1]; if (y0 <= m !== y1 <= m) cut.push(q[a] + (m - y0) / (y1 - y0) * (q[b] - q[a])); }
      cut.sort((a, b) => a - b); for (let i = 0; i + 1 < cut.length; i += 2) for (let x = Math.ceil(cut[i] - .5); x + .5 < cut[i + 1]; x++) this.dot(x, y, c);
    }
  }
  line(c, ...q) { for (let k = 0; k + 3 < q.length; k += 2) { const [x0, y0, x1, y1] = q.slice(k, k + 4), n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) this.dot(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); } }
  oval(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) this.dot(x, y, c); }
  text(s, x, y, c, at = 0) {
    x = Math.round(x - width(s) * at); for (const ch of s) { if (ch === " ") { x += SPACE + 1; continue; } const g = LETTERS[ch]; for (let j = 0; j < 5; j++) for (let i = 0; i < g.w; i++) if (g.rows[j] >> g.w - 1 - i & 1) this.dot(x + i, y + j, c); x += g.w + 1; }
    return x;
  }
}
/* Breaks a text into lines of at most n dots. */
const wrap = (s, n) => { const out = []; let line = ""; for (const w of s.split(" ")) { const t = line ? line + " " + w : w; if (line && width(t) > n) { out.push(line); line = w; } else line = t; } out.push(line); return out; };

root.PIC = { W, H, Pic, col, mix, grain, width, wrap, LETTERS };
if (typeof module !== "undefined") module.exports = root.PIC;
})(typeof window !== "undefined" ? window : globalThis);
