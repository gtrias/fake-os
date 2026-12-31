"use strict";
/* GRAPNEL, the screens. Rules: ship.js. Points and pictograms: view.js.

   text   S5  start-up, docking and report, in a curved monitor
   wreck  S1  plan, four cards and console; S2, what the active drone sees
   stars  S3  where to go: universe, galaxy, system
   crew   S4  the drones before boarding

   Everything can be done by typing, and everything by pressing: with an empty
   line, a door, a room or an upgrade acts at once; with words on the line, its
   name is added to them.

   window.GRAPNEL is for tests and captures, not game interface. */
const $ = (id) => document.getElementById(id);
const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)");
const NARROW = window.matchMedia("(max-width: 1100px), (max-aspect-ratio: 5/4)");
const TOUCH = window.matchMedia("(pointer: coarse)");
const { UPGRADES } = WRECK;

/* ---------- small helpers ---------- */
function put(el, props, kids) {
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k === "on") for (const [type, f] of Object.entries(v)) el.addEventListener(type, f);
    else if (k === "text") el.textContent = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.filter(Boolean)); return el;
}
const h = (tag, props = {}, ...kids) => put(document.createElement(tag), props, kids);
const s = (tag, props = {}, ...kids) => put(document.createElementNS("http://www.w3.org/2000/svg", tag), props, kids);
const button = (cls, label, press, more = {}) => h("button", { type: "button", class: cls, text: label, on: { click: press }, ...more });
const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const two = (n) => String(n).padStart(2, "0");

/* ---------- state ---------- */
const G = { screen: "text", eye: false, signs: true, max: false, fine: false, old: [], oldAt: 0, held: new Set() };
let M = null, plan = null, seenRev = -1, hold = false;

/* ---------- sound: our own, off by default ---------- */
const sound = { on: false, ctx: null };
const NOTES = { door: [[110, .12, "square"], [82, .16, "square"]], on: [[180, .1, "sawtooth"], [360, .3, "triangle"]], off: [[240, .1, "triangle"], [90, .4, "sawtooth"]], take: [[660, .05, "square"], [990, .07, "square"]], no: [[130, .12, "square"]],
  alarm: [[520, .1, "sawtooth"], [390, .1, "sawtooth"], [520, .1, "sawtooth"]], hit: [[70, .3, "sawtooth"]], dead: [[200, .2, "sawtooth"], [100, .3, "sawtooth"], [50, .7, "sawtooth"]], ear: [[1200, .05, "sine"], [900, .12, "sine"]], lure: [[700, .08, "sine"], [700, .08, "sine"]],
  degauss: [[60, .5, "triangle"]], key: [[1500, .012, "square"]], room: [[440, .05, "triangle"], [550, .08, "triangle"]], over: [[330, .12, "triangle"], [440, .12, "triangle"], [660, .3, "triangle"]], line: [[900, .02, "square"]], out: [[300, .5, "sine"]] };
function play(name) {
  if (!sound.on || !NOTES[name]) return;
  const c = sound.ctx ??= new window.AudioContext(); let t = c.currentTime;
  for (const [f, len, type] of NOTES[name]) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(name === "key" || name === "line" ? .015 : .05, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + len); t += len * .8; }
}

/* ---------- the journey: ours ---------- */
const PLACES = ["Low Water", "Candle Row", "Far Allotment", "Saint Elm", "Ninepenny", "The Shallows"];
const LETTERS = "AEFHKNPQRUVWXZ";
function makeSky(n) {
  const roll = WRECK.dice(n * 53 + 7), wrecks = [], used = [...LETTERS];
  for (let tries = 0; wrecks.length < 7 && tries < 900; tries++) {
    const x = 130 + roll() * 1050, y = 110 + roll() * 560;
    if (wrecks.some((w) => Math.hypot(w.x - x, w.y - y) < 150) || (x < 220 && y > 560)) continue;
    const i = wrecks.length, level = 1 + n + Math.floor(i / 2), seed = n * 100 + i + 1;
    const ship = n === 0 && i === 0 ? WRECK.firstShip() : WRECK.anyShip(seed, Math.max(2, level));
    wrecks.push({ x, y, seed, first: ship.first, level: ship.level, name: ship.name, kind: ship.kind, age: ship.age, rooms: ship.rooms.length - 1, alive: ship.lodgers.length, done: false, letter: used.splice(Math.floor(roll() * used.length), 1)[0] });
  }
  return { n, name: PLACES[n % PLACES.length], wrecks };
}
const shipOf = (w) => (w.first ? WRECK.firstShip() : WRECK.anyShip(w.seed, w.level));
const here = () => G.sky.wrecks[G.at];
const cost = (w) => Math.max(1, Math.ceil(Math.hypot(w.x - here().x, w.y - here().y) / 190));
const nearest = () => G.sky.wrecks.filter((w) => w !== here() && !w.done).sort((a, b) => cost(a) - cost(b))[0];
/* with an empty tank the current still takes us to the nearest one */
const canGo = (w) => !w.done && (w === here() || cost(w) <= G.fuel || w === nearest());

function newGame() {
  Object.assign(G, { crew: WRECK.crew(), stock: ["gather", "plate", "rotor"].map(WRECK.slot), fuel: 1, scrap: 4, cells: 1, sky: makeSky(0), at: 0, sel: 0, tab: 3, star: 1, log: [], aliases: { back: "navigate all r1" }, pick: { d: 0, slot: 0 }, eye: false, dock: 0 });
  M = null; document.body.classList.remove("no-signs"); G.signs = true;
  startup();
}

/* ---------- which screen ---------- */
function show(screen) {
  G.screen = screen; G.held.clear(); $("stage").setAttribute("data-screen", screen);
  for (const id of ["wreck", "stars", "crew", "text"]) $(id).hidden = id !== screen;
  for (const id of ["wreck", "stars", "crew"]) $("tab-" + id).setAttribute("aria-selected", String(id === screen || (id === "wreck" && screen === "text")));
  if (screen === "stars") drawStars(); if (screen === "crew") drawCrew();
  if (screen === "wreck") { seenRev = -1; fit(); paint(); ready(); }
}
function ready() { if (!TOUCH.matches) $("line").focus({ preventScroll: true }); $("console").classList.toggle("ready", true); }

/* ---------- S5: text in the tube ---------- */
/* one new line about every second, as in the trailer; any key or press shows all */
function page(lines, actions = [], then = null) {
  G.page = { lines, at: 0, wait: .3, actions, then }; $("page").replaceChildren(); $("docking").hidden = true; show("text");
  if (REDUCED.matches) hurry();
}
function pageLine(l) { return h("div", { class: `row ${l.c || ""}` }, h("span", { text: l.t }), l.r && h("span", { class: l.r === "FAIL" ? "bad" : "", text: `[${l.r}]` })); }
function nextLine() {
  const p = G.page; if (!p || p.at > p.lines.length) return;
  if (p.at < p.lines.length) { $("page").append(pageLine(p.lines[p.at])); play("line"); }
  else { if (p.actions.length) $("page").append(h("div", {}, ...p.actions.map(([label, f]) => button("", label, f)))); p.then?.(); }
  p.at++; $("page").scrollTop = 1e6;
}
function hurry() { const p = G.page; while (p && p === G.page && p.at <= p.lines.length) nextLine(); }
function startup() {
  page([
    { t: "GRAPNEL  salvage tender, crew of one" }, { t: "" },
    { t: "Hull and air .........", r: "PASS" }, { t: "Four drones ..........", r: "PASS" }, { t: "Tow line .............", r: "PASS" }, { t: "Tank .................", r: "FAIL" },
    { t: "   One thing needs you", c: "warn" }, { t: "   > fuel for one short hop, and the yard is far", c: "bad" }, { t: "" },
    { t: "A lighter lies alongside: the Tansy May. No lights, no answer.", c: "cold" },
    { t: "Send the drones across and bring back three fuel? (Y/N)", c: "cold" },
  ], [["[Y] Yes, dock", () => dock()], ["[N] Look at the stars first", () => show("stars")]]);
}
function dock() {
  if (G.dock > 0) return; hurry(); G.dock = REDUCED.matches ? .05 : 2;           // the bar fills in about 2 s in the trailer
  if (G.screen !== "text") show("text");
  $("docking").hidden = false; const bar = $("docking").children[1]; bar.style.width = "0"; bar.getBoundingClientRect(); bar.style.width = "97%"; play("on");
}
function boardNow() {
  const w = here(); $("docking").hidden = true; G.eye = false; $("lines").replaceChildren(); G.last = null;
  M = WRECK.board(shipOf(w), G.crew, { say, fx, aliases: G.aliases }); G.at = G.sky.wrecks.indexOf(w);
  buildPlan(); show("wreck");
}
function finish() {
  const o = M.over, w = here(), spare = o.lost.map((n) => G.crew[n - 1]);
  G.fuel += o.fuel; G.scrap += o.scrap; G.cells += o.cell; if (o.enough) w.done = true;
  G.log.push(`${M.ship.name}: ${WRECK.list({ fuel: o.fuel, scrap: o.scrap, cell: o.cell }) || "nothing"}, ${WRECK.clock(o.time)}`);
  for (const d of spare) d.hp = Math.min(40, d.max);
  const row = (t, n, r) => ({ t: `${t} `.padEnd(22, ".") + ` ${n}`, r });
  const lines = [
    { t: `Back aboard GRAPNEL, after ${WRECK.clock(o.time)} on the ${M.ship.name}` }, { t: "" },
    row("Fuel", `${o.fuel} of ${M.ship.need}`, o.enough ? "PASS" : "FAIL"), row("Scrap", o.scrap), ...(o.cell ? [row("Cells", o.cell)] : []),
    ...G.crew.map((d) => row(d.name, o.lost.includes(d.n) ? "stayed there" : `${d.hp} of ${d.max}`, o.lost.includes(d.n) ? "FAIL" : "PASS")), { t: "" },
    ...(spare.length ? [{ t: `   A spare body for ${spare.map((d) => d.name).join(" and ")}, with 40 points.`, c: "warn" }] : []),
    o.enough ? { t: `The ${M.ship.name} is behind you, and the next wreck is in reach.`, c: "cold" } : { t: "Not enough to go on. The wreck is still alongside.", c: "bad" },
  ];
  M = null;
  page(lines, o.enough ? [["[Enter] To the stars", () => show("stars")]] : [["[Enter] Try again", () => show("crew")], ["The stars", () => show("stars")]]);
}

