"use strict";
/* CARAPACE — the display of the suit. It draws light, not paint: the canvas is added to the scene
   (mix-blend-mode in style.css), so an intensity of 100 out of 255 is a darker amber, never a transparent one.
   Positions follow the published client code and agree with the frames to 2 px at 1024 x 768;
   figures, cross, silhouette, lamp, tools and signs are our own drawings. */
(() => {
  const AMBER = [255, 160, 0], RED = [250, 0, 0], REDDISH = [255, 16, 16], GREEN = [0, 160, 0];
  const CELL = 20, TALL = 24, FONT = '"Trebuchet MS", Cantarell, "Lucida Sans Unicode", "Lucida Grande", Verdana, sans-serif';
  const light = (c, a) => { a = Math.min(255, Math.max(0, a)) / 255; return `rgb(${c.map((v) => Math.round(v * a)).join(",")})`; };
  const path = (d) => new Path2D(d);

  const FIGURES = [
    "M10 1.2C5.6 1.2 4 5.6 4 11S5.6 20.8 10 20.8 16 16.4 16 11 14.4 1.2 10 1.2Z", "M6.4 4.4L11.4 1.4V22", "M4.6 5.4C5.4 -.4 15 .2 14.6 6.4C14.2 11.6 7 14.6 4.4 20.8H16",
    "M4.6 2.8C8.4 .2 14.6 1 14.3 5.8C14 9.8 10.2 10.4 7.8 10.4C12.4 10.4 15.8 12 15.6 15.6C15.2 21.6 8 22 4 19.6", "M12.9 22V1.6L3.6 15.6H16.6", "M14.6 1.4H6.2L5.4 10C10.4 7.8 15.8 10 15.6 14.8C15.4 21 8.6 22.2 4.2 19.8",
    "M14 1.4C8.2 2.4 4.4 8 4.4 14C4.4 23 15.8 22.8 15.8 15C15.8 7.8 6.4 7.8 4.6 13.6", "M3.8 1.4H16.2C11.4 8.2 9 14.6 8.4 22", "M10 1.2C3.6 1.2 3.4 9.6 10 10.2C17.4 10.8 17.6 20.8 10 20.8S2.6 10.8 10 10.2C16.6 9.6 16.4 1.2 10 1.2Z",
    "M6 20.8C11.8 19.8 15.6 14.2 15.6 8.2C15.6 -.8 4.2 -.6 4.2 7.2C4.2 14.4 13.6 14.4 15.4 8.6",
  ];
  const SHAPES = {
    /* 32 x 32: a cross with a beat cut through it */
    cross: "M12.6 5.4H19.4Q20.6 5.4 20.6 6.6V11.4H25.4Q26.6 11.4 26.6 12.6V15H21.4L19.6 11.4L15.6 20L13 15H5.4V12.6Q5.4 11.4 6.6 11.4H11.4V6.6Q11.4 5.4 12.6 5.4ZM5.4 17H11.8L15.8 24.4L19.8 15.8L20.4 17H26.6V19.4Q26.6 20.6 25.4 20.6H20.6V25.4Q20.6 26.6 19.4 26.6H12.6Q11.4 26.6 11.4 25.4V20.6H6.6Q5.4 20.6 5.4 19.4Z",
    /* 40 x 40: round helmet, collar, tanks, arms along the body, heavy boots */
    suit: "M25.5 1.5C29.2 1.5 31 4 31 6.8C31 8.6 30.4 10 29.4 11L34.2 12.6Q36.6 13.4 36.9 16L37.8 25.4L34.6 26L33 18.6L32.6 25.6L33 30L34.6 38.6H27.6L25.5 28.6L23.4 38.6H16.4L18 30L18.4 25.6L18 18.6L16.4 26L13.2 25.4L14.1 16Q14.4 13.4 16.8 12.6L21.6 11C20.6 10 20 8.6 20 6.8C20 4 21.8 1.5 25.5 1.5Z",
    visor: "M22 5.4H29V8.2H22Z", chest: "M22 16H29V21H22Z",
    /* 32 x 32: a hand lamp with a square mouth */
    lamp: "M4.4 11.6H22.4L25 8.4H31V25.4H25L22.4 22.2H4.4Q2.4 22.2 2.4 20.2V13.6Q2.4 11.6 4.4 11.6ZM8 11.6V9H16V11.6",
    charge: "M5.6 14.6H28.2V19.2H5.6Z",
    foamIcon: "M7 3H13V6H15V21H5V6H7Z", driverIcon: "M6 3H14V6H11.4V18L10 22L8.6 18V6H6Z", rodsIcon: "M9 2H11V15H15V17H11V22H9V17H5V15H9Z",
    /* 170 x 45: the tools, seen from the side */
    bar: "M18 17H24V19H40V17H46V19H62V17H68V20H112L126 13H150L156 16V30L150 33H126L112 26H68V29H62V27H46V29H40V27H24V29H18ZM131 19V27H144V19Z",
    foam: "M24 14H58V10H104V14H128L136 9H146V20H136L124 23L128 40H114L108 25H92V29H66V25H42L36 30H24ZM64 31H94V39Q79 43 64 39Z",
    driver: "M34 13L40 9H58V6H116V10L128 13L132 20L126 25L130 41H115L110 27H98L96 33H82L84 27H56V23H34ZM88 28.4L87 31H94L95 28.4Z",
    rods: "M34 13H120L128 10V16.4L120 15.6H34ZM44 21H130L138 18V24.4L130 23.6H44ZM54 29H140L148 26V32.4L140 31.6H54ZM74 9H82V36H74Z",
    /* 64 x 64: what is hurting */
    heat: "M14 52C6 42 22 36 14 24C10 18 14 12 18 8C16 18 28 24 24 36C22 44 18 46 20 52ZM32 52C24 42 40 36 32 24C28 18 32 12 36 8C34 18 46 24 42 36C40 44 36 46 38 52ZM50 52C42 42 58 36 50 24C46 18 50 12 54 8C52 18 62 24 60 36C58 44 54 46 56 52Z",
    shock: "M32 4L62 58H2ZM32 13L10 53H54ZM35 20L24 38H31L27 50L41 32H33L38 20Z",
    gas: "M12 44C2 44 2 30 12 30C12 18 28 14 32 24C38 16 52 20 50 30C62 30 62 44 52 44ZM14 50H22V54H14ZM28 52H36V56H28ZM42 50H50V54H42ZM20 32H26V38H20ZM38 32H44V38H38Z",
    /* 44 x 44 */
    cell: "M12 10H17V6H27V10H32V40H12ZM16 14V22H28V14Z", aid: "M6 12H38V38H6ZM19 17V22H14V28H19V33H25V28H30V22H25V17ZM15 12V7H29V12H26V10H18V12Z",
  };
  const P = {}; for (const k in SHAPES) P[k] = path(SHAPES[k]); const DIGITS = FIGURES.map(path);

  let c, W, H, G, R;
  const at = (x, y, draw) => { c.save(); c.translate(x, y); draw(); c.restore(); };
  const solid = (shape, colour, glow) => { c.fillStyle = colour; if (glow) { c.shadowColor = colour.replace("rgb", "rgba").replace(")", ",.2)"); c.shadowBlur = glow * unit; } c.fill(shape, "evenodd"); c.shadowBlur = 0; };
  let unit = 1;

  function number(x, y, n, colour) {                                          /* three cells, no zeros at the left (code) */
    const s = String(Math.min(999, n)); c.strokeStyle = colour; c.lineWidth = 2.6; c.lineCap = "butt"; c.lineJoin = "miter"; c.miterLimit = 3;
    for (let i = 0; i < 3; i++, x += CELL) { const ch = s[i - 3 + s.length]; if (ch) at(x, y, () => c.stroke(DIGITS[+ch])); }
    return x;
  }
  const suitX = () => Math.max(W / 5, 3 * 40 + 8);

  function vitals() {
    const y = H - 36, bad = G.health <= R.LOW, a = G.health <= R.WORST ? 255 : R.lit(G.healthFade), colour = light(bad ? RED : AMBER, a);
    at(16, H - 36, () => solid(P.cross, colour, 5));
    const x = number(42, y, Math.max(G.health > 0 ? 1 : 0, Math.floor(G.health)), colour);
    c.fillStyle = light(AMBER, a); c.fillRect(x + CELL / 2, y, CELL / 10, TALL);   /* never red (code) */
    const e = R.lit(G.energyFade), glow = light(AMBER, e), sx = suitX(), part = Math.min(100, G.energy) / 100;
    at(sx, H - 43, () => {
      c.strokeStyle = light(AMBER, e * .55); c.lineWidth = 1.3; c.stroke(P.suit); c.stroke(P.visor); solid(P.suit, light(AMBER, e * .16));
      for (let i = 0; i < 4; i++) { c.fillStyle = light(AMBER, part * 4 > i ? e : e * .4); c.fillRect(4, 36 - i * 4.4, 4, 2.8); }
      if (part > 0) { c.beginPath(); c.rect(0, 40 - 40 * part, 40, 40 * part); c.clip(); solid(P.suit, light(AMBER, e * .62), 3); c.strokeStyle = light(AMBER, Math.min(255, e * 1.25)); c.lineWidth = 1.8; c.stroke(P.suit); solid(P.visor, glow); solid(P.chest, glow); }
    });
    number(sx + 40, y, Math.floor(G.energy), glow);
  }
  function count() {
    const own = G.hand && G.tools[G.hand]; if (!own || G.hand === "bar") return;
    const colour = light(AMBER, Math.max(100, G.ammoFade)), y = H - 36; let x;
    if (own.clip !== undefined) { x = number(W - 8 * CELL - 24, y, own.clip, colour) + CELL / 2; c.fillStyle = colour; c.fillRect(x, y, 2, TALL); x = number(x + 2 + CELL / 2, y, own.spare, colour); }
    else x = number(W - 4 * CELL - 24, y, own.spare, colour);
    at(x, y - 3, () => solid(P[G.hand + "Icon"], colour, 2));
  }
  function lamp() {
    const l = G.torch, low = l.charge < 20, a = l.on ? 225 : 100, colour = light(low ? REDDISH : AMBER, a);
    at(W - 48, 16, () => {
      c.strokeStyle = colour; c.lineWidth = 2; c.stroke(P.lamp);
      if (l.on) { const g = c.createLinearGradient(33, 0, 48, 0); g.addColorStop(0, colour); g.addColorStop(1, "#000"); c.fillStyle = g; c.beginPath(); c.moveTo(33, 9); c.lineTo(48, 2); c.lineTo(48, 32); c.lineTo(33, 25); c.fill(); }
      c.beginPath(); c.rect(5.6 + 22.6 * (1 - l.charge / 100), 0, 32, 32); c.clip(); solid(P.charge, light(low ? REDDISH : AMBER, a * .72));
    });
  }

  /* The five columns (code: 10 px from the corner, cells of 20, 5 between them; tools of 170 x 45) */
  const BIG = 170, HIGH = 45;
  function cells(menu) {
    const list = []; let x = 10;
    for (let i = 0; i < 5; i++) { const tools = R.column(i), open = menu.id && menu.column === i, w = open ? BIG : 20; list.push({ x, w, open, tools }); x += w + 5; }
    return list;
  }
  function ammoBar(id, x, y) {
    const own = G.tools[id], def = R.TOOLS[id]; if (id === "bar" || !R.ready(id)) return;
    const f = Math.min(1, (own.spare + (own.clip || 0)) / (def.max + (def.clip || 0))), w = Math.max(1, Math.floor(20 * f));
    c.fillStyle = light(GREEN, 255); c.fillRect(x, y, w, 4); c.fillStyle = light(AMBER, 128); c.fillRect(x + w, y, 20 - w, 4);
  }
  function menu() {
    if (!G.menu) return;
    c.textAlign = "right"; c.textBaseline = "alphabetic";
    cells(G.menu).forEach((o, i) => {
      c.fillStyle = light(AMBER, 72); c.fillRect(o.x, 10, 20, 20);
      c.save(); c.translate(o.x + 12.4, 23.2); c.scale(.32, .25); c.strokeStyle = light(AMBER, 200); c.lineWidth = 5; c.stroke(DIGITS[i + 1]); c.restore();
      let y = 30;
      for (const id of o.tools) {
        if (!o.open) { c.fillStyle = R.ready(id) ? light(AMBER, 128) : light(REDDISH, 96); c.fillRect(o.x, y, 20, 20); y += 25; continue; }
        const on = G.menu.id === id, colour = on ? light(AMBER, 236) : R.ready(id) ? light(AMBER, 192) : light(REDDISH, 128);
        if (on) { c.fillStyle = light(AMBER, 31); c.fillRect(o.x, y, BIG, HIGH); }
        at(o.x, y, () => solid(P[id], colour, on ? 5 : 2));
        if (on) { c.strokeStyle = light([255, 190, 60], 255); c.lineWidth = 1.4; c.beginPath(); for (const [cx, cy, dx, dy] of [[o.x + .7, y + .7, 1, 1], [o.x + BIG - .7, y + .7, -1, 1], [o.x + .7, y + HIGH - .7, 1, -1], [o.x + BIG - .7, y + HIGH - .7, -1, -1]]) { c.moveTo(cx + dx * 4, cy); c.lineTo(cx, cy); c.lineTo(cx, cy + dy * 4); } c.stroke(); }
        ammoBar(id, o.x + 10, y); y += HIGH + 5;
      }
    });
  }

  /* Damage: four wedges round the centre. The front one is on two frames; the others are that one, turned. */
  function pain() {
    const spot = { front: [W / 2, H / 2 - 144, 0], rear: [W / 2, H / 2 + 144, 2], left: [W / 2 - 144, H / 2, 3], right: [W / 2 + 144, H / 2, 1] };
    for (const k in spot) {
      const f = G.pain[k]; if (f <= .4) continue; const a = 255 * Math.max(f, .5), [x, y, q] = spot[k];
      c.save(); c.translate(x, y); c.rotate(q * Math.PI / 2);
      const g = c.createLinearGradient(0, 4, 0, 40); g.addColorStop(0, "#000"); g.addColorStop(1, light(RED, a)); c.fillStyle = g;
      c.beginPath(); c.moveTo(-58, 2); c.lineTo(58, 2); c.lineTo(23, 39); c.lineTo(4, 39); c.lineTo(0, 33); c.lineTo(-4, 39); c.lineTo(-23, 39); c.fill();
      c.strokeStyle = light(RED, a); c.lineWidth = 2.4; c.beginPath(); c.moveTo(-60, 0); c.lineTo(-24, 38); c.moveTo(60, 0); c.lineTo(24, 38); c.stroke(); c.restore();
    }
  }
  function tiles() { const colour = light(AMBER, R.blink() * 256); G.tiles.forEach((o, i) => at(8, H - 128 - i * 64, () => solid(P[o.kind], colour, 2))); }
  function history() {
    for (const h of G.history) {
      const y = H - (32 + HIGH * 2 + (HIGH + 5) * h.slot), a = (h.until - G.t) * 80; if (y < 60) continue;
      const colour = light(AMBER, a);
      if (P[h.kind + "Icon"] && h.n) { at(W - 30, y + 10, () => solid(P[h.kind + "Icon"], colour, 2)); number(W - 34 - 3 * CELL, y + 10, h.n, colour); }
      else if (P[h.kind + "Icon"] || h.kind === "bar") at(W - BIG, y, () => solid(P[h.kind], colour, 3));
      else at(W - 54, y, () => solid(P[h.kind], colour, 3));
    }
  }
  function cross() { c.fillStyle = light(AMBER, 150); const x = Math.round(W / 2), y = Math.round(H / 2); for (const [a, b, w, h] of [[-9, -.6, 5, 1.2], [4, -.6, 5, 1.2], [-.6, -9, 1.2, 5], [-.6, 4, 1.2, 5]]) c.fillRect(x + a, y + b, w, h); }

  /* Text of the ride and of the voice. Letters come in one by one, orange, and turn grey in .25 s (code).
     o: when it starts, seconds for each letter, when it goes, seconds to go. */
  const GREY = [160, 160, 168], HOT = [240, 134, 44];
  function written(lines, y, size, o, still, align = "center") {
    const age = G.t - o.at; if (age < 0 || age > o.hold + o.fade) return;
    const out = age > o.hold ? 1 - (age - o.hold) / o.fade : 1; let n = 0;
    c.font = `bold ${size}px ${FONT}`; c.textAlign = "left"; c.textBaseline = "alphabetic";
    lines.forEach((line, i) => {
      let x = align === "center" ? (W - c.measureText(line).width) / 2 : align;
      for (const ch of line) {
        const since = still ? 9 : age - ++n * o.each; if (since < 0) return;
        const mix = Math.max(0, 1 - since / .25); c.fillStyle = light(GREY.map((v, k) => v + (HOT[k] - v) * mix), 255 * out);
        c.fillText(ch, x, y + i * size * 1.45); x += c.measureText(ch).width;
      }
    });
  }
  function wrap(text, size, width) {
    c.font = `bold ${size}px ${FONT}`; const lines = [""];
    for (const word of text.split(" ")) { const last = lines[lines.length - 1], next = last ? last + " " + word : word; if (c.measureText(next).width > width && last) lines.push(word); else lines[lines.length - 1] = next; }
    return lines;
  }
  const NAMES = ["Nura Casals", "Marta Soler", "Ilse Vidal"];
  function ride(still) {
    const t = G.t, up = still ? (t < 4.5 ? 1 : 0) : Math.min(1, Math.max(0, (t - .5) / .5)) * Math.min(1, Math.max(0, 5 - t));
    if (up > 0) {                                                             /* the name, in thin letters set far apart */
      const word = "CARAPACE", wide = Math.min(W * .25, 480), size = wide * .083; c.strokeStyle = light([176, 176, 176], 255 * up); c.lineWidth = Math.max(1.6, size * .16); c.lineCap = "butt"; c.lineJoin = "miter";
      const letters = { C: "M10 1.5L7 0H3L0 3V7L3 10H7L10 8.5", L: "M0 0V10H8", O: "M3 0H7L10 3V7L7 10H3L0 7V3Z", S: "M10 1H3L0 3L10 7L7 9H0", A: "M0 10L5 0L10 10", R: "M0 10V0H7L10 3V4L7 6H0M5 6L10 10", P: "M0 10V0H7L10 3V4L7 7H0", E: "M10 0H0V10H10M0 5H7" };
      [...word].forEach((ch, i) => at(W / 2 - wide / 2 + i * (wide - size) / (word.length - 1), H * .5 - size / 2, () => { c.scale(size / 10, size / 10); c.lineWidth = 1.5; c.stroke(path(letters[ch])); }));
    }
    written(["Deepwell Geothermal Works", "Shaft Two, Gallery 3"], H * .497, 14, { at: 5.6, each: .01, hold: 4.4, fade: 1 }, still);
    NAMES.forEach((name, i) => { const age = t - 14 - i * 3; if (age < 0 || age > 3) return; c.font = `bold 14px ${FONT}`; c.textAlign = "left"; c.fillStyle = light([128, 128, 128], 255 * (still ? 1 : Math.min(1, age / .5, Math.max(0, (3 - age) / .5)))); c.fillText(name, W * .1, H * .81); });
  }
  function report(still) {
    const s = G.tally, m = Math.floor(s.time / 60), sec = String(Math.round(s.time % 60)).padStart(2, "0");
    written(["You are out.", `Time ${m}:${sec}`, `Health ${Math.floor(G.health)}, energy ${Math.floor(G.energy)}`, `Hurt ${s.hurt}, bad falls ${s.falls}, tries ${s.tries + 1}`], H * .42, 17, { at: G.ended + 9.2, each: .02, hold: 1e6, fade: 1 }, still);
  }

  function draw(ctx, w, h, u, still) {
    c = ctx; R = window.RULES; G = R.G; unit = u; W = w / u; H = h / u;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(u, 0, 0, u, 0, 0); c.globalCompositeOperation = "lighter";
    if (G.phase === "ride") { ride(still); return; }
    if (G.suit && (G.phase === "walk" || G.phase === "dead")) { vitals(); count(); lamp(); history(); tiles(); pain(); if (G.hand && G.phase === "walk") cross(); menu(); }
    if (G.said && G.t - G.said.t < 3.6) { const size = 14, lines = wrap(G.said.text, size, Math.min(W * .82, 520)); written(lines, H * .8 - (lines.length - 1) * size * 1.45, size, { at: G.said.t, each: .02, hold: 3, fade: .5 }, still); }
    if (G.phase === "done") report(still);
  }
  /* What is under a point of the picture, in its pixels: the lamp, or a cell of the open menu. */
  function hit(x, y, w, u) {
    G = window.RULES.G; R = window.RULES; if (!G.suit || G.phase !== "walk") return null; x /= u; y /= u; W = w / u;
    if (x > W - 60 && y < 56) return { lamp: true };
    if (!G.menu) return null;
    let i = 0; for (const o of cells(G.menu)) { if (x >= o.x - 2 && x <= o.x + o.w + 3) { if (o.open && y >= 30) { const n = Math.floor((y - 30) / (HIGH + 5)); if (o.tools[n]) return { tool: o.tools[n] }; } if (y < 60) return { column: i }; } i++; }
    return null;
  }
  window.HUD = { draw, hit, scale: (w, h) => Math.max(.72, Math.min(h / 768, w / 460)), light, AMBER, RED };
})();
