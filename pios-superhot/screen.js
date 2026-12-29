"use strict";
/* CALAIX: the tube. A page of characters, each cell bent into its place on the glass, with
   its halo. The bend and the light are measured on the stills (docs/pios-superhot.md). */
const WHITE = 1, GREY = 2, RED = 3, DARK = 4, ALARM = 5; // ALARM: red where no red light helps it
class Tube {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext("2d", { alpha: false }); this.glow = 1; this.curve = 1;
    this.small = {}; for (const k of ["dots", "near", "far", "side", "side2"]) { const c = document.createElement("canvas"); this.small[k] = c.getContext("2d", { alpha: false }); }
    this.atlas = Tube.letters(); this.page(64, 24);
  }
  /** Every glyph in every colour, four px to a dot. */
  static letters() {
    const keys = Object.keys(FONT), D = 4, w = 8 * D, h = 16 * D, gap = 4, out = { at: {}, w, h };
    const colours = { [WHITE]: "#fbffff", [GREY]: "#afc0c6", [RED]: "#9c011e", [DARK]: "#5b6a70", [ALARM]: "#cf0a2c" };
    out.maps = {};
    keys.forEach((k, i) => { out.at[k] = [(i % 16) * (w + gap) + gap, Math.floor(i / 16) * (h + gap) + gap]; });
    for (const [id, colour] of Object.entries(colours)) {
      const c = document.createElement("canvas"); c.width = 16 * (w + gap) + gap; c.height = Math.ceil(keys.length / 16) * (h + gap) + gap;
      const g = c.getContext("2d"); g.fillStyle = colour;
      for (const k of keys) { const [X, Y] = out.at[k], fat = k === "▓" ? .7 : k === "▒" ? .35 : k === "░" ? 0 : .4; FONT[k].forEach((bits, y) => { for (let x = 0; x < 8; x++) if (bits & (128 >> x)) g.fillRect(X + x * D - fat, Y + y * D - fat, D + 2 * fat, D + 2 * fat); }); }
      out.maps[id] = c;
    }
    return out;
  }
  /** A page of C × R cells. */
  page(C, R) { if (this.C === C && this.R === R) return; this.C = C; this.R = R; this.cells = Array.from({ length: C * R }, () => ({ ch: " ", ink: 0, back: 0 })); this.bands = []; this.over = null; if (this.w) this.fit(); }
  size(w, h) { this.w = this.canvas.width = Math.max(1, Math.round(w)); this.h = this.canvas.height = Math.max(1, Math.round(h)); this.fit(); }
  fit() {
    // The stills: 64 × 24 cells in the middle of 96 × 27.
    this.u = Math.min(this.w / (this.C + (this.C > 60 ? 2.5 : .6)), this.h / (2 * (this.R + (this.C > 60 ? 3 : .7))));
    const s = this.small, n = (k, w, h) => { s[k].canvas.width = Math.max(1, Math.round(w)); s[k].canvas.height = Math.max(1, Math.round(h)); s[k].imageSmoothingQuality = "high"; };
    const cols = this.w / this.u, rows = this.h / this.u / 2;
    n("dots", cols * 8, rows * 16); n("near", cols * 5, rows * 10); n("far", cols * 1.5, rows * 3); n("side", cols * 2, rows * 8); n("side2", cols * 2, rows * 8);
  }
  /** From the flat page, in cells from its middle, to the glass. Fitted to 282 points of the stills; the RMS error is .16 dots. */
  bend(x, y) {
    const X = x * 64 / this.C, Y = y * 24 / this.R, X2 = X * X, Y2 = Y * Y, k = this.curve * (this.C > 60 ? 1 : .6);
    const fx = .99433 - 2.398e-4 * Y2 + 2.61e-6 * X2 + 5.3e-9 * Y2 * Y2, fy = 1.00053 - 2.293e-5 * X2 + 4.18e-5 * Y2 - 1.3e-9 * X2 * X2;
    return [this.w / 2 + x * (1 + (fx - 1) * k) * this.u, this.h / 2 + y * (1 + (fy - 1) * k) * 2 * this.u];
  }
  /** The cell under a point of the canvas. */
  cell(px, py) {
    const tx = (px - this.w / 2) / this.u, ty = (py - this.h / 2) / this.u / 2; let x = tx, y = ty;
    for (let i = 0; i < 6; i++) { const [a, b] = this.bend(x, y); x -= (a - px) / this.u; y -= (b - py) / this.u / 2; }
    return [Math.floor(x + this.C / 2), Math.floor(y + this.R / 2)];
  }
  clear() { for (const c of this.cells) { c.ch = " "; c.ink = 0; c.back = 0; } this.bands = []; this.over = null; }
  set(c, r, ch, ink = WHITE, back) { if (c < 0 || r < 0 || c >= this.C || r >= this.R) return; const q = this.cells[r * this.C + c]; q.ch = FONT[ch] ? ch : " "; q.ink = ink; if (back !== undefined) q.back = back; }
  text(c, r, text, ink = WHITE) { [...text].forEach((ch, i) => this.set(c + i, r, ch, ink)); return c + [...text].length; }
  /** A red light behind some rows, across the whole glass. From and to in rows. */
  band(from, to, soft = .16) { this.bands.push([from, to, soft]); }
  box(c0, r0, c1, r1, ink = GREY, dashed = false) {
    const h = dashed ? "┄" : "─", v = dashed ? "┆" : "│";
    for (let c = c0 + 1; c < c1; c++) { this.set(c, r0, h, ink); this.set(c, r1, h, ink); }
    for (let r = r0 + 1; r < r1; r++) { this.set(c0, r, v, ink); this.set(c1, r, v, ink); }
    this.set(c0, r0, "┌", ink); this.set(c1, r0, "┐", ink); this.set(c0, r1, "└", ink); this.set(c1, r1, "┘", ink);
  }
  /** A title that cuts a line: spaces become line. */
  label(c, r, text, ink = WHITE) { return this.text(c, r, text.replace(/ /g, "─"), ink); }
  erase(c0, r0, c1, r1) { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) this.set(c, r, " ", 0, 0); }

  draw() {
    const { ctx: g, w, h, u, R } = this;
    this.paint(g, 1);
    if (this.glow > 0) this.shine();
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "lighter"; g.globalAlpha = 1;
    for (const [from, to, soft] of this.bands) {
      const a = h / 2 + (from - R / 2) * 2 * u, b = h / 2 + (to - R / 2) * 2 * u, s = soft * 2 * u, f = g.createLinearGradient(0, a - s, 0, b + s), k = s / (b - a + 2 * s);
      f.addColorStop(0, "#000"); f.addColorStop(k, "#280000"); f.addColorStop(Math.min(.5, 2 * k), "#340203"); f.addColorStop(Math.max(.5, 1 - 2 * k), "#340203"); f.addColorStop(1 - k, "#280000"); f.addColorStop(1, "#000");
      g.fillStyle = f; g.fillRect(0, a - s, w, b - a + 2 * s);
    }
    g.globalCompositeOperation = "source-over";
  }
  /** All the cells. With light, not as they look but as much as they shine: grey far less than white. */
  paint(g, scale, light = false) {
    const { w, h, u, C, R, atlas } = this, solid = light ? ["", "#fff", "#555", "#c00018", "#111", "#c00018"] : ["", "#fbffff", "#afc0c6", "#800010", "#5b6a70", "#cf0a2c"], back = light ? ["", "#48000c", "#200000"] : ["", "#7c1640", "#200006"];
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const q = this.cells[r * C + c]; if (q.ch === " " && !q.back) continue;
      const x = c - C / 2, y = r - R / 2, [ax, ay] = this.bend(x, y), [bx, by] = this.bend(x + 1, y), [cx, cy] = this.bend(x, y + 1), e = .7 / u; // whole cells overlap a little, so that no seam shows
      const lay = (n, m) => g.setTransform((bx - ax) / n * scale, (by - ay) / n * scale, (cx - ax) / m * scale, (cy - ay) / m * scale, ax * scale, ay * scale), fill = (colour) => { lay(1, 1); g.fillStyle = colour; g.fillRect(-e, -e / 2, 1 + 2 * e, 1 + e); };
      if (q.back) fill(back[q.back]);
      if (q.ch === "█") fill(solid[q.ink]);
      else if (q.ch !== " ") {
        const [X, Y] = atlas.at[q.ch], wide = "─┌┐└┘├┤┬┴┼".includes(q.ch) ? .6 / u * atlas.w : 0, ink = !light ? q.ink : q.ink === GREY && "│├┤┆".includes(q.ch) ? WHITE : q.ink; lay(atlas.w, atlas.h);
        if (light) g.globalAlpha = [0, 1, .36, 1, .05, 1][ink]; g.drawImage(atlas.maps[light && ink === GREY ? WHITE : ink], X, Y, atlas.w, atlas.h, -wide, 0, atlas.w + 2 * wide, atlas.h); g.globalAlpha = 1;
      }
    }
    g.setTransform(scale, 0, 0, scale, 0, 0); if (this.over) this.over(g); g.setTransform(1, 0, 0, 1, 0, 0);
  }
  /** The halo: a near one, a wide one, and light that runs along the rows. */
  shine() {
    const { ctx: g, small: s, w, h } = this, on = (c, mode, alpha = 1) => { c.globalCompositeOperation = mode; c.globalAlpha = alpha; }, all = (to, from) => to.drawImage(from.canvas, 0, 0, to.canvas.width, to.canvas.height);
    const tint = (c, colour) => { on(c, "multiply"); c.fillStyle = colour; c.fillRect(0, 0, c.canvas.width, c.canvas.height); };
    this.paint(s.dots, s.dots.canvas.width / w, true);
    for (const k of ["near", "far", "side"]) { on(s[k], "source-over"); all(s[k], s.dots); }
    // Along the row: three flat blurs, seven cells in all to each side.
    const run = (to, from, step, n) => { on(to, "source-over"); to.fillStyle = "#000"; to.fillRect(0, 0, to.canvas.width, to.canvas.height); on(to, "lighter", 1 / n); for (let i = 0; i < n; i++) to.drawImage(from.canvas, (i - (n - 1) / 2) * step, 0); };
    run(s.side2, s.side, 1, 4); run(s.side, s.side2, 4, 4); run(s.side2, s.side, 3, 3);
    tint(s.near, "#7fb4c0"); tint(s.far, "#0c4650"); tint(s.side2, "#007aa4");
    on(s.near, "lighter"); all(s.near, s.far); all(s.near, s.side2);
    // The brighter of the two, not their sum: a grey line keeps its grey.
    on(g, "lighten", Math.min(1, this.glow)); g.drawImage(s.near.canvas, 0, 0, w, h);
    if (this.glow > 1) { on(g, "lighter", this.glow - 1); g.drawImage(s.near.canvas, 0, 0, w, h); } on(g, "source-over");
  }
}