/* ---------- console ---------- */
function say(kind, text, more = "") {
  const box = $("log"), low = box.scrollTop + box.clientHeight >= box.scrollHeight - 30;
  $("lines").append(kind === "key" ? h("div", { class: "key" }, h("b", { text }), document.createTextNode(` - ${more}`)) : h("div", { class: kind, text }));
  if (more && kind !== "key") $("lines").append(h("div", { class: "say", text: more }));
  while ($("lines").children.length > 260) $("lines").firstChild.remove();
  if (low || kind === "you") box.scrollTop = 1e6;
  thumbs();
}
function thumbs() {
  const b = $("log"), y = $("thumb-y").style, x = $("thumb-x").style, tall = Math.max(b.scrollHeight, 1), wide = Math.max(b.scrollWidth, 1);
  y.height = `${Math.min(1, b.clientHeight / tall) * 100}%`; y.top = `${b.scrollTop / tall * 100}%`; x.width = `${Math.min(1, b.clientWidth / wide) * 100}%`; x.left = `${b.scrollLeft / wide * 100}%`;
}
function submit(text) {
  const line = text.trim(); setLine(""); if (!M || !line) return;
  if (G.old.at(-1) !== line) G.old.push(line); G.oldAt = G.old.length; G.last = line;
  say("you", `> ${line}`); play("key"); M.order(line); if (M) paint();
}
function setLine(text) { const i = $("line"); i.value = text; i.setSelectionRange?.(text.length, text.length); mirror(); }
function mirror() {
  const { value, selectionStart } = $("line"), at = selectionStart ?? value.length, end = at >= value.length;
  setText($("before"), value.slice(0, at)); setText($("cursor"), end ? " " : value[at]); setText($("after"), end ? "" : value.slice(at + 1));
  G.ghost = end && M ? M.complete(value) : ""; setText($("ghost"), G.ghost); $("cursor").hidden = !!G.ghost;
  $("log").scrollTop = 1e6; thumbs();
}
function add(word) { const v = $("line").value; setLine(word === ";" ? `${v.trimEnd()}; ` : `${v}${v && !v.endsWith(" ") ? " " : ""}${word} `); play("key"); }
const typing = () => $("line").value.trim() !== "";
/* a door, a room or a drone was pressed */
function press(id) {
  if (!M) return;
  if (typing()) { add(id); return; }
  if (/^\d$/.test(id)) { select(+id); return; }
  submit(id[0] === "r" ? `navigate ${M.active} ${id}` : id);
}
function select(n) { M.active = n; M.rev++; G.follow = true; const d = M.drones[n - 1]; setText($("say"), `${d.name}, in ${d.room}, ${d.hp} of ${d.max}`); paint(); }
function toggleEye(on = !G.eye) { G.eye = on; paint(); }
function toggleMax() { G.max = !G.max; $("console").classList.toggle("max", G.max); $("max").setAttribute("aria-pressed", String(G.max)); $("log").scrollTop = 1e6; thumbs(); }
function signs() { G.signs = !G.signs; $("plan").classList.toggle("no-signs", !G.signs); }
function history(step) { G.oldAt = Math.max(0, Math.min(G.old.length, G.oldAt + step)); setLine(G.old[G.oldAt] ?? ""); }
const KEYS = [["navigate"], ["open"], ["close"], ["all"], [";"], ["info"], ["flag"], ["status", 1], ["degauss", 1], ["help", 1], ["alias"], ["swap", 1], ["time", 1], ["clear", 1], ["exit", 1], ["view", 2]];
function buildKeys() {
  $("keys").replaceChildren(...KEYS.map(([w, now]) => button("", w, () => {
    if (w === "alias" && !typing()) { if (G.last && !G.last.startsWith("alias")) { let n = 1; while (G.aliases["my" + n]) n++; setLine(`alias my${n}=${G.last}`); } else submit("alias"); return; }
    if (now && !typing()) submit(w); else add(w);
  }, w === ";" ? { "aria-label": "; then, one more order" } : now === 2 ? { class: "long" } : {})),
  button("", "<", () => setLine($("line").value.trimEnd().replace(/\S+$/, "")), { "aria-label": "Erase the last word" }), button("go long", "Enter", () => submit($("line").value)));
}
function fx(name, what) {
  if (name === "view") { toggleEye(); return; }
  if (name === "clear") { $("lines").replaceChildren(); return; }
  if (name === "swap") { if (M.drones.every((d) => d.room === "r1")) show("crew"); else say("warn", "All drones must be home for that."); return; }
  if (name === "over") G.leave = REDUCED.matches ? .1 : .9;
  if (name === "door" && plan) { const g = plan.doors.get(what.id); g.classList.remove("moved"); g.getBoundingClientRect(); g.classList.add("moved"); }
  play(name);
}

