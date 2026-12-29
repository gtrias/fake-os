"use strict";
/* DRAWER: three pictures made of characters, and the two giant words. Each picture gives 20 rows of
   60 signs for a moment t, in seconds, and an angle that the arrows turn. */
const PICTURES = (() => {
  const W = 60, H = 20, sheet = () => Array.from({ length: H }, () => Array(W).fill(" "));
  const on = (s, x, y, text) => [...text].forEach((c, i) => { if (c !== "·" && s[y]?.[x + i] !== undefined) s[y][x + i] = c; });
  const done = (s) => s.map((r) => r.join(""));
  const BOAT = [
    "··················|>",
    "·················/|\\",
    "················/·|·\\",
    "···············/··|··\\",
    "··············/···|···\\",
    "·············/····|····\\",
    "············/·····|·····\\",
    "···········/······|······\\",
    "··········/_______|_______\\",
    "··················|",
    "··_______________|||______________",
    "··\\                              /",
    "···\\        M A G P I E         /",
    "····\\__________________________/"];
  function boat(t, turn) {
    const s = sheet(), lean = Math.round(Math.sin(t * 1.2)), x = 13 + Math.max(-9, Math.min(9, turn * 2));
    [[6, 2], [49, 4], [42, 1]].forEach(([a, b], i) => on(s, Math.round((a + t * (1 + i * .4)) % W), b, Math.floor(t * 1.5 + i) % 2 ? "\\_/" : "_v_"));
    BOAT.forEach((l, i) => on(s, x, 3 + i + (lean > 0 ? 1 : 0), l));
    for (let y = 16; y < H; y++) for (let c = 0; c < W; c++) { const v = Math.sin(c * .42 + t * 1.6 + y * 1.9) + Math.sin(c * .17 - t * .9 + y); if (y > 17 || v > .2 || s[y][c] === " " && y === 17) s[y][c] = v > 1 ? "~" : v > .1 ? "-" : v > -.8 ? "_" : " "; }
    return done(s);
  }
  // The flame: heat that rises and cools, always the same for the same moment.
  const noise = CORE.random(1988), ROLL = Array.from({ length: 997 }, noise);
  function candle(t) {
    const s = sheet(), n = Math.floor(t * 9), sway = Math.sin(t * 1.7) * 1.4 + Math.sin(t * 4.1) * .5;
    for (let y = 0; y < 11; y++) for (let x = 14; x < 46; x++) {
      const k = (10 - y) / 10, mid = 30 + sway * k * k * 2, wide = 4.6 * Math.sin(Math.PI * Math.min(1, (1 - k) * .62 + .16)) * (1 - k * k * .55), d = Math.abs(x - mid) / Math.max(.4, wide), r = ROLL[(x * 31 + y * 17 + n * 53) % 997];
      const heat = 1.15 - d - k * .35 + (r - .5) * .34; if (y > 0 && d < 1.5) s[y][x] = heat > .62 ? "█" : heat > .4 ? "▓" : heat > .2 ? "▒" : heat > .04 ? "░" : " ";
    }
    on(s, 30, 10, "|"); on(s, 24, 11, "____|_____"); for (let y = 12; y < 18; y++) on(s, 23, y, "|          |"); on(s, 25, 12, "/"); on(s, 25, 13, "|"); on(s, 25, 14, "/"); on(s, 32, 13, "\\"); on(s, 32, 14, "|"); on(s, 32, 15, "|");
    on(s, 15, 18, "\\______|__________|_______/·"); on(s, 17, 19, "\\_____________________/"); on(s, 42, 17, "__"); on(s, 41, 18, "/__)");
    return done(s);
  }
  const HOLES = [[.3, .2, .26], [-.7, .35, .2], [1.4, -.3, .3], [2.4, .25, .22], [-2.1, -.15, .33], [-1.4, .6, .16], [.8, -.55, .17], [2, -.6, .2], [-.2, -.45, .14], [3.05, .5, .18]];
  function moon(t, turn) {
    const s = sheet(), spin = t * .22 + turn * .3;
    [[4, 3], [9, 13], [50, 2], [55, 10], [47, 17], [13, 7], [6, 18], [52, 14]].forEach(([x, y], i) => on(s, x, y, Math.floor(t * .7 + i) % 4 ? "." : "+"));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = (x - 29.5) / 19, b = (y - 9.5) / 9.5, z2 = 1 - a * a - b * b; if (z2 < 0) continue;
      const z = Math.sqrt(z2), lon = Math.atan2(a, z) + spin, lat = Math.asin(b); let light = a * -.62 + b * -.35 + z * .72;
      for (const [o, l, size] of HOLES) { const d = Math.hypot(Math.atan2(Math.sin(lon - o), Math.cos(lon - o)) * Math.cos(l), lat - l) / size; if (d < 1) light -= .34; else if (d < 1.25) light += .12; }
      s[y][x] = light > .74 ? "█" : light > .5 ? "▓" : light > .26 ? "▒" : light > .05 ? "░" : z < .35 ? "." : " ";
    }
    return done(s);
  }

  /* Letters as strokes on a square of 1 × 1; the pen makes one word thin and the other heavy. */
  const arc = (x, y, rx, ry, from, to, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * Math.PI / 180; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
  const LETTERS = {
    K: [[[0, 0], [0, 1]], [[1, 0], [.02, .6]], [[.34, .42], [1, 1]]],
    E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, .48], [.86, .48]]],
    P: [[[0, 1], [0, 0], [.55, 0], ...arc(.55, .28, .45, .28, -90, 90), [0, .56]]],
    S: [[...arc(.5, .26, .5, .26, -28, -180), ...arc(.5, .26, .5, .24, 180, 90), ...arc(.5, .74, .5, .24, -90, 0), ...arc(.5, .74, .5, .26, 0, 152)]],
    T: [[[0, 0], [1, 0]], [[.5, 0], [.5, 1.111]]], I: [[[0, -.111], [0, 1.111]]], L: [[[0, -.111], [0, 1], [1, 1]]],
  };
  // [letters with their place and width in parts of the page's width, height in parts of the width, pen]
  const WORDS = { thin: { set: [["K", .075, .15], ["E", .305, .15], ["E", .535, .15], ["P", .765, .165]], tall: .30, pen: .0105 }, heavy: { set: [["S", .062, .135], ["T", .262, .168], ["I", .496, 0], ["L", .6, .125], ["L", .794, .13]], tall: .305, pen: .068 } };
  return { W, H, boat, candle, moon, LETTERS, WORDS };
})();
if (typeof module !== "undefined") module.exports = PICTURES;
