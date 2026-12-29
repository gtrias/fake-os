/* SKYGLASS — lettering. Square capitals with round corners, drawn as strokes for this page after the proportions seen on the frames.
   A letter is 10 high. Points of a stroke are "x,y"; "!" keeps a corner sharp; "@" closes the stroke; "|" begins another one. */
"use strict";
(function (root) {
  const GLYPHS = {
    A: [6.6, "0,10 2.3,0! 4.3,0! 6.6,10|.8,6.8 5.8,6.8"], B: [6, "@0,0! 5.6,0 5.6,4.3 4.9,4.8! 6,5.4 6,10 0,10!|0,4.8 5,4.8"], C: [5.8, "5.8,2.7 5.8,0 0,0 0,10 5.8,10 5.8,7.3"], D: [6.1, "@0,0! 6.1,0 6.1,10 0,10!"],
    E: [5, "5,0 0,0! 0,10! 5,10|0,4.9 4.4,4.9"], F: [4.8, "4.8,0 0,0! 0,10|0,5 4.2,5"], G: [6, "6,2.6 6,0 0,0 0,10 6,10 6,5.3! 3.6,5.3"], H: [6.1, "0,0 0,10|6.1,0 6.1,10|0,4.9 6.1,4.9"], I: [0, "0,0 0,10"], J: [4.8, "4.8,0 4.8,10 0,10 0,7.4"],
    K: [5.9, "0,0 0,10|5.6,0 1.6,4.9! 0,4.9|1.6,4.9 5.9,10"], L: [4.7, "0,0 0,10! 4.7,10"], M: [7.6, "0,10 0,0! 3.8,6.2! 7.6,0! 7.6,10"], N: [6.3, "0,10 0,0! 6.3,10! 6.3,0"], O: [6.1, "@0,0 6.1,0 6.1,10 0,10"], P: [5.8, "0,10 0,0! 5.8,0 5.8,5.7 0,5.7"],
    Q: [6.1, "@0,0 6.1,0 6.1,10 0,10|3.8,7.4 6.6,11.4"], R: [5.9, "0,10 0,0! 5.7,0 5.7,5.3 0,5.3|3.1,5.3 5.9,10"], S: [5.7, "5.7,2.5 5.7,0 0,0 0,4.9 5.7,4.9 5.7,10 0,10 0,7.5"], T: [5.8, "0,0 5.8,0|2.9,0 2.9,10"], U: [6.1, "0,0 0,10 6.1,10 6.1,0"], V: [6.2, "0,0 3.1,10! 6.2,0"],
    W: [8.8, "0,0 2,10! 4.4,1.6! 6.8,10! 8.8,0"], X: [6, "0,0 6,10|6,0 0,10"], Y: [6, "0,0 3,5.2! 6,0|3,5.2 3,10"], Z: [5.7, "0,0 5.7,0! 0,10! 5.7,10"],
    0: [5.9, "@0,0 5.9,0 5.9,10 0,10"], 1: [2, "0,1.7 2,0! 2,10"], 2: [5.7, "0,2.4 0,0 5.7,0 5.7,4.7 0,6.8 0,10! 5.7,10"], 3: [5.6, "0,2.2 0,0 5.6,0 5.6,10 0,10 0,7.8|1.6,4.9 5.6,4.9"], 4: [6, "4.6,10 4.6,0! 0,7.3! 6,7.3"], 5: [5.7, "5.3,0 .2,0! 0,4.4! 5.7,4.4 5.7,10 0,10 0,7.8"],
    6: [5.7, "5.5,2.2 5.5,0 0,0 0,10 5.7,10 5.7,4.6 0,4.6"], 7: [5.5, "0,0 5.5,0! 1.8,10"], 8: [5.7, "@.2,0 5.5,0 5.5,4.8 .2,4.8|@0,4.8 5.7,4.8 5.7,10 0,10"], 9: [5.7, "5.7,5.4 0,5.4 0,0 5.7,0 5.7,10 .2,10 .2,7.8"],
    " ": [1.6, ""], "-": [2.8, "0,5.3 2.8,5.3"], "–": [4.6, "0,5.3 4.6,5.3"], "−": [4, "0,5.3 4,5.3"], ".": [.2, "0,9.8 .2,9.8"], ",": [.5, ".5,9.5 0,11.6"], ":": [.2, "0,3.2 .2,3.2|0,8.6 .2,8.6"], "%": [8, "@0,0 2.7,0 2.7,3.9 0,3.9|@5.3,6.1 8,6.1 8,10 5.3,10|6.7,0 1.3,10"],
    "'": [0, "0,0 0,2.4"], "’": [.3, ".3,0 0,2.4"], "‘": [.3, "0,0 .3,2.4"], "°": [2.2, "@0,0 2.2,0 2.2,2.2 0,2.2"], "/": [4, "4,-.6 0,10.6"], "+": [4.6, "0,5 4.6,5|2.3,2.7 2.3,7.3"], "(": [1.7, "1.7,-.8 0,1.6 0,8.4 1.7,10.8"], ")": [1.7, "0,-.8 1.7,1.6 1.7,8.4 0,10.8"], "[": [1.8, "1.8,-.8 0,-.8! 0,10.8! 1.8,10.8"], "]": [1.8, "0,-.8 1.8,-.8! 1.8,10.8! 0,10.8"],
    "?": [5.4, "0,2.4 0,0 5.4,0 5.4,5.2 2.6,5.2 2.6,7.2|2.6,9.8 2.8,9.8"], "!": [.2, "0,0 0,7|0,9.8 .2,9.8"], "&": [6.6, "6.4,10 1.4,3.6 1.4,0 4.6,0 4.6,3.4 0,5.6 0,10 5,10 6,6"], "_": [5, "0,10 5,10"], "=": [4, "0,3.6 4,3.6|0,6.8 4,6.8"], "»": [5, "0,2.6 2.2,5.2! 0,7.8|2.8,2.6 5,5.2! 2.8,7.8"], "·": [.2, "0,5.2 .2,5.2"], "#": [6, "1.6,0 1,10|5,0 4.4,10|0,3.2 6,3.2|0,6.8 6,6.8"],
  };
  const GAP = 2.75, R = 1.9, made = new Map();
  const outline = (text) => text.split("|").filter(Boolean).map((s) => { const closed = s[0] === "@"; return { closed, points: s.replace("@", "").split(" ").map((q) => { const sharp = q.endsWith("!"), [x, y] = q.replace("!", "").split(",").map(Number); return { x, y, sharp }; }) }; });
  function path(c) {
    let p = made.get(c); if (p) return p; p = new Path2D();
    for (const { closed, points: q } of outline(GLYPHS[c][1])) {
      const n = q.length, start = closed ? { x: (q[0].x + q[1].x) / 2, y: (q[0].y + q[1].y) / 2 } : q[0]; p.moveTo(start.x, start.y);
      for (let i = 1; i < (closed ? n + 1 : n - 1); i++) { const a = q[i % n], b = q[(i + 1) % n]; if (a.sharp) p.lineTo(a.x, a.y); else p.arcTo(a.x, a.y, b.x, b.y, R); }
      if (closed) p.closePath(); else p.lineTo(q[n - 1].x, q[n - 1].y);
    }
    made.set(c, p); return p;
  }
  const glyph = (c) => GLYPHS[c] ? c : "?";
  /* width in units of the size (height of a capital) */
  const measure = (s, size, squeeze = 1) => { let w = 0; for (const c of s) w += GLYPHS[glyph(c)][0] + GAP; return Math.max(0, w - GAP) * size / 10 * squeeze; };

  const sprites = new Map();
  /* x, y: the upper left corner of the capitals. o: size, weight (of a 10 high letter), fill, align, fit (width to fill), glow, squeeze */
  function write(g, s, x, y, o = {}) {
    s = String(s).toUpperCase(); const size = o.size ?? 10, weight = o.weight ?? 1.25; let squeeze = o.squeeze ?? .93; if (o.fit) squeeze = o.fit / measure(s, size); const w = measure(s, size, squeeze);
    if (o.align === "right") x -= w; else if (o.align === "center") x -= w / 2; if (!s.trim()) return w;
    const k = g.getTransform().a, fill = o.fill ?? "#d8e0c8", key = `${s}|${size}|${weight}|${fill}|${k.toFixed(3)}|${squeeze.toFixed(3)}|${o.glow || 0}`; let c = sprites.get(key);
    if (!c) {
      const pad = size * .22 + (o.glow || 0) * 1.6; c = document.createElement("canvas"); c.pad = pad; c.width = Math.ceil((w + pad * 2) * k) + 1; c.height = Math.ceil((size * 1.2 + pad * 2) * k) + 1; const q = c.getContext("2d"), u = size / 10 * k; if (o.glow) { q.shadowColor = fill; q.shadowBlur = o.glow * k; }
      q.strokeStyle = fill; q.lineCap = "butt"; q.lineJoin = "round"; let at = pad * k; for (const ch of s) { const e = glyph(ch); q.setTransform(u * squeeze, 0, 0, u, at, pad * k); q.lineWidth = weight; if (".:!,?·".includes(e)) q.lineCap = "square"; q.stroke(path(e)); q.lineCap = "butt"; at += (GLYPHS[e][0] + GAP) * u * squeeze; }
      sprites.set(key, c); if (sprites.size > 700) sprites.delete(sprites.keys().next().value);
    }
    g.drawImage(c, x - c.pad, y - c.pad, c.width / k, c.height / k); return w;
  }
  root.TYPE = { write, measure, GLYPHS };
  if (typeof module !== "undefined") module.exports = root.TYPE;
})(typeof window === "undefined" ? globalThis : window);