/* ---------- S1: the plan ---------- */
/* our own ship, beside r1; the numbers are from its corner */
const HULL = "M-.6 -1.6L3.4 -3.2H10.4L15.4 -1.2L16.6 2.5L15.4 6.2L10.4 8.2H3.4L-.6 6.6M10.4 -3.2V-1.4H13.6M10.4 8.2V6.4H13.6M15.4 -1.2V6.2";
function buildPlan() {
  const { ship } = M, rooms = new Map(), doors = new Map(), svg = $("plan"), roll = WRECK.dice(ship.seed + 4);
  const asButton = (id, cls, ...kids) => { const g = s("g", { class: cls, role: "button", tabindex: "0", on: { click: () => { if (!G.dragged) press(id); }, keydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation?.(); press(id); } } } }, ...kids); return g; };
  const back = s("g", { "aria-hidden": "true" }), rg = s("g"), pieces = s("g", { "aria-hidden": "true" }), dg = s("g"), things = s("g", { "aria-hidden": "true" }), moving = s("g", { "aria-hidden": "true" });
  for (const r of ship.rooms) {
    if (r.home) back.append(s("path", { class: "hull", d: HULL, transform: `translate(${r.x} ${r.y})` }));
    let trim = "";
    if (!r.home) for (let i = 0; i < 3; i++) { const flat = roll() < .6, e = roll() < .5 ? -.36 : (flat ? r.h : r.w) + .36, a = roll() * .4, b = .55 + roll() * .5; trim += flat ? `M${r.x + r.w * a} ${r.y + e}H${r.x + r.w * b}` : `M${r.x + e} ${r.y + r.h * a}V${r.y + r.h * b}`; }
    let grid = ""; for (let x = 1.33; x < r.w - .2; x += 1.33) grid += `M${r.x + x} ${r.y}v${r.h}`; for (let y = r.h % 1.33 || 1.33; y < r.h - .2; y += 1.33) grid += `M${r.x} ${r.y + y}h${r.w}`;
    const size = Math.min(r.w / (r.id.length > 2 ? 6.4 : 6), r.h / 3.6) / .598;
    const g = asButton(r.id, "room", s("rect", { class: "wall", x: r.x, y: r.y, width: r.w, height: r.h }), s("path", { class: "grid", d: grid }), s("rect", { class: "air", x: r.x, y: r.y, width: r.w, height: r.h }), s("text", { x: r.x + r.w / 2, y: r.y + r.h / 2 + size * .3, "font-size": size, "aria-hidden": "true" }), s("rect", { class: "halo", x: r.x + .15, y: r.y + .15, width: r.w - .3, height: r.h - .3 }), s("path", { class: "trim", d: trim }));
    g.children[3].textContent = r.id; rooms.set(r.id, g); rg.append(g);
  }
  for (const d of ship.doors) {
    const turn = d.up ? "" : " rotate(90 1 1)", leaf = "M0 .04H-.96V1.96H0V1.36L-.24 1.2V.8L0 .64Z";
    const g = asButton(d.id, "door",
      s("g", { class: "open_", transform: `translate(${d.x} ${d.y})${turn}` }, s("rect", { class: "path", width: 2, height: 2 }), s("path", { class: "leaf", d: leaf }), s("path", { class: "leaf", d: leaf, transform: "translate(2 0) scale(-1 1)" })),
      s("rect", { class: "open_ hole", x: d.x + .3, y: d.y + .46, width: 1.4, height: 1.08 }),
      s("g", { class: "shut", transform: `translate(${d.x} ${d.y})${turn}` }, s("rect", { class: "box", x: .05, y: .05, width: 1.9, height: 1.9 }), s("path", { class: "seam", d: "M.92 .06V.34M1.08 .06V.34M.92 1.94V1.66M1.08 1.94V1.66" })),
      s("rect", { class: "hit", x: d.x - .3, y: d.y - .3, width: 2.6, height: 2.6 }), s("text", { x: d.x + 1, y: d.y + 1.22, "aria-hidden": "true" }), s("rect", { class: "halo", x: d.x - .18, y: d.y - .18, width: 2.36, height: 2.36 }));
    g.children[4].textContent = d.id; doors.set(d.id, g); dg.append(g);
  }
  const drones = M.drones.map((d) => { const g = s("g", { class: "plan-drone", on: { click: () => { if (!G.dragged) press(String(d.n)); } } }, s("circle", { class: "hit", r: 1.1 }), s("rect", { x: -.37, y: -.37, width: .74, height: .74 }), s("path", { d: "M.62 -.78L.98 -.36V.36L.62 .78L.5 .66L.8 .3V-.3L.5 -.66Z" }), s("text", { y: .24 })); g.children[3].textContent = String(d.n); moving.append(g); return g; });
  const hatch = s("pattern", { id: "hatch", width: 1.9, height: 1.9, patternUnits: "userSpaceOnUse" }, s("path", { d: "M-.2 2.1L2.1 -.2", stroke: "#b0a030", "stroke-width": .13 }), s("path", { d: "M-.2 -.2L2.1 2.1M.75 -.2L2.1 1.15M-.2 .75L1.15 2.1", stroke: "#7c1414", "stroke-width": .07 }));
  const map = s("g", {}, back, rg, pieces, dg, things, moving);
  svg.replaceChildren(s("defs", {}, hatch), map);
  plan = { map, rooms, doors, pieces, things, moving, drones, sweeps: new Map(), lodgers: [] };
  const xs = [...ship.rooms, ...ship.doors.map((d) => ({ x: d.x, y: d.y, w: 2, h: 2 }))], home = ship.rooms[0];
  plan.box = [Math.min(...xs.map((o) => o.x)), Math.min(...xs.map((o) => o.y), home.y - 3.2), Math.max(...xs.map((o) => o.x + o.w), home.x + 16.6), Math.max(...xs.map((o) => o.y + o.h), home.y + 8.2)];
  seenRev = -1;
}
const unit = () => (NARROW.matches ? Math.min(window.innerWidth, 700) / 520 : Math.min(window.innerWidth / 1600, (window.innerHeight - 45) / 900));
const cam = { x: 0, y: 0, k: 20 };
function fit(whole = false) {
  if (!plan) return;
  const { width: W, height: H } = $("view").getBoundingClientRect(), u = unit(), [x1, y1, x2, y2] = plan.box;
  if (NARROW.matches) { G.follow = !whole; cam.k = whole ? Math.min((W - 12) / (x2 - x1), (H - 80) / (y2 - y1)) : Math.max(15.5, 21.5 * u); cam.x = (x1 + x2) / 2; cam.y = (y1 + y2) / 2 - 15 / cam.k; if (!whole) follow(1); }
  else { G.follow = false; const w = 1022 * u, top = 14 * u, tall = H - 40 * u; cam.k = Math.min(21.5 * u, w / (x2 - x1), tall / (y2 - y1)); cam.x = (x1 + x2) / 2 + (W / 2 - 26 * u - w / 2) / cam.k; cam.y = (y1 + y2) / 2 + (H / 2 - top - tall / 2) / cam.k; }
  place();
}
function follow(part) { const d = M.drones[M.active - 1]; cam.x += (d.x - cam.x) * part; cam.y += (d.y - cam.y) * part; }
function place() { const { width: W, height: H } = $("view").getBoundingClientRect(); plan.map.setAttribute("transform", `translate(${W / 2} ${H / 2}) scale(${cam.k}) translate(${-cam.x} ${-cam.y})`); }
function zoom(by, px, py) {
  const { width: W, height: H } = $("view").getBoundingClientRect(), k = Math.min(60, Math.max(6, cam.k * by)), dx = (px ?? W / 2) - W / 2, dy = (py ?? H / 2) - H / 2;
  cam.x += dx / cam.k - dx / k; cam.y += dy / cam.k - dy / k; cam.k = k; place();
}
const sign = (kind, x, y, size) => s("path", { class: "sign", d: SIGHT.ICONS[kind], stroke: SIGHT.COLORS[kind], transform: `translate(${x} ${y}) scale(${size})` });

