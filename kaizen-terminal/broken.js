"use strict";
/* The broken pictures of the bolt motor. The places of the blocks, the 47 columns of bars and the doubled text
   come from corrected frames (trailers, 71.37 and 71.43 s; 57.5 and 57.83 s). What the pictures show is ours:
   a lamp at dusk, wings, a postcard, a biscuit tin. */
(function (root) {
  const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
  // x, y, w, h inside the glass (756 × 577), and what is drawn there
  const FRAMES = [
    [[193, 171, 152, 90, "dark"], [342, 167, 263, 152, "card"], [169, 259, 173, 64, "tape"], [172, 341, 215, 133, "field"], [404, 251, 264, 133, "sky"], [387, 319, 254, 180, "dusk"]],
    [[80, 129, 128, 282, "wing"], [512, 144, 158, 159, "dark"], [181, 319, 206, 155, "tin"], [272, 258, 132, 60, "tape"], [343, 167, 263, 174, "field"], [387, 364, 272, 134, "deep"]],
    [[120, 210, 214, 150, "sky"], [300, 150, 190, 190, "tin"], [430, 260, 240, 150, "card"], [210, 330, 260, 130, "dusk"], [470, 120, 150, 120, "wing"]],
  ];
  const PAINT = {
    dark: (c, w, h) => { [["#14110f", 0], ["#1b2a22", .38], ["#5b1f26", .72]].forEach(([f, y]) => { c.fillStyle = f; c.fillRect(0, y * h, w, h); }); },
    deep: (c, w, h) => { c.fillStyle = "#26393f"; c.fillRect(0, 0, w, h); c.fillStyle = "#a2363c"; c.fillRect(0, 0, w, h * .22); c.fillStyle = "#d8b27a"; c.fillRect(w * .4, h * .22, w * .5, h * .05); },
    tape: (c, w, h, r) => { for (let y = 0; y < h; y += 7) { c.fillStyle = ["#39342f", "#8f9a93", "#241d1b", "#6d4a3c"][Math.floor(r() * 4)]; c.fillRect(0, y, w, 7); } },
    field: (c, w, h, r) => { c.fillStyle = "#c9c75c"; c.fillRect(0, 0, w, h * .45); c.fillStyle = "#6c9a48"; c.fillRect(0, h * .45, w, h); for (let i = 0; i < 9; i++) { c.fillStyle = r() < .5 ? "#dedb8a" : "#3c5a2c"; c.fillRect(r() * w, r() * h, 8 + r() * 26, 4 + r() * 5); } },
    sky: (c, w, h) => { c.fillStyle = "#3f86a6"; c.fillRect(0, 0, w, h); c.strokeStyle = "#13242c"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(w * .16, h); c.lineTo(w * .16, h * .18); c.lineTo(w * .3, h * .42); c.lineTo(w * .16, h * .5); c.stroke(); },
    dusk: (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#6c2f36"); g.addColorStop(.5, "#c4565a"); g.addColorStop(.72, "#e09a72"); g.addColorStop(.73, "#241a20"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#1a1218"; c.beginPath(); c.moveTo(w * .62, h * .8); c.lineTo(w * .65, h * .3); c.lineTo(w * .71, h * .3); c.lineTo(w * .74, h * .8); c.fill(); c.fillStyle = "#ffe7a8"; c.fillRect(w * .645, h * .2, w * .07, h * .1); },
    card: (c, w, h) => { c.fillStyle = "#cfcac2"; c.fillRect(0, 0, w, h); c.fillStyle = "#b1343f"; c.beginPath(); c.arc(w * .2, h * .42, h * .3, 0, 7); c.fill(); c.fillStyle = "#4b2a3b"; c.font = `700 ${h * .13}px "Moth Mono", monospace`; ["GREETINGS", "FROM CERES", "WISH YOU"].forEach((s, i) => c.fillText(s, w * .45, h * (.25 + i * .24))); },
    wing: (c, w, h, r) => { c.fillStyle = "#a9a4c4"; c.fillRect(0, 0, w, h); c.fillStyle = "#d8d3cb"; c.fillRect(0, h * .3, w, h * .1); c.fillStyle = "#641c2a"; c.fillRect(0, h * .62, w, h); c.strokeStyle = "#4a3552"; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(w * 1.02, h * .58, 18 + i * 21, Math.PI, Math.PI * 1.5); c.stroke(); } for (let i = 0; i < 70; i++) { c.fillStyle = r() < .5 ? "#2f2333" : "#e4ded2"; c.fillRect(r() * w, h * (.46 + r() * .17), 4, 4); } },
    tin: (c, w, h, r) => { c.fillStyle = "#8c2430"; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 9) for (let x = 0; x < w; x += 9) if (r() < .42) { c.fillStyle = ["#b1443f", "#c98d5a", "#5b1420", "#d2a36c"][Math.floor(r() * 4)]; c.fillRect(x, y, 5 + r() * 9, 8); } },
  };
  function draw(canvas, frame) {
    const c = canvas.getContext("2d"); if (!c) return;
    c.fillStyle = "#1c0d10"; c.fillRect(0, 0, 756, 577);
    FRAMES[frame].forEach(([x, y, w, h, kind], i) => {
      const r = seeded(frame * 97 + i * 31 + 5);
      c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); PAINT[kind](c, w, h, r); c.restore();
      for (let k = 0; k < 7; k++) { // strips that slip sideways, as in a picture that lost its place
        const sy = Math.floor(r() * h * .9), sh = 4 + Math.floor(r() * 9), d = Math.round((r() - .5) * 60);
        c.drawImage(canvas, x, y + sy, w, sh, x + Math.max(0, d), y + sy, w - Math.abs(d), sh);
      }
      for (let k = 0; k < 10; k++) { c.fillStyle = ["#1c0d10", "#d8d5a8", "#2f6f78", "#c1424a"][Math.floor(r() * 4)]; c.fillRect(x + Math.floor(r() * w / 8) * 8 * .98, y + Math.floor(r() * h / 6) * 6 * .96, 8 + Math.floor(r() * 3) * 6, 5); }
    });
  }
  function bars(canvas) { // 47 upright strokes, 21 lines high, with holes and small signs
    const c = canvas.getContext("2d"), r = seeded(11), signs = "&:?#{}0_/!%-", W = 11.7, H = 23.9; if (!c) return;
    c.fillStyle = "#1c0d10"; c.fillRect(0, 0, 756, 577); c.fillStyle = "#c8cc62"; c.font = '700 23.4px "Moth Mono", monospace'; c.textAlign = "center";
    for (let x = 0; x < 47; x++) for (let y = 0; y < 21; y++) { if (r() < .035) c.fillText(signs[Math.floor(r() * signs.length)], 89 + x * W, 48 + y * H); else c.fillRect(87.6 + x * W, 30 + y * H, 2.8, H + .5); }
    c.fillStyle = "#1c0d10"; for (let i = 0; i < 17; i++) { const n = 3 + Math.floor(r() * 4); c.fillRect(83 + Math.floor(r() * (47 - n)) * W, 30 + Math.floor(r() * 21) * H, n * W, H * .8); }
  }
  const torn = "BOLT 3\nORDERS MIXED WITH SPEECH\nGOOD NIGHT GOOD NIGHT\nWHO SAID THAT\n\nREADING HER WORDS AS ORDERS\nHALT";
  root.MOTH_BROKEN = { draw, bars, torn, FRAMES };
})(typeof window === "undefined" ? globalThis : window);
