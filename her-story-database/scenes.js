"use strict";
/* Everything that is drawn: the clips (rooms, people, things on the table, the
   burnt-in stamp), the wall of the desk, and the face of the clock.
   The clips are drawings on a grid of 320 × 240, with the camera set-up of the
   reference frame: table on the lower eighth, chair in the middle, stamp at the
   top right. Nobody in them is a real person. */
(() => {
  const W = 320, H = 240;
  const PEOPLE = {
    maud:  { skin: "#c9926e", dark: "#8d5a42", hair: "#8b8f92", hairDark: "#5b6064", top: "#23395f", topDark: "#142342", cut: "bob", neck: "roll" },
    gil:   { skin: "#c58a63", dark: "#83503a", hair: "#4b2f1f", hairDark: "#2a1910", top: "#c9661f", topDark: "#843c10", cut: "short", beard: 1, neck: "collar", wide: 10 },
    nell:  { skin: "#dba88c", dark: "#a06a54", hair: "#a8431f", hairDark: "#6d270f", top: "#d9d6c6", topDark: "#9b9a8d", cut: "bun", neck: "apron", wide: 4 },
    edvin: { skin: "#cf9d80", dark: "#8f6450", hair: "#d9d9d2", hairDark: "#a3a59f", top: "#3f5a4a", topDark: "#26382e", cut: "bald", beard: 2, neck: "collar", blind: true },
    toby:  { skin: "#b97f58", dark: "#774a30", hair: "#2f2620", hairDark: "#191310", top: "#d8b02c", topDark: "#95741a", cut: "cap", neck: "collar", wide: 6 },
    ione:  { skin: "#7a4b33", dark: "#4a2a1b", hair: "#1c1716", hairDark: "#0d0a0a", top: "#8a2f4d", topDark: "#571a30", cut: "crop", neck: "round" },
    pim:   { skin: "#e0ad8e", dark: "#a87058", hair: "#b8642c", hairDark: "#7b3c17", top: "#4f8fb0", topDark: "#2f6079", cut: "mop", neck: "stripes", small: true },
  };
  /* What lies on the table, by clip number. */
  const THINGS = { 2: "form", 4: "cup", 7: "bun", 10: "book", 11: "letter", 13: "letter", 16: "sack", 19: "bun", 21: "toffee", 27: "bun", 29: "hammer", 30: "float", 31: "float", 33: "bulbs", 34: "bulbs" };

  const mix = (a, b, t) => a + (b - a) * t;
  /* The same clip always gives the same numbers. */
  const dice = (seed) => { let s = seed * 7919 + 13; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const fill = (c, style, x, y, w, h) => { c.fillStyle = style; c.fillRect(x, y, w, h); };
  const shape = (c, style, draw, edge) => { c.beginPath(); draw(); c.fillStyle = style; c.fill(); if (edge) { c.strokeStyle = edge; c.stroke(); } };
  const fade = (c, x0, y0, x1, y1, ...stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };

  function room(c, which) {
    if (which === 1) {                                              /* pale room: blind, radiator, dark table */
      fill(c, fade(c, 0, 0, W, 0, "#8fc3cf", "#b4dbe2", "#9fd0d8", "#7db6c2"), 0, 0, W, H);
      fill(c, fade(c, 0, 0, 0, 110, "#5fa2b4", "#7fbccb"), 0, 0, 58, 112);
      for (let y = 5; y < 110; y += 9) { fill(c, "#4c8a9c", 0, y, 58, 1.6); fill(c, "#a7d7e0", 0, y + 1.6, 58, 1); }
      fill(c, "#e6f4f2", 58, 0, 3, 114); fill(c, "#54808a", 0, 112, 61, 2);
      fill(c, "#6ea9b6", 0, 176, W, 3); fill(c, "#a9d2d8", 226, 134, 94, 46);
      for (let x = 230; x < 320; x += 9) fill(c, "#7fb4be", x, 137, 3, 40);
    } else {                                                        /* village hall: boards, hatch, green wall */
      fill(c, "#7a7434", 0, 0, W, H);
      fill(c, fade(c, 65, 0, 237, 90, "#5e5a1f", "#8f8a45", "#a9a968"), 65, 2, 172, 83);
      fill(c, "#8a7a3a", 58, 84, 179, 6); fill(c, "#443c1a", 58, 90, 179, 1.5);
      fill(c, fade(c, 65, 91, 237, 170, "#57521c", "#767035", "#7f7a40"), 65, 91, 172, 78);
      fill(c, "#6b5f2b", 58, 168, 179, 7); fill(c, "#2f2a14", 65, 175, 172, 40);
      fill(c, fade(c, 0, 0, 64, 78, "#69aab4", "#4a8796"), 0, 0, 64, 78); fill(c, "#b9d9cf", 63, 0, 2, 78);
      fill(c, "#3a3118", 0, 78, 58, 162); fill(c, "#6b5b36", 0, 110, 58, 5);
      fill(c, fade(c, 0, 125, 41, 210, "#6fae8c", "#4f8a6c"), 0, 125, 41, 90); fill(c, "#b8dcc2", 40, 125, 2, 88);
      fill(c, fade(c, 237, 0, W, 0, "#79b38f", "#9fd0ac", "#7fbb95"), 238, 0, 82, H); fill(c, "#3b4a30", 236.5, 0, 1.5, 215);
      c.save(); c.globalAlpha = 0.35; shape(c, "#dff3e4", () => { c.moveTo(262, 100); c.lineTo(276, 100); c.lineTo(302, 212); c.lineTo(284, 212); }); c.restore();
      /* a chart of the island, pinned to the boards */
      c.save(); c.translate(84, 14); c.rotate(-0.02); fill(c, "#c9c08a", 0, 0, 46, 34); fill(c, "#7f9f94", 2, 2, 42, 30);
      shape(c, "#c2b170", () => { c.moveTo(12, 22); c.quadraticCurveTo(9, 10, 20, 9); c.quadraticCurveTo(32, 5, 35, 14); c.quadraticCurveTo(37, 24, 25, 23); c.closePath(); });
      c.restore();
    }
  }
  function chair(c, dx) {
    shape(c, fade(c, 0, 160, 0, 214, "#2c4f9e", "#172c66"), () => { c.moveTo(90 + dx, 214); c.lineTo(93 + dx, 172); c.quadraticCurveTo(160 + dx, 152, 210 + dx, 172); c.lineTo(214 + dx, 214); }, "#0f1c44");
  }
  function table(c, which) {
    const top = 208;
    fill(c, which === 1 ? fade(c, 0, top, 0, H, "#3c5059", "#26353d") : fade(c, 0, top, 0, H, "#9b8c3c", "#7a6d2c"), 0, top, W, H - top);
    fill(c, which === 1 ? "#6f8d95" : "#c0b266", 0, top, W, 1.2);
  }
  function cup(c, x) {
    shape(c, fade(c, x - 12, 0, x + 12, 0, "#9fb2a6", "#e3ece2", "#a9bcb0"), () => { c.moveTo(x - 13, 199); c.lineTo(x + 13, 199); c.lineTo(x + 9, 232); c.lineTo(x - 9, 232); });
    shape(c, "#f1f6ee", () => c.ellipse(x, 199, 13, 3, 0, 0, 7)); shape(c, "#7a5a38", () => c.ellipse(x, 199.6, 10.5, 2, 0, 0, 7));
  }
  function thing(c, what, x) {
    if (what === "bun") { shape(c, "#e9ece4", () => c.ellipse(x, 228, 24, 5, 0, 0, 7)); shape(c, fade(c, 0, 206, 0, 228, "#d99a4c", "#8d5320"), () => c.ellipse(x, 219, 17, 11, 0, 0, 7)); c.strokeStyle = "#f3dcae"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 9, 214); c.lineTo(x + 8, 212); c.moveTo(x - 2, 209); c.lineTo(x + 1, 218); c.stroke(); c.lineWidth = 1; }
    else if (what === "letter" || what === "form") { c.save(); c.translate(x, 224); c.transform(1, 0, -0.35, 0.6, 0, 0); fill(c, what === "form" ? "#e4e4d6" : "#cdbf94", -24, -12, 48, 26); c.fillStyle = "#6a6a62"; for (let i = 0; i < 4; i++) c.fillRect(-18, -7 + i * 5, 30 - i * 4, 1.4); if (what === "letter") fill(c, "#a83a34", 14, -9, 7, 8); c.restore(); }
    else if (what === "book") { shape(c, "#4b1f1c", () => c.rect(x - 28, 218, 56, 12)); fill(c, "#e8e2c8", x - 26, 216, 52, 5); }
    else if (what === "sack") { shape(c, fade(c, 0, 196, 0, 232, "#a5a08c", "#6d6957"), () => { c.moveTo(x - 24, 232); c.quadraticCurveTo(x - 26, 204, x - 8, 200); c.lineTo(x - 12, 193); c.lineTo(x + 12, 193); c.lineTo(x + 8, 200); c.quadraticCurveTo(x + 26, 204, x + 24, 232); }); fill(c, "#51503f", x - 8, 199, 16, 2); }
    else if (what === "toffee") { shape(c, "#30303a", () => c.ellipse(x, 224, 8, 5, 0, 0, 7)); for (const [a, b] of [[-2.4, -1], [2.4, -1], [-2.4, 1.6], [2.4, 1.6]]) shape(c, "#b9b9c4", () => c.arc(x + a, 224 + b, 1, 0, 7)); }
    else if (what === "hammer") { c.save(); c.translate(x, 224); c.rotate(-0.12); fill(c, "#8c6234", -30, -2, 54, 5); fill(c, "#50565c", 18, -9, 13, 19); c.restore(); }
    else if (what === "float") { shape(c, fade(c, x - 15, 0, x + 15, 0, "#8d1c16", "#e0402f", "#a32018"), () => c.ellipse(x, 214, 15, 16, 0, 0, 7)); fill(c, "#ddd8c6", x - 15, 211, 30, 5); c.strokeStyle = "#c7b884"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 199); c.quadraticCurveTo(x + 14, 190, x + 28, 228); c.stroke(); c.lineWidth = 1; }
    else if (what === "bulbs") for (const dx of [-16, 14]) { shape(c, "#c8d6d2", () => c.arc(x + dx, 212, 10, 0, 7), "#7d8c8a"); fill(c, "#8a8466", x + dx - 4, 220, 8, 10); c.strokeStyle = "#5d6462"; c.beginPath(); c.moveTo(x + dx - 3, 219); c.lineTo(x + dx - 2, 210); c.lineTo(x + dx + 2, 210); c.lineTo(x + dx + 3, 219); c.stroke(); }
  }

  function person(c, p, o) {
    const x = o.x, drop = p.small ? 26 : 0, w = 56 + (p.wide || 0) - (p.small ? 16 : 0), y = 118 + drop + o.breath, hx = x + o.lean * 7 + o.turn * 3, hy = 72 + drop + o.breath + o.nod * 2;
    const cloth = fade(c, x - w, 0, x + w, 0, p.topDark, p.top, p.top, p.topDark);
    c.lineJoin = "round"; c.lineWidth = 1;
    /* hair behind the head */
    if (p.cut === "bob") shape(c, p.hairDark, () => { c.moveTo(hx - 30, hy - 6); c.quadraticCurveTo(hx, hy - 58, hx + 30, hy - 6); c.lineTo(hx + 31, hy + 34); c.lineTo(hx - 31, hy + 34); });
    if (p.cut === "bun") { shape(c, p.hairDark, () => c.arc(hx - o.turn * 6, hy - 40, 13, 0, 7)); shape(c, p.hairDark, () => c.ellipse(hx, hy - 6, 28, 32, 0, 0, 7)); }
    if (p.cut === "mop") shape(c, p.hairDark, () => c.ellipse(hx, hy - 6, 30, 30, 0, 0, 7));
    /* neck and trunk */
    shape(c, p.dark, () => c.rect(x - 11 + o.lean * 3, hy + 20, 22, y - hy - 6));
    shape(c, cloth, () => { c.moveTo(x - 13, y - 9); c.quadraticCurveTo(x - w * 0.75, y - 4, x - w, y + 16); c.quadraticCurveTo(x - w - 13, y + 55, x - w - 9, 212); c.lineTo(x + w + 9, 212); c.quadraticCurveTo(x + w + 13, y + 55, x + w, y + 16); c.quadraticCurveTo(x + w * 0.75, y - 4, x + 13, y - 9); }, p.topDark);
    if (p.neck === "roll") shape(c, p.topDark, () => c.ellipse(x + o.lean * 3, y - 7, 17, 8, 0, 0, 7), p.top);
    if (p.neck === "round") { shape(c, p.skin, () => c.ellipse(x, y - 6, 16, 12, 0, 0, Math.PI)); c.strokeStyle = "#d9b45c"; c.beginPath(); c.arc(x, y - 8, 17, 0.4, 2.74); c.stroke(); }
    if (p.neck === "collar") { shape(c, "#c9c8b4", () => { c.moveTo(x - 10, y - 9); c.lineTo(x + 10, y - 9); c.lineTo(x, y + 12); }); shape(c, p.topDark, () => { c.moveTo(x - 14, y - 12); c.lineTo(x - 22, y + 2); c.lineTo(x - 2, y + 17); c.lineTo(x - 7, y - 4); }); shape(c, p.topDark, () => { c.moveTo(x + 14, y - 12); c.lineTo(x + 22, y + 2); c.lineTo(x + 2, y + 17); c.lineTo(x + 7, y - 4); }); c.strokeStyle = p.topDark; c.beginPath(); c.moveTo(x, y + 17); c.lineTo(x, 210); c.stroke(); }
    if (p.neck === "apron") { shape(c, "#7c3b35", () => { c.moveTo(x - 24, y + 22); c.lineTo(x + 24, y + 22); c.lineTo(x + 32, 212); c.lineTo(x - 32, 212); }); c.strokeStyle = "#7c3b35"; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 22, y + 24); c.lineTo(x - 13, y - 8); c.moveTo(x + 22, y + 24); c.lineTo(x + 13, y - 8); c.stroke(); c.lineWidth = 1; }
    if (p.neck === "stripes") { c.save(); c.beginPath(); c.rect(x - w - 4, y - 4, 2 * w + 8, 120); c.clip(); c.strokeStyle = "#dfe6df"; c.lineWidth = 4; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(x - w + 3, y + 22 + i * 13); c.quadraticCurveTo(x, y + 28 + i * 13, x + w - 3, y + 22 + i * 13); c.stroke(); } c.restore(); c.lineWidth = 1; }
    /* the head */
    c.save(); c.translate(hx, hy); c.rotate(o.tilt * 0.09); const f = o.turn * 7;
    for (const side of [-1, 1]) if (side * o.turn < 0.5) shape(c, p.dark, () => c.ellipse(side * 25 - f * 0.4, 3, 4, 7, 0, 0, 7));
    shape(c, p.skin, () => { c.moveTo(-25, -10); c.bezierCurveTo(-26, 14, -17, 34, f * 0.4, 35); c.bezierCurveTo(17, 34, 26, 14, 25, -10); c.bezierCurveTo(24, -40, -24, -40, -25, -10); });
    c.save(); c.globalAlpha = 0.45; shape(c, p.dark, () => { const s = o.turn > 0 ? -1 : 1; c.moveTo(s * 25, -12); c.bezierCurveTo(s * 26, 14, s * 17, 34, f * 0.4, 35); c.bezierCurveTo(s * 9, 24, s * 13, 4, s * 13, -14); }); c.restore();
    if (p.beard) { shape(c, p.beard === 2 ? p.hair : p.hairDark, () => { c.moveTo(-25, 4); c.quadraticCurveTo(-14 + f, 14, f - 10, 12); c.lineTo(f + 10, 12); c.quadraticCurveTo(14 + f, 14, 25, 4); c.bezierCurveTo(25, 34, 13, p.beard === 2 ? 54 : 42, f * 0.5, p.beard === 2 ? 55 : 42); c.bezierCurveTo(-13, p.beard === 2 ? 54 : 42, -25, 34, -25, 4); }); }
    /* eyes: they look at the inspector, on the left of the camera; the keeper's do not */
    const look = p.blind ? 0.2 : o.gaze, shut = o.blink || o.down;
    for (const side of [-1, 1]) {
      const ex = side * 10 + f;
      if (shut) { c.strokeStyle = p.dark; c.lineWidth = 1.8; c.beginPath(); c.moveTo(ex - 5, -2); c.quadraticCurveTo(ex, 1, ex + 5, -2); c.stroke(); }
      else { shape(c, "#e9e6da", () => c.ellipse(ex, -3, 5, 3, 0, 0, 7)); shape(c, p.blind ? "#8fa6ac" : "#2a1d16", () => c.arc(ex + look * 2.4, p.blind ? -4 : -3, 2.3, 0, 7)); c.strokeStyle = p.dark; c.lineWidth = 1.4; c.beginPath(); c.moveTo(ex - 6, -4); c.quadraticCurveTo(ex, -8, ex + 6, -4); c.stroke(); }
      c.strokeStyle = p.cut === "bald" ? "#eceae2" : p.hairDark; c.lineWidth = p.beard ? 3 : 2; c.beginPath(); c.moveTo(ex - 6, -11 - o.brow * 2 - side * 0.5); c.quadraticCurveTo(ex, -14 - o.brow * 3, ex + 6, -11 - o.brow * 2 + side * 0.5); c.stroke();
    }
    c.strokeStyle = p.dark; c.lineWidth = 1.7; c.beginPath(); c.moveTo(f + 1 + o.turn * 2, -3); c.quadraticCurveTo(f + 4 * (o.turn < 0 ? -1 : 1) + o.turn * 3, 8, f - 3, 10); c.stroke();
    shape(c, "#4b1c1a", () => c.ellipse(f * 0.9, 20, 8 - o.mouth * 2, 1.1 + o.mouth * 4, 0, 0, 7)); c.strokeStyle = "#a35c50"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(f * 0.9 - 7, 22 + o.mouth * 4); c.quadraticCurveTo(f * 0.9, 25 + o.mouth * 4, f * 0.9 + 7, 22 + o.mouth * 4); c.stroke();
    if (p.small) { c.fillStyle = "#b5714f"; for (const [a, b] of [[-14, 6], [-10, 9], [-6, 6], [9, 6], [13, 9], [16, 5]]) c.fillRect(a + f, b, 1.6, 1.6); }
    /* hair in front */
    const cap = (low, style) => shape(c, style, () => { c.moveTo(-27, low); c.bezierCurveTo(-30, -46, 30, -46, 27, low); c.quadraticCurveTo(20 + f * 0.5, -20, f, -21); c.quadraticCurveTo(-20 + f * 0.5, -20, -27, low); });
    if (p.cut === "bob") { cap(6, p.hair); shape(c, p.hair, () => { c.moveTo(-28, -8); c.quadraticCurveTo(-19, 12, -23, 30); c.lineTo(-32, 30); c.quadraticCurveTo(-34, 2, -28, -8); }); shape(c, p.hair, () => { c.moveTo(28, -8); c.quadraticCurveTo(19, 12, 23, 30); c.lineTo(32, 30); c.quadraticCurveTo(34, 2, 28, -8); }); }
    if (p.cut === "short" || p.cut === "bun" || p.cut === "crop") cap(p.cut === "crop" ? -8 : -2, p.hair);
    if (p.cut === "mop") { cap(-1, p.hair); for (let i = -3; i < 4; i++) shape(c, p.hair, () => { c.moveTo(i * 7 - 6, -27); c.lineTo(i * 7 + 6, -27); c.lineTo(i * 7 + f * 0.6 + (i % 2 ? 3 : -2), -11); }); }
    if (p.cut === "bald") for (const s of [-1, 1]) shape(c, p.hair, () => { c.moveTo(s * 24, -18); c.quadraticCurveTo(s * 33, -8, s * 26, 8); c.lineTo(s * 22, 5); });
    if (p.cut === "cap") { for (const s of [-1, 1]) shape(c, p.hair, () => c.rect(s * 24 - 3, -12, 6, 16)); shape(c, "#1c2740", () => { c.moveTo(-29, -14); c.bezierCurveTo(-34, -48, 34, -48, 29, -14); }); shape(c, "#0d1424", () => { c.moveTo(-25 + f, -17); c.quadraticCurveTo(f, -23, 25 + f, -17); c.quadraticCurveTo(f * 1.6, -6, -25 + f, -17); }); fill(c, "#c9a94a", f - 4, -30, 8, 6); }
    c.restore();
    /* arms on the table; one hand may move while talking */
    c.lineCap = "round"; const hand = (a, b) => shape(c, p.skin, () => c.ellipse(a, b, 11, 7, 0.2, 0, 7), p.dark);
    const arm = (s, tx, ty) => { const ex = x + s * (w + 14); for (const [style, width] of [[p.topDark, 23], [p.top, 19]]) { c.strokeStyle = style; c.lineWidth = width; c.beginPath(); c.moveTo(x + s * (w - 4), y + 26); c.quadraticCurveTo(ex + s * 6, y + 62, ex, 200); c.lineTo(tx + s * 14, ty); c.stroke(); } c.lineWidth = 1; hand(tx, ty + 1); };
    arm(1, x + 9, 212); if (o.wave) arm(-1, x - 34, 196 - o.wave * 26); else arm(-1, x - 9, 213);
    c.lineCap = "butt"; c.lineWidth = 1;
  }

  const clock = (time, t) => { const [h, m, s] = time.split(":").map(Number), n = h * 3600 + m * 60 + s + Math.floor(t); return [n / 3600, n / 60 % 60, n % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":"); };
  function stamp(c, clip, t) {
    c.save(); c.textAlign = "right"; c.textBaseline = "middle"; const face = '700 15.5px "DIN Alternate", "Bahnschrift", "Liberation Sans Narrow", "Arial Narrow", Arial, sans-serif';
    for (const [x, y, h, rows] of [[230, 12, 35, [[`HALL ${clip.room}`, 22], [`REEL 0${clip.reel}-${String(clip.n + 1).padStart(2, "0")}`, 38]]], [249, 61, 40, [[clock(clip.time, t), 73], [clip.date, 92]]]]) {
      fill(c, "rgba(38, 56, 50, .82)", x, y, W - x, h); c.font = face;
      for (const [text, ty] of rows) { c.fillStyle = "#101814"; c.fillText(text, 315.2, ty + 1.2); c.fillStyle = "#c3d2c4"; c.fillText(text, 314, ty); }
    }
    c.restore();
  }

  /* One picture of a clip. t: seconds into it; talking: 0 or 1; still: no movement at all. */
  function draw(canvas, clip, t = 0, { talking = 0, still = true } = {}) {
    const c = canvas.getContext("2d"), r = dice(clip.n + 1), p = PEOPLE[clip.who], k = canvas.width / W;
    c.setTransform(k, 0, 0, k, 0, 0);
    const m = still ? 0 : 1, x = 146 + r() * 18, turn = -0.75 + r() * 0.95, wave = r() < 0.4, down = r() < 0.13, lean = r() - 0.5, tilt = r() * 2 - 1, right = r() < 0.5;
    const beat = Math.sin(t * 9 + clip.n) * Math.sin(t * 5.3), o = {
      x: x + m * Math.sin(t * 0.5) * 1.5, lean, turn: turn + m * Math.sin(t * 0.37 + clip.n) * 0.22, tilt: tilt + m * Math.sin(t * 0.6) * 0.5, nod: m * talking * Math.sin(t * 2.6), breath: m * Math.sin(t * 1.6) * 0.8,
      gaze: turn < 0 ? -0.8 : 0.5, down: down && t < 1.6, blink: !still && (t + clip.n) % 3.7 < 0.14, brow: still ? r() * 0.6 : Math.max(0, Math.sin(t * 1.1 + clip.n)), mouth: talking ? (still ? 0.4 : Math.abs(beat)) : 0.05,
      wave: wave ? 0.55 + m * talking * 0.3 * Math.sin(t * 2.1) : 0,
    };
    room(c, clip.room); chair(c, x - 152); table(c, clip.room); person(c, p, o);
    /* the arms lie on the table: only its front goes over them */
    c.save(); c.beginPath(); c.rect(0, 221, W, 20); c.clip(); table(c, clip.room); c.restore();
    const at = right ? 236 : 62; cup(c, at); if (THINGS[clip.n]) thing(c, THINGS[clip.n], right ? 74 : 232);
    /* tape: soft light from above, a bright line at the edge, and a few torn rows */
    fill(c, fade(c, 0, 0, 0, H, "rgba(255,255,235,.10)", "rgba(0,0,0,0)", "rgba(0,10,20,.22)"), 0, 0, W, H);
    if (!still) { const q = dice(Math.floor(t * 12) + 5); for (let i = 0; i < 4; i++) fill(c, `rgba(235,245,240,${0.05 + q() * 0.12})`, q() * W * 0.7, q() * H, 30 + q() * 150, 1); fill(c, "rgba(230,240,235,.16)", 0, H - 5, W, 1 + q() * 3); }
    stamp(c, clip, t);
  }

  /* ---- the wall of the desk: a round badge, 268 units from its middle to the letters ---- */
  function wall(canvas) {
    const c = canvas.getContext("2d", { willReadFrequently: true }), k = canvas.width / 934;
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, 934, 700); c.translate(471, 355);
    const ring = (text, from, step, style, low) => { c.font = '700 60px "Times New Roman", "Liberation Serif", Times, serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = style; [...text].forEach((ch, i) => { const a = (from + i * step) * Math.PI / 180; c.save(); c.translate(268 * Math.cos(a), 268 * Math.sin(a)); c.rotate(a + (low ? -1 : 1) * Math.PI / 2); c.fillText(ch, 0, 2); c.restore(); }); };
    ring("HARBOUR LIGHTS", 204, 10.15, "#fc181c"); ring("INQUIRY OFFICE", 172, -11.8, "#10107c", true);
    for (const s of [-1, 1]) shape(c, "#f4d820", () => c.arc(s * 263, -45, 12, 0, 7), "#10107c");
    /* kelp on both sides, a tower with two beams, and the sea */
    c.lineWidth = 2;
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = 0.25 + i * 0.26, bx = s * (166 - i * 4) * Math.sin(a * 0.9 + 0.5), by = 150 - i * 34; c.save(); c.translate(bx, by); c.rotate(s * (0.7 - i * 0.16)); for (const u of [-1, 1]) shape(c, u < 0 ? "#18a060" : "#38cc78", () => { c.moveTo(0, 14); c.quadraticCurveTo(u * 26, 4, u * 12, -30); c.quadraticCurveTo(u * 2, -8, 0, 14); }, "#10107c"); c.restore(); }
    for (const s of [-1, 1]) shape(c, "#f4d820", () => { c.moveTo(s * 20, -118); c.lineTo(s * 128, -160); c.lineTo(s * 128, -92); }, "#10107c");
    shape(c, "#f4f4f4", () => { c.moveTo(-24, -96); c.lineTo(24, -96); c.lineTo(42, 112); c.lineTo(-42, 112); }, "#10107c");
    for (const y of [-60, 10, 80]) shape(c, "#fc181c", () => { const a = 24 + (y + 96) * 0.0865, b = a + 2.6; c.moveTo(-a, y); c.lineTo(a, y); c.lineTo(b, y + 30); c.lineTo(-b, y + 30); });
    shape(c, "#f4d820", () => c.rect(-18, -134, 36, 34), "#10107c"); shape(c, "#fc181c", () => { c.moveTo(-26, -134); c.lineTo(0, -162); c.lineTo(26, -134); }, "#10107c"); shape(c, "#10107c", () => c.rect(-32, -101, 64, 7));
    for (let i = 0; i < 3; i++) shape(c, ["#f4f4f4", "#4090e8", "#2050c0"][i], () => { const y = 112 + i * 20; c.moveTo(-124 + i * 8, y + 26); for (let q = -4; q < 4; q++) c.quadraticCurveTo(q * 31 + 15 + i * 6, y - 12, q * 31 + 31 + i * 4, y + 8); c.lineTo(124 - i * 8, y + 26); }, "#10107c");
    /* no half-tones: a dot is there or it is not */
    const data = c.getImageData(0, 0, canvas.width, canvas.height); for (let i = 3; i < data.data.length; i += 4) data.data[i] = data.data[i] > 127 ? 255 : 0; c.putImageData(data, 0, 0);
  }

  /* The clock: the island at dusk, with three hands. */
  function dial(canvas, now) {
    const c = canvas.getContext("2d"), k = canvas.width / 230; c.setTransform(k, 0, 0, k, 0, 0); fill(c, "#000", 0, 0, 230, 230);
    c.save(); c.beginPath(); c.arc(115, 115, 113, 0, 7); c.clip();
    fill(c, fade(c, 0, 0, 0, 122, "#1a2c7c", "#7f5aa8", "#f0a070"), 0, 0, 230, 122); fill(c, fade(c, 0, 120, 0, 230, "#d08878", "#3a5c98", "#122860"), 0, 120, 230, 110);
    shape(c, "#181838", () => { c.moveTo(20, 124); c.quadraticCurveTo(56, 92, 92, 104); c.quadraticCurveTo(130, 110, 150, 124); }); fill(c, "#f0ece0", 66, 58, 10, 44); fill(c, "#c83030", 66, 74, 10, 9); fill(c, "#fff0a0", 66, 50, 10, 8);
    c.globalAlpha = 0.5; shape(c, "#fff0a0", () => { c.moveTo(76, 54); c.lineTo(230, 26); c.lineTo(230, 78); }); c.globalAlpha = 1; for (let i = 0; i < 9; i++) fill(c, "rgba(255,220,180,.5)", 40 + (i * 53) % 150, 130 + i * 11, 34 - i * 2, 1.5);
    c.restore();
    c.font = '700 30px "Open Sans", "Noto Sans", "Segoe UI", Cantarell, sans-serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#f4c418"; for (const [n, x, y] of [["12", 115, 20], ["3", 212, 116], ["6", 115, 212], ["9", 18, 116]]) c.fillText(n, x, y);
    const s = now.getSeconds(), mi = now.getMinutes() + s / 60, h = now.getHours() % 12 + mi / 60;
    for (const [turn, long, wide, style] of [[h / 12, 58, 9, "#f4e428"], [mi / 60, 92, 7, "#e87818"], [s / 60, 96, 2, "#d81c1c"]]) { const a = turn * 2 * Math.PI - Math.PI / 2; c.strokeStyle = style; c.lineWidth = wide; c.beginPath(); c.moveTo(115, 115); c.lineTo(115 + long * Math.cos(a), 115 + long * Math.sin(a)); c.stroke(); }
    fill(c, "#f4f0e0", 109, 109, 12, 12);
  }
  window.SCENES = { draw, wall, dial, clock, PEOPLE, THINGS };
})();