/* everything that changes only when something happens */
function paint() {
  if (!M || !plan) return;
  const eye = G.eye; $("wreck").setAttribute("data-eye", eye ? "yes" : "no"); $("plan").toggleAttribute("hidden", eye); $("eye").hidden = !eye;
  if (seenRev === M.rev) return; seenRev = M.rev;
  const { ship } = M, active = M.drones[M.active - 1];
  for (const r of ship.rooms) {
    const g = plan.rooms.get(r.id), seen = M.seen.has(r.id), lit = M.lit(r.id);
    g.setAttribute("class", `room${lit ? " lit" : ""}${seen ? "" : " new"}${M.air.has(r.id) ? " air" : ""}`);
    g.setAttribute("aria-label", `${r.id}${r.home ? ", our ship" : ""}, ${seen ? "" : "not seen, "}${M.air.has(r.id) ? "open to space, " : ""}${lit ? "power" : "no power"}. Send ${active.name}`);
  }
  for (const d of ship.doors) {
    const seen = [d.a, d.b].some((id) => id && M.seen.has(id));
    plan.doors.get(d.id).setAttribute("class", `door${d.open ? " open" : ""}${d.air ? " lock" : M.powered(d) ? " on" : ""}${seen ? "" : " new"}${d.strain >= 25 ? " weak" : ""}`);
    plan.doors.get(d.id).setAttribute("aria-label", `${d.id}, ${d.air ? "airlock" : "door"}, ${d.open ? "open" : "closed"}${M.powered(d) ? "" : ", no power"}`);
  }
  plan.pieces.replaceChildren(); plan.things.replaceChildren();
  for (const r of ship.rooms) if (M.seen.has(r.id)) {
    for (const f of SIGHT.furniture(ship, r)) { const x = f.x - f.w / 2, y = f.y - f.h / 2; plan.pieces.append(s("path", { class: "piece", d: `M${x} ${y}h${f.w}v${f.h}h${-f.w}ZM${x + .2} ${y + .2}h${f.w - .4}v${f.h - .4}h${.4 - f.w}Z` })); }
    if (r.socket) plan.things.append(sign("socket", r.socket.x, r.socket.y, 1.15));
    for (const i of r.items) plan.things.append(sign(i.kind, i.x, i.y, .95));
  }
  for (const id of M.flags) { const r = M.get(id); plan.things.append(sign("flag", r.x + r.w - .9, r.y + .9, 1.1)); }
  if (M.lure) plan.things.append(sign("lure", M.lure.x, M.lure.y, 1.3));
  M.drones.forEach((d, i) => plan.drones[i].setAttribute("class", `plan-drone${d.n === M.active ? " active" : ""}${d.dead !== null ? " dead" : ""}`));
  /* rooms that a drone can hear */
  for (const g of plan.sweeps.values()) g.remove(); plan.sweeps.clear();
  const moves = [];
  for (const d of M.drones) if (d.listen) for (const [id, m] of d.listen) if (!plan.sweeps.has(id)) { const g = s("g", { class: `sweep${m ? " moves" : ""}` }, s("line"), s("line")); plan.sweeps.set(id, g); plan.moving.append(g); if (m) moves.push(id); }
  $("alarm").hidden = !moves.length; setText($("alarm"), `Movement: ${moves.join(" ")}`);
  paintCards(); paintHint(); paintMeter();
}
function cardsOnce() {
  $("cards").replaceChildren(...[1, 2, 3, 4].map((n) => h("article", { class: "card" },
    h("button", { type: "button", class: "who", on: { click: () => press(String(n)) } }, h("span", { class: "no", text: two(n), "aria-hidden": "true" }), h("span", { class: "name" }), h("span", { class: "hp" })),
    ...[0, 1, 2].map((i) => h("button", { type: "button", class: "up", on: { click: () => { const up = M.drones[n - 1].slots[i]; if (typing()) add(up.id); else submit(`${up.id} ${n}`); } } }, h("span", { text: `${i + 1}.`, "aria-hidden": "true" }), h("span"))))));
}
function paintCards() {
  M.drones.forEach((d, k) => {
    const c = $("cards").children[k], [who, ...ups] = c.children, dead = d.dead !== null;
    c.setAttribute("class", `card${d.n === M.active ? " active" : ""}${dead ? " dead" : d.hp < d.max * .5 ? " hurt" : ""}`);
    who.setAttribute("aria-pressed", String(d.n === M.active)); setText(who.children[1], d.name); setText(who.children[2], `${d.hp}/${d.max}`);
    ups.forEach((b, i) => {
      const up = d.slots[i], u = up && UPGRADES[up.id], works = up && WRECK.ORDERS[up.id];
      b.disabled = !works || dead; setText(b.children[1], !up ? "---" : u.uses ? `${u.name} (${up.left}/${u.uses})` : u.name);
      const on = up && ((up.id === "generator" && d.plug !== null) || (up.id === "motion" && d.listen));
      b.setAttribute("class", `up${on ? " on" : up && u.uses ? (up.left === 0 ? " out" : up.left < u.uses / 3 ? " worn" : "") : ""}`);
    });
  });
}
function paintHint() { const [text, line] = M.hint(); $("hint").replaceChildren(document.createTextNode(text + " "), h("b", { text: line })); }
function paintMeter() {
  const c = M.carried(), row = (name, v, ok) => h("div", { class: ok ? "ok" : "" }, h("dt", { text: name }), h("dd", { text: v }));
  $("meter").replaceChildren(row("Fuel, with the drones:", `${c.fuel} of ${M.ship.need}`, c.fuel >= M.ship.need), row("Scrap, cells:", `${c.scrap}, ${c.cell}`), row("On this wreck:", WRECK.clock(M.t)));
  G.sec = Math.floor(M.t);
  const cell = (t) => h("span", { text: t });
  $("hold").replaceChildren(h("h2", { text: "Aboard Grapnel" }), h("div", {}, cell("1."), cell(`fuel ${G.fuel}`), cell("2."), cell(`scrap ${G.scrap}`)));
}
/* what moves all the time */
let lastEye = 0;
function motion(now) {
  const still = REDUCED.matches, u = unit();
  $("console").classList.toggle("shaken", SIGHT.trouble(M).hit < 2.4);
  if (Math.floor(M.t) !== G.sec) { paintHint(); setText($("meter").children[2].children[1], WRECK.clock(M.t)); G.sec = Math.floor(M.t); }
  if (G.eye) {
    if (now - lastEye < 32) return; lastEye = now;
    const c = $("eye"), box = $("view").getBoundingClientRect(), scale = Math.min(window.devicePixelRatio || 1, 1.5), W = Math.round(box.width * scale), H = Math.round(box.height * scale);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    G.k = NARROW.matches ? 78 : 132 * u; SIGHT.draw(c.getContext("2d"), W, H, M, u * scale, G.k * scale, still); return;
  }
  M.drones.forEach((d, i) => { const g = plan.drones[i], a = d.dir * 180 / Math.PI; g.setAttribute("transform", `translate(${d.x} ${d.y})`); g.children[1].setAttribute("transform", `rotate(${a})`); g.children[2].setAttribute("transform", `rotate(${a})`); });
  for (const [id, g] of plan.sweeps) { const r = M.get(id), [x, y] = SIGHT.sweep(M.t, r, still), [a, b] = g.children; for (const [l, x1, y1, x2, y2] of [[a, x, r.y, x, r.y + r.h], [b, r.x, y, r.x + r.w, y]]) { l.setAttribute("x1", x1); l.setAttribute("y1", y1); l.setAttribute("x2", x2); l.setAttribute("y2", y2); } }
  /* it is drawn only where a drone is with it */
  const near = M.lodgers.filter((l) => M.alive().some((d) => d.room === l.room));
  while (plan.lodgers.length < near.length) { const g = sign("lodger", 0, 0, 1); plan.lodgers.push(g); plan.moving.append(g); }
  plan.lodgers.forEach((g, i) => { const l = near[i]; g.toggleAttribute("hidden", !l); g.setAttribute("transform", l ? `translate(${l.x} ${l.y}) rotate(${still ? 0 : Math.floor(M.t * 7) * 47}) scale(1.5)` : "scale(0)"); });
  if (G.follow && NARROW.matches) { follow(still ? 1 : .12); place(); }
}

/* the pointer on the plan and on the floor */
const fingers = new Map();
function hands() {
  const svg = $("plan"), at = (e) => { const b = $("view").getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  svg.addEventListener("pointerdown", (e) => { fingers.set(e.pointerId, at(e)); G.dragged = false; G.start = at(e); });
  svg.addEventListener("pointermove", (e) => {
    const old = fingers.get(e.pointerId); if (!old) return; const p = at(e);
    if (fingers.size === 2) { const other = [...fingers].find(([id]) => id !== e.pointerId)[1], gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); zoom(gap(p, other) / Math.max(20, gap(old, other)), other[0], other[1]); G.dragged = true; G.follow = false; fingers.set(e.pointerId, p); return; }
    if (!G.dragged && Math.hypot(p[0] - G.start[0], p[1] - G.start[1]) < 7) return;
    if (!G.dragged) { G.dragged = true; svg.setPointerCapture?.(e.pointerId); }
    G.follow = false; cam.x -= (p[0] - old[0]) / cam.k; cam.y -= (p[1] - old[1]) / cam.k; fingers.set(e.pointerId, p); place();
  });
  for (const type of ["pointerup", "pointercancel"]) window.addEventListener(type, (e) => { fingers.delete(e.pointerId); setTimeout(() => { G.dragged = false; }, 0); });
  svg.addEventListener("wheel", (e) => { e.preventDefault(); G.follow = false; zoom(Math.exp(-e.deltaY / 500), ...at(e)); }, { passive: false });
  $("eye").addEventListener("click", (e) => {
    if (!M) return; const [px, py] = at(e), { width, height } = $("view").getBoundingClientRect(), me = M.drones[M.active - 1], x = me.x + (px - width / 2) / G.k, y = me.y + (py - height / 2) / G.k;
    const near = [M.get(me.room), ...M.doorsOf(me.room).filter((d) => d.open && d.b).map((d) => M.get(M.beyond(d, me.room)))];
    const d = near.flatMap((r) => M.doorsOf(r.id)).find((q) => Math.abs(x - q.x - 1) < 1 && Math.abs(y - q.y - 1) < 1);
    if (d) { press(d.id); return; }
    const other = M.drones.find((q) => q !== me && Math.hypot(q.x - x, q.y - y) < .6); if (other) { press(String(other.n)); return; }
    if (M.get(me.room).items.some((i) => Math.hypot(i.x - x, i.y - y) < .5) && me.slots.some((q) => q?.id === "gather")) { submit(`gather ${me.n}`); return; }
    M.walkTo(x, y); paint();
  });
}

