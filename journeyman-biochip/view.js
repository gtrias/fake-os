"use strict";
/* HINDSIGHT, the window: one wide picture for each room, the parts of it that change, the call from the Office and the way over the Stile.
   The pictures are our own, drawn by scenes/render.c; the layout of the call and of the way is measured on frames of the game. */
const VIEW = (() => {
  const R = typeof RULES === "object" ? RULES : null, WIDE = 1935, HIGH = 512, SEEN = 1024, HOR = 184, RAD = 652, pics = {};
  const load = (name) => pics[name] ??= (() => { const i = new Image(), p = { image: i, ok: false }; p.done = new Promise((done) => { i.onload = () => { p.ok = true; done(); }; i.onerror = () => { if (p.again) return done(); p.again = true; setTimeout(() => { i.src = `scenes/${name}.webp?again`; }, 1500); }; }); i.src = `scenes/${name}.webp`; return p; })();
  const both = (room) => [load(room), load(room + "-bits")], ready = (room) => both(room).every((p) => p.ok), wait = (...rooms) => Promise.all(rooms.flatMap(both).map((p) => p.done));
  /* a point of a room, in metres, to the strip */
  const at = (x, y, z) => [(Math.atan2(x, z) * 180 / Math.PI + 85) / 170 * WIDE, HOR - RAD * (y - 1.55) / Math.hypot(x, z)];
  const degrees = (px) => px / WIDE * 170 - 85;
  const NAME = { stand: "Harmonium", window: "Window", jar: "Cork jar", recorder: "Tape recorder", socket: "Socket", heater: "Heater", door: "Glass door", stile: "The Stile", desk: "Odile's desk" };

  /* the things of the room: where the visitor can point */
  function spots(g) {
    const box = (id, p, w, h, name = NAME[id]) => { const [x, y] = at(...p); return { id, name, x: x - w / 2, y: y - h / 2, w, h }; };
    if (g.at === "office") return [box("plate0", [-2.61, 1.42, 1.67], 190, 150, "1893"), box("plate1", [-2.05, 1.42, 2.65], 178, 142, "1954"), box("plate2", [-1.37, 1.42, 3.65], 156, 126, "2088"), box("stile", [0, 1.45, 5], 230, 330), box("desk", [2.55, .8, 3.55], 280, 200)];
    if (g.at === "ferry") return [box("stand", [-3.24, 1.2, 1.75], 230, 120), box("window", [-.33, 1.7, 4.09], 84, 120), box("jar", [1.33, 1.56, 3.98], 84, 104), box("person", [2.12, .85, 2.3], 210, 330, "Marit")];
    if (g.at === "hut") { const s = g.place.heater === "stowed"; return [box("recorder", [-.62, 1.12, 3.35], 200, 128), ...(s ? [box("heater", [-.05, .36, 3.27], 124, 112)] : []), box("socket", [.68, .62, 3.74], 62, 66), ...(s ? [] : [box("heater", [.98, .34, 3.1], 130, 122)]), box("person", [2.28, 1, 2.72], 150, 380, "Anton")]; }
    const o = g.place.door === "open"; return [o ? box("door", [-1.07, 1.42, 3.02], 80, 190) : box("door", [0, 1.42, 3.4], 400, 160), ...R.SLOTS.map((n, i) => box("slot" + i, [-.8 + i * .4, 1.33, 3.32], 74, 134, n)), box("person", [2.15, .95, 2.42], 170, 300, "Ife")];
  }
  const middle = (s) => Math.max(0, Math.min(WIDE - SEEN, s.x + s.w / 2 - SEEN / 2));

  /* which parts lie over the picture now */
  function parts(g) {
    const p = g.place, look = g.watch && g.watch.phase !== "away" ? g.watch.phase : "", b = [];
    if (g.at === "office") return R.ORDER.map((k, i) => g.mended.includes(k) && "plate" + i).filter(Boolean);
    if (g.at === "ferry") { if (p.window !== "sheet") b.push("window-" + p.window); if (p.stand) b.push("stand"); if (p.jar === "open") b.push(p.cork ? "jar-less" : "jar-open"); if (look) b.push(look); }
    if (g.at === "hut") { const off = p.heater !== "on"; if (off) { b.push("dark"); b.push(`${p.heater}-${p.reels ? "reels" : p.socket}`); if (look) b.push("dark-" + look); } else if (look) b.push(look); }
    if (g.at === "station") { if (p.door === "open") b.push("open"); p.slots.forEach((t, i) => { if (t) b.push("tape" + i); }); if (look) b.push(look); } return b;
  }
  const WAVE = { flat: () => 0, level: (t) => .06 * Math.sin(t * 40), off: (t) => t < .36 ? .05 * Math.sin(t * 40) : .62 + .1 * Math.sin(t * 50), song: (t) => .75 * Math.sin(t * 75) * Math.abs(Math.sin(t * Math.PI * 4)) ** .6, whales: (t) => .7 * Math.sin(t * 16 + 5 * t * t), bells: (t) => .85 * Math.sin(t * 120) * Math.exp(-7 * (t * 2.4 % 1)), rain: (t) => { const n = Math.sin(Math.floor(t * 46) * 127.1) * 43758.5; return ((n - Math.floor(n)) - .5) * 1.1; }, none: () => null };
  function wave(c, kind, x, y, w, h, color, width) { const f = WAVE[kind] || WAVE.none; if (f(0) === null) return; c.beginPath(); for (let i = 0; i <= 90; i++) { const t = i / 90; c.lineTo(x + w * t, y + h / 2 - f(t) * h * .46); } c.strokeStyle = color; c.lineWidth = width; c.lineJoin = "round"; c.stroke(); }

  function room(c, w, g, pan, turn = 0) {
    const k = w / SEEN, name = g.at, [strip, bits] = both(name), S = SCENES[name].bits; c.setTransform(k, 0, 0, k, -pan * k, 0); c.globalAlpha = 1; if (!strip.ok || !bits.ok) { c.fillStyle = "#05060a"; c.fillRect(pan, 0, SEEN, HIGH); return; }
    const x0 = Math.max(0, Math.floor(pan) - 1), x1 = Math.min(WIDE, Math.ceil(pan + SEEN) + 1); c.drawImage(strip.image, x0, 0, x1 - x0, HIGH, x0, 0, x1 - x0, HIGH);
    for (const b of parts(g)) {
      if (/^tape/.test(b)) { const [x, y, , h, u, v] = S.tapes, m = at(-.8 + .4 * b.slice(4), 1.33, 3.32)[0] - x; c.drawImage(bits.image, u + m - 38, v + 14, 76, h - 28, x + m - 38, y + 14, 76, h - 28); }
      else { const [x, y, bw, bh, u, v] = S[b]; c.drawImage(bits.image, u, v, bw, bh, x, y, bw, bh); }
    }
    if (name === "hut" && g.place.reels) for (const s of [-1, 1]) { const [x, y] = at(-.62 + s * .235, 1.21, 3.33); c.save(); c.translate(x, y); c.scale(.97, 1); c.rotate(turn * (s < 0 ? 1 : .8)); c.strokeStyle = "rgba(240,244,250,.75)"; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.rotate(2.0944); c.beginPath(); c.moveTo(8, 0); c.lineTo(31, 0); c.stroke(); } c.restore(); }
    if (name === "station" && g.place.door === "shut") { const [ax, ay] = at(-1, 1.76, 3.36), [bx] = at(1, 1.76, 3.36), cy = at(0, 1.09, 3.36)[1]; c.save(); c.beginPath(); c.rect(ax, ay, bx - ax, cy - ay); c.fillStyle = "rgba(150,225,220,.13)"; c.fill(); c.clip(); c.fillStyle = "rgba(215,255,250,.13)"; for (const [s, d] of [[60, 70], [150, 22], [290, 40]]) { c.beginPath(); c.moveTo(ax + s, ay); c.lineTo(ax + s + d, ay); c.lineTo(ax + s + d - 60, cy); c.lineTo(ax + s - 60, cy); c.fill(); } c.restore(); c.strokeStyle = "#a9c6c6"; c.lineWidth = 5; c.strokeRect(ax, ay, bx - ax, cy - ay); c.strokeStyle = "#304448"; c.lineWidth = 1.4; c.strokeRect(ax + 3, ay + 3, bx - ax - 6, cy - ay - 6); c.fillStyle = "#dbe7e6"; c.fillRect(bx - 13, (ay + cy) / 2 - 16, 6, 32); }
    if (name === "station" && g.chip === "scan") g.place.slots.forEach((t, i) => { if (!t) return; const [x, y] = at(-.8 + i * .4, 1.33, 3.32); c.fillStyle = "rgba(0,16,18,.78)"; c.fillRect(x - 33, y + 2, 66, 48); wave(c, R.TAPES.find((q) => q.id === t).wave, x - 29, y + 4, 58, 44, "#22f0ee", 2.4); });
    if (g.chip === "guard" && name !== "office") { const hid = g.act, f = c.createRadialGradient(pan + SEEN / 2, HIGH / 2, 210, pan + SEEN / 2, HIGH / 2, 580); f.addColorStop(0, "rgba(0,190,140,0)"); f.addColorStop(1, `rgba(0,210,150,${hid ? .5 : .26})`); c.fillStyle = f; c.fillRect(pan, 0, SEEN, HIGH); }
  }

  /* ---- the call: struts, three green lines, a face; places measured on the frame, in its units minus (64, 64) ---- */
  const shape = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
  function call(c, w, { face = "", top, name, side, sub = "" }) {
    const k = w / 512, V = VISOR, [pic, bits] = both("odile"), small = w < 400 ? 1.2 : 1; c.setTransform(k, 0, 0, k, 0, 0); c.globalAlpha = 1;
    c.fillStyle = "rgba(0,8,6,.35)"; c.fillRect(0, 0, 512, 256);
    c.save(); shape(c, [113, 0], [396, 0], [398, 127], [258, 209], [117.6, 133.4]); c.clip(); c.fillStyle = "#2a0705"; c.fillRect(100, 0, 310, 220); if (pic.ok) { c.drawImage(pic.image, 0, 40, 640, 472, 112, -4, 288, 212.4); if (face && bits.ok) { const [x, y, bw, bh, u, v] = SCENES.odile.bits[face]; c.drawImage(bits.image, u, v, bw, bh, 112 + x * .45, -4 + (y - 40) * .45, bw * .45, bh * .45); } } c.restore();
    for (const p of [[[99.8, 167.8], [241, 242.9], [241, 256], [0, 256], [0, 227.7]], [[417, 160.4], [512, 211.5], [512, 256], [277.6, 256], [277.6, 242.9]]]) { shape(c, ...p); const f = c.createLinearGradient(0, 160, 0, 256); f.addColorStop(0, "#04383a"); f.addColorStop(.7, "#013a2c"); f.addColorStop(.77, "#013a2c"); f.addColorStop(.78, "#024c22"); f.addColorStop(1, "#025a1c"); c.fillStyle = f; c.fill(); }
    /* struts: dark pipes with a lit edge */
    const pipe = (...p) => { c.lineCap = "butt"; c.lineJoin = "miter"; for (const [width, color] of [[30, "#3c6a2c"], [27.4, "#1c3514"], [21, "#0f1c0a"], [12, "#050a04"], [3, "#16240f"]]) { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineWidth = width; c.strokeStyle = color; c.stroke(); } };
    pipe([97, -20], [101, 150.5]); pipe([-20, 219], [101, 149], [259, 236], [417, 143.6], [540, 208]); pipe([259, 232], [259, 280]); pipe([413, -20], [414, 146]);
    c.strokeStyle = "#64e08a"; c.lineWidth = 1.2; const G = "#8ae8a0"; c.beginPath(); for (const [a, b] of [[0, 8], [51, 78], [113, 181], [326, 396], [430, 456], [500, 512]]) { c.moveTo(a, 12.9); c.lineTo(b, 12.9); } c.moveTo(118.3, 120); c.lineTo(164.7, 145); c.lineTo(174, 145); c.moveTo(334, 145); c.lineTo(346, 145); c.lineTo(397, 116); c.moveTo(0, 233); c.lineTo(222, 233); c.moveTo(293, 233); c.lineTo(512, 233); c.stroke();
    V.word(c, top, 253.5, 17.6, 140, 9.8, { font: "Hind Square", fill: G, align: "center", bold: .2 }); V.word(c, name, 254, 149.6, 150, 9.8, { font: "Hind Square", fill: G, align: "center", bold: .2 }); V.word(c, "OSR.24", 10, 16, 39, 6.2, { font: "Hind Square", fill: G }); V.word(c, "06.CALL", 458, 16, 40, 6.2, { font: "Hind Square", fill: G });
    V.word(c, side[0], 144, 212.4, 0, 11.6, { font: "Hind Square", fill: "#8bef52", align: "right", bold: .3 }); V.word(c, side[1], 144, 227.6, 0, 11.6, { font: "Hind Square", fill: "#8bef52", align: "right", bold: .3 });
    V.word(c, side[2], 417, 219, 0, 17, { fill: "#8bef52", align: "center", bold: .5 }); if (sub) { c.fillStyle = "rgba(0,14,10,.8)"; c.fillRect(0, 236.5, 512, 19.5); V.word(c, sub, 256, 250.6, 0, 9 * small, { font: "Hind Square", fill: "#f4ffd8", align: "center" }); }
  }

  /* ---- the way over the Stile: the whole picture, without the frame; t from 0 to 1 ---- */
  function way(c, w, h, t) {
    const k = w / 640; c.setTransform(k, 0, 0, k, (w - 640 * k) / 2, (h - 360 * k) / 2); c.globalAlpha = 1; c.fillStyle = "#0a0508"; c.fillRect(-300, -200, 1240, 760); const late = Math.max(0, Math.min(1, (t - .5) / .16)), cx = 320, cy = 168;
    let f = c.createLinearGradient(0, 0, 0, 360); f.addColorStop(0, "#120803"); f.addColorStop(.5, "#0c0709"); f.addColorStop(1, "#131019"); c.fillStyle = f; c.fillRect(-300, -200, 1240, 760);
    c.save(); c.translate(cx, cy); for (let i = 0; i < 26; i++) { const a = i * .2417 + .05 + .1 * Math.sin(i * 7.7), q = Math.sin(i * 91.7) * .5 + .5, warm = i % 6 === 1, wide = warm ? .022 : .02 + .05 * q; f = c.createRadialGradient(0, 0, 40, 0, 0, 420); f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(.35, warm ? "rgba(150,74,48,.34)" : `rgba(74,52,70,${.1 + .16 * q})`); f.addColorStop(1, "rgba(40,24,30,.05)"); c.fillStyle = f; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - wide) * 640, Math.sin(a - wide) * 640); c.lineTo(Math.cos(a + wide) * 640, Math.sin(a + wide) * 640); c.fill(); }
    const r = 60 + 34 * t + late * 60; f = c.createRadialGradient(0, 0, 16, 0, 0, r * 1.5); f.addColorStop(0, "rgba(2,6,16,1)"); f.addColorStop(.18, "rgba(6,44,74,.95)"); f.addColorStop(.42, "rgba(14,84,128,.5)"); f.addColorStop(1, "rgba(10,40,80,0)"); c.fillStyle = f; c.beginPath(); c.arc(0, 0, r * 1.5, 0, 7); c.fill(); for (let i = 0; i < 48; i++) { const a = i * .1309 + t * .4, q = Math.sin(i * 37.7) * .5 + .5; c.strokeStyle = `rgba(60,160,205,${.05 + .2 * q})`; c.lineWidth = 1.5 + 3 * q; c.beginPath(); c.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); c.lineTo(Math.cos(a) * (46 + r * q * .8), Math.sin(a) * (46 + r * q * .8)); c.stroke(); } c.restore();
    if (late > 0) {                                                               /* the net, the fan and the rings */
      c.globalAlpha = late; const hill = (x, z) => { const d = Math.abs(x - 320) / 320; return cy + 2 - Math.max(0, d - .26) ** 1.25 * 205 * (1 - z * .085) * (.86 + .3 * Math.sin(d * 13 + z * .9 + t * 5)) + z * z * .55; }; c.strokeStyle = "rgba(196,130,40,.62)"; c.lineWidth = 1.7;
      for (let z = 0; z < 12; z++) { c.beginPath(); for (let x = 0; x <= 640; x += 8) c.lineTo(x, hill(x, z)); c.stroke(); } for (const s of [-1, 1]) for (let i = 0; i < 34; i++) { const x = 320 + s * (84 + i * 7.2), lean = i % 2 ? 1.6 : -1.2; c.beginPath(); for (let z = 0; z < 12; z++) c.lineTo(x + s * z * lean, hill(x + s * z * lean, z)); c.stroke(); }
      for (let i = -8; i <= 8; i++) { c.beginPath(); c.moveTo(cx + i * 9, cy + 26); c.lineTo(cx + i * 104, 420); c.stroke(); } c.fillStyle = "rgba(30,140,50,.55)"; for (const [y, h2, x, l] of [[10, 18, 105, 420], [38, 9, 128, 366], [50, 5, 160, 300]]) c.fillRect(x, y, l, h2);
      c.strokeStyle = "rgba(120,170,224,.85)"; for (const [q, lw] of [[56 + 26 * Math.max(0, t - .7) * 3, 7], [27, 3.4], [19, 4], [9, 3]]) { c.lineWidth = lw; c.beginPath(); c.arc(cx, cy + 2, q, 0, 7); c.stroke(); } c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(cx, 82 + i * 16.5, 5.6 + i * .8, 0, 7); c.stroke(); } c.globalAlpha = 1;
    }
    for (const s of [0, 1]) for (let i = -2; i < 38; i++) { const y = i * 11.3 + (t * 160) % 11.3 - 26, q = Math.sin((i - Math.floor(t * 160 / 11.3)) * 12.9) * .5 + .5, on = `rgba(${90 + 50 * q},${190 + 40 * q},${40 + 20 * q},${.45 + .4 * q})`, X = (x, l) => s ? 640 - x - l : x; c.fillStyle = on; c.fillRect(X(28, 4), y, 4, 2.4); c.fillRect(X(33, 5), y + 3, 5, 2); const l = i % 4 === 0 ? 26 : 8 + 10 * q; c.fillRect(X(42, l), y, l, 2.6); }
    c.fillStyle = "#8af01e"; for (const x of [32, 549]) c.fillRect(x, 163.4, 59, 3.6);
    if (t < .12 || t > .9) { c.globalAlpha = t < .12 ? 1 - t / .12 : (t - .9) / .1; c.fillStyle = "#dff6ff"; c.fillRect(-300, -200, 1240, 760); c.globalAlpha = 1; }
  }
  return { load, both, ready, wait, at, degrees, spots, middle, parts, wave, WAVE, room, call, way, WIDE, HIGH, SEEN };
})();
