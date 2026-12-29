/* Lettering of SLACKWATER: square letters of one stroke, drawn for this tribute.
   Each pair is a point on a grid 8 wide and 12 high (0 at the top, c is the base line, g the foot of a "g"). */
const LETTERS = (() => {
  const SHAPES = {
    A: "0c033050838c 0787", B: "000c6c8a886606 6684826000", C: "826020020a2c6c8a", D: "000c5c89835000", E: "80000c8c 0666", F: "80000c 0666", G: "826020020a2c6c8a8757", H: "000c 808c 0686",
    I: "1070 1c7c 404c", J: "808a6c2c0a08", K: "000c 802606 268c", L: "000c8c", M: "0c0045808c", N: "0c008c80", O: "2060828a6c2c0a0220", P: "0c006082856707", Q: "2060828a6c2c0a0220 598c", R: "0c006082856707 478c",
    S: "82602002042666888a6c2c0a", T: "0080 404c", U: "000a2c6c8a80", V: "004c80", W: "000c478c80", X: "008c 800c", Y: "004580 454c", Z: "00800c8c",
    a: "1464868c 8727090a2c6c8a", b: "000c6c8a866404", c: "866424060a2c6c8a", d: "808c2c0a062484", e: "0888866424060a2c7c", f: "8050323c 1474", g: "8424060a2c8c 848e6g1g", h: "000c 062464868c", i: "24444c 1c7c 4041", j: "34646e4g1g 6061", k: "000c 8408 378c",
    l: "20404c 1c7c", m: "0c0434464c 4664868c", n: "0c04 062464868c", o: "2464868a6c2c0a0624", p: "0g0464868a6c0c", q: "8g8424060a2c8c", r: "0c04 07346485", s: "8564240628688a6c2c0b", t: "303a5c7c 1474", u: "040a2c6c8a 848c", v: "044c84", w: "042c476c84", x: "048c 840c", y: "044c 844c2g0g", z: "04840c8c",
    0: "2060828a6c2c0a0220 7319", 1: "13404c 1c7c", 2: "02206082840c8c", 3: "02206082846636 66888a6c2c0a", 4: "6c600888", 5: "80000565878a6c2c0a", 6: "826020020a2c6c8a886606", 7: "0080464c", 8: "260402206082846626080a2c6c8a8866", 9: "0a2c6c8a82602002042686",
    ".": "3b5b5c3c3b", ",": "4b4c3e", ":": "434454 494a5a", "-": "1676", "+": "4349 1676", "/": "800c", "%": "800c 0020220200 6a8a8c6c6a", "(": "60323a6c", ")": "20525a2c", "[": "70303c7c", "]": "10505c1c", "?": "02206082844748 4b4c", "!": "4048 4b4c", "'": "4043", "’": "4043", "=": "1474 1878"
  };
  const N = (c) => parseInt(c, 36), strokes = {};
  for (const [k, s] of Object.entries(SHAPES)) strokes[k] = s.split(" ").map((p) => Array.from({ length: p.length / 2 }, (_, i) => [N(p[2 * i]), N(p[2 * i + 1])]));
  const thin = { I: [[[4, 0], [4, 12]]], 1: [[[1, 3], [4, 0], [4, 12]]] };

  /* Width of a letter, when each has its own: the line with the name of the ship. */
  const own = (ch) => ch === " " ? .3 : ch === "I" ? .06 : ch === "1" ? .3 : ch === "-" ? .5 : /[MW]/.test(ch) ? .82 : .66;

  /* Text with cap height `cap`. With `step` every letter takes the same room; without it, its own. */
  const width = (text, cap, step) => step ? text.length * step - step * .29 : [...text].reduce((w, ch) => w + (own(ch) + .2) * cap, -.2 * cap);
  const draw = (c, text, x, y, { cap = 12, step = cap * 1.1, own: loose = false, align = "left", color = "#d8d8d8", weight = Math.max(1, cap * .15), glow = .16, back = true } = {}) => {
    const w = width(text, cap, loose ? 0 : step);
    if (align === "right") x -= w; else if (align === "center") x -= w / 2;
    const ky = cap / 12;
    c.beginPath();
    for (const ch of text) {
      const kx = loose ? own(ch) * cap / 8 : step * .71 / 8, shape = (loose && thin[ch]) || strokes[ch];
      if (shape) for (const line of shape) {
        const from = loose && ch === "I" ? x - 4 * kx : x;
        line.forEach(([px, py], i) => i ? c.lineTo(from + px * kx, y + py * ky) : c.moveTo(from + px * kx, y + py * ky));
      }
      x += loose ? (own(ch) + .2) * cap : step;
    }
    c.lineJoin = c.lineCap = "round"; c.strokeStyle = color;
    if (glow && back) { c.strokeStyle = "rgba(0,0,12,.3)"; c.lineWidth = weight * 5; c.stroke(); c.strokeStyle = color; }
    if (glow) { c.globalAlpha *= glow; c.lineWidth = weight * 3.4; c.stroke(); c.globalAlpha /= glow; }
    c.lineWidth = weight; c.stroke();
    return w;
  };
  const wrap = (text, room) => { const out = [""]; for (const word of text.split(" ")) { const last = out[out.length - 1]; if ((last + " " + word).trim().length > room) out.push(word); else out[out.length - 1] = (last + " " + word).trim(); } return out; };
  return { draw, width, wrap, strokes };
})();
if (typeof module !== "undefined") module.exports = LETTERS;