/* ---------- S3: stars ---------- */
const at = (x, y, w, h_, el) => { el.classList.add("at"); for (const [k, v] of [["--x", x], ["--y", y], ["--w", w], ["--h", h_]]) el.style.setProperty(k, v); return el; };
const keyB = (label, press_, more) => button("key-b", label, press_, { "data-key": label, ...more });
const mini = (n, gone) => h("span", { class: `mini${gone ? " gone" : ""}`, text: two(n) });
/* rebuilt whole; the focus goes back to the same thing */
function rebuild(id, kids) { const old = document.activeElement, key = old && $(id).contains(old) ? old.getAttribute("data-key") : null; $(id).replaceChildren(h("div", { class: "sheet" }, ...kids)); if (key) find($(id), key)?.focus({ preventScroll: true }); }
function find(el, key) { if (el.getAttribute?.("data-key") === key) return el; for (const k of el.children || []) { const hit = find(k, key); if (hit) return hit; } return null; }
const YARD = 5;
function galaxy() { const roll = WRECK.dice(31); return ["Low Water", "Candle Row", "Far Allotment", "Saint Elm", "Ninepenny", "The yard"].map((name, i) => ({ name, i, letter: "ACHNRY"[i], x: 240 + i * 118 + roll() * 60, y: 640 - i * 78 + (roll() - .5) * 150, price: i === YARD ? 4 : 1 })); }
function drawStars() {
  const { tab } = G, [VW, VH] = NARROW.matches ? [560, 560] : [1315, 809], P = (o) => ({ x: o.x * VW / 1315, y: o.y * VH / 809 }), stars = galaxy(), w = G.sky.wrecks[G.sel], star = stars[G.star], busy = !!M;
  const chart = s("svg", { id: "chart", viewBox: `0 0 ${VW} ${VH}`, preserveAspectRatio: "none", role: "group", "aria-label": ["", "Universe", "Galaxy", "System"][tab] });
  const spot = (o, key, label, chosen, press_, ...kids) => { const g = s("g", { role: "button", tabindex: "0", "data-key": key, "aria-label": label, "aria-pressed": String(chosen), transform: `translate(${P(o).x} ${P(o).y})`, on: { click: press_, keydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation?.(); press_(); } } } }, s("circle", { r: 34, fill: "transparent" }), ...kids, s("circle", { class: "halo", r: 32, fill: "none" })); chart.append(g); };
  const text = (x, y, t, fill, size = 17, anchor = "middle") => { const e = s("text", { x, y, fill, "font-size": size, "text-anchor": anchor, class: size < 17 && fill === "#8a9498" ? "name" : undefined }); e.textContent = t; return e; };
  const cross = (o) => chart.append(s("path", { d: `M0 ${P(o).y}H${VW}M${P(o).x} 0V${VH}`, stroke: "#a8b0b0", "stroke-width": 1, opacity: .7 }));
  const corners = s("path", { d: "M-43 -12V-43H-12M12 -43H43V-12M43 12V43H12M-12 43H-43V12", stroke: "#fff", "stroke-width": 4, fill: "none" });
  const arrow = (x, y) => s("path", { d: "M-26 8L16 -20L4 2L10 24Z", fill: "#2890d8", stroke: "#90d8ff", "stroke-width": 1, transform: `translate(${x} ${y})` });
  let info = [], act;
  if (tab === 3) {
    const o = here(); cross(w); chart.append(text(VW / 2, 22, G.sky.name, "#8a9498", 15));
    for (const q of G.sky.wrecks) if (q !== w) chart.append(s("path", { d: `M${P(w).x} ${P(w).y}L${P(q).x} ${P(q).y}`, stroke: "#287888", "stroke-width": 1.2, "stroke-dasharray": "7 6" }));
    if (w !== o) chart.append(s("path", { d: `M${P(o).x} ${P(o).y}L${P(w).x} ${P(w).y}`, stroke: "#fff", "stroke-width": 3.4, "stroke-dasharray": "15 13" }));
    G.sky.wrecks.forEach((q, i) => {
      const color = q.done ? "#58686c" : q.level >= 4 ? "#ff5828" : "#f8f060", price = q === o ? 0 : cost(q);
      spot(q, q.letter, `${q.letter}: ${q.name}, ${q.done ? "empty" : `${price} fuel`}`, q === w, () => { G.sel = i; drawStars(); },
        s("path", { d: "M-16 -16H16V16H-16Z", stroke: color, "stroke-width": 2, fill: "none" }), s("path", { d: "M-9 10L-2 -6L10 -10L6 2L-9 10ZM-2 -6L6 2", fill: q.done ? "none" : color, stroke: color, "stroke-width": 1.4 }), text(-26, 32, `[${q.letter}]`, color, 16), q !== o && !q.done && text(30, 32, String(price), "#48c8e0", 17), q === w && corners);
    });
    chart.append(arrow(P(o).x - 24, P(o).y - 10));
    info = [["Kind", w.kind], ["Rooms", w.rooms], ["Age", w.age], ["Alive in there", w.alive], ["Fuel to go", w === o ? "we are here" : cost(w)], ["Visited", w.done ? "yes, empty" : "no"]];
    act = busy ? ["The drones are out", null] : w === o ? ["[T] Get ready", w.done ? null : travel] : [cost(w) > G.fuel && w === nearest() ? "[T] Drift there" : "[T] Travel", canGo(w) ? travel : null];
  } else if (tab === 2) {
    cross(star); chart.append(text(VW / 2, 22, "The Long Field", "#8a9498", 15), s("ellipse", { cx: P(stars[G.sky.n % 5]).x, cy: P(stars[G.sky.n % 5]).y, rx: 172 * VW / 1315, ry: 172 * VH / 809, fill: "none", stroke: "#1f6a6a", "stroke-width": 1.4 }));
    for (const q of stars) { const mine = q.i === G.sky.n % 5, color = mine ? "#f8f060" : q.i === YARD ? "#30f050" : "#ff80a8"; spot(q, q.letter, `${q.letter}: ${q.name}${mine ? ", we are here" : `, ${q.price} cells`}`, q === star, () => { G.star = q.i; drawStars(); }, s("path", { d: "M0 -11L2.4 -2.4L11 0L2.4 2.4L0 11L-2.4 2.4L-11 0L-2.4 -2.4Z", fill: color }), text(-24, 14, `[${q.letter}]`, color, 16), !mine && text(20, 16, String(q.price), "#fff", 17), q === star && corners); }
    const mine = star.i === G.sky.n % 5;
    info = [["Name", star.name], ["Cells to go", mine ? "we are here" : star.price], ["Cells on board", G.cells], ["Goal", star.i === YARD ? "home" : "wrecks"]];
    act = busy ? ["The drones are out", null] : ["[J] Jump", !mine && G.cells >= star.price ? jump : null];
  } else {
    cross({ x: 420, y: 470 }); chart.append(text(P({ x: 420, y: 0 }).x, P({ x: 0, y: 580 }).y, "THE LONG FIELD", "#d8e8ec", 16), text(VW / 2, 22, "Everything else", "#8a9498", 15));
    for (const [x, y, n] of [[760, 220, "HAYSTACK"], [980, 560, "THE THIMBLE"], [200, 190, "OLD ROPE"]]) chart.append(text(P({ x, y }).x, P({ x, y: y + 86 }).y, n, "#48808c", 14));
    info = [["Name", "The Long Field"], ["The others", "too far for a tender"], ["The yard", "in this one"]]; act = ["Nowhere to go", null];
  }
  const canvas = h("canvas", { id: "sky", "aria-hidden": "true" });
  const count = (sign_, name, v) => h("div", { class: "count pane" }, s("svg", { viewBox: "-.6 -.6 1.2 1.2", width: 18, height: 18, "aria-hidden": "true", fill: "none", stroke: "currentColor", "stroke-width": .11 }, s("path", { d: SIGHT.ICONS[sign_] })), h("span", { text: name }), h("span", { text: v }));
  rebuild("stars", [
    at(6, 5, 775, 73, h("div", { class: "pane deco" })), at(781, 5, 813, 73, h("div", { class: "pane deco" })), at(12, 60, 140, 14, h("div", { class: "dim deco", style: "text-align:center;white-space:nowrap", text: G.sky.name })),
    at(40, 10, 83, 46, s("svg", { viewBox: "-20 -11 40 22", class: "deco", "aria-hidden": "true" }, s("path", { d: "M-8 0H8M0 -9V9M-4 -4L4 4M-4 4L4 -4", stroke: "#cde", "stroke-width": 1 }))), at(200, 14, 505, 18, h("div", { class: "dim deco", style: "text-align:center", text: "Set view" })), at(200, 22, 505, 14, s("svg", { viewBox: "0 0 505 14", class: "deco", "aria-hidden": "true" }, s("path", { d: "M1 12V1H198M307 1H504V12", fill: "none", stroke: "#386078", "stroke-width": 2 }))),
    ...["Universe", "Galaxy", "System"].map((n, i) => at(160 + 196 * i, 37, 191, 30, keyB(`[${i + 1}] ${n}`, () => { G.tab = i + 1; drawStars(); }, { class: `key-b${tab === i + 1 ? " on" : ""}`, "aria-pressed": String(tab === i + 1) }))),
    at(793, 21, 241, 41, keyB("[D]rones", () => show("crew"))), at(1037, 21, 240, 41, keyB(`[L]og (${G.log.length})`, openLog)), at(1282, 21, 300, 41, keyB("[B]ack to the wreck", () => show("wreck"), { disabled: !busy })),
    at(8, 86, 1316, 809, h("div", { class: "pane map" }, canvas, chart)),
    at(1330, 86, 263, 211, h("div", { class: "pane deco" })), at(1343, 96, 240, 40, h("div", { class: "deco" }, h("div", { class: "dim", text: "Our ship:" }), h("div", { text: "Grapnel", style: "font-size:calc(15*var(--u))" }))),
    at(1370, 146, 80, 60, s("svg", { viewBox: "0 0 80 60", class: "deco", "aria-hidden": "true" }, s("path", { d: "M6 8L66 30L6 52L18 30Z", fill: "#30b0d8", stroke: "#a0e8ff" }))),
    ...G.crew.map((d, i) => { const m = mini(d.n, d.hp <= 0); m.classList.add("deco"); return at(1352 + 56 * i, 230, 48, 30, m); }),
    at(1330, 302, 263, 466, h("div", { class: "pane info" }, h("div", { class: "title", text: tab === 3 ? w.name : tab === 2 ? star.name : "The Long Field", style: "margin:calc(88*var(--u)) 0 calc(16*var(--u))" }), h("dl", { style: "padding:0 calc(10*var(--u))" }, ...info.flatMap(([a, b]) => [h("dt", { text: a }), h("dd", { text: String(b) })])))),
    at(1424, 312, 78, 74, s("svg", { viewBox: "-46 -46 92 92", class: "deco", "aria-hidden": "true" }, s("path", { d: "M-42 -14V-42H-14M14 -42H42V-14M42 14V42H14M-14 42H-42V14", stroke: "#e0e4e4", "stroke-width": 5, fill: "none" }), s("path", { d: tab === 3 ? "M-22 -22H22V22H-22ZM-13 14L-3 -8L14 -14L8 3Z" : "M0 -30V30M-30 0H30M-12 -12L12 12M-12 12L12 -12", stroke: tab === 3 && w.done ? "#58686c" : "#f0e840", "stroke-width": 2.6, fill: "none" }))),
    at(1436, 768, 52, 40, s("svg", { viewBox: "0 0 52 40", class: "deco", "aria-hidden": "true" }, s("path", { d: "M26 0V18M1 18H51L26 39Z", fill: "none", stroke: "#e0f4f8", "stroke-width": 1.8 }))),
    at(1331, 808, 262, 41, keyB(act[0], act[1] || (() => {}), { disabled: !act[1], "data-key": "act" })),
    at(759, 860, 167, 35, count("scrap", "Scrap:", G.scrap)), at(926, 860, 231, 35, count("fuel", "Fuel:", G.fuel)), at(1157, 860, 166, 35, count("cell", "Cells:", G.cells)),
  ]);
  G.act = act[1]; paintSky(canvas, tab, stars);
}
function paintSky(canvas, tab, stars) {
  const W = canvas.width = 1315, H = canvas.height = 809, c = canvas.getContext("2d"), roll = WRECK.dice(tab === 3 ? 60 + G.sky.n : 17);
  c.fillStyle = tab === 3 ? "#010608" : "#000"; c.fillRect(0, 0, W, H);
  const dots = (n, f) => { for (; n > 0; n--) { const [x, y, size, color, a] = f(); c.globalAlpha = a; c.fillStyle = color; c.fillRect(x, y, size, size); } c.globalAlpha = 1; };
  if (tab === 3) { dots(900, () => [roll() * W, roll() * H, roll() < .96 ? 1.4 : 3, roll.pick(["#58b0c0", "#c8e8f0", "#2c6878"]), .2 + roll() * .7]); c.strokeStyle = "rgba(40,60,150,.22)"; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(roll() * W, 0); c.lineTo(roll() * W, H); c.stroke(); } return; }
  if (tab === 2) {
    const along = (t) => { const i = Math.min(stars.length - 2, Math.floor(t * (stars.length - 1))), k = t * (stars.length - 1) - i; return [stars[i].x + (stars[i + 1].x - stars[i].x) * k, stars[i].y + (stars[i + 1].y - stars[i].y) * k]; };
    dots(5200, () => { const [x, y] = along(roll()), a = roll() * 6.28, d = 210 * roll(); return [x + Math.cos(a) * d, y + Math.sin(a) * d, 1.3, roll.pick(["#2848c0", "#3888a0", "#a05030", "#6080a0"]), .95 * (1 - d / 230)]; });
    c.globalCompositeOperation = "lighter"; let clump;
    for (let i = 0; i < 300; i++) { if (i % 6 === 0) { const [x, y] = along(roll()); clump = [x + (roll() - .5) * 120, y + (roll() - .5) * 120]; } const [x, y] = clump, a = roll() * 6.28, d = 44 * roll(), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, r = 7 + roll() * 15, g = c.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, "rgba(208,0,150,.6)"); g.addColorStop(.55, "rgba(190,0,140,.36)"); g.addColorStop(1, "rgba(160,0,120,0)"); c.fillStyle = g; c.fillRect(px - r, py - r, 2 * r, 2 * r); }
    c.globalCompositeOperation = "source-over"; return;
  }
  for (const [x, y, R, turns, color] of [[420, 470, 88, 1.5, "#e030b0"], [760, 220, 60, 2, "#3888c0"], [980, 560, 52, 1, "#c08030"], [200, 190, 44, 1.6, "#5870d0"]]) dots(2400, () => { const t = roll(), arm = Math.floor(roll() * 3) * 2.094, a = arm + t * turns * 4 + (roll() - .5) * .6, d = t * R; return [x + Math.cos(a) * d, y + Math.sin(a) * d * .62, 1.6, roll() < .2 ? "#fff" : color, .9 - t * .6]; });
}
function travel() { const w = G.sky.wrecks[G.sel]; if (w !== here()) { G.fuel = Math.max(0, G.fuel - cost(w)); G.at = G.sel; } play("on"); show("crew"); }
function jump() {
  const star = galaxy()[G.star]; G.cells -= star.price; play("over");
  if (star.i === YARD) { page([{ t: "The yard. Lights, voices, somebody waving a lamp." }, { t: "" }, { t: `Wrecks emptied: ${G.log.length}` }, { t: `Scrap to sell: ${G.scrap}` }, { t: "" }, { t: "You are home. Petrel, Heron, Dunlin and Knot are switched off, one by one.", c: "cold" }], [["[Enter] Go out again", newGame]]); return; }
  G.sky = makeSky(star.i); G.at = 0; G.sel = 0; G.tab = 3; drawStars();
}
function openLog() { page([{ t: "What GRAPNEL remembers" }, { t: "" }, ...(G.log.length ? G.log.map((t) => ({ t: `   ${t}` })) : [{ t: "   No wreck yet.", c: "off" }]), { t: "" }, { t: "The yard is four cells away. Every wreck has one, somewhere deep.", c: "cold" }], [["[Enter] Close", () => show("stars")]]); hurry(); }

