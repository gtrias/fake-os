"use strict";
/* CARLINGA: the display, the buttons over it, keys, pointer and sound.
   Everything is drawn into one picture of 640 x 400 (320 x 200 twice as fine, for the letters).
   window.CARLINGA is for tests and captures; it is not game interface. */
(() => {
  const A = window.ART, W = window.WORLD, V = window.VIEW, X = window.TEXTS, { C, AT, Pic, hex, width, wrap } = A;
  const $ = (id) => document.getElementById(id), query = window.matchMedia("(prefers-reduced-motion: reduce)"), narrow = window.matchMedia("(max-width: 700px)");
  const FN = ["tool", "item", "map", "aim", "data"], PAGES = ["main", "hardware", "general", "software"];
  const LEFT = ["vitals", "wide", "rear", "lamp", "shield"], RIGHT = ["night", "compass", "reader", "skates", "spring"];
  const GEAR = { vitals: "Vitals", wide: "Wide view", rear: "Rear view", lamp: "Lamp", shield: "Shield", night: "Night eye", compass: "Compass", reader: "Messages", skates: "Skates", spring: "Spring" };

  let G, ui, visit = 0;
  const pic = new Pic(), lo = new Uint32Array(320 * 200), frame = A.metal(), places = new Map();
  let trace;
  function begin(seed = 1 + Math.floor(Math.random() * 9000)) {
    G = W.create({ seed }); visit++;
    ui = { left: "tool", right: "map", page: "main", zoom: 4, side: false, plan: false, off: { left: false, right: true, mid: true }, item: null, leaf: 0, back: null, help: false, said: 0 };
    trace = [["heart", 8, W.TIME.sweepHeart, [C.red, hex("#cf1f27"), hex("#af1319"), C.red3, hex("#6b070b"), hex("#4b0307")]], ["wave", 9, 5.6, [C.violet, hex("#a34fbf"), hex("#7f3b97"), hex("#5b2b6f"), hex("#431b53"), hex("#2f0f3b")]], ["flow", 13, W.TIME.sweepEnergy, [C.cyan, hex("#00bbbb"), hex("#009393"), C.teal, hex("#005757"), hex("#003f43")]]]
      .map(([id, base, sweep, tones], n) => ({ id, base, sweep, tones, head: [70, 40, 20][n], y: new Float32Array(131).fill(base) }));
    beat = .6; for (let i = 0; i < 400; i++) scope(.02);
  }

  /* ---- the body monitor: each line has a head that rewrites it, and six tones behind (B) ---- */
  let beat = 0, wave = 0;
  const PULSE = [-7, -7, 5, 6];                     /* two columns up and two down, as in the picture (A-) */
  let pulse = -1;
  function scope(dt) {
    const flat = G.faint > 0; wave += dt; beat -= dt; if (beat <= 0) { beat += G.beat(); if (!flat) { pulse = 0; if (G.t > 0) tone("beat"); } }
    for (const l of trace) {
      const to = l.head + 131 / l.sweep * dt;
      for (let i = Math.floor(l.head) + 1; i <= to; i++) { let y = l.base; if (l.id === "heart" && pulse >= 0) { y += PULSE[pulse]; if (++pulse >= PULSE.length) pulse = -1; } if (l.id === "wave") y += Math.sin(wave * 2.1) * 4.6 * (flat ? Math.max(0, 1 - G.faint / 1.6) : 1); if (l.id === "flow" && (G.gear.lamp === "on" || G.gear.shield === "on" || G.swing > 0) && i % 9 < 2) y -= 2; l.y[i % 131] = y; }
      l.head = to % 131;
    }
  }
  function drawScope() {
    for (const l of [trace[1], trace[2], trace[0]]) {
      const head = Math.floor(l.head);
      for (let age = 0; age < 126; age++) { const i = (head - age + 131) % 131, y = Math.round(l.y[i]), from = l.id === "heart" ? l.base : i ? Math.round(l.y[i - 1]) : y, a = Math.max(1, Math.min(y, from)), b = Math.min(16, Math.max(y, from)); pic.lo(5 + i, a, 1, Math.max(1, b - a + (l.id === "heart" ? 1 : 0)), l.tones[Math.min(5, age / 21 | 0)]); }
    }
  }

  /* ---- drawing ---- */
  const put = (span, y0, y1) => { for (let y = y0; y < y1; y++) { const s = span(y); if (!s) continue; for (let x = s[0]; x < s[1]; x++) { const c = lo[y * 320 + x], i = y * 2 * 640 + x * 2; pic.d[i] = pic.d[i + 1] = pic.d[i + 640] = pic.d[i + 641] = c; } } };
  const whole = () => [0, 320], word = (n) => (n < 10 ? "0" : "") + n, clock = (s) => `${Math.floor(s / 60)}:${word(Math.floor(s % 60))}`;
  let hits = [];                                    /* buttons of this moment: { part, key, label, x, y, w, h, act, on } in lo pixels */
  const hit = (part, key, label, x, y, w, h, act, on) => hits.push({ part, key, label, x, y, w, h, act, on });

  function draw() {
    const full = G.wide || !!G.net, box = full ? { x: 0, y: 0, w: 320, h: 200 } : AT.view; hits = [];
    const cam = { x: G.me.x, y: G.me.y, a: G.me.a, pitch: G.me.pitch, eye: G.me.eye };
    if (G.net) return drawNet();
    if (!full) pic.d.set(frame.d);
    if (ui.plan) { lo.fill(C.black); } else { V.room(lo, G, cam, box, { lamp: G.gear.lamp === "on" }); if (!G.faint) V.hand(lo, G, box); }
    const span = full ? whole : A.viewSpan;
    if (G.faint) { const n = Math.min(32, Math.floor(G.faint * 14)); V.noise(lo, span, .5, Math.floor(G.faint * 14), n / 32); }                    /* B: 32 steps */
    else if (G.staticT > 0) V.noise(lo, span, Math.min(1, G.staticD * (still() ? .5 : 1) + .1), still() ? 7 : Math.floor(G.t * 18));
    put(span, 0, 200);
    if (ui.plan) { V.plan(pic, G, { x: box.x + 6, y: box.y + 8, w: box.w - 12, h: box.h - 14 }, 9); hit("scene", "plan-close", "Close the map", box.x + box.w - 44, box.y + 6, 36, 11, () => { ui.plan = false; }); pic.text("CLOSE", (box.x + box.w - 40) * 2, (box.y + 8) * 2, C.orange); }
    else {
      sight(box); if (G.gear.compass === "on") course(box);
      if (G.look()?.near && !G.reading) $("stage").classList.add("busy"); else $("stage").classList.remove("busy");
    }
    if (!full) drawScope();
    boxes(full); bars(full); sides(); tabs();
    if (!full || !ui.off.mid || G.reading) middle(full); else if (G.line && G.said > 0) pic.text(G.line, 74, 78, C.white);
    for (const s of ["left", "right"]) if (!full || !ui.off[s] || G.reading || (G.face?.side === s)) shown(s, full);
  }
  function sight(box) { const x = box.x * 2 + box.w, y = box.y * 2 + box.h + 6; for (const [a, b, w, h] of [[-12, -1, 7, 2], [5, -1, 7, 2], [-1, -11, 2, 6], [-1, 5, 2, 6]]) { pic.rect(x + a, y + b, w, h, C.red2); } pic.rect(x - 1, y - 1, 2, 2, C.red); }
  function course(box) {
    const mid = box.x + box.w / 2, y = box.y + 5; for (let k = 0; k < 16; k++) { const d = Math.atan2(Math.sin(k * Math.PI / 8 - G.me.a), Math.cos(k * Math.PI / 8 - G.me.a)); if (Math.abs(d) > .72) continue; const x = Math.round(mid + Math.tan(d) * V.FX), name = { 0: "E", 4: "S", 8: "W", 12: "N" }[k]; if (name) pic.text(name, x * 2 - 3, y * 2, C.yellow); else pic.lo(x, y, 1, 3, k % 2 ? C.dim : C.green); }
  }
  function boxes(full) {
    const ex = full ? 10 : 142, px = full ? 32 : 162, eyeY = { "-1": 17, 0: 8, 1: 1 }, step = Math.round(G.me.pitch);
    if (full) { const g = C.leaf; for (const [x, y, w, h] of [[10, 1, 44, 1], [10, 23, 44, 1], [10, 1, 1, 23], [53, 1, 1, 23], [30, 1, 2, 23], [10, 7, 6, 1], [10, 15, 6, 1], [24, 1, 1, 23], [32, 7, 22, 1], [32, 15, 22, 1]]) pic.lo(x, y, w, h, g); }
    A.ball(pic, ex + 1, eyeY[step]); A.ball(pic, ex + 11, { stand: 3, crouch: 10, lie: 17 }[G.me.pose]); A.figure(pic, px - (full ? 1 : 0), 1, G.me.pose, G.health < 40);
    hit("top", "eye", ["Look down", "Look level", "Look up"][(step + 2) % 3], ex, 1, 18, 23, () => G.tilt(step === 1 ? -1 : step + 1)); hit("top", "pose", { stand: "Standing. Crouch", crouch: "Crouching. Lie down", lie: "Lying. Stand up" }[G.me.pose], px, 1, 23, 23, () => G.posture());
  }
  const PLUS = ["..##..", "..##..", "######", "######", "..##..", "..##.."], BOLT = ["....##", "...##.", "..##..", ".#####", "...##.", "..##..", ".##..."];
  const level = (v) => (v <= 0 ? 0 : Math.max(1, Math.round(v / 100 * 23))), mood = (n) => (n > 16 ? C.leaf : n > 8 ? C.orange2 : C.red2);
  const stamp = (art, x, y, c) => art.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === "#") pic.lo(x + i, y + j, 1, 1, c); });
  function bars() { const h = level(G.health), e = level(G.energy); A.chevrons(pic, 188, 2, h); A.chevrons(pic, 188, 13, e); stamp(PLUS, 308, 3, mood(h)); stamp(BOLT, 308, 12, mood(e)); }
  function sides() {
    [LEFT, RIGHT].forEach((list, n) => list.forEach((id, i) => {
      const x = n ? AT.icons.right : AT.icons.left, y = AT.icons.ys[i], st = G.gear[id] ?? "none", on = id === "reader" ? (G.unread().length ? "on" : "off") : st; if (st !== "none" || !G.wide) A.icon(pic, id, x, y, on);
      const label = st === "none" ? "Empty socket" : id === "reader" ? `Messages, ${G.unread().length} new` : `${GEAR[id]}, ${st}`;
      hit("icons", id, label, x - 1, y, 15, 14, () => gear(id), st === "none" || id === "reader" ? undefined : st === "on");
    }));
    [["left", "fnL", AT.fn.left, 1], ["right", "fnR", AT.fn.right, 6]].forEach(([s, part, x, first]) => FN.forEach((f, i) => {
      const y = AT.fn.ys[i], lit = G.reading ? f === "data" : showing(s) === f && !(G.wide && ui.off[s]), idle = f === "data" && !lit && !hasData() || (f === "aim" && !lit && !G.aimed); pic.lo(x - 1, y - 1, 6, 10, C.key3); pic.lo(x + 3, y, 2, 9, C.key4); pic.lo(x, y, 3, 8, lit ? C.blue4 : idle ? C.key2 : C.key);
      hit(part, s + f, f[0].toUpperCase() + f.slice(1), s === "left" ? 0 : 313, y - 1, 7, 10, () => choose(s, f), lit); hits.at(-1).key2 = (first + i) % 10;
    }));
  }
  function tabs() { PAGES.forEach((p, i) => { const x = AT.tabs.xs[i], on = ui.page === p && !G.reading && (!G.wide || !ui.off.mid); pic.lo(x, 195, 20, 5, C.key3); pic.lo(x + 1, 196, 18, 4, on ? C.blue4 : C.key2); hit("mid", "tab-" + p, p[0].toUpperCase() + p.slice(1) + " page", x, 193, 20, 7, () => page(p), on); }); }

  /* The middle: a line of news, and a page, the list of messages, or a message. */
  function middle(full) {
    const news = G.said > 0 ? G.line : "", seen = !G.reading && !news && G.look(); pic.text(news || (seen && seen.near ? `${seen.label}. Enter: ${{ item: "take", door: "open", hatch: "crouch through", tender: "strike" }[seen.kind] ?? "use"}` : ""), 178, 282, news ? C.unread : C.green, { max: 286 });
    if (G.reading) {
      const leaves = pages(G.reading), last = ui.leaf >= leaves.length - 1; leaves[ui.leaf].forEach((l, i) => pic.text(l, 176, 296 + i * 12, C.green)); pic.text(last ? "[CLOSE]" : "[MORE]", 176, 380, C.yellow);
      hit("mid", "more", last ? "Close the message" : "More", 87, 146, 146, 47, more); return;
    }
    const row = (key, label, col, x1, y, cells, tone, act, on) => { for (const [t, x, right] of cells) pic.text(t, x * 2, y * 2, tone, { right }); hit("mid", key, label, col, y - 1, x1 - col, 7, act, on); };
    const head = (t, x, right) => pic.text(t, x * 2, 148 * 2, C.red, { right });
    if (ui.page === "mail") { head("MESSAGES", 91); if (!G.mail.length) return; [...G.mail].reverse().slice(0, 7).forEach((id, i) => { const m = X.MAIL[id], fresh = !G.read.has(id); row("mail-" + id, `${m.title}, ${m.subject}${fresh ? ", new" : ""}`, 88, 232, 154 + i * 6, [[`${m.title}-${m.subject}`, 91], [fresh ? "NEW" : "", 229, true]], fresh ? C.unread : C.dim, () => open(id)); }); return; }
    if (ui.page === "main") {
      head("TOOLS", 91); head("SHOTS", 156.5, true); head("THROW", 161); head("PATCHES", 195);
      ["hook", "arc"].filter((t) => G.bag[t]).forEach((t, i) => row(t, X.THINGS[t].name + (G.tool === t ? ", in hand" : ""), 89, 158, 154 + i * 6, [[X.THINGS[t].name, 91], [t === "arc" ? String(Math.floor(G.energy / 4)) : "", 156.5, true]], G.tool === t ? C.yellow : C.green, () => pick(t), G.tool === t));
      [["flare", 161, 191, 159], ["balm", 195, 229.5, 193], ["brisk", 195, 229.5, 193]].filter(([t]) => G.bag[t]).forEach(([t, x, r, col], i, all) => { const y = 154 + (t === "brisk" && all.some(([o]) => o === "balm") ? 6 : 0), on = ui.item === t; row(t, `${X.THINGS[t].name}, ${G.bag[t]}${on ? ". Press again to use" : ""}`, col, r + 1, y, [[X.THINGS[t].name, x], [String(G.bag[t]), r, true]], on ? C.yellow : C.green, () => pick(t), on); });
    }
    if (ui.page === "hardware") { head("HARDWARE", 91); head("STATE", 229.5, true); Object.keys(G.gear).slice(0, 7).forEach((g, i) => { const on = G.gear[g] === "on"; row("gear-" + g, `${X.THINGS[g].name}, ${G.gear[g]}`, 88, 232, 154 + i * 6, [[X.THINGS[g].name, 91], [g === "reader" ? "OK" : on ? "ON" : "OFF", 229.5, true]], on ? C.yellow : C.green, () => gear(g), on); }); }
    if (ui.page === "general") { head("GENERAL", 91); head("COUNT", 229.5, true); if (G.bag.cell) row("cell", `Cell, ${G.bag.cell}${ui.item === "cell" ? ". Press again to use" : ""}`, 88, 232, 154, [["CELL", 91], [String(G.bag.cell), 229.5, true]], ui.item === "cell" ? C.yellow : C.green, () => pick("cell"), ui.item === "cell"); else pic.text("Nothing yet.", 182, 308, C.dim); }
    if (ui.page === "software") programs();
  }
  function programs(n = G.net) { const faster = n?.faster; pic.text("PROGRAMS", 182, 296, C.red); [["SICKLE", faster ? "v2" : "v1", C.yellow, 0, 0], ["HUSK", "v1", C.green, 0, 1], ["THREAD", String(Math.max(0, 3 - Math.min(2, G.dives - (n ? 1 : 0)))), C.green, 1, 0], ["LATCHES", G.released ? "0" : String(n ? n.latches.filter((l) => !l.open).length : 3), C.green, 1, 1]].forEach(([a, b, c, i, j]) => { pic.text(a, 182 + i * 142, 308 + j * 12, c); pic.text(b, 308 + i * 150, 308 + j * 12, c, { right: true }); }); }
  const pages = (id) => { const lines = wrap(X.MAIL[id].body, 288), out = []; for (const para of X.MAIL[id].body.split("\n")) { const l = wrap(para, 288); for (let i = 0; i < l.length; i += 7) out.push(l.slice(i, i + 7)); } return lines.length ? out : [[""]]; };

  /* The displays at the sides. */
  const hasData = () => !!G.panel || G.gear.vitals === "on", showing = (s) => ui[s];
  function shown(s, full) {
    const x = AT[s].x, hx = x * 2, name = (t, c = C.red) => pic.text(t, hx + 3, 284, c), line = (t, y, c = C.green) => pic.text(t, hx + 4, y, c);
    if (G.reading) {
      const m = X.MAIL[G.reading], mask = m.face === "ombra";
      if (s === "left") { if (mask) pic.blitLo(A.ombra(), x, 139); else pic.blit(A.portrait(m.face), hx + 18, 280); wrap("Sender: " + m.from, 142).forEach((l, i) => pic.text(l, hx + 2, 292 + i * 11, C.green)); pic.text(m.title, hx + 2, 281, C.green); pic.text("Subject:", hx + 2, 372, C.green); pic.text(m.subject, hx + 2, 383, C.green); }
      else { pic.blitLo(place(m.cam), x, 139); pic.rect(hx, 278, width(m.place) + 8, 14, C.black); pic.text(m.place, hx + 4, 282, C.white); }
      return;
    }
    if (G.face?.side === s) { pic.blitLo(A.ombra(), x, 139); pic.text("OMBRA", hx + 2, 281, C.green); pic.text("Subject:", hx + 2, 372, C.green); pic.text("shade", hx + 2, 383, C.green); hit(s, "shoo-" + s, "OMBRA's face. Put it away", x, 139, 74, 58, () => { G.face = null; }); return; }
    const f = showing(s);
    if (f === "tool") { const t = G.tool; name(X.THINGS[t].name); A.thing(pic, t, hx + 12, t === "hook" ? 304 : 300); if (t === "arc") { line("ENERGY", 354); pic.text(String(Math.round(G.energy)), hx + 142, 354, C.yellow, { right: true }); pic.rect(hx + 4, 368, 140, 2, C.green); pic.rect(hx + 4 + Math.round(G.energy * 1.36), 364, 4, 10, C.red); } line(t === "arc" ? "LONG REACH" : "SHORT REACH", 380, C.yellow); if (G.bag.arc) hit(s, "swap-" + s, "Take the other tool", x, 139, 74, 58, () => pick(G.tool === "arc" ? "hook" : "arc")); }
    else if (f === "item") {
      const id = ui.item ?? null; if (!id) { name("TOOL"); pic.text("SHOTS", hx + 144, 284, C.red, { right: true }); ["hook", "arc"].filter((t) => G.bag[t]).forEach((t, i) => { pic.text(X.THINGS[t].name, hx + 3, 296 + i * 12, G.tool === t ? C.unread : C.dim); pic.text(t === "arc" ? String(Math.floor(G.energy / 4)) : "--", hx + 144, 296 + i * 12, G.tool === t ? C.unread : C.dim, { right: true }); }); return; }
      const t = X.THINGS[id], n = G.bag[id]; name(t.name); A.thing(pic, id, hx + 12, 298); wrap(t.about, 142).forEach((l, i) => line(l, 346 + i * 11)); if (n && ["balm", "brisk", "flare", "cell"].includes(id)) { pic.text(`USE ${n}`, hx + 142, 284, C.orange, { right: true }); hit(s, "use-" + s, `Use ${t.name}`, x + 40, 139, 34, 12, () => G.use(id)); }
    }
    else if (f === "map") {
      V.plan(pic, G, { x, y: 140, w: 74, h: 56 }, ui.zoom, { side: ui.side });
      const big = (t, bx, w, label, act) => { pic.text(t, hx + bx, 378, C.orange, { sx: t.length > 1 ? 1.32 : 1.15, sy: 1.45 }); hit(s, `${label}-${s}`, label, x + bx / 2 - 1, 186, w, 11, act); };
      big(ui.side ? "TOP" : "SIDE", 2, 21, ui.side ? "Map from above" : "Station from the side", () => { ui.side = !ui.side; }); big("+", 54, 12, "Closer", () => { ui.zoom = Math.min(8, ui.zoom + 1); }); big("-", 82, 12, "Farther", () => { ui.zoom = Math.max(2, ui.zoom - 1); }); big("FULL", 97, 25, "Whole map", () => { ui.plan = !ui.plan; });
    }
    else if (f === "aim") { const t = G.aimed; if (!t) { name("NO TARGET", C.dim); line("Look at a tender.", 300, C.dim); return; } name("TENDER"); A.thing(pic, "tender", hx + 14, 298); line(t.asleep ? "Asleep" : t.down > 0 ? "Stopped" : t.see ? "It sees you" : "On its round", 358, C.yellow); line(`Hits to sleep: ${t.asleep ? 0 : t.hp}`, 370); line(`Distance: ${Math.hypot(t.x - G.me.x, t.y - G.me.y).toFixed(1)}`, 382); }
    else data(s, x, hx, name, line);
  }
  function data(s, x, hx, name, line) {
    if (G.panel === "bus") {
      name("CURRENT BUS"); const { lit } = W.busLit(G.bus), y0 = 149, z = 14, bx = x + 9;
      G.bus.forEach((b, i) => {
        const cx = bx + i % 4 * z, cy = y0 + (i / 4 | 0) * z, c = lit.has(i) ? C.orange : C.dim; pic.lo(cx, cy, z - 1, z - 1, lit.has(i) ? hex("#2b1700") : C.cell);
        const m = [cx + 6, cy + 6]; pic.lo(m[0] - 1, m[1] - 1, 3, 3, c); if (b & 1) pic.lo(m[0], cy, 1, 6, c); if (b & 4) pic.lo(m[0], m[1], 1, 7, c); if (b & 2) pic.lo(m[0], m[1], 7, 1, c); if (b & 8) pic.lo(cx, m[1], 6, 1, c);
        hit(s, "tile-" + i, `Tile ${i % 4 + 1}, row ${(i / 4 | 0) + 1}: ${[[1, "up"], [2, "right"], [4, "down"], [8, "left"]].filter(([k]) => b & k).map(([, n]) => n).join(" and ")}${lit.has(i) ? ", live" : ""}`, cx, cy, z - 1, z - 1, () => G.turnTile(i));
      });
      pic.lo(x + 1, y0 + z + 6, 8, 1, C.orange); pic.lo(x + 1, y0 + z + 4, 1, 5, C.orange); pic.lo(bx + 4 * z - 1, y0 + z + 6, 7, 1, C.yellow); pic.lo(bx + 4 * z + 5, y0 + z + 4, 1, 5, C.yellow); return;
    }
    if (G.panel === "blinds") {
      name("BLINDS"); G.blinds.forEach((b, i) => { const cx = x + 4 + i * 23; for (let k = 0; k < 8; k++) pic.lo(cx, 150 + k * 4, 19, k < 8 - b * 2 ? 3 : 1, k < 8 - b * 2 ? C.dim : b === 4 ? C.yellow : C.unread); pic.text(b === 4 ? "UP" : "RAISE", cx * 2 + (b === 4 ? 12 : 0), 370, b === 4 ? C.yellow : C.orange, { sx: .95 }); hit(s, "blind-" + i, b === 4 ? `Blind ${i + 1} is up` : `Raise blind ${i + 1}, ${b} of 4`, cx - 1, 149, 21, 47, () => G.raise(i)); }); return;
    }
    if (G.gear.vitals === "on") { name("VITALS"); [["Heart", Math.round(60 / G.beat()) + " a min"], ["Tired", Math.round(G.tired * 100) + "%"], ["Health", Math.round(G.health) + "%"], ["Energy", Math.round(G.energy) + "%"], ["Drain", ((G.gear.lamp === "on" ? .5 : 0) + (G.gear.shield === "on" ? 1.1 : 0)).toFixed(1) + " a sec"]].forEach(([a, b], i) => { line(a, 300 + i * 14); pic.text(b, hx + 142, 300 + i * 14, C.yellow, { right: true }); }); return; }
    name("NO DATA", C.dim); wrap("Panels that you open show here.", 142).forEach((l, i) => line(l, 300 + i * 12, C.dim));
  }
  function place(id) { if (!places.has(id)) { const [x, y, a] = W.CAMS[id], out = new Uint32Array(320 * 200), p = new Pic(74, 58), S = Object.assign(Object.create(G), { power: true, light: 0, tenders: [], items: [], flare: null, blinds: [0, 0, 0] }); V.room(out, S, { x, y, a, eye: .6, pitch: 0 }, { x: 0, y: 0, w: 74, h: 58, scale: .34 }, { mark: false, lift: .5 }); for (let j = 0; j < 58; j++) for (let i = 0; i < 74; i++) p.d[j * 74 + i] = out[j * 320 + i]; places.set(id, p); } return places.get(id); }

  function drawNet() {
    const n = G.net; V.wires(lo, n, { still: still() }); if (n.flash > .4) V.noise(lo, whole, n.flash * .6, still() ? 3 : Math.floor(n.t * 18));
    if (n.over && n.over !== "won") { const m = A.ombra(); for (let y = 0; y < 116; y++) for (let x = 0; x < 148; x++) if ((x + y) % 2 === 0) { const c = m.d[(y >> 1) * 74 + (x >> 1)]; if (c !== C.black) lo[(y + 36) * 320 + 86 + x] = c; } }
    put(whole, 0, 200); $("stage").classList.remove("busy");
    A.chevrons(pic, 188, 2, n.hull); pic.lo(308, 2, 6, 6, C.box); pic.text("N", 617, 5, C.leaf);
    pic.text(`T - ${clock(Math.ceil(n.left))}`, 20, 160, n.left < 20 ? C.red : C.green);
    const t = n.over === "won" ? "The blinds are free." : n.over === "late" ? "Out of time." : n.over ? "The line broke." : G.said > 0 ? G.line : ""; if (t) pic.text(t, 320 - (width(t) >> 1), 66, C.white);
    programs(n); tabs4(); hit("scene", "leave", "Leave the net", 8, 90, 40, 13, () => G.surface("left")); pic.text("LEAVE", 20, 186, C.orange);
  }
  const tabs4 = () => { pic.lo(210, 195, 20, 5, C.key3); pic.lo(211, 196, 18, 4, C.blue4); };

  /* ---- what the buttons do ---- */
  const still = () => query.matches;
  function choose(s, f) { if (G.face?.side === s) G.face = null; if (G.wide) { if (ui[s] === f && !ui.off[s]) { ui.off[s] = true; tone("tap"); return; } ui.off[s] = false; } ui[s] = f; if (f === "item") ui.item = ui[s] === "item" && ui.last === "item" + s ? null : ui.item; ui.last = f + s; tone("tap"); }
  function page(p) { if (G.wide && ui.page === p && !ui.off.mid) { ui.off.mid = true; return; } ui.off.mid = false; if (G.reading) shut(); ui.page = p; tone("tap"); }
  function pick(id) { if (["hook", "arc"].includes(id)) { G.use(id); ui.left = "tool"; tone("tap"); return; } if (ui.item === id) { G.use(id); if (!G.bag[id]) ui.item = null; return; } ui.item = id; ui.left = "item"; tone("tap"); }
  function gear(id) {
    if (id === "reader") { const fresh = G.unread(); if (G.reading) shut(); else if (fresh.length) open(fresh[0]); else { ui.page = ui.page === "mail" ? "main" : "mail"; ui.off.mid = false; tone("tap"); } return; }
    if (G.gearTap(id) && id === "vitals") { if (G.gear.vitals === "on") { ui.back = ui.back ?? ui.right; ui.right = "data"; ui.off.right = false; } else { ui.right = ui.back ?? "map"; ui.back = null; } }
  }
  function open(id) { ui.leaf = 0; G.openMail(id); ui.plan = false; }
  function more() { if (!G.reading) return; if (ui.leaf < pages(G.reading).length - 1) { ui.leaf++; tone("tap"); speak(); } else { const { then } = X.MAIL[G.reading], fresh = then && !G.read.has(then); ui.leaf = 0; G.closeMail(fresh ? then : undefined); tone("tap"); } }
  function shut() { ui.leaf = 0; const then = X.MAIL[G.reading]?.then; G.closeMail(then && !G.read.has(then) ? then : undefined); }
  function use(target) {
    if (ui.help) return help(false); if (G.net) { W.netFire(G.net) && tone("arc"); return; } if (G.reading) return more(); if (ui.plan) { ui.plan = false; return; } if (G.faint) return;
    const t = target ?? G.look(); if (!t?.near && G.unread().length) return open(G.unread()[0]); G.act(t);
  }
  const strike = () => { if (G.net) { if (W.netFire(G.net)) tone("arc"); } else if (!G.reading && !ui.plan) { const hitOne = G.strike(); if (G.aimed && hitOne) ui.right = "aim"; } };
  function escape() { if (ui.help) help(false); else if (G.net) G.surface("left"); else if (G.reading) shut(); else if (ui.plan) ui.plan = false; else if (G.panel) { G.panel = null; settle(); } else if (G.wide) gear("wide"); $("view").focus({ preventScroll: true }); }
  function help(on) { ui.help = on; $("keys").hidden = !on; $("help").setAttribute("aria-pressed", String(on)); if (on) $("close-keys").focus(); else $("view").focus({ preventScroll: true }); }

  /* What happened since the last frame: sounds, words, displays that change by themselves. */
  function settle() { if (ui.was) { ui.left = ui.was; ui.was = null; } }
  const speak = () => { if (G.reading) { const m = X.MAIL[G.reading]; $("said").textContent = (ui.leaf ? "" : `Message from ${m.from}. ${m.subject}. `) + pages(G.reading)[ui.leaf].join(" "); } };
  function news() {
    for (const { type, text } of G.events.splice(0)) {
      if (type === "say") { G.said = 5; if (!G.reading) $("said").textContent = text; }
      else tone(type);
      if (type === "take" && text) { ui.item = text; if (text === "arc") ui.left = "tool"; else if (!G.wide) ui.left = "item"; }
      if (type === "open-mail") { ui.leaf = 0; speak(); }
      if (type === "panel") { if (G.panel) { ui.was = ui.was ?? ui.left; ui.left = "data"; ui.off.left = false; ui.focus = G.panel === "bus" ? "tile-4" : "blind-0"; } else settle(); }
      if (type === "power" || type === "light") { settle(); places.clear(); $("view").focus({ preventScroll: true }); }
      if (type === "alert") { G.aimed = G.tenders.find((t) => t.see); if (!G.face) ui.right = "aim"; }
      if (type === "dive") { places.clear(); $("view").focus({ preventScroll: true }); } if (type === "surface") ui.page = "main";
      if (type === "end") { $("again").hidden = false; }
    }
  }

  /* ---- buttons over the picture ---- */
  const made = new Map(), holders = Object.fromEntries([...document.querySelectorAll("[data-part]")].map((e) => [e.dataset.part, e.querySelector(".hits") ?? e]));
  function sync() {
    const now = new Set();
    for (const h of hits) {
      const id = h.part + "/" + h.key; now.add(id); let b = made.get(id);
      if (!b) {
        b = { el: document.createElement("button"), name: document.createElement("span"), was: "" }; b.el.type = "button"; b.el.className = "hit"; b.el.dataset.key = h.key; b.el.append(b.name); if (h.part === "icons") { b.canvas = document.createElement("canvas"); b.canvas.setAttribute("aria-hidden", "true"); b.el.append(b.canvas); }
        b.el.addEventListener("click", () => { b.act(); draw(); sync(); }); holders[h.part].append(b.el); made.set(id, b);
      }
      b.act = h.act; b.h = h; const is = `${h.label}|${h.x} ${h.y} ${h.w} ${h.h}|${h.on}`; if (is === b.was) continue; b.was = is;
      b.name.textContent = h.label; for (const k of ["x", "y", "w", "h"]) b.el.style.setProperty("--" + k, String(h[k])); if (h.on === undefined) b.el.removeAttribute("aria-pressed"); else b.el.setAttribute("aria-pressed", String(h.on));
    }
    for (const [id, b] of made) if (!now.has(id)) { const had = document.activeElement === b.el; b.el.remove(); made.delete(id); if (had) $("view").focus({ preventScroll: true }); }
    if (ui.focus) { const b = made.get("left/" + ui.focus); if (b && document.activeElement === $("view")) b.el.focus({ preventScroll: true }); if (b) ui.focus = null; }
    const st = $("stage").classList, full = G.wide || !!G.net; if (full) st.add("full"); else st.remove("full"); if (G.net) st.add("net"); else st.remove("net");
    for (const s of ["left", "right", "mid"]) { const e = document.querySelector(`[data-part="${s}"]`).classList; if (G.wide && ui.off[s] && !G.reading && !(G.face?.side === s)) e.add("off"); else e.remove("off"); }
    const goal = G.net ? { text: `Cut the white knot of each red latch. ${narrow.matches ? "Tap it." : "Arrows or pointer move you, Space or a click cuts."}` } : G.goal(), extra = G.reading ? (narrow.matches ? "Tap the text to go on." : "Enter or a click on the text: go on.") : G.panel === "bus" ? (narrow.matches ? "Tap a tile to turn it." : "Arrows choose a tile, Enter turns it.") + " Join the left end to the right end." : G.panel === "blinds" ? "Press each blind until it is up. Four presses, quickly." : goal.text + (goal.id === "mail" ? (narrow.matches ? " Tap Use." : " Press Enter.") : goal.id === "lamp" ? (narrow.matches ? " Walk there and tap Use." : " Walk with the arrows, take it with Enter.") : goal.id === "done" ? ` Your time: ${clock(G.clock)}.` : "");
    if ($("next-text").textContent !== extra) $("next-text").textContent = extra;
  }

  /* ---- to the page ---- */
  const source = document.createElement("canvas"), twice = document.createElement("canvas"); source.width = 640; source.height = 400; twice.width = 1280; twice.height = 800;
  const sc = source.getContext("2d"), tw = twice.getContext("2d"), image = new ImageData(new Uint8ClampedArray(pic.d.buffer), 640, 400), parts = [...document.querySelectorAll(".part")].map((e) => ({ id: e.dataset.part, canvas: e.querySelector("canvas") }));
  const CROP = { top: [0, 0, 320, 25], scene: [28, 24, 268, 108], mid: [86, 138, 148, 62], left: [7, 138, 76, 60], right: [236, 138, 76, 60] };
  function show(canvas, [x, y, w, h]) {
    const r = canvas.getBoundingClientRect(), k = window.devicePixelRatio || 1, cw = Math.round(r.width * k), ch = Math.round(r.height * k); if (!cw || !ch) return; if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const c = canvas.getContext("2d"); c.imageSmoothingEnabled = true; c.drawImage(twice, x * 4, y * 4, w * 4, h * 4, 0, 0, cw, ch);
  }
  let painted = 0;
  function paint() {
    painted++; draw(); sync(); sc.putImageData(image, 0, 0); tw.imageSmoothingEnabled = false; tw.drawImage(source, 0, 0, 1280, 800);
    if (!narrow.matches) return show($("screen"), [0, 0, 320, 200]);
    const full = G.wide || !!G.net; for (const p of parts) show(p.canvas, p.id === "scene" && full ? [0, 0, 320, 200] : CROP[p.id]); for (const b of made.values()) if (b.canvas) show(b.canvas, [b.h.x, b.h.y, 15, 14]);
  }

  /* ---- time ---- */
  let last = 0, owed = 0, frozen = false;
  function tick(now) {
    const dt = Math.min(.06, Math.max(0, (now - last) / 1000)); last = now;
    if (!frozen) { step(dt); owed += dt; if (owed >= (still() ? .2 : 1 / 32) || ui.dirty) { owed = 0; ui.dirty = false; paint(); } }
    window.requestAnimationFrame(tick);
  }
  function step(dt) { G.paused = ui.help || ui.plan; if (ui.help) return; G.said = Math.max(0, (G.said ?? 0) - dt); if (G.net) G.net.still = still(); if (still() && !G.net) G.input.ahead = G.input.side = G.input.turn = 0; G.step(dt); scope(dt); news(); hum(); }

  /* ---- keys ---- */
  const held = new Set(), MOVE = { ArrowUp: ["ahead", 1], w: ["ahead", 1], ArrowDown: ["ahead", -1], s: ["ahead", -1], ArrowLeft: ["turn", -1], ArrowRight: ["turn", 1], a: ["side", -1], d: ["side", 1] };
  const steer = () => {
    const sum = { ahead: 0, side: 0, turn: 0 }; for (const k of held) { const [axis, v] = MOVE[k] ?? k.split(" "); sum[axis] += Number(v); } for (const k in sum) sum[k] = Math.max(-1, Math.min(1, sum[k]));
    if (G.net) { G.net.aim = null; const u = Math.max(-1, Math.min(1, sum.turn + sum.side)), v = -sum.ahead, r = G.net.roll ?? 0; G.net.input = { u: u * Math.cos(r) + v * Math.sin(r), v: -u * Math.sin(r) + v * Math.cos(r) }; } else Object.assign(G.input, sum);
  };
  /* With less motion asked for, a key is one step: no gliding. */
  const jump = ([axis, v]) => { if (G.reading || G.net || ui.plan || G.faint) return; const { me } = G; if (axis === "turn") me.a += v * Math.PI / 8; else { const f = axis === "ahead", d = .45 * v; G.push((f ? Math.cos(me.a) : -Math.sin(me.a)) * d, (f ? Math.sin(me.a) : Math.cos(me.a)) * d); } ui.dirty = true; };
  const TAPS = {
    e: () => use(), c: () => G.posture(), l: () => gear("lamp"), v: () => gear("shield"), f: () => gear("wide"), m: () => gear("reader"), g: () => G.use("flare"), b: () => G.use("balm"), h: () => help(!ui.help), n: () => sound(),
    i: () => page(PAGES[(PAGES.indexOf(ui.page) + 1) % 4]), PageUp: () => G.tilt(Math.round(G.me.pitch) + 1), PageDown: () => G.tilt(Math.round(G.me.pitch) - 1), Escape: escape,
  };
  FN.forEach((f, i) => { TAPS[String(i + 1)] = () => choose("left", f); TAPS[String((i + 6) % 10)] = () => choose("right", f); });
  function keydown(ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return; const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key, on = document.activeElement, own = on && on !== document.body && on !== $("view"), bar = own && on.closest?.(".site-bar"); if (bar && k !== "Escape") return;
    if (k === "Shift") { G.input.run = true; return; }
    if (ui.help) { if (["Escape", "h", "?"].includes(k)) { ev.preventDefault(); help(false); } return; }
    if (own && (k === "Enter" || k === " ")) return;  /* the button under the keyboard does its own work */
    const tile = own && /^(tile|blind)-(\d+)$/.exec(on.dataset?.key ?? "");
    if (tile && k.startsWith("Arrow")) { ev.preventDefault(); const n = Number(tile[2]), to = tile[1] === "tile" ? { ArrowLeft: n % 4 ? n - 1 : n, ArrowRight: n % 4 < 3 ? n + 1 : n, ArrowUp: n > 3 ? n - 4 : n, ArrowDown: n < 8 ? n + 4 : n }[k] : Math.max(0, Math.min(2, n + (k === "ArrowRight" ? 1 : k === "ArrowLeft" ? -1 : 0))); made.get(`left/${tile[1]}-${to}`)?.el.focus(); return; }
    if (k === "Enter" || (k === " " && G.reading)) { ev.preventDefault(); if (!ev.repeat) use(); ui.dirty = true; return; }
    if (k === " ") { ev.preventDefault(); if (!ev.repeat || G.net) strike(); return; }
    if (MOVE[k]) { ev.preventDefault(); if (still() && !G.net) jump(MOVE[k]); else { held.add(k); steer(); } return; }
    if (TAPS[k] && !(G.net && k !== "Escape" && k !== "h" && k !== "n")) { ev.preventDefault(); if (!ev.repeat) { TAPS[k](); ui.dirty = true; } }
  }
  const release = () => { held.clear(); G.input.run = false; steer(); };
  document.addEventListener("keydown", keydown); document.addEventListener("keyup", (ev) => { if (ev.key === "Shift") G.input.run = false; held.delete(ev.key.length === 1 ? ev.key.toLowerCase() : ev.key); steer(); });
  window.addEventListener("blur", release);

  /* ---- pointer: a click uses, a held button walks ---- */
  const view = $("view"); let drag = null;
  const where = (ev) => { const r = view.getBoundingClientRect(), full = G.wide || !!G.net, b = full ? [0, 0, 320, 200] : [28, 24, 268, 109]; return [b[0] + (ev.clientX - r.left) / r.width * b[2], b[1] + (ev.clientY - r.top) / r.height * b[3], b]; };
  const follow = (ev) => { const [x, y, b] = where(ev), dx = (x - b[0]) / b[2] * 2 - 1, dy = (y - b[1]) / b[3] * 2 - 1, soft = (v, d) => (Math.abs(v) < d ? 0 : Math.max(-1, Math.min(1, (v - Math.sign(v) * d) / (.8 - d)))); Object.assign(G.input, { turn: soft(dx, .18), ahead: -soft(dy, .2) }); };
  view.addEventListener("pointerdown", (ev) => {
    ev.preventDefault(); view.focus({ preventScroll: true }); const [x, y, b] = where(ev);
    if (G.net) { G.net.aim = V.aim(G.net, x, y); if (ev.pointerType !== "touch") use(); else { drag = ev.pointerId; use(); } return; }
    if (G.reading || ui.plan || G.faint) { use(); return; }
    const t = G.look(Math.atan((x - b[0] - b[2] / 2) / V.FX), G.tool === "arc" ? 5 : 1.7); if (t && (t.kind === "tender" ? t.near : t.d <= 1.7) && t.kind !== "hatch") { if (t.kind === "tender") G.me.a += Math.atan((x - b[0] - b[2] / 2) / V.FX); G.act(t.kind === "tender" ? G.look(0, 5) ?? t : t); if (t.kind === "tender") ui.right = "aim"; return; }
    if (still()) { const dx = (x - b[0]) / b[2] * 2 - 1, dy = (y - b[1]) / b[3] * 2 - 1; jump(Math.abs(dx) > Math.abs(dy) ? ["turn", Math.sign(dx)] : ["ahead", -Math.sign(dy)]); return; }
    drag = ev.pointerId; view.setPointerCapture?.(ev.pointerId); follow(ev);
  });
  view.addEventListener("pointermove", (ev) => { if (G.net) { if (ev.pointerType !== "touch" || drag !== null) { const [x, y] = where(ev); G.net.aim = V.aim(G.net, x, y); } } else if (drag === ev.pointerId) follow(ev); });
  for (const t of ["pointerup", "pointercancel"]) view.addEventListener(t, () => { if (drag === null) return; drag = null; Object.assign(G.input, { turn: 0, ahead: 0 }); });
  for (const b of document.querySelectorAll("[data-hold]")) {
    b.addEventListener("pointerdown", (ev) => { ev.preventDefault(); b.setPointerCapture?.(ev.pointerId); if (still() && !G.net) return jump(b.dataset.hold.split(" ").map((v, i) => (i ? Number(v) : v))); held.add(b.dataset.hold); steer(); }); for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(t, () => { held.delete(b.dataset.hold); steer(); });
    b.addEventListener("click", (ev) => { if (ev.detail === 0 && !G.net) jump(b.dataset.hold.split(" ").map((v, i) => (i ? Number(v) : v))); });
  }
  const PAD = { use: () => use(), strike, crouch: () => !G.net && G.posture(), lamp: () => !G.net && gear("lamp") }; for (const b of document.querySelectorAll("[data-tap]")) b.addEventListener("click", () => { PAD[b.dataset.tap](); ui.dirty = true; });
  $("help").addEventListener("click", () => help(!ui.help)); $("close-keys").addEventListener("click", () => help(false)); $("sound").addEventListener("click", () => sound());
  $("again").addEventListener("click", () => { begin(); $("again").hidden = true; places.clear(); view.focus({ preventScroll: true }); });

  /* ---- sound: our own, made here, off until it is asked for ---- */
  let audio = null, on = false, drone = null;
  function sound() { on = !on; $("sound").setAttribute("aria-pressed", String(on)); if (on) { audio = audio ?? new window.AudioContext(); audio.resume?.(); tone("take"); } else hum(); }
  const NOTES = { beat: [["sine", 70, 50, .07, .05]], tap: [["square", 900, 700, .03, .03]], tile: [["square", 300, 420, .05, .04]], no: [["square", 150, 120, .16, .04]], take: [["triangle", 520, 1040, .12, .06]], door: [["sawtooth", 90, 160, .5, .05]], mail: [["triangle", 880, 880, .09, .06], ["triangle", 1175, 1175, .16, .06, .12]], hook: [["triangle", 260, 110, .12, .06]], arc: [["sawtooth", 1500, 200, .16, .05]], hit: [["square", 210, 60, .2, .06]], hurt: [["sawtooth", 120, 44, .35, .09]], cut: [["triangle", 1400, 700, .12, .06]], open: [["triangle", 440, 1320, .35, .07]], miss: [["square", 240, 200, .05, .03]], power: [["sawtooth", 50, 200, 1.1, .06]], blind: [["sawtooth", 130, 190, .16, .05]], pull: [["sawtooth", 190, 90, .25, .05]], face: [["sawtooth", 60, 48, .7, .06]], alert: [["square", 700, 1000, .1, .04], ["square", 700, 1000, .1, .04, .16]], light: [["sine", 262, 262, 2.4, .05], ["sine", 330, 330, 2.2, .05, .3], ["sine", 392, 392, 2, .05, .6], ["sine", 523, 523, 1.8, .05, .9]], faint: [["sine", 440, 440, 1.8, .05]], charge: [["triangle", 200, 900, .5, .06]], dive: [["sine", 900, 90, .8, .07]], surface: [["sine", 90, 600, .5, .06]], use: [["triangle", 660, 880, .12, .05]] };
  function tone(id) { if (!on || !audio || !NOTES[id]) return; for (const [type, a, b, len, gain, wait = 0] of NOTES[id]) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + wait; o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + len + .02); } }
  /* A low hum while OMBRA's face is on a display (B: it sounds in a loop until the display changes), and a thinner one in the net. */
  function hum() {
    const want = !on ? null : G.face || (G.reading && X.MAIL[G.reading].face === "ombra") ? "ombra" : G.net ? "net" : null; if (want === (drone?.id ?? null)) return;
    if (drone) { for (const o of drone.list) o.stop(); drone = null; } if (!want || !audio) return;
    const g = audio.createGain(); g.gain.value = .022; g.connect(audio.destination); drone = { id: want, list: (want === "ombra" ? [["sawtooth", 55], ["sawtooth", 58.3], ["sine", 220]] : [["sine", 110], ["triangle", 164.8]]).map(([type, f]) => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.connect(g); o.start(); return o; }) };
  }

  begin(); paint(); view.focus({ preventScroll: true }); window.requestAnimationFrame((t) => { last = t; tick(t); });
  if (window.setTimeout) { window.setTimeout(() => { A.portrait("iria"); }, 300); }
  window.CARLINGA = { get G() { return G; }, get ui() { return ui; }, get hits() { return hits; }, get trace() { return trace; }, get painted() { return painted; }, begin, step, paint, pic, pages, freeze: (v = true) => { frozen = v; }, keydown };
})();
