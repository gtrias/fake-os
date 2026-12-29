"use strict";
/* HINDSIGHT, the page: keys and pointer, the display of every chip, the call, the way over the Stile, sound. The rules are in rules.js.
   Drawn only when something changes; the time of a place runs in small steps, and stops while the page is hidden or Odile speaks. */
(() => {
  const R = RULES, V = VIEW, $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)"), S = 1024;
  const ui = {}; for (const id of ["visor", "upper", "metal", "dials", "left", "right", "window", "view", "spots", "rack", "rack-art", "rack-keys", "lower", "item", "item-art", "item-name", "display", "chip-name", "when", "where", "height", "tear", "return", "plan", "guard-state", "guard-text", "guard-spent", "gauge", "scan-text", "scope", "errand", "about", "card", "card-art", "emblem", "desk", "do", "rest", "prev", "next", "chips", "home", "ask", "goal", "note", "song", "way", "sound"]) ui[id] = $(id);
  let g = R.fresh(), pan = 0, to = 0, fade = 1, turn = 0, held = false, timer = 0, raf = 0, last = 0, drawn = 0, sig = "", key = "", rackOpen = false, opener = null, names = 0, chat = null, wasRoom = "", mine = null, u = 1;
  const old = document.createElement("canvas"), small = () => innerWidth <= 700, set = (el, text) => { if (el.textContent !== text) el.textContent = text; }, attr = (el, k, v) => { v = String(v); if (el.getAttribute(k) !== v) el.setAttribute(k, v); };

  /* ---- Odile ---- */
  const TALK = {
    start: [["Good, you are in. Odile Marrow, Office of Small Repairs. My mother used to sing me a song. Everybody here knows its first line, and since our open day nobody knows the rest.", "Go on"],
      ["That afternoon three visitors stepped over the Stile, and each of them moved one small thing. A sheet of music, a plug, a box on a shelf. The song went through all three places, so it stops there.", "Go on"],
      ["Put the three things back. Keep still when somebody looks round, and leave each place as it was. The plates on the left have the years. Begin with 1893.", "On my way"]],
    end: [["Wait. Don't say anything. I have it. I have all of it.", "Listen"], ["", "Listening …"], ["She always stopped before the last line and said: that part is for later. It is later now. Thank you. Go home, and leave a light.", "Close the call"]]
  };
  const pages = () => chat.kind === "help" ? [[chat.say + (R.wrong(g).length ? ` Not yet as it was: ${R.list(R.wrong(g))}.` : g.mended.length ? "" : " Nobody there means you harm. They only must not see you."), "Thank you"]] : TALK[chat.kind];
  function call(kind, say) { shut(false); chat = { kind, page: 0, say, t: 0, line: -1 }; if (kind === "end" && g.over) { chat.page = 1; chat.line = 0; sing(); } ui.do.focus({ preventScroll: true }); hum(kind === "end" ? 660 : 520, .12, .05); fresh(); }
  function goOn() {
    const p = pages(); if (chat.kind === "end" && chat.page === 1) return; chat.page++; chat.t = 0; if (chat.kind === "end" && chat.page === 1) { chat.line = 0; sing(); }
    if (chat.page >= p.length) { if (chat.kind === "start") { g.met = true; g.aim = "plate0"; g.note = "Three plates, three years. A lit one still has a tear in it."; look(); } if (chat.kind === "end") { g.over = true; g.note = `“${R.TUNE.name}”, all four lines. You were seen ${g.seen === 0 ? "by nobody" : g.seen === 1 ? "once" : g.seen + " times"}, and used ${Math.round(g.spent)} per cent of a charge.`; } chat = null; } fresh();
  }

  /* ---- what the visitor does ---- */
  const spots = () => V.spots(g), order = () => spots().sort((a, b) => a.x + a.w / 2 - b.x - b.w / 2);
  function look(id = g.aim, now = false) { const s = spots().find((q) => q.id === id); if (s) to = V.middle(s); if (now || calm.matches) pan = to; }
  function aim(id) { if (g.jump || chat) return; if (!g.act) { g.aim = id; const o = R.offer(g, id); if (o.why && !o.wait) g.note = o.why; else if (o.danger) g.note = o.danger; } look(id); fresh(); }
  function step(d) { const l = order(), i = l.findIndex((s) => s.id === g.aim); aim(l[(i + d + l.length) % l.length].id); if (ui.spots.contains(document.activeElement)) ui.spots.querySelector(".on")?.focus({ preventScroll: true }); }
  function press() {
    if (chat) return goOn(); if (g.jump) return; shut(false); look(); const was = R.act(g); if (was.startsWith("call:")) { const k = was.slice(5); call(k, R.next(g).say); return; }
    if (was === "set") look(); hum({ work: 240, stop: 170, set: 440, jump: 130 }[was] || 110, .07, .05); if (was === "jump") rush(); fresh();
  }
  function home() { if (chat || g.jump) return; if (g.over) { g = R.fresh(); look(g.aim, true); wasRoom = ""; ui.do.focus(); return fresh(); } if (g.at === "office") { g.note = "You are at the Office. There is no need to return."; return fresh(); } const was = R.goHome(g); if (was === "jump") { rush(); ui.do.focus({ preventScroll: true }); } else if (was === "warn") hum(150, .16, .06); else if (g.act) g.note = "Finish what you are doing, or stop."; fresh(); }
  function ask() { if (chat || g.jump) return; const n = R.next(g); if (!g.met) return call("start"); if (n.id && !g.act) { g.aim = n.id; look(); } call("help", n.say); }
  function chip(id) { if (chat || g.jump) return; const other = g.chip !== id; g.chip = id; g.warned = false; if (other) { g.note = R.CHIPS.find((c) => c.id === id).say; ui.display.classList.remove("up"); void ui.display.offsetWidth; ui.display.classList.add("up"); hum(700, .04, .04); } shut(); fresh(); }
  function rack(from) { if (chat || g.jump) return; if (rackOpen) return shut(); rackOpen = true; opener = from || document.activeElement; ui.rack.hidden = false; paintRack(); ui["rack-keys"].children[R.CHIPS.findIndex((c) => c.id === g.chip)].focus({ preventScroll: true }); hum(300, .05, .04); fresh(); }
  function shut(back = true) { if (!rackOpen) return; const inside = ui.rack.contains(document.activeElement); rackOpen = false; ui.rack.hidden = true; if (inside) (back && opener && opener.isConnected && opener !== document.body && opener.checkVisibility() ? opener : ui.do).focus({ preventScroll: true }); opener = null; fresh(); }
  const read = [false, false, false];
  function hint(i) { read[i] = true; g.note = R.here(g) ? R.here(g).hints[i] : ["Choose one of the three plates on the left, then step over the Stile.", "In every place one small thing has moved. Aim at things, and the button says what you can do.", "When somebody looks round, keep still, or put the guard chip in."][i]; fresh(); }

  /* ---- the small canvases ---- */
  const px = (el) => el.getBoundingClientRect().width;
  function paintMetal() { u = px(ui.metal) / 640; VISOR.metal(ui.metal, u); }
  function paintRack() { VISOR.rack(ui["rack-art"], px(ui.rack) / 196, R.CHIPS, g.chip); }
  const NAMES = { ferry: "Marit", hut: "Anton", station: "Ife" }, STANDS = { ferry: [2.05, 2.3, 112], hut: [2.28, 2.72, 16], station: [2.15, 2.42, 22] };
  const PLAN = { office: { walls: [-5.6, 5.6, -2.5, 7.5], stand: [[0, 5, 2.9, 1.1], [2.55, 3.55, 1.6, .8], [-2.61, 1.67, .7, .4], [-2.05, 2.65, .7, .4], [-1.37, 3.65, .7, .4]] }, ferry: { walls: [-3.6, 3.7, -2.5, 4.2], stand: [[-3.35, 1.75, .5, 1.5], [1.62, 4.03, 1.35, .34], [3.2, 1.75, .6, .6], [1.3, 3, .5, .5]] }, hut: { walls: [-3.4, 3.5, -2.5, 3.8], stand: [[-.95, 3.42, 2.7, .74], [-2.95, 1.5, .9, 2.1], [2.72, 3.6, .8, .36]] }, station: { walls: [-3.5, 3.6, -2.5, 3.8], stand: [[0, 3.6, 2.1, .4], [2.35, 3.2, 1.6, .7], [-2.95, 2.75, .5, .5]] } };
  function pane(canvas) { const k = ui.display.getBoundingClientRect().width / 189; const c = VISOR.begin(canvas, 0, 14, 187, 79, k); return c; }
  function paintPlan(heading) {                                                  /* places as in the frame of the map chip: grid, plan, four words, north */
    const c = pane(ui.plan), p = PLAN[g.at], base = (R.here(g) ? R.here(g).heading : 0) * Math.PI / 180, W = VISOR.word; c.fillStyle = "#04040c"; c.fillRect(4, 16, 174, 74); c.strokeStyle = "#0a5a68"; c.lineWidth = .7; for (let x = 6; x < 178; x += 10) { c.beginPath(); c.moveTo(x, 17); c.lineTo(x, 89); c.stroke(); } for (let y = 18; y < 90; y += 10) { c.beginPath(); c.moveTo(5, y); c.lineTo(177, y); c.stroke(); }
    const [l, r, b, f] = p.walls, k = 68 / Math.hypot(r - l, f - b), T = (x, z) => { x -= (l + r) / 2; z -= (b + f) / 2; const co = Math.cos(base), si = Math.sin(base); return [58 + k * (x * co + z * si), 53 - k * (z * co - x * si)]; }, path = (...q) => { c.beginPath(); q.forEach(([x, z], i) => c[i ? "lineTo" : "moveTo"](...T(x, z))); c.closePath(); };
    path([l, b], [r, b], [r, f], [l, f]); c.fillStyle = "#000"; c.fill(); c.strokeStyle = "#12e2e2"; c.lineWidth = 1.4; c.stroke(); for (const [x, z, w, d] of p.stand) { path([x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]); c.fillStyle = "#0a5a5c"; c.fill(); }
    const who = STANDS[g.at]; if (who) { const [x, z, a] = who, me = Math.atan2(-x, -z), ph = g.watch.phase, dir = ph === "look" ? me : a * Math.PI / 180, wide = .5; c.fillStyle = ph === "look" ? "rgba(255,70,40,.6)" : "rgba(241,204,6,.42)"; c.save(); const cone = new Path2D(); [[x, z], ...[[3.4, -wide], [3.8, 0], [3.4, wide]].map(([d, q]) => [x + d * Math.sin(dir + q), z + d * Math.cos(dir + q)])].forEach((q) => cone.lineTo(...T(...q))); path([l, b], [r, b], [r, f], [l, f]); c.clip(); c.fill(cone); c.restore(); const [X, Y] = T(x, z); c.fillStyle = "#ffce62"; c.beginPath(); c.arc(X, Y, 2.6, 0, 7); c.fill(); }
    if (g.at !== "office") for (const id of R.things(g)) if (id !== "person" && R.scan(g, id).wave === "off") { const q = { stand: [-3.2, 1.75], window: [-.33, 4], jar: [1.33, 3.9], recorder: [-.62, 3.3], socket: [.68, 3.7], heater: [.98, 3.1], door: [-1, 3.1] }[id]; if (q) { const [X, Y] = T(...q); c.fillStyle = "#ff7a3a"; c.fillRect(X - 1.8, Y - 1.8, 3.6, 3.6); } }
    const [X, Y] = T(0, 0), a = heading * Math.PI / 180; c.save(); c.translate(X, Y); c.rotate(a); c.fillStyle = "#6cff2a"; c.beginPath(); c.moveTo(0, -5); c.lineTo(3.4, 3); c.lineTo(-3.4, 3); c.fill(); c.restore();
    const rows = g.at === "office" ? [["#6cff2a", "YOU"]] : [["#6cff2a", "YOU"], ["#ffce62", NAMES[g.at].toUpperCase()], ["#ff7a3a", "MOVED"]]; rows.forEach(([col, t], i) => { c.fillStyle = col; c.beginPath(); c.arc(119, 26 + i * 10.4, 2.4, 0, 7); c.fill(); W(c, t, 126, 29.8 + i * 10.4, 0, 7.4, { font: "Hind Square", fill: "#16d4d4" }); });
    if (g.watch) { const w = g.watch; W(c, w.phase === "away" ? "LOOKS UP" : w.phase === "stir" ? "NOW" : "LOOKING", 113, 66, 0, 6, { font: "Hind Square", fill: "#16d4d4" }); if (w.phase === "away") W(c, `${Math.ceil(w.left)} s`, 113, 82, 0, 11, { font: "Hind Square", fill: w.left < 3 ? "#ff8a4a" : "#f1cc06" }); } c.fillStyle = "#4ad84a"; c.beginPath(); c.moveTo(170, 68); c.lineTo(176, 75); c.lineTo(164, 75); c.fill(); W(c, "N", 170, 90, 9, 13, { font: "Hind Tall", fill: "#f5d95a", align: "center" });
  }
  function paintScope(kind) {
    const c = pane(ui.scope), x = 116, y = 27; c.fillStyle = "#021002"; c.fillRect(x, y, 61, 60); c.strokeStyle = "#0c5a14"; c.lineWidth = .8; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x + i * 10.1, y); c.lineTo(x + i * 10.1, y + 60); c.moveTo(x, y + i * 10); c.lineTo(x + 61, y + i * 10); c.stroke(); } c.strokeStyle = "#1c9cb4"; c.beginPath(); c.moveTo(x, y + 30); c.lineTo(x + 61, y + 30); c.moveTo(x + 30.3, y); c.lineTo(x + 30.3, y + 60); c.stroke(); c.strokeStyle = "#0ea42a"; c.lineWidth = 1.1; c.strokeRect(x, y, 61, 60);
    [["+2", "#1ca0a0"], ["+1", "#1ca0a0"], ["0", "#6a9a14"], ["-1", "#b0142c"], ["-2", "#b0142c"]].forEach(([t, col], i) => VISOR.word(c, t, 113.6, y + 2.6 + i * 14.6, 0, 4.6, { fill: col, align: "right", bold: .3 })); V.wave(c, kind, x + 1, y, 59, 60, "#5cf6ff", 1.5);
  }
  function paintItem(id) { const c = ui["item-art"].getContext("2d"), bits = V.load("things-bits"); c.clearRect(0, 0, 160, 160); const [, , , , x, y] = SCENES.things.bits[R.TAPES.some((t) => t.id === id) ? "tape" : id]; if (bits.ok) c.drawImage(bits.image, x, y, 160, 160, 0, 0, 160, 160); }

  /* ---- everything that is seen ---- */
  const heading = () => ((R.here(g) ? R.here(g).heading : 0) + V.degrees(pan + S / 2) + 360) % 360;
  const memo = {}, once = (name, k, f) => { if (memo[name] !== k) { memo[name] = k; f(); } };
  function draw(force) {
    const w = Math.round(px(ui.view) * Math.min(2, devicePixelRatio || 1)), p = R.here(g), room = g.at;
    if (w < 2) return;                                                              // a window without a size, as while the page is being opened
    if (g.jump) { const t = calm.matches ? .8 : 1 - Math.max(0, g.jump.left) / R.OVER, s = `way ${t.toFixed(3)}`; ui.way.hidden = false; if (s !== sig || force) { sig = s; const b = ui.way.getBoundingClientRect(), k = Math.min(.8, 560 / b.width); ui.way.width = Math.round(b.width * k); ui.way.height = Math.round(b.height * k); V.way(ui.way.getContext("2d"), ui.way.width, ui.way.height, t); drawn++; } return; }
    ui.way.hidden = true; const key2 = [w, pan.toFixed(1), room, V.ready(room), V.parts(g).join(), g.chip === "guard" ? `g${!!g.act}` : g.chip === "scan" ? "s" + (g.place ? g.place.slots || "" : "") : "", p && g.place.door, g.place && g.place.reels ? turn.toFixed(2) : "", chat ? `${chat.kind}${chat.page}${face()}${chat.line}${V.ready("odile")}${document.fonts.status}` : ""].join("|"), state = key2.replace(/^[^|]*\|[^|]*\|/, "").replace(/\|-?\d+\.\d\d\|/, "|");
    if (key2 === sig && fade >= 1 && !force) return; if (sig !== key2) { if (key && key !== state && wasRoom === room && !calm.matches && !/^call/.test(state)) { old.width = ui.view.width; old.height = ui.view.height; old.getContext("2d").drawImage(ui.view, 0, 0); fade = 0; } key = state; sig = key2; } wasRoom = room;
    if (ui.view.width !== w || ui.view.height !== w >> 1) { ui.view.width = w; ui.view.height = w >> 1; } const c = ui.view.getContext("2d"); V.room(c, w, g, pan, turn);
    if (chat) V.call(c, w, { face: face(), top: "SMALL REPAIRS", name: "ODILE MARROW", side: ["LINES", "FOUND:", `${g.mended.length + 1} OF 4`], sub: chat.line >= 0 && chat.page === 1 ? R.TUNE.lines[Math.min(3, chat.line)] : "" });
    if (fade < 1) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 - fade; c.drawImage(old, 0, 0, ui.view.width, ui.view.height); c.globalAlpha = 1; } drawn++;
  }
  const speaking = () => !!chat && (chat.kind === "end" && chat.page === 1 ? chat.line < 4 : chat.t < Math.min(6, pages()[chat.page][0].length / 28));
  const face = () => !speaking() || calm.matches ? "" : chat.t % 3.1 > 2.95 ? "blink" : Math.sin(chat.t * 13) + Math.sin(chat.t * 7.3) > .2 ? "talk" : "";

  function words() {
    const o = R.offer(g), p = R.here(g), busy = !!g.jump || !!chat, low = !!p && g.charge < R.LOW, c = R.CHIPS.find((q) => q.id === g.chip);
    set(ui.do, chat ? pages()[chat.page][1] : o.label); attr(ui.do, "aria-disabled", chat ? chat.kind === "end" && chat.page === 1 : !o.can); ui.do.className = !chat && o.stop ? "stop" : "";
    set(ui.goal, chat ? "Odile Marrow" : !g.jump && g.cue || R.goal(g)); ui.goal.style.color = !chat && g.cue ? "#ffb43c" : ""; set(ui.note, chat ? pages()[chat.page][0] || "She sings." : g.note);
    for (const id of ["lower", "rest", "spots", "left", "right"]) if (ui[id].inert !== busy) ui[id].inert = busy; ui.spots.hidden = busy;
    set(ui.home.firstChild, g.over ? "Start again " : "Return "); attr(ui.home, "aria-disabled", !p && !g.over); ui.home.classList.toggle("urge", R.mendedHere(g) || g.over); ui.emblem.classList.toggle("calling", !g.met && !chat); attr(ui.chips, "aria-expanded", rackOpen); attr(ui.card, "aria-expanded", rackOpen); attr(ui.card, "aria-label", `${c.name.toLowerCase()} is in. Open the rack of chips`);
    /* the song */
    const back = [true, ...R.ORDER.map((k) => g.mended.includes(k))], now = chat && chat.kind === "end" && chat.page === 1 ? chat.line : -1; once("song", back + "|" + now, () => { ui.song.replaceChildren(...R.TUNE.lines.map((t, i) => { const li = document.createElement("li"); li.textContent = back[i] ? t : t.replace(/[^ ]/g, "·"); if (!back[i]) { li.className = "lost"; li.setAttribute("aria-label", "a lost line"); } if (i === now) li.className = "now"; return li; })); });
    /* the display */
    set(ui["chip-name"], c.name); ui.display.style.setProperty("--tone", VISOR.TONE[c.id][0]); for (const q of R.CHIPS) { const e = $("pane-" + q.id); if (e.hidden !== (q.id !== c.id)) e.hidden = q.id !== c.id; }
    set(ui.when, p ? `${p.when} AD` : "05.21.2406 AD"); set(ui.where, p ? p.where : "THE OFFICE"); set(ui.height, p ? p.height : "31.0 m"); const whole = p ? R.mendedHere(g) : g.mended.length === 3; set(ui.tear, whole ? "MENDED" : "OPEN"); ui.tear.className = whole ? "mended" : ""; attr(ui.return, "aria-disabled", !p);
    const hid = p && g.act && g.cue && R.looking(g); set(ui["guard-state"], hid ? "HIDING YOU" : p ? "READY" : "IDLE"); set(ui["guard-text"], hid ? "SEEN AS A\nPIECE OF WALL" : p ? "WORK UNSEEN,\nAT A PRICE" : "NOBODY HERE\nTO HIDE FROM"); set(ui["guard-spent"], (p ? 100 - g.charge : 0).toFixed(1) + "%"); ui["guard-spent"].className = p ? "up" : ""; ui.gauge.style.setProperty("--full", hid ? "100%" : p ? "22%" : "0%");
    if (g.chip === "scan") { const s = R.scan(g); set(ui["scan-text"], s.text.join("\n")); once("scope", s.wave + px(ui.display), () => paintScope(s.wave)); } else memo.scope = "";
    if (g.chip === "map") { once("plan", [g.at, heading().toFixed(0), g.watch && g.watch.phase + Math.ceil(g.watch.left), R.wrong(g), px(ui.display)].join(), () => { paintPlan(heading()); attr(ui.plan, "aria-label", p ? `Plan of ${p.name}. ${p.who.name} ${g.watch.phase === "away" ? `looks up in ${Math.ceil(g.watch.left)} seconds` : "is looking"}` : "Plan of the hall of the Office"); }); } else memo.plan = "";
    once("read", read.join(), () => read.forEach((r, i) => $("hint" + i).classList.toggle("read", r)));
    const hand = g.hand || "thread"; once("item", hand + V.load("things-bits").ok, () => { paintItem(hand); set(ui["item-name"], R.HELD[hand].name); attr(ui.item, "aria-label", g.hand ? `In your hand: ${R.HELD[hand].a}` : "Your hands are free. In the pocket: a ball of thread"); });
    once("card", c.id + px(ui.card), () => VISOR.card(ui["card-art"], px(ui.card) / 95, c)); const charge = p ? Math.round(g.charge * 2) / 2 : null, h = Math.round(heading() * 2) / 2, year = p ? p.year : "2406";
    once("dials", [year, h, charge, low, u].join(), () => { VISOR.dials(ui.dials, u, { year, heading: h, charge, low }); attr(ui.dials, "aria-label", `Year ${year}. ${charge === null ? "The charge is shown only while you are away" : `Charge ${Math.round(charge)} per cent`}`); });
    /* the things */
    const list = busy ? [] : spots(), ids = g.at + list.map((s) => s.id); if (!busy) once("spots", ids, () => { const had = ui.spots.contains(document.activeElement); ui.spots.replaceChildren(...order().map((s) => { const b = document.createElement("button"); b.type = "button"; b.dataset.id = s.id; b.dataset.name = s.name; b.tabIndex = -1; b.setAttribute("aria-label", s.name); b.append(document.createElement("i")); return b; })); if (had) ui.do.focus({ preventScroll: true }); });
    for (const s of list) { const b = ui.spots.querySelector(`[data-id="${s.id}"]`), on = s.id === g.aim, ph = s.id === "person" && g.watch ? g.watch.phase : "", x = (s.x - pan) / S; b.style.cssText = `left:${(x * 100).toFixed(2)}%;top:${(Math.max(0, s.y) / 5.12).toFixed(2)}%;width:${(s.w / S * 100).toFixed(2)}%;height:${((Math.min(512, s.y + s.h) - Math.max(0, s.y)) / 5.12).toFixed(2)}%;visibility:${x + s.w / S < .02 || x > .98 ? "hidden" : "visible"}`; b.className = [on && "on", ph === "stir" && "stir", ph === "look" && "look", s.y < 60 && "low"].filter(Boolean).join(" "); b.dataset.state = ph === "look" ? "LOOKS ROUND" : "STIRS"; b.firstChild.style.width = g.act && g.act.id === s.id ? 100 - g.act.left / g.act.all * 100 + "%" : "0"; }
    attr(ui.view, "aria-label", chat ? "A call: Odile Marrow, with round glasses and grey hair, in front of a red curtain" : p ? `${p.name}, ${p.year}. ${p.who.name} is ${g.watch.phase === "look" ? "looking round" : "busy"}` : "The hall of the Office: three lit plates with years, the Stile with its bright seam, and Odile's desk");
    /* the focus never stays on something that is gone */
    const a = document.activeElement; if (a !== document.body && a !== ui.do && ui.desk.parentNode.contains(a) && (!a.checkVisibility({ visibilityProperty: true }) || a.closest("[inert]"))) ui.do.focus({ preventScroll: true }); else if (a === document.body && mine && (!mine.isConnected || !mine.checkVisibility({ visibilityProperty: true }) || mine.closest("[inert]"))) ui.do.focus({ preventScroll: true }); mine = document.activeElement === document.body ? mine : document.activeElement;
  }

  /* ---- time ---- */
  const moving = () => Math.abs(to - pan) > .5 || fade < 1 || !!g.jump || !!g.act, live = () => !chat && !!R.here(g) || speaking();
  function pass(dt) {
    if (chat) { if (speaking() || chat.t === 0) chat.t += dt; if (chat.kind === "end" && chat.page === 1) { chat.line = Math.min(4, Math.floor(chat.t / 2.6)); if (chat.t >= 10.4) { chat.page = 2; chat.t = 0; chat.line = -1; } } }
    else for (const e of R.tick(g, dt)) heard(e);
    pan = Math.abs(to - pan) < .5 || calm.matches ? to : pan + (to - pan) * (1 - Math.exp(-dt * 7)); fade = Math.min(1, fade + dt / .28); if (g.place && g.place.reels && !calm.matches) turn += dt * 1.6;
  }
  function heard(e) {
    if (["arrive", "back", "home"].includes(e)) { shut(false); read.fill(false); look(g.aim, true); fade = 1; key = ""; ui.do.focus({ preventScroll: true }); if (e === "back") sing(R.TUNE.lines.indexOf(R.TUNE.lines[g.mended.length ? R.PLACES[g.mended.at(-1)].line : 0])); }
    if (e === "stir") { hum(210, .12, .05); hum(158, .2, .05, .13); } if (e === "look") hum(118, .3, .05); if (e === "done") hum(520, .06, .04); if (e === "mended") { hum(660, .1, .05, .1); hum(880, .16, .05, .22); } if (["seen", "dry"].includes(e)) { ui.do.focus({ preventScroll: true }); rush(); } if (e === "low") hum(95, .4, .06);
  }
  function wake() { if (held || document.hidden) return; if (moving()) { if (!raf) { clearTimeout(timer); timer = 0; raf = requestAnimationFrame(beat); } } else if (live() && !timer && !raf) timer = setTimeout(beat, 100); }
  function beat() { raf = 0; clearTimeout(timer); timer = 0; const t = performance.now(), dt = Math.min(.25, (t - last) / 1000); last = t; pass(dt); words(); draw(); wake(); }
  function fresh() { if (!raf && !timer) last = performance.now(); words(); draw(); wake(); }

  /* ---- sound: a few soft tones of our own, off until asked for ---- */
  let audio = null, on = false;
  function hum(f, s, v = .05, wait = 0, type = "triangle") { if (!on) return; const t = audio.currentTime + wait, o = audio.createOscillator(), a = audio.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .012); a.gain.exponentialRampToValueAtTime(1e-4, t + s + .05); o.connect(a).connect(audio.destination); o.start(t); o.stop(t + s + .1); }
  function rush() { if (!on) return; const n = audio.createBufferSource(), b = audio.createBuffer(1, audio.sampleRate * R.OVER, audio.sampleRate), d = b.getChannelData(0), f = audio.createBiquadFilter(), a = audio.createGain(), t = audio.currentTime; for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b; f.type = "bandpass"; f.Q.value = 2; f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(1500, t + R.OVER); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.09, t + .8); a.gain.linearRampToValueAtTime(0, t + R.OVER); n.connect(f).connect(a).connect(audio.destination); n.start(); }
  const AIR = [[62, 66, 69, 71, 69, 66, 64, 62], [62, 66, 69, 74, 73, 71, 69, 69], [71, 74, 71, 69, 66, 69, 67, 64], [62, 66, 69, 67, 66, 64, 61, 62]];
  function sing(only) { AIR.forEach((line, i) => { if (only === undefined || only === i) line.forEach((n, k) => { const w = (only === undefined ? i * 2.6 : .2) + k * .29 + (k > 5 ? .06 : 0); hum(440 * 2 ** ((n - 69) / 12), k === 7 ? .7 : .34, .06, w, "sine"); hum(220 * 2 ** ((n - 69) / 12), .3, .018, w); }); }); }

  /* ---- keys and pointer ---- */
  ui.do.onclick = press; ui.prev.onclick = () => step(-1); ui.next.onclick = () => step(1); ui.home.onclick = ui.return.onclick = home; ui.ask.onclick = ui.emblem.onclick = ask; ui.chips.onclick = () => rack(ui.chips); ui.card.onclick = () => rack(ui.card);
  const swing = (d) => { to = Math.max(0, Math.min(V.WIDE - S, to + d)); if (calm.matches) pan = to; fresh(); }; ui.left.onclick = () => swing(-260); ui.right.onclick = () => swing(260);
  ui.errand.onclick = () => { g.note = R.here(g) ? R.here(g).errand : "Three small things to put back: in 1893, in 1954 and in 2088. Every one of them gives a line of the song back."; fresh(); };
  ui.about.onclick = () => { const p = R.here(g); g.note = p ? `${p.who.about} In reach: ${R.list(order().filter((s) => s.id !== "person").map((s) => s.name.toLowerCase()))}.` : "Three plates with years, the Stile, and Odile's desk. The two brass arms of the Stile only point at where to step."; fresh(); }; [0, 1, 2].forEach((i) => { $("hint" + i).onclick = () => hint(i); });
  ui.spots.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; const id = b.dataset.id; if (g.act) { g.note = "Finish what you are doing, or stop."; return fresh(); } if (id === g.aim && !R.mendedHere(g)) press(); else aim(id); };
  R.CHIPS.forEach((c, i) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", c.name.toLowerCase()); b.style.cssText = `left:calc(${6.4 + i % 4 * 46} * var(--r));top:calc(${26 + (i >> 2) * 46} * var(--r))`; b.onclick = () => chip(c.id); ui["rack-keys"].append(b); });
  let grab = null; ui.view.onpointerdown = (e) => { if (chat || g.jump) return; shut(false); grab = { x: e.clientX, to: pan }; ui.view.setPointerCapture(e.pointerId); }; ui.view.onpointermove = (e) => { if (!grab) return; to = pan = Math.max(0, Math.min(V.WIDE - S, grab.to - (e.clientX - grab.x) * S / px(ui.view))); fresh(); }; ui.view.onpointerup = ui.view.onpointercancel = () => { grab = null; };
  ui.window.addEventListener("wheel", (e) => { if (chat || g.jump || e.ctrlKey) return; e.preventDefault(); swing((e.deltaX || e.deltaY) * 1.4); }, { passive: false });
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const a = document.activeElement, k = e.key; if (a.closest(".site-bar") && (k === "Enter" || k === " " || k === "Tab")) return; if (k === "Escape") { if (rackOpen) shut(); else if (chat && chat.kind !== "end") { chat.page = 99; goOn(); } return; }
    if (rackOpen && k.startsWith("Arrow")) { const b = [...ui["rack-keys"].children], i = b.indexOf(a), n = i + { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[k]; (b[i < 0 ? 0 : Math.max(0, Math.min(b.length - 1, n))]).focus(); return e.preventDefault(); }
    if ((k === "Enter" || k === " ") && a === document.body) { e.preventDefault(); return press(); } if (chat || g.jump) return; const f = { ArrowLeft: () => step(-1), ArrowRight: () => step(1), ArrowUp: () => step(-1), ArrowDown: () => step(1), c: () => rack(), r: home, h: ask, o: ask }[k.length === 1 ? k.toLowerCase() : k]; if (f) { e.preventDefault(); f(); } else if (/^[1-5]$/.test(k)) { e.preventDefault(); chip(R.CHIPS[k - 1].id); }
  });
  ui.sound.onclick = () => { on = !on; if (on) { audio ??= new AudioContext(); audio.resume(); hum(520, .1); } attr(ui.sound, "aria-pressed", on); };
  document.addEventListener("visibilitychange", () => { last = performance.now(); if (!document.hidden) fresh(); });
  let size = ""; const fit = () => { const s = `${innerWidth}x${innerHeight}`; if (s === size) return; size = s; for (const k in memo) if (k !== "song") delete memo[k]; paintMetal(); if (rackOpen) paintRack(); sig = ""; fade = 1; fresh(); }; addEventListener("resize", fit);

  look(g.aim, true); fit(); ui.do.focus({ preventScroll: true });
  V.wait("office", "odile").then(fresh); V.load("things-bits").done.then(fresh); V.wait("office").then(() => { for (const r of R.ORDER) V.wait(r).then(fresh); }); document.fonts.ready.then(() => { size = ""; fit(); }); Promise.all(["Hind Wide", "Hind Square", "Hind Tall"].map((f) => document.fonts.load(`20px "${f}"`))).then(() => { size = ""; fit(); });

  /* for tests and captures, not part of the visor */
  window.HINDSIGHT = { get g() { return g; }, get drawn() { return drawn; }, get pan() { return pan; }, get chat() { return chat; }, get rack() { return rackOpen; }, get wants() { return moving() || live(); }, hold() { held = true; clearTimeout(timer); cancelAnimationFrame(raf); timer = raf = 0; }, go() { held = false; last = performance.now(); fresh(); }, step(s, d = .1) { for (; s > 1e-6; s -= d) pass(Math.min(s, d)); fresh(); }, run(f) { f(g); fresh(); }, press, home, aim, chip, rackKey: rack, call, look, ready: () => V.wait("office", "odile", "ferry", "hut", "station").then(() => V.load("things-bits").done).then(() => document.fonts.ready) };
})();