/* ---------- S4: the drones ---------- */
const locked = () => !!M && M.drones.some((d) => d.room !== "r1");
const upName = (up) => { const u = UPGRADES[up.id]; return u.uses ? `${u.name} (${up.left}/${u.uses})` : u.name; };
function swapWith(i) {
  if (locked()) { setText($("say"), "The drones are over there"); return; }
  const d = G.crew[G.pick.d], had = d.slots[G.pick.slot], take = G.stock[i] || null; if (!had && !take) return;
  d.slots[G.pick.slot] = take; if (take && had) G.stock[i] = had; else if (take) G.stock.splice(i, 1); else G.stock.push(had);
  play("door"); setText($("say"), `${d.name}, slot ${G.pick.slot + 1}: ${take ? upName(take) : "empty"}`); if (M) M.rev++; drawCrew();
}
function mend() { const d = G.crew[G.pick.d]; if (locked() || G.scrap < 1 || d.hp >= d.max) { play("no"); return; } G.scrap--; d.hp = Math.min(d.max, d.hp + 10); play("take"); setText($("say"), `${d.name}: ${d.hp} of ${d.max}`); if (M) M.rev++; drawCrew(); }
function goAboard() { if (M) { show("wreck"); return; } const w = here(); if (w.done) { show("stars"); return; } page([{ t: `${w.name}, ${w.kind.toLowerCase()}` }, { t: `Alive in there: ${w.alive}`, c: "warn" }]); dock(); }
function silhouette(w) {
  const ship = shipOf(w), rs = ship.rooms.filter((r) => !r.home), all = [...rs, ...ship.doors.filter((d) => d.b && !d.dock).map((d) => ({ x: d.x - .1, y: d.y - .1, w: 2.2, h: 2.2 }))], x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y)), W = Math.max(...rs.map((r) => r.x + r.w)) - x, H = Math.max(...rs.map((r) => r.y + r.h)) - y;
  return s("svg", { viewBox: `${-y - H - 1} ${x - 1} ${H + 2} ${W + 2}`, class: "deco", "aria-hidden": "true" }, s("g", { transform: "rotate(90)", fill: "#404244", stroke: "none" }, ...all.map((r) => s("rect", { x: r.x, y: r.y, width: r.w, height: r.h }))));
}
function drawCrew() {
  const { pick } = G, d = G.crew[pick.d], w = here(), shut = locked(), slot = d.slots[pick.slot];
  const body = (n, size) => s("svg", { viewBox: "-.85 -.85 1.7 1.7", "aria-hidden": "true", style: size || "" }, s("g", { transform: "rotate(-90)" }, s("path", { d: SIGHT.BODIES[n - 1] }), s("path", { d: SIGHT.NOSE, fill: "#a0a0a0" })), s("path", { d: "M.42 .17L.17 .42H-.17L-.42 .17V-.17L-.17 -.42H.17L.42 -.17Z" }));
  const tag = (cls, t) => h("div", { class: `tag ${cls}`, text: t }), box = (cls) => h("div", { class: `${cls} deco`, "aria-hidden": "true" });
  const foot = (t, f, hot) => (f ? button(`foot${hot ? " hot" : ""}`, t, f, { "data-key": t, disabled: false }) : h("span", { class: "foot deco", text: t }));
  const items = Array.from({ length: 24 }, (_, i) => { const up = G.stock[i], L = "abcdefghijklmnopqrstuvwx"[i]; return at(799 + 191 * Math.floor(i / 8), 452 + 37 * (i % 8), 175, 27, button("item mono", `${L}. ${up ? upName(up) : "------"}`, () => swapWith(i), { "data-key": "i" + L, disabled: !up || shut })); });
  rebuild("crew", [
    at(6, 16, 1588, 868, box("out")), at(20, 23, 600, 8, box("rules")), at(984, 23, 596, 8, box("rules")), at(634, 17, 338, 20, tag("", "Before boarding")),
    at(12, 60, 340, 64, s("svg", { viewBox: "0 0 340 64", class: "deco", "aria-hidden": "true", style: "stroke:#8c8c8c;stroke-width:2.4" }, s("path", { d: "M336 4H156V24M119 24H193L156 61Z" }))),
    at(12, 122, 298, 45, box("stripes grey")), ...G.crew.map((q, i) => { const m = mini(q.n, q.hp <= 0); m.classList.add("deco"); m.style.setProperty("background", "#000"); return at(31 + 71 * i, 128, 43, 32, m); }),
    at(17, 180, 286, 92, h("button", { type: "button", class: "navy-box big", "data-key": "go", style: "text-align:center;font-size:max(13px,calc(20*var(--u)))", on: { click: goAboard } }, document.createTextNode("Press ["), h("em", { text: "SPACE" }), document.createTextNode(M ? "] to go back" : w.done ? "] to leave" : "] to go aboard"))),
    at(70, 284, 180, 118, silhouette(w)),
    at(17, 413, 286, 160, h("div", { class: "navy-box mono big", style: "padding:calc(8*var(--u));color:#8c9094;line-height:1.1" }, ...[w.name, `Kind: ${w.kind}`, `Age: ${w.age}`, `Rooms: ${w.rooms}`, `Alive in there: ${w.alive}`].map((t) => h("div", { text: t })))),
    at(317, 73, 727, 325, box("stripes")), at(575, 45, 217, 22, tag("navy", "Drones")),
    ...G.crew.map((q, i) => at(332 + 178 * i, 91, 167, 291, h("button", { type: "button", class: `dcard${i === pick.d ? " on" : ""}`, "data-key": "d" + i, "aria-pressed": String(i === pick.d), on: { click: () => { pick.d = i; drawCrew(); } } }, h("span", { class: "n", text: two(q.n), "aria-hidden": "true" }), h("span", { class: "name", text: q.name }), h("span", { class: "hp", text: `${q.hp}/${q.max}` }), body(q.n), ...[0, 1, 2].map((k) => h("span", { class: "s", style: `top:calc(${165 + 31 * k}*var(--u))`, text: q.slots[k] ? upName(q.slots[k]) : "-------" }))))),
    at(1202, 45, 217, 22, h("div", { class: "tag deco", text: "In the hold" })), ...[["fuel", G.fuel], ["scrap", G.scrap], ["cell", G.cells]].map(([k, n], i) => at(1060 + 179 * i, 91, 167, 291, h("div", { class: "deco", style: "border:1px solid #666;display:grid;place-content:center;justify-items:center;gap:calc(14*var(--u))" }, s("svg", { viewBox: "-.6 -.6 1.2 1.2", width: 46, height: 46, style: `stroke:${SIGHT.COLORS[k]};stroke-width:.06`, "aria-hidden": "true" }, s("path", { d: SIGHT.ICONS[k] })), h("span", { text: `${n} ${k}` })))),
    at(317, 430, 1056, 357, box("blue-box")), at(355, 418, 317, 27, tag("blue", `Change ${d.name}`)),
    at(352, 483, 74, 64, h("div", { class: "deco" }, h("span", { class: "big-n", style: "width:100%;height:100%;font-size:calc(38*var(--u));color:#08f8f8", text: two(d.n) }))), at(451, 495, 200, 24, h("div", { class: "deco", style: "color:var(--green);font-size:calc(20*var(--u))", text: d.name })), at(451, 527, 200, 20, h("div", { class: "deco", style: "font-size:calc(18*var(--u))", text: `${d.hp}/${d.max}` })),
    at(334, 588, 156, 164, (() => { const g = body(d.n); g.classList.add("deco"); return g; })()), at(400, 586, 110, 114, s("svg", { viewBox: "0 0 110 114", class: "deco", "aria-hidden": "true", style: "stroke-width:1.6" }, s("path", { d: "M6 52A9 9 0 1 0 6.1 52M14 44L52 4H104M34 64H44V92H34ZM40 64V54H104M-20 66H-2V80H-20ZM-14 80L4 104H104" }))),
    ...[0, 1, 2].map((k) => at(522, 574 + 50 * k, 196, 30, button(`slotrow mono${k === pick.slot ? " on" : ""}`, `${k + 1}. ${d.slots[k] ? upName(d.slots[k]) : "------"}`, () => { pick.slot = k; drawCrew(); }, { "data-key": "s" + k, "aria-pressed": String(k === pick.slot) }))),
    at(753, 458, 4, 294, h("div", { class: "deco", style: "background:#1070d0" })), at(726, 584, 61, 48, h("div", { class: "deco", style: "background:#000;border:calc(2.5*var(--u)) solid #1088f0" }, s("svg", { viewBox: "0 0 61 48", style: "stroke:#1088f0;stroke-width:3", "aria-hidden": "true" }, s("path", { d: "M10 17H50L40 9M51 32H11L21 40" })))),
    at(934, 420, 256, 22, tag("blue", "On the shelf")), ...items,
    at(317, 792, 1056, 25, h("div", { class: "blue-box big", style: "color:#4060e0;padding-left:calc(9*var(--u));font-size:max(11px,calc(16*var(--u)))", role: "status", text: shut ? "The drones are over there: look, but do not touch" : slot ? UPGRADES[slot.id].tip : "An empty slot: choose something from the shelf" })),
    at(317, 822, 1056, 49, box("blue-box")),
    at(326, 826, 330, 20, foot("[Arrows] = select")), at(660, 826, 380, 20, foot("[Enter] = swap, or take out", () => swapWith(slot ? G.stock.length : 0))), at(1090, 826, 270, 20, foot("[A-X] = quick swap")),
    at(326, 848, 330, 20, foot(`[M]end: 1 scrap, 10 points`, mend)), at(660, 848, 380, 20, foot("[Space] = go aboard", goAboard, true)), at(1090, 848, 270, 20, foot("[Esc] = stars", () => show("stars"))),
  ]);
}

