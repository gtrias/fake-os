/* FANALER — portraits. Every face is drawn here from the same few lines of data as the walker; nobody is real. */
"use strict";
const FACES = (() => {
  const SKIN = ["#e6b796", "#cc9068", "#a86c44", "#7c4c30", "#573524"];
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const tone = (h, k, a = 1) => `rgba(${rgb(h).map((v) => Math.round(Math.max(0, Math.min(255, k > 1 ? v + (255 - v) * (k - 1) : v * k)))).join()},${a})`;
  const seedOf = (id) => { let s = 9; for (const c of id) s = (s * 31 + c.charCodeAt(0)) % 99991; return () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; };

  /* Drawn on 116 × 116, light from the upper left. */
  function portrait(g, size, p) {
    const L = p.look, rnd = seedOf(p.id), skin = SKIN[L.s], hair = L.h, k = size / 116, old = Math.max(0, (p.age - 38) / 50), child = p.age < 12;
    const turn = (rnd() - .5) * 7, wide = child ? 25.5 : 23.5 + rnd() * 4, jaw = child ? 13 : 12 + rnd() * 6 + (L.beard ? 2 : 0), long = child ? 26 : 30 + rnd() * 4, lift = rnd() * 2, smile = (rnd() - .45) * 3;
    g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.lineCap = g.lineJoin = "round";
    g.fillStyle = "#17191b"; g.fillRect(0, 0, 116, 116);
    for (let y = 0; y < 116; y += 6) for (let x = 0; x < 116; x += 4) { const v = rnd(); if (v > .55) { g.fillStyle = `rgba(150,160,165,${(v - .5) * .34})`; g.fillRect(x, y, 3, 5); } }
    const cx = 57 + turn * .3, cy = child ? 62 : 55, fx = cx - turn, top = cy - long;      // middle of the head, middle of the face
    const path = (f, fill) => { g.beginPath(); f(); g.fillStyle = fill; g.fill(); };
    const line = (c, w, f) => { g.beginPath(); f(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    const oval = (c, x, y, rx, ry, a = 0) => path(() => g.ellipse(x, y, rx, ry, a, 0, 7), c);
    const grad = (x0, y0, x1, y1, ...stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
    const blur = (r, f) => { g.save(); g.filter = `blur(${r * k}px)`; f(); g.restore(); };
    /* Hair behind, neck, coat, ears. */
    if (["long", "bob", "curls"].includes(L.style)) path(() => { const low = L.style === "long" ? 108 : L.style === "bob" ? cy + 26 : cy + 14; g.moveTo(cx - wide - 7, low); g.bezierCurveTo(cx - wide - 14, cy - 20, cx - 24, top - 12, cx, top - 11); g.bezierCurveTo(cx + 24, top - 12, cx + wide + 14, cy - 20, cx + wide + 7, low); g.closePath(); }, tone(hair, .55));
    if (L.style === "bun") oval(tone(hair, .7), cx + 8, top - 6, 11, 11);
    path(() => { g.moveTo(cx - 13, cy + 14); g.lineTo(cx - 15, 100); g.lineTo(cx + 15, 100); g.lineTo(cx + 13, cy + 14); }, grad(cx - 14, 0, cx + 14, 0, [0, tone(skin, .75)], [1, tone(skin, .42)]));
    path(() => { g.moveTo(0, 116); g.bezierCurveTo(4, 98, 26, 93, cx - 15, 90); g.quadraticCurveTo(cx, 106, cx + 15, 90); g.bezierCurveTo(92, 93, 112, 98, 116, 116); }, grad(10, 90, 110, 116, [0, tone(L.coat, .95)], [.5, tone(L.coat, .7)], [1, tone(L.coat, .35)]));
    line(tone(L.coat, .4), 1.6, () => { g.moveTo(cx - 15, 90); g.lineTo(cx - 6, 116); g.moveTo(cx + 15, 90); g.lineTo(cx + 8, 116); });
    if (L.apron) path(() => { g.moveTo(cx - 14, 116); g.lineTo(cx - 12, 104); g.lineTo(cx + 13, 104); g.lineTo(cx + 15, 116); }, "#d8d2c4");
    for (const s of [-1, 1]) oval(tone(skin, s < 0 ? .85 : .45), cx + s * (wide - .5), cy + 3, 4.2, 7.5, s * .15);
    /* The head, and its light. */
    const head = () => { g.moveTo(cx - wide, cy - 6); g.bezierCurveTo(cx - wide, cy + 12, cx - jaw - 5, cy + long - 9, cx - jaw * .62, cy + long - 2.5); g.quadraticCurveTo(cx, cy + long + 2.5, cx + jaw * .62, cy + long - 2.5); g.bezierCurveTo(cx + jaw + 5, cy + long - 9, cx + wide, cy + 12, cx + wide, cy - 6); g.bezierCurveTo(cx + wide, top + 2, cx + 14, top - 4, cx, top - 4); g.bezierCurveTo(cx - 14, top - 4, cx - wide, top + 2, cx - wide, cy - 6); };
    path(head, grad(cx - wide, cy - 10, cx + wide, cy + 8, [0, tone(skin, .92)], [.28, tone(skin, 1.12)], [.62, tone(skin, .84)], [1, tone(skin, .4)]));
    g.save(); g.beginPath(); head(); g.clip();
    const eyeY = cy - 1, eyeX = 10.4;
    blur(2.6, () => {
      oval(tone(skin, .3, .75), cx + wide * .8, cy + 16, 9, 22, .2);
      for (const s of [-1, 1]) oval(tone(skin, .45, .7), fx + s * eyeX, eyeY - 1.5, 8, 5);
      oval(tone(skin, .45, .75), fx + 5, cy + 9, 4, 11, -.12); oval(tone(skin, .5, .6), fx + 1, cy + 24.5, 8, 2.4);
      oval(tone(skin, 1.3, .55), cx - wide * .52, cy + 11, 6, 6); oval(tone(skin, 1.3, .5), fx - 4, top + 12, 13, 7, -.1);
      oval(tone(skin, .35, .7), cx, cy + long + 3, 20, 5);
    });
    if (L.beard || L.tache) blur(1, () => {
      if (L.beard) path(() => { g.moveTo(cx - wide, cy + 5); g.bezierCurveTo(cx - wide + 6, cy + 15, fx - 13, cy + 13, fx - 9, cy + 15); g.quadraticCurveTo(fx, cy + 12.5, fx + 9, cy + 15); g.bezierCurveTo(fx + 13, cy + 13, cx + wide - 5, cy + 15, cx + wide, cy + 5); g.lineTo(cx + wide, 116); g.lineTo(cx - wide, 116); }, grad(cx - wide, 0, cx + wide, 0, [0, tone(hair, 1.02, .94)], [1, tone(hair, .4, .96)]));
      if (L.tache) path(() => { g.moveTo(fx - 12, cy + 19.5); g.quadraticCurveTo(fx - 7, cy + 13.6, fx, cy + 14.4); g.quadraticCurveTo(fx + 7, cy + 13.6, fx + 12, cy + 19.5); g.quadraticCurveTo(fx, cy + 17.6, fx - 12, cy + 19.5); }, tone(hair, .85));
    });
    const iris = L.s > 1 ? "#2a1a12" : ["#5a7080", "#4a3a28", "#5c6a4a"][Math.floor(rnd() * 3)];
    for (const s of [-1, 1]) {
      const x = fx + s * eyeX, w = child ? 5.6 : 5.3, open = child ? 3.2 : 2.6 - old * .7;
      path(() => { g.moveTo(x - w, eyeY + .6); g.quadraticCurveTo(x, eyeY - open * 1.7, x + w, eyeY + .3); g.quadraticCurveTo(x, eyeY + open * 1.35, x - w, eyeY + .6); }, s < 0 ? "#dcd8d0" : "#a8a49e");
      oval(iris, x, eyeY - .1, 2.35, 2.35); oval("#0a0808", x, eyeY - .1, 1.15, 1.15); oval("rgba(255,255,255,.9)", x - .9, eyeY - 1, .62, .62);
      line(tone(skin, .25), 1.25, () => { g.moveTo(x - w - .4, eyeY + .8); g.quadraticCurveTo(x, eyeY - open * 1.9, x + w + .6, eyeY + .2); });
      line(tone(skin, .55, .8), .7, () => { g.moveTo(x - w + 1, eyeY + 3.6 + old); g.quadraticCurveTo(x, eyeY + 5.4 + old * 2, x + w, eyeY + 3 + old); });
      line(tone(hair, .62, .92), p.age > 60 ? 1.5 : 2.3, () => { g.moveTo(x - s * 6.6, eyeY - 6 - lift); g.quadraticCurveTo(x, eyeY - 8.8 - lift, x + s * 6.6, eyeY - 5.6 - lift * .4); });
    }
    line(tone(skin, .5, .8), 1.1, () => { g.moveTo(fx + 2.6, eyeY + 1); g.quadraticCurveTo(fx + 3.4, cy + 7, fx + 5.4, cy + 10.6); g.quadraticCurveTo(fx + 5.4, cy + 13, fx + 2.6, cy + 12.8); });
    oval(tone(skin, 1.38, .5), fx - .8, cy + 9.4, 2.3, 2);
    for (const s of [-1, 1]) oval(tone(skin, .25, .85), fx + s * 2.7, cy + 12.6, 1.5, .8, s * -.3);
    const my = cy + 19.6, mw = child ? 6 : 8;
    path(() => { g.moveTo(fx - mw, my); g.quadraticCurveTo(fx - 3, my - 2.9, fx, my - 1.7); g.quadraticCurveTo(fx + 3, my - 2.9, fx + mw, my); g.quadraticCurveTo(fx, my + 4.8, fx - mw, my); }, tone(["#b8685c", "#a45848", "#8c4a3c", "#6e3830", "#5a2c28"][L.s], L.beard ? .8 : 1));
    line(tone(skin, .2, .9), 1, () => { g.moveTo(fx - mw, my - smile * .3); g.quadraticCurveTo(fx, my + 1.2 + smile * .4, fx + mw, my - smile * .3); });
    /* Years. */
    if (old > .1) {
      const c = tone(skin, .5, Math.min(.75, .25 + old * .5));
      for (const s of [-1, 1]) { line(c, 1, () => { g.moveTo(fx + s * 6, cy + 11.5); g.quadraticCurveTo(fx + s * 11, cy + 15, fx + s * 11, cy + 20.5); }); for (let i = 0; i < old * 4; i++) line(c, .7, () => { g.moveTo(fx + s * 17, eyeY + 1 + i * 1.6); g.lineTo(fx + s * 21, eyeY - 2 + i * 2.8); }); }
      for (let i = 0; i < old * 4.4; i++) line(c, .8, () => { g.moveTo(fx - 12, top + 9 + i * 4.2); g.quadraticCurveTo(fx, top + 7.4 + i * 4.2, fx + 12, top + 9.4 + i * 4.2); });
    }
    if (p.id === "pim") for (let i = 0; i < 14; i++) oval(tone(skin, .6, .8), fx - 11 + rnd() * 22, cy + 4 + rnd() * 8, .7, .7);
    if (p.id === "carrow") line("rgba(230,240,255,.8)", 1.5, () => { g.moveTo(fx - eyeX, eyeY + 4); g.quadraticCurveTo(fx - eyeX - 2, cy + 9, fx - eyeX - 1, cy + 15); });
    g.restore();
    /* Hair in front, hat, glasses, scarf. */
    const shine = grad(cx - wide, top, cx + wide, cy, [0, tone(hair, .95)], [.35, tone(hair, 1.22)], [.7, tone(hair, .7)], [1, tone(hair, .35)]);
    const fringe = { short: 9, long: 6, bob: 14, bun: 5, curls: 10 }[L.style];
    if (fringe) path(() => { g.moveTo(cx - wide - 2.5, cy - 2); g.bezierCurveTo(cx - wide - 5, top - 3, cx - 15, top - 9, cx, top - 9); g.bezierCurveTo(cx + 15, top - 9, cx + wide + 5, top - 3, cx + wide + 2.5, cy - 2); g.bezierCurveTo(cx + wide - 1, cy - 12, cx + wide - 4, top + fringe + 3, fx + 8, top + fringe - 2); g.quadraticCurveTo(fx - 8, top + fringe + 3, cx - wide + 3, top + fringe + 5); g.quadraticCurveTo(cx - wide, cy - 10, cx - wide - 2.5, cy - 2); }, shine);
    else for (const s of [-1, 1]) path(() => { g.moveTo(cx + s * wide, cy + 4); g.quadraticCurveTo(cx + s * (wide + 4), cy - 8, cx + s * (wide - 1.5), cy - 16); g.quadraticCurveTo(cx + s * (wide - 4), cy - 8, cx + s * wide, cy + 4); }, tone(hair, s < 0 ? .9 : .4));
    if (L.style === "curls") for (let i = 0; i < 46; i++) { const a = Math.PI * (1.02 + rnd() * .96), r = 1 + rnd() * .22, w = 3.4 + rnd() * 2; oval(tone(hair, .45 + rnd() * .8, .9), cx + Math.cos(a) * (wide + 2) * r, cy - 4 + Math.sin(a) * (long - 1) * r, w, w); }
    else if (fringe) for (let i = 0; i < 16; i++) { const u = i / 15; line(tone(hair, u < .5 ? 1.4 : .5, .35), .8, () => { g.moveTo(cx - 4 + u * 8, top - 8); g.quadraticCurveTo(cx + (u - .5) * wide * 2.3, top - 6, cx + (u - .5) * wide * 2.1, top + fringe - 1); }); }
    if (L.style === "long" || L.style === "bob") for (const s of [-1, 1]) path(() => { const low = L.style === "long" ? 108 : cy + 24; g.moveTo(cx + s * (wide - 4), top + 6); g.quadraticCurveTo(cx + s * (wide + 1), cy, cx + s * (wide - 1), low); g.lineTo(cx + s * (wide + 8), low); g.bezierCurveTo(cx + s * (wide + 10), cy, cx + s * (wide + 5), top + 2, cx + s * 10, top - 7); }, tone(hair, s < 0 ? .95 : .4));
    if (L.hat) {
      path(() => { g.moveTo(cx - wide - 4, top + 13); g.bezierCurveTo(cx - wide - 3, top - 16, cx + wide + 3, top - 16, cx + wide + 4, top + 13); g.quadraticCurveTo(cx, top + 5, cx - wide - 4, top + 13); }, grad(cx - wide, 0, cx + wide, 0, [0, tone(L.hat, 1.25)], [.5, tone(L.hat, .95)], [1, tone(L.hat, .4)]));
      if (L.brim) path(() => { g.moveTo(fx - 27, top + 12); g.quadraticCurveTo(fx, top + 3, fx + 27, top + 13); g.quadraticCurveTo(fx, top + 21, fx - 27, top + 12); }, tone(L.hat, .5));
    }
    if (L.glasses) {
      for (const s of [-1, 1]) { const x = fx + s * eyeX; line("rgba(16,16,18,.95)", 1.7, () => g.roundRect(x - 7.4, eyeY - 5, 14.8, 11, 4)); path(() => { g.moveTo(x - 5, eyeY + 4); g.lineTo(x + 1, eyeY - 4); g.lineTo(x + 4, eyeY - 4); g.lineTo(x - 2, eyeY + 4); }, "rgba(255,255,255,.13)"); }
      line("rgba(16,16,18,.95)", 1.6, () => { g.moveTo(fx - 3, eyeY - 1); g.lineTo(fx + 3, eyeY - 1); });
    }
    if (L.scarf) {
      path(() => { g.moveTo(cx - 25, 93); g.quadraticCurveTo(cx, 82, cx + 25, 93); g.lineTo(cx + 29, 108); g.quadraticCurveTo(cx, 97, cx - 29, 108); }, grad(cx - 26, 0, cx + 28, 0, [0, tone(L.scarf, 1.15)], [1, tone(L.scarf, .45)]));
      path(() => { g.moveTo(cx + 6, 98); g.lineTo(cx + 19, 100); g.lineTo(cx + 18, 116); g.lineTo(cx + 5, 116); }, tone(L.scarf, .7));
      for (let i = 0; i < 9; i++) { const d = Math.sin(i / 8 * 3.1) * 5; line(tone(L.scarf, .4, .5), .8, () => { g.moveTo(cx - 24 + i * 6, 92 - d); g.lineTo(cx - 26 + i * 6.4, 105 - d); }); }
    }
    const v = g.createRadialGradient(54, 50, 34, 58, 58, 84); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.72)"); g.fillStyle = v; g.fillRect(0, 0, 116, 116);
    g.restore();
  }

  /* Objects: a grey photo of the thing, in the same square. */
  function thing(g, size, id) {
    const k = size / 116; g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.lineJoin = g.lineCap = "round";
    const q = g.createLinearGradient(0, 0, 116, 116); q.addColorStop(0, "#a8a8a4"); q.addColorStop(1, "#4c4c4a"); g.fillStyle = q; g.fillRect(0, 0, 116, 116);
    const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, ring = (x, y, rx, ry, c) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = c; g.fill(); };
    ring(64, 100, 44, 9, "rgba(20,20,20,.35)");
    if (id === "sign") { box(54, 30, 6, 72, "#2c2c2c"); box(18, 18, 80, 30, "#1c1c1c"); box(22, 22, 72, 22, "#3a3a38"); for (let i = 0; i < 7; i++) box(27 + i * 9, 29, 6, 8, "#d8d8d0"); }
    if (id === "fountain") { ring(58, 90, 46, 13, "#6c6c68"); ring(58, 86, 42, 10, "#2e3032"); box(53, 42, 10, 44, "#8c8c86"); ring(58, 44, 24, 7, "#a4a49e"); ring(58, 42, 20, 4.6, "#3a3c3e"); g.strokeStyle = "#e4e6e6"; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(58, 40); g.bezierCurveTo(58 + s * 4, 10, 58 + s * 22, 18, 58 + s * 26, 82); g.stroke(); } }
    if (id === "radio") { box(20, 38, 76, 52, "#5a5a56"); box(20, 38, 76, 6, "#8a8a84"); ring(44, 68, 16, 16, "#262626"); ring(44, 68, 9, 9, "#484846"); box(68, 52, 22, 8, "#d8d4c4"); ring(74, 74, 5, 5, "#c8c8c0"); ring(87, 74, 5, 5, "#c8c8c0"); g.strokeStyle = "#dadad4"; g.lineWidth = 2; g.beginPath(); g.moveTo(84, 38); g.lineTo(98, 10); g.stroke(); }
    if (id === "cabinet") { box(28, 20, 60, 80, "#8e8e88"); box(82, 20, 12, 80, "#565652"); box(28, 20, 66, 5, "#b8b8b2"); box(34, 32, 42, 60, "#7a7a74"); for (let i = 0; i < 5; i++) box(40, 40 + i * 5, 30, 2, "#3c3c3a"); ring(70, 74, 3, 3, "#1e1e1e"); }
    if (id === "phone") { box(26, 14, 60, 88, "#747470"); box(32, 22, 48, 26, "#2a2c2c"); box(38, 56, 20, 24, "#c4c4bc"); for (let i = 0; i < 9; i++) box(40 + (i % 3) * 6, 59 + Math.floor(i / 3) * 6, 4, 4, "#2c2c2c"); g.strokeStyle = "#141414"; g.lineWidth = 10; g.beginPath(); g.moveTo(71, 56); g.lineTo(71, 84); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(71, 88); g.bezierCurveTo(60, 104, 50, 88, 44, 98); g.stroke(); }
    if (id === "lamp") { ring(58, 44, 40, 40, "rgba(255,255,250,.16)"); ring(58, 44, 26, 26, "rgba(255,255,250,.3)"); g.fillStyle = "#fbfbf4"; g.beginPath(); g.moveTo(44, 28); g.lineTo(72, 28); g.lineTo(67, 60); g.lineTo(49, 60); g.fill(); box(40, 22, 36, 6, "#222"); box(52, 12, 12, 10, "#222"); box(47, 60, 22, 5, "#222"); box(55, 65, 6, 51, "#262626"); }
    if (id === "letters") { box(12, 34, 92, 44, "#2a2a2a"); g.font = "700 25px sans-serif"; g.fillStyle = "#e6e6de"; g.strokeStyle = "#6c6c68"; g.lineWidth = 1.2; [..."HOTEL"].forEach((c, i) => (i % 2 ? g.strokeText(c, 17 + i * 17, 65) : g.fillText(c, 17 + i * 17, 65))); }
    if (id === "camera") { box(84, 20, 8, 70, "#3a3a3a"); g.translate(52, 48); g.rotate(.3); box(-34, -13, 66, 26, "#d0d0ca"); box(-34, 7, 66, 6, "#80807a"); ring(-36, 0, 6, 11, "#161616"); ring(-37, 0, 3, 6, "#5a6468"); }
    g.restore();
  }
  return { portrait, thing, SKIN };
})();
if (typeof module !== "undefined") module.exports = FACES;