/* ---------- keys ---------- */
function onKey(e) {
  const { key } = e, on = document.activeElement, line = $("line"), inLine = on === line, isButton = on && on !== document.body && !inLine && on.id !== "log", take = () => e.preventDefault();
  if (e.altKey || e.metaKey) return;
  if (G.screen === "text") {
    const p = G.page; if (["Tab", "Shift", "Control"].includes(key) || G.dock > 0 || (isButton && (key === "Enter" || key === " "))) return;
    if (p.at <= p.lines.length) { take(); const answer = p.actions.find(([t]) => t[1].toLowerCase() === key.toLowerCase() && t[2] === "]"); hurry(); if (answer) answer[1](); return; }
    const hit = p.actions.find(([t]) => t.toLowerCase().startsWith(`[${key.toLowerCase()}]`)) || (key === "Enter" && p.actions[0]); if (hit) { take(); hit[1](); }
    return;
  }
  if (G.screen === "stars") {
    if (e.ctrlKey || (isButton && (key === "Enter" || key === " "))) return; const k = key.toLowerCase(), step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[key];
    if ("123".includes(k)) { G.tab = +k; drawStars(); } else if (k === "d") show("crew"); else if (k === "l") openLog(); else if ((k === "b" || k === "escape") && M) show("wreck");
    else if (k === (G.tab === 2 ? "j" : "t") || key === "Enter") G.act?.();
    else if (step) { take(); if (G.tab === 3) G.sel = (G.sel + step + G.sky.wrecks.length) % G.sky.wrecks.length; else G.star = (G.star + step + 6) % 6; drawStars(); }
    else { const i = (G.tab === 3 ? G.sky.wrecks : galaxy()).findIndex((q) => q.letter.toLowerCase() === k); if (i >= 0) { if (G.tab === 3) G.sel = i; else G.star = i; drawStars(); } }
    return;
  }
  if (G.screen === "crew") {
    if (e.ctrlKey || (isButton && (key === "Enter" || key === " "))) return; const { pick } = G, i = "abcdefghijklmnopqrstuvwx".indexOf(key);
    if (key === " ") { take(); goAboard(); } else if (key === "Escape") show("stars"); else if (key === "Enter") swapWith(G.crew[pick.d].slots[pick.slot] ? G.stock.length : 0);
    else if (key === "m") mend(); else if ("123".includes(key)) { pick.slot = key - 1; drawCrew(); } else if (key === "ArrowUp" || key === "ArrowDown") { take(); pick.slot = (pick.slot + (key === "ArrowUp" ? 2 : 1)) % 3; drawCrew(); }
    else if (key === "ArrowLeft" || key === "ArrowRight") { take(); pick.d = (pick.d + (key === "ArrowLeft" ? 3 : 1)) % 4; drawCrew(); } else if (i >= 0 && G.stock[i]) swapWith(i);
    return;
  }
  if (!M) return;
  const empty = line.value === "", arrow = { ArrowUp: "u", ArrowDown: "d", ArrowLeft: "l", ArrowRight: "r" }[key];
  if (key === "F8") { take(); toggleMax(); return; }
  if (key === "PageUp" || key === "PageDown") { take(); $("log").scrollTop += (key === "PageUp" ? -.8 : .8) * $("log").clientHeight; thumbs(); return; }
  if (key === "Tab") { if (inLine && G.ghost && !e.shiftKey) { take(); setLine(line.value + G.ghost + " "); } return; }
  if (arrow && G.eye && empty && !e.ctrlKey) { take(); G.held.add(arrow); return; }
  if (inLine) {
    if (key === "ArrowUp" || key === "ArrowDown") { take(); history(key === "ArrowUp" ? -1 : 1); return; }
    if (key === "ArrowRight" && G.ghost) { take(); setLine(line.value + G.ghost + " "); return; }
    if (key === "Escape") { if (G.max) toggleMax(); else if (!empty) setLine(""); else line.blur(); return; }
    if (e.ctrlKey) { const k = key.toLowerCase(), p = line.selectionStart ?? 0; if (k === "u") { take(); line.value = line.value.slice(p); line.setSelectionRange?.(0, 0); mirror(); } else if (k === "c" && line.selectionStart === line.selectionEnd) { take(); setLine(""); } else if (k === "a" || k === "e") { take(); const to = k === "a" ? 0 : line.value.length; line.setSelectionRange?.(to, to); mirror(); } return; }
  }
  if (e.ctrlKey) return;
  if (empty && !(isButton && (key === " " || key === "Enter"))) {
    if (key === " ") { take(); toggleEye(); return; }
    if (/^[1-4]$/.test(key)) { take(); select(+key); return; }
    if (key === "'") { take(); signs(); return; }
    if (key === "Home") { take(); fit(); return; }
  }
  if (!inLine && key.length === 1 && key !== " ") line.focus({ preventScroll: true });      // the letter lands in the console
}

/* ---------- time ---------- */
function step(dt) {
  if (G.screen === "text" && G.page) {
    if (G.dock > 0) { G.dock -= dt; if (G.dock <= 0) { G.dock = 0; boardNow(); } return; }
    if (G.page.at <= G.page.lines.length && (G.page.wait -= dt) <= 0) { G.page.wait = 1; nextLine(); }
    return;
  }
  if (G.screen !== "wreck" || !M) return;
  if (M.over) { G.leave -= dt; if (G.leave <= 0) finish(); return; }
  if (G.eye && G.held.size) M.drive((G.held.has("r") ? 1 : 0) - (G.held.has("l") ? 1 : 0), (G.held.has("d") ? 1 : 0) - (G.held.has("u") ? 1 : 0), dt);
  M.step(dt);
}
let last = 0;
function frame(now) {
  if (!hold) { step(Math.min(.1, (now - last) / 1000)); if (M && G.screen === "wreck") { paint(); motion(now); } }
  last = now; window.requestAnimationFrame(frame);
}

/* ---------- start ---------- */
for (const id of ["wreck", "stars", "crew"]) $("tab-" + id).addEventListener("click", () => {
  if (id !== "wreck") { if (G.dock > 0) return; show(id); } else if (M) show("wreck"); else if (G.screen !== "text") { if (here().done) show("stars"); else show("crew"); }
});
$("again").addEventListener("click", newGame);
$("sound").addEventListener("click", () => { sound.on = !sound.on; $("sound").setAttribute("aria-pressed", String(sound.on)); play("take"); });
$("entry").addEventListener("submit", (e) => { e.preventDefault(); submit($("line").value); });
for (const type of ["input", "keyup", "click", "focus", "blur"]) $("line").addEventListener(type, mirror);
$("line").addEventListener("input", () => play("key"));
$("log").addEventListener("scroll", thumbs);
$("log").addEventListener("click", () => { if (!String(window.getSelection?.() || "")) $("line").focus({ preventScroll: true }); });
$("max").addEventListener("click", toggleMax);
$("zoom-in").addEventListener("click", () => zoom(1.25)); $("zoom-out").addEventListener("click", () => zoom(.8)); $("zoom-fit").addEventListener("click", () => { G.whole = NARROW.matches && !G.whole; fit(G.whole); });
$("text").addEventListener("click", (e) => { if (G.dock <= 0 && e.target.tagName !== "BUTTON") hurry(); });
window.addEventListener("keydown", onKey);
window.addEventListener("keyup", (e) => G.held.delete({ ArrowUp: "u", ArrowDown: "d", ArrowLeft: "l", ArrowRight: "r" }[e.key]));
window.addEventListener("blur", () => G.held.clear());
window.addEventListener("resize", () => { if (G.screen === "wreck" && plan) fit(); thumbs(); });
for (const f of ["Mono", "Wide", "Block"]) document.fonts?.load(`20px "Grapnel ${f}"`);      // the drone's view is a canvas: it does not wait for them
hands(); buildKeys(); cardsOnce(); newGame();
window.requestAnimationFrame(frame);

window.GRAPNEL = { G, get M() { return M; }, step, show, submit, press, select, paint, hurry, dock, boardNow, toggleEye, toggleMax, fit, cam, place, drawStars, drawCrew, makeSky, setLine, page, draw: () => { paint(); lastEye = 0; motion(1e9); }, hold: (v) => { hold = v; }, load: (sky, at_) => { G.sky = sky; G.at = at_; }, wreck: () => { G.dock = 0; boardNow(); } };
