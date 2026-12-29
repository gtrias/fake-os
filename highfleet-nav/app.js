// DUNEGLASS: hands, eyes and clock. The rules are in search.js, the glass in chart.js, the panels in console.js.
"use strict";
(() => {
  const S = Search, C = Console, P = C.panels, $ = (id) => document.getElementById(id), stage = $("stage"), desk = $("console"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const ORDER = ["phone", "radio", "glass", "pouch", "thrust", "hatch", "foot", "intel", "tower", "cluster", "right", "tube", "base"], KM = [0, 60, 110];
  let W = S.start(0), G = W.G, frozen = false, frames = 0, queued = false, last = 0, narrow = false, scale = 1, step = "", sound = null, held = null;
  const ui = { blink: true, horn: false, page: -1, pages: null, colour: 0, number: 1, crew: -1, soup: true, old: true, fresh: false, supper: 57, deck: false, pull: 0, can: false, kmh: 0, speed: 0, frame: 0, lever: C.LEVER[0], s: { clear: 0, way: 0 }, step: "", tool: null, cursor: null, middle: 950, report: [], beat: 0, snow: .3 };
  const open = { radio: 0, deck: 0 };

  /* ---- the panels and their controls ---- */
  const parts = {}, controls = {};
  const button = (panel, id, box, label, act, o = {}) => ({ panel, id, box, label, act, ...o });
  const LIST = [
    button("phone", "phone", [345, 5, 170, 400], "Telephone: lift or put back", "lift"),
    ...[48, 113, 180].map((x, i) => button("radio", "band" + i, [x, 405, 62, 90], `Band ${["30 to 49", "50 to 79", "80 to 109"][i]} megahertz`, "band" + i)),
    button("radio", "tune", [246, 278, 130, 130], "Find voice: station knob", null, { slider: true, round: true }), button("radio", "keep", [520, 764, 70, 112], "Keep the words and the bearing", "keep"), button("radio", "rough", [521, 333, 80, 80], "Take half the words and a rough bearing", "rough", { round: true }),
    button("radio", "loop", [50, 767, 128, 128], "Which way: aerial wheel, degrees", null, { slider: true, round: true }), ...[0, 1, 2, 3].map((i) => button("radio", "kept" + i, [221 + i * 90, 572, 80, 130], `Kept bearing ${i + 1}: read the words again`, "kept" + i)),
    ...Object.entries(P.pouch.tools).map(([k, b]) => button("pouch", k, b, { ruler: "Ruler: draw a bearing", compass: "Compass: draw a circle", pencil: "Pencil: put an X", eraser: "Eraser: rub something out" }[k], k, { toggle: true })),
    button("thrust", "lever", [1503, 534, 92, 230], "Engine lever", null, { slider: true, tall: true }), button("hatch", "ladder", [1374, 786, 146, 190], "Ladder lever", "ladder"),
    button("foot", "deck", [1513, 983, 86, 86], "Glider deck", "deck", { round: true, toggle: true }), button("foot", "pip", [389, 1082, 95, 96], "Send the glider Pip to the last mark", "pip"), button("foot", "squeak", [389, 1181, 95, 96], "Send the glider Squeak to the last mark", "squeak"),
    button("intel", "hum", [712, 107, 62, 62], "Hum filter", "hum", { toggle: true }), button("intel", "horn", [717, 174, 54, 54], "Horn", "horn", { round: true }),
    button("tower", "lid", [32, 20, 314, 314], "Round cover: open the radar", "radar", { round: true }), button("tower", "land", [20, 342, 66, 82], "Radar: land echoes", "land", { toggle: true }), button("tower", "once", [109, 371, 56, 54], "Radar: one turn", "once"), button("tower", "ever", [109, 436, 56, 54], "Radar: turn on and on", "ever", { toggle: true }), button("tower", "sector", [190, 366, 70, 88], "Radar: one sector, further out", "sector", { toggle: true }), button("tower", "turn", [262, 356, 82, 82], "Radar: middle of the sector, degrees", null, { slider: true, round: true }), button("tower", "shut", [42, 37, 280, 280], "Radar: close it", "radar", { round: true }),
    ...["Log book", "Chart key", "Call the captain"].map((s, i) => button("cluster", "page" + i, [1133 + i * 63, 34, 54, 108], s, "page" + i)),
    button("right", "colour", [1572, 67, 76, 76], "Colour of the flare", "colour", { round: true }), ...[0, 1, 2, 3].map((i) => button("right", "number" + i, [1668 + i * 33, 78, 32, 60], `Flares at once: ${i + 1}`, "number" + i)), button("right", "fire", [1826, 66, 68, 68], "Fire a flare", "flare"),
    button("right", "main", [1635, 522, 54, 54], "Main tank", "main"), button("right", "spare", [1702, 522, 54, 54], "Spare tank", "spare"), ...C.CREW.map((n, i) => { const [x, y] = C.GRID(i); return button("right", "crew" + i, [x - 36, y - 26, 72, 52], `Talk to ${n}`, "crew" + i); }), ...["soup", "old", "fresh"].map((k, i) => button("right", k, [1634 + i * 49.5, 1008, 40, 56], { soup: "Soup", old: "Old bread", fresh: "New bread" }[k], k, { toggle: true })),
  ];
  function build() {
    for (const name of ORDER) {
      const el = document.createElement("section"); el.className = "panel"; el.id = "p-" + name;
      if (name === "glass") { const c = document.createElement("canvas"); c.id = "glass"; c.tabIndex = 0; c.setAttribute("role", "application"); c.setAttribute("aria-label", "Chart. Arrow keys move the cross, Enter sets a course or uses the tool, plus and minus change the size."); c.setAttribute("aria-describedby", "now"); el.append(c); const z = document.createElement("div"); z.id = "zoom"; for (const [s, a, l] of [["+", "in", "Closer"], ["−", "out", "Further"]]) { const b = document.createElement("button"); b.type = "button"; b.textContent = s; b.dataset.do = a; b.setAttribute("aria-label", l); z.append(b); } el.append(z); }
      else {
        el.setAttribute("aria-label", { phone: "Telephone", radio: "Listening post", pouch: "Drawing tools", thrust: "Engine", hatch: "Ladder", foot: "Counters and glider deck", intel: "Listening gear", tower: "Radar", cluster: "Books and clock", right: "Flares, crew, tanks", tube: "State of the ship", base: "Covers" }[name]);
        const a = document.createElement("canvas"), b = document.createElement("canvas"); el.append(a, b); parts[name] = { el, a, b, sig: "", painted: false }; const [x, y, w, h] = P[name].rect; el.style.setProperty("--w", w); el.style.setProperty("--h", h); el.style.zIndex = P[name].z;
        for (const k of LIST.filter((c) => c.panel === name)) {
          const e = document.createElement(k.slider ? "div" : "button"); e.id = k.id; if (!k.slider) { e.type = "button"; e.dataset.do = k.act; if (k.toggle) e.setAttribute("aria-pressed", "false"); } else { e.tabIndex = 0; e.setAttribute("role", "slider"); if (k.tall) e.setAttribute("aria-orientation", "vertical"); }
          e.setAttribute("aria-label", k.label); if (k.round) e.className = "round"; const b = k.box; Object.assign(e.style, { left: (b[0] - x) / w * 100 + "%", top: (b[1] - y) / h * 100 + "%", width: b[2] / w * 100 + "%", height: b[3] / h * 100 + "%" }); el.append(e); controls[k.id] = e;
        }
      }
      if (name === "tube") { const [x, y, w, h] = P.tube.rect, r = P.right.rect; el.className = "inner"; Object.assign(el.style, { left: (x - r[0]) / r[2] * 100 + "%", top: (y - r[1]) / r[3] * 100 + "%", width: w / r[2] * 100 + "%", height: h / r[3] * 100 + "%" }); parts.right.el.insertBefore(el, parts.right.b.nextSibling); } else desk.append(el);
    }
  }
  build();
  const glass = $("glass"), chart = Chart.create(glass), v = chart.v;

  /* ---- size ---- */
  function layout() {
    const room = innerHeight - stage.getBoundingClientRect().top - scrollY; narrow = innerWidth < 900; document.documentElement.classList.toggle("narrow", narrow); const dpr = Math.min(2, devicePixelRatio || 1);
    if (narrow) {
      const w = document.documentElement.clientWidth - 16, h = Math.round(Math.max(250, Math.min(430, room - 190))); Object.assign($("p-glass").style, { width: "", height: "", left: "", top: "" }); $("p-glass").style.setProperty("--w", w); $("p-glass").style.setProperty("--h", h); chart.resize({ x0: 0, y0: 0, w, h, ax: w / 2, ay: h / 2, z: w / 690, ui: Math.max(.62, Math.min(1, w / 640)), narrow: true, x: 0, y: 0 }, dpr); scale = w; desk.style.width = desk.style.height = "";
    } else {
      scale = Math.max(.42, Math.min(innerWidth / 1920, (room - 62) / 1080)); desk.style.width = Math.floor(1920 * scale) + "px"; desk.style.height = Math.floor(1080 * scale) + "px"; stage.style.setProperty("--half", 960 * scale + "px"); const px = (el, [x, y, w, h]) => Object.assign(el.style, { left: x * scale + "px", top: y * scale + "px", width: w * scale + "px", height: h * scale + "px" });
      px($("p-glass"), [180, 0, 1420, 1080]); for (const n in parts) if (n !== "tube") px(parts[n].el, P[n].rect); chart.resize({ x0: 180, y0: 0, w: 1420, h: 1080, ax: 935 + 170 * open.radio, ay: 513, z: narrow === v.narrow ? v.z : 1, ui: Math.max(1, .62 / scale), narrow: false }, Math.min(1.25, scale * dpr));
    }
    full = v.s; for (const n in parts) { const p = parts[n], [, , w, h] = P[n].rect, wide = narrow ? p.el.clientWidth || (innerWidth - 16) * { phone: 5 / 12, tower: 7 / 12, pouch: .5, thrust: .5 }[n] || innerWidth - 16 : w * scale; p.s = Math.min(1.25, wide / w * dpr); p.painted = false; p.sig = ""; for (const c of [p.a, p.b]) { c.width = Math.round(w * p.s); c.height = Math.round(h * p.s); } }
    place(); clearTimeout(layout.timer); paintNext();
  }
  const on = (c, n) => { const p = parts[n], [x, y] = P[n].rect; c.setTransform(p.s, 0, 0, p.s, -x * p.s, -y * p.s); return c; };
  function paint(n) { const p = parts[n], c = on(p.a.getContext("2d"), n), [x, y, w, h] = P[n].rect; c.clearRect(x, y, w, h); P[n].paint(c); Metal.light(c, x, y, w, h); p.painted = true; p.sig = ""; }
  // One panel at a time, so that a key gets its answer between two of them.
  function paintNext() { const n = ORDER.find((k) => parts[k] && !parts[k].painted && !(narrow && (k === "foot" || k === "base"))); if (!n) return; paint(n); wake(); layout.timer = setTimeout(paintNext, 0); }
  // A control that has just been put away gives the focus to its other half, or to the next action.
  const gone = (f) => f && f !== document.body && (f.closest(".away") || !f.checkVisibility());
  function place() {
    const f = document.activeElement, r = G.radio.open, k = narrow ? 0 : scale; parts.radio.el.style.transform = r ? "" : `translateX(${-712 * k}px)`; parts.phone.el.style.transform = r ? `translateX(${257 * k}px)` : ""; parts.foot.el.style.transform = ui.deck ? `translateY(${-256 * k}px)` : "";
    parts.radio.el.classList.toggle("away", !r); document.documentElement.classList.toggle("listening", r); document.documentElement.classList.toggle("scanning", G.radar.open); if (r && !parts.radio.painted) paint("radio"); const show = (id, yes) => { controls[id].hidden = !yes; };
    for (const id of ["pip", "squeak"]) show(id, ui.deck); for (const id of ["ruler", "compass", "pencil", "eraser", "ladder"]) show(id, narrow || !ui.deck && (id === "ladder" || !r)); const free = narrow || !r; for (const id of ["hum", "horn"]) show(id, free); show("lid", free && !G.radar.open); for (const id of ["land", "once", "ever", "sector", "turn", "shut"]) show(id, free && G.radar.open);
    if (gone(f)) { const twin = controls[{ lid: "shut", shut: "lid" }[f.id]]; (twin && !gone(twin) ? twin : $("do").querySelector("button") ?? stage).focus({ preventScroll: true }); }
  }

  /* ---- what a control does ---- */
  const keyboard = () => document.activeElement?.matches?.(":focus-visible");
  function take(kind) {
    if (G.aboard) return; if (G.radio.open) W.lift(); if (kind === G.tool) { G.tool = null; ui.tool = null; return; } G.tool = kind; ui.deck = false; ui.page = -1; G.slip = -1; ui.cursor = null; const k = G.kept.findLast((q, i) => !G.lines.some((l) => l.of === i)), from = k ?? G.ship;
    const to = kind === "ruler" ? S.ahead(from, k ? Math.round(k.brg / 45) * 45 : 90, 320) : kind === "compass" ? S.ahead(from, 90, 60) : kind === "pencil" ? W.cross() ?? { ...G.ship } : { ...(G.marks.at(-1) ?? (G.lines.length ? S.ahead(G.lines.at(-1), G.lines.at(-1).brg, 80) : G.ship)) };
    ui.tool = { kind, from: { x: from.x, y: from.y }, to };
  }
  function put() {
    const t = ui.tool; if (!t) return; if (t.kind === "ruler") W.draw(t.from, t.to); if (t.kind === "compass") { const r = S.dist(t.from, t.to); if (r > 3) { G.circles.push({ x: t.from.x, y: t.from.y, r }); G.news.push("pencil"); } } if (t.kind === "pencil") { const x = W.cross(); W.mark(x && S.dist(x, t.to) < 12 / v.z ? x : t.to); }
    if (t.kind === "eraser") { W.rub(t.to, 14 / v.z); return; } G.tool = ui.tool = null;
  }
  const turnRuler = (d) => { const t = ui.tool; if (t?.kind === "ruler" || t?.kind === "compass") t.to = S.ahead(t.from, Math.round(S.bearing(t.from, t.to)) + d, S.dist(t.from, t.to)); };
  const show = (i) => { G.slip = G.slip === i ? -1 : i; ui.page = -1; };
  const PAGES = [() => ["LOG BOOK OF THE SLOW MARGARET", ...(G.kept.length ? G.kept.slice(-4).map((k) => `${W.clock(k.t)}  ${S.three(k.brg)} DEGREES. ${k.text}`) : ["NOTHING HEARD YET."]), "PRESS LOG BOOK AGAIN TO CLOSE."],
    () => ["CHART KEY", "YELLOW RING: AS FAR AS NIM CAN SEE.", "BLUE RING: OUT, AND HOME AGAIN, WITH SOME OIL LEFT.", "SMALL LETTER: A CALL WAS HEARD FROM THERE. CLICK IT TO READ.", "DROP: WATER. BED: AN INN. HORN: A POST OFFICE. TOOL: A WORKSHOP. MAST: NOBODY, ONLY A MAST.", "ONE CLICK SETS A COURSE. DRAG MOVES THE CHART. THE WHEEL MAKES IT LARGER.", "PRESS CHART KEY AGAIN TO CLOSE."]];
  const later = (f, ms) => setTimeout(() => { f(); wake(); }, ms);
  const ACT = {
    lift: () => { ui.page = -1; ui.tool = null; W.lift(); }, keep: () => W.keep(), rough: () => W.rough(), in: () => zoom(1.35), out: () => zoom(1 / 1.35),
    ruler: () => take("ruler"), compass: () => take("compass"), pencil: () => take("pencil"), eraser: () => take("eraser"), put, left: () => nudge(-1), right: () => nudge(1),
    side: () => { const p = W.side(); if (p) W.sail(p); }, tomark: () => { const m = G.marks.at(-1); if (m) W.sail(m); }, toperson: () => W.sail(G.person), along: () => W.along(), hurry: () => { G.fast = !G.fast; }, stop: () => { G.course = null; W.lever(0); },
    ladder: () => { if (W.ladder()) { ui.deck = false; ui.page = -1; ui.report = W.report(); } ui.jerk = 1; }, again: () => begin(G.which + 1), deck: () => { ui.deck = !ui.deck; if (ui.deck) { G.tool = ui.tool = null; if (G.radio.open) W.lift(); } }, pip: () => W.send(0), squeak: () => W.send(1), hum: () => { G.filter = !G.filter; }, horn: () => { ui.horn = true; W.horn(); later(() => { ui.horn = false; }, 500); },
    radar: () => { if (G.radio.open) W.lift(); const r = G.radar; r.open = !r.open; if (r.open) { r.on = r.land = true; r.once = 0; } G.news.push("click"); }, land: () => { G.radar.land = !G.radar.land; }, once: () => { Object.assign(G.radar, { on: true, once: 360 }); }, ever: () => { const r = G.radar; r.on = r.once ? true : !r.on; r.once = 0; }, sector: () => { G.radar.sector = !G.radar.sector; G.radar.s = 0; },
    page0: () => { ui.page = ui.page === 0 ? -1 : 0; G.slip = -1; }, page1: () => { ui.page = ui.page === 1 ? -1 : 1; G.slip = -1; }, page2: () => W.ask("BAIRD"), colour: () => { ui.colour = (ui.colour + 1) % 3; }, flare: () => W.fire(ui.colour, ui.number), main: () => W.say("FITCH", `Main tank: ${Math.round(G.fuel)} of a hundred. I dip a spoon in it to check.`), spare: () => W.pour(),
    hold: () => { if (!G.aboard) G.held = !G.held; }, soup: () => supper("soup"), old: () => supper("old"), fresh: () => supper("fresh"),
  };
  [0, 1, 2].forEach((i) => { ACT["band" + i] = () => W.band(i); }); [0, 1, 2, 3].forEach((i) => { ACT["number" + i] = () => { ui.number = i + 1; }; ACT["kept" + i] = () => { const n = G.kept.length, k = Math.max(0, n - 4) + i; if (k < n) show(k); }; }); C.CREW.forEach((n, i) => { ACT["crew" + i] = () => { ui.crew = i; W.ask(n); later(() => { ui.crew = -1; }, 260); }; });
  function supper(k) { ui[k] = !ui[k]; ui.supper = 12 + (ui.soup ? 30 : 0) + (ui.old ? 15 : 0) + (ui.fresh ? 38 : 0); }
  function nudge(d) { const s = W.step(); if (s === "tune" || s === "loop" && document.activeElement === controls.tune) W.tune(d * .1); else if (s === "loop") W.loop(d); else if (ui.tool) turnRuler(d); }
  // In a narrow window the page goes to the panel that the action is about.
  const UP = new Set(["ruler", "compass", "pencil", "eraser", "side", "tomark", "along", "toperson", "ladder", "again", "lift"]);
  function act(name) { if (!ACT[name]) return; ACT[name](); after(); if (!narrow) return; if (name === "radar" && G.radar.open) parts.tower.el.scrollIntoView({ block: "start" }); else if (UP.has(name)) scrollTo({ top: 0 }); }
  function begin(which) { W = S.start(which); G = W.G; Object.assign(ui, { tool: null, cursor: null, page: -1, deck: false, pull: 0, report: [], kmh: 0 }); Object.assign(v, { x: 0, y: 0, z: narrow ? v.w / 690 : 1 }); step = ""; }
  function after() { place(); words(); wake(); }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (b && !(held && held.done)) act(b.dataset.do); held = null; });

  /* Buttons that are held down go on. */
  document.addEventListener("pointerdown", (e) => { const b = e.target.closest("[data-hold]"); if (!b || e.button) return; const h = held = { n: 0, done: false }; h.timer = setTimeout(function go() { h.done = true; h.n++; const k = b.dataset.do; for (let i = 0; i < (h.n > 14 ? 3 : 1); i++) ACT[k](); after(); if (b.isConnected) h.timer = setTimeout(go, 55); }, 340); });
  for (const t of ["pointerup", "pointercancel", "blur"]) addEventListener(t, () => clearTimeout(held?.timer), true);

  /* ---- knobs: drag round, wheel, or arrow keys ---- */
  const KNOBS = { tune: { by: (d) => W.tune(d * .1), round: .045 }, loop: { by: (d) => W.loop(d), round: 1 }, turn: { by: (d) => { G.radar.brg = Math.round((G.radar.brg + d + 360) % 360); }, round: 1 }, lever: { by: (d) => W.lever(G.lever + Math.sign(d)) } };
  for (const [id, k] of Object.entries(KNOBS)) {
    const el = controls[id]; let from = 0, rest = 0, mid = [0, 0]; el.addEventListener("wheel", (e) => { e.preventDefault(); k.by((e.deltaY < 0 ? 1 : -1) * (id === "tune" ? 2 : 1)); after(); }, { passive: false });
    // The middle is taken once, at the press, where the panel comes to rest: a panel that still slides must not turn the knob.
    const middle = () => { const r = el.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(el.closest(".panel")).transform); return [r.x + r.width / 2 - m.e, r.y + r.height / 2 - m.f]; };
    const angle = (e) => Math.atan2(e.clientX - mid[0], mid[1] - e.clientY) * 57.2958, slide = (e) => { const r = el.getBoundingClientRect(), y = 534 + (e.clientY - r.y) / r.height * 230; W.lever(y > 693 ? 0 : y > 598 ? 1 : 2); after(); };
    el.addEventListener("pointerdown", (e) => { if (e.button) return; el.setPointerCapture(e.pointerId); el.focus({ preventScroll: true }); mid = middle(); from = angle(e); rest = 0; if (id === "lever") slide(e); });
    el.addEventListener("pointermove", (e) => { if (!el.hasPointerCapture(e.pointerId)) return; if (id === "lever") return slide(e); const a = angle(e), d = S.off(a, from); from = a; rest += d * (id === "tune" ? k.round * 10 : 1); const n = Math.trunc(rest); if (n) { rest -= n; k.by(n); after(); } });
    el.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); k.by(d * (e.shiftKey ? 10 : 1)); after(); } else if (e.key === "Enter" && (id === "tune" || id === "loop")) { e.stopPropagation(); if (W.step() === "loop" && id === "loop") act("keep"); else controls.loop.focus(); } });
  }

  /* ---- the chart under the hand ---- */
  const where = (e) => { const r = glass.getBoundingClientRect(); return [v.x0 + (e.clientX - r.x) / r.width * v.w, v.y0 + (e.clientY - r.y) / r.height * v.h]; };
  // The panels lie over the glass: a press on their metal is not a press on the chart.
  const covered = (x, y) => !narrow && Object.entries(parts).some(([n, p]) => { if (n === "radio" && !G.radio.open) return false; const [rx, ry, w, h] = P[n].rect, dx = n === "phone" && G.radio.open ? 257 : 0, dy = n === "foot" && ui.deck ? -256 : 0, px = x - rx - dx, py = y - ry - dy; return px > 0 && py > 0 && px < w && py < h && p.a.getContext("2d").getImageData(Math.floor(px * p.s), Math.floor(py * p.s), 1, 1).data[3] > 215; });
  let hand = null; const near = (p, q, px) => S.dist(p, q) * v.z < px;
  function zoom(k, x = chart.X(G.ship), y = chart.Y(G.ship)) { const p = chart.at(x, y), low = narrow ? .35 : .7; v.z = Math.min(7, Math.max(low, v.z * k)); v.x = p.x - (x - v.ax) / v.z; v.y = p.y - (y - v.ay) / v.z; keepNear(); wake(); }
  const keepNear = () => { v.x = Math.max(-560, Math.min(560, v.x)); v.y = Math.max(-480, Math.min(480, v.y)); };
  const snap = (p) => { const all = [...(G.seen ? [G.person] : []), ...G.marks, G.ship, ...S.PLACES]; return all.find((q) => near(p, q, 14)) ?? p; };
  glass.addEventListener("pointerdown", (e) => { const [x, y] = where(e); if (covered(x, y) || e.button === 1) return; const p = chart.at(x, y); if (e.button === 2) return; hand = { x, y, p, vx: v.x, vy: v.y, moved: false, id: e.pointerId }; ui.cursor = null; glass.setPointerCapture(e.pointerId); });
  glass.addEventListener("pointermove", (e) => {
    const [x, y] = where(e), p = chart.at(x, y), t = ui.tool; if (hand && Math.hypot(x - hand.x, y - hand.y) > 9) hand.moved = true; if (t && (hand || e.pointerType !== "touch")) { if (hand?.moved && (t.kind === "ruler" || t.kind === "compass")) { const a = [...G.kept, G.ship].find((q) => near(q, hand.p, 26)) ?? hand.p; t.from = { x: a.x, y: a.y }; } t.to = p; words(); wake(); }
    else if (hand?.moved) { v.x = hand.vx - (x - hand.x) / v.z; v.y = hand.vy - (y - hand.y) / v.z; keepNear(); wake(); }
  });
  glass.addEventListener("pointerup", (e) => { if (!hand) return; const h = hand; hand = null; const p = chart.at(...where(e)); if (ui.tool) { ui.tool.to = p; put(); return after(); } if (h.moved || G.aboard) return; const i = G.kept.findIndex((k) => Math.hypot(chart.X(k) - 27 * v.ui - h.x, chart.Y(k) - 13 * v.ui - h.y) < 15 * v.ui + 3); if (i >= 0) show(i); else if (G.slip >= 0 && h.y > v.floor - 200 && h.x < 1220 && !narrow) G.slip = -1; else W.sail(snap(p)); after(); });
  glass.addEventListener("pointercancel", () => { hand = null; });
  glass.addEventListener("contextmenu", (e) => { e.preventDefault(); const [x, y] = where(e); if (covered(x, y)) return; if (ui.tool) G.tool = ui.tool = null; else W.sail(snap(chart.at(x, y))); after(); });
  glass.addEventListener("wheel", (e) => { if (narrow) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, ...where(e)); }, { passive: false });
  glass.addEventListener("blur", () => { ui.cursor = null; wake(); });
  function arrows(e) {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return false; const t = ui.tool, k = (e.shiftKey ? 25 : 6) / v.z;
    if (t?.kind === "ruler" || t?.kind === "compass") { if (d[0]) turnRuler(d[0] * (e.shiftKey ? 10 : 1)); else t.to = S.ahead(t.from, S.bearing(t.from, t.to), Math.max(10, S.dist(t.from, t.to) - d[1] * 10)); }
    else if (t) t.to = { x: t.to.x + d[0] * k, y: t.to.y + d[1] * k }; else { ui.cursor ??= { x: G.ship.x, y: G.ship.y }; ui.cursor = { x: ui.cursor.x + d[0] * k * 2, y: ui.cursor.y + d[1] * k * 2 }; const x = chart.X(ui.cursor), y = chart.Y(ui.cursor); if (x < v.x0 + 60 || x > v.x0 + v.w - 60 || y < v.y0 + 30 || y > v.y0 + v.h - 60) { v.x += d[0] * 40 / v.z; v.y += d[1] * 40 / v.z; keepNear(); } } return true;
  }

  const KEYS = { p: "lift", r: "ruler", c: "compass", x: "pencil", e: "eraser", k: "keep", f: "flare", l: "ladder", g: "deck", d: "radar", b: "page2", h: "horn", 1: "band0", 2: "band1", 3: "band2", "+": "in", "=": "in", "-": "out" };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const on = document.activeElement, pressed = on?.closest?.("button, a, [role=slider]"), low = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (e.key === " " && !pressed) { e.preventDefault(); return act("hold"); } if (e.key === "Escape" && (ui.tool || ui.page >= 0 || G.slip >= 0)) { G.tool = ui.tool = null; ui.page = G.slip = -1; return after(); }
    if (e.key === "Enter" && !pressed) { if (ui.tool) { e.preventDefault(); return act("put"); } if (ui.cursor) { W.sail(snap(ui.cursor)); return after(); } const first = $("do").querySelector("button"); if (on === stage || on === document.body) if (first) { e.preventDefault(); return act(first.dataset.do); } return; }
    if (on?.closest?.(".site-bar")) return;
    if (e.key.startsWith("Arrow")) { const s = W.step(); if (on === glass || ui.tool) { if (arrows(e)) e.preventDefault(); return after(); } if ((s === "tune" || s === "loop") && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); const d = e.key === "ArrowLeft" ? -1 : 1; for (let i = 0; i < (e.shiftKey ? 10 : 1); i++) nudge(d); return after(); } return; }
    if (KEYS[low]) { if (e.repeat && !"+-=".includes(low)) return; act(KEYS[low]); }
  });
  $("hold").addEventListener("click", () => act("hold")); $("sound").addEventListener("click", () => { sound ? sound.stop() : sound = noise(); if (sound?.off) sound = null; $("sound").setAttribute("aria-pressed", String(!!sound)); wake(); });

  /* ---- the sentence below, and its buttons ---- */
  const b = (act, text, key, o = {}) => ({ act, text, key, ...o });
  const DO = {
    phone: () => [b("lift", "Lift the telephone", "P")], band: () => [b("band0", "30–49", "1"), b("band1", "50–79", "2"), b("band2", "80–109", "3")], tune: () => [b("left", "◀ Lower", "←", { hold: 1 }), b("right", "Higher ▶", "→", { hold: 1 })], loop: () => [b("left", "◀ Left", "←", { hold: 1 }), b("right", "Right ▶", "→", { hold: 1 }), b("keep", "Keep", "K")], hang: () => [b("lift", "Put the telephone back", "P")],
    rule: () => [b("ruler", "Take the ruler", "R")], ruling: () => [b("put", "Put the line down", "Enter"), b("left", "◀ Turn", "←", { hold: 1 }), b("right", "Turn ▶", "→", { hold: 1 })], side: () => { const p = W.side(); return p ? [b("side", `Fly to ${p.name[0] + p.name.slice(1).toLowerCase().replace(/ ./g, (s) => s.toUpperCase())}`, "")] : []; }, flying: () => [b("hurry", "Hurry", "", { on: G.fast }), b("stop", "Stop here", "")], going: () => DO.flying(), coming: () => [b("hurry", "Hurry", "", { on: G.fast })],
    mark: () => [b("pencil", "Take the pencil", "X")], marking: () => [b("put", "Put the X down", "Enter")], go: () => [b("tomark", "Fly to the X", "")], along: () => [b("along", "Follow the line", "")], look: () => [b("radar", G.radar.open ? "Close the radar" : "Open the radar", "D"), b("pip", "Send Pip", ""), b("flare", "Fire a flare", "F")], come: () => [b("toperson", "Fly over", "")], ladder: () => [b("ladder", "Lower the ladder", "L")], end: () => [b("again", "Another call", "")], early: () => [], wait: () => [b("horn", "Sound the horn", "H")],
  };
  const set = (el, k, val) => { if (el[k] !== val) el[k] = val; };
  let shown = "";
  function words() {
    step = ui.step = W.step(); const lines = W.sentence(); set($("now"), "textContent", lines); const h = G.heard, text = h ? h.who + "|" + h.text : ""; if ($("heard").dataset.t !== text) { $("heard").dataset.t = text; const who = document.createElement("b"); if (h) { who.textContent = h.who; $("heard").replaceChildren(who, h.text); } else $("heard").replaceChildren(); }
    const list = DO[step](), sig = JSON.stringify(list.map(({ on, ...r }) => r)); if (sig !== shown) { shown = sig; const box = $("do"), had = box.contains(document.activeElement); box.replaceChildren(...list.map((d) => { const e = document.createElement("button"); e.type = "button"; e.dataset.do = d.act; if (d.hold) e.dataset.hold = ""; e.append(d.text); if (d.key) { const k = document.createElement("kbd"); k.textContent = d.key; e.append(k); } return e; })); if (had) (box.querySelector("button") ?? stage).focus({ preventScroll: true }); }
    list.forEach((d, i) => { if ("on" in d) $("do").children[i].setAttribute("aria-pressed", String(!!d.on)); });
    $("hold").setAttribute("aria-pressed", String(G.held)); glass.classList.toggle("tooling", !!ui.tool); const press = { ruler: ui.tool?.kind === "ruler", compass: ui.tool?.kind === "compass", pencil: ui.tool?.kind === "pencil", eraser: ui.tool?.kind === "eraser", deck: ui.deck, hum: G.filter, land: G.radar.land, ever: G.radar.on && !G.radar.once, sector: G.radar.sector, soup: ui.soup, old: ui.old, fresh: ui.fresh }; for (const k in press) if (controls[k].getAttribute("aria-pressed") !== String(press[k])) controls[k].setAttribute("aria-pressed", String(press[k]));
    const r = G.radio, value = (id, now, min, max, say) => { const e = controls[id]; if (e.getAttribute("aria-valuetext") !== say) { for (const [k, x] of [["now", now], ["min", min], ["max", max], ["text", say]]) e.setAttribute("aria-value" + k, x); } }; const [lo, hi] = S.BANDS[r.band] ?? [0, 0]; value("tune", r.f, lo, hi + 1, r.band < 0 ? "no band" : `${r.f.toFixed(2)} megahertz, clear ${Math.round(W.strength() * 100)} of 100`); value("loop", r.loop, 0, 359, `${r.loop} degrees, needle ${Math.round(W.needle() * 100)} of 100`); value("turn", G.radar.brg, 0, 359, G.radar.brg + " degrees"); value("lever", G.lever, 0, 2, ["drift", "easy ahead", "full ahead"][G.lever]);
  }

  /* ---- time and pictures ---- */
  function glide(o, k, to, dt, pace) { const d = to - o[k]; if (!d) return false; if (Math.abs(d) < .002 * Math.max(1, Math.abs(to)) || still.matches) { o[k] = to; return true; } o[k] += d * (1 - Math.exp(-dt * pace)); return true; }
  function tick(dt) {
    W.pass(dt); const news = W.take(); for (const n of news) sound?.play(n); if (news.includes("ring") || news.includes("lost") || news.includes("seen") || news.includes("arrive")) place();
    if (news.includes("ladder") || news.includes("seen") && v.z < 1.6 && !narrow) ui.near = news.includes("ladder") ? 3.4 : 1.7;
    ui.speed = Math.round(W.speed()); ui.can = W.step() === "ladder"; ui.beat += dt * 3; const slow = Math.floor(G.real * 1.7 + (G.held ? performance.now() / 600 : 0)); ui.blink = still.matches || slow % 2 === 0; ui.frame = Math.floor(G.real * 9); let moving = ui.speed > 0;
    const go = (...a) => { if (glide(...a)) moving = true; }; go(open, "radio", G.radio.open ? 1 : 0, dt, 9); go(open, "deck", ui.deck ? 1 : 0, dt, 9); go(ui, "kmh", ui.speed, dt, 2.4); go(ui, "lever", C.LEVER[G.lever], dt, 12); go(ui.s, "clear", W.strength(), dt, 8); go(ui.s, "way", W.needle(), dt, 9); go(ui, "pull", G.aboard ? 1 : ui.jerk ? .25 : 0, dt, 6); if (ui.pull > .2) ui.jerk = 0;
    if (!narrow) { v.ax = 935 + 170 * open.radio; v.floor = 918 - 256 * open.deck; ui.middle = 950 + 170 * open.radio; } else ui.middle = v.w / 2;
    if (ui.near) { const k = Math.min(1, dt * 2.2); if (still.matches) v.z = ui.near; v.z += (ui.near - v.z) * k; v.x += (G.ship.x - v.x) * k; v.y += (G.ship.y - v.y) * k; moving = true; if (Math.abs(v.z - ui.near) < .03) ui.near = 0; }
    if (ui.speed && !hand && !ui.near) { const x = chart.X(G.ship), y = chart.Y(G.ship), [a, b, c, d] = narrow ? [.25, .75, .3, .72].map((k, i) => k * (i < 2 ? v.w : v.h)) : [600, 1240, 330, 760 - 220 * open.deck], ox = Math.min(0, x - a) + Math.max(0, x - b), oy = Math.min(0, y - c) + Math.max(0, y - d), k = Math.min(1, dt * 2) / v.z; v.x += ox * k; v.y += oy * k; keepNear(); }
    if (!G.held && !still.matches && !G.aboard) { const u = G.real % 11; ui.snow = u < 2.6 ? .1 + u / 2.6 * .7 : .305; } if (ui.snow !== .305 && !still.matches || G.gliders.some((g) => g.out) || G.flare || G.radar.open && G.radar.on || G.radio.open || G.seen && !G.aboard && !still.matches) moving = true; sound?.hum(ui, G, W); return moving;
  }
  function draw() {
    frames++; ui.pages = ui.page >= 0 && ui.page < 2 ? PAGES[ui.page]() : null; if (!(narrow && G.radio.open)) chart.draw(G, { ...ui, page: ui.pages });
    const r = G.radio, sig = { phone: [G.ring && ui.blink], tower: [G.radar.open, G.radar.open && [G.radar.a.toFixed(1), G.radar.on, G.radar.once, G.radar.brg, G.radar.sector, G.radar.land, G.radar.echoes.length]], base: [0], intel: [G.filter, ui.horn], cluster: [Math.floor(G.t), ui.page, G.kept.length], right: [ui.colour, ui.number, G.flares, !!G.flare, G.spare, ui.crew, ui.supper], tube: [ui.speed, ui.speed ? ui.frame : 0, Math.round(G.flown), G.aboard, Math.floor(G.real / 90)], thrust: [ui.kmh.toFixed(1), ui.kmh > 1 ? ui.frame & 1 : 0, ui.lever.toFixed(1), G.lever], hatch: [ui.pull.toFixed(2), ui.can && ui.blink, ui.can, ui.speed > 0], foot: [Math.round(G.fuel * 4), G.spare, ui.deck, G.gliders.map((g) => g.out)], pouch: [ui.tool?.kind], radio: [r.open, r.band, r.f, r.loop, r.call && Math.round(r.call.left * 8), ui.blink, ui.s.clear.toFixed(3), ui.s.way.toFixed(3), G.kept.length, G.which] };
    for (const n in parts) { const p = parts[n], s = JSON.stringify(sig[n]); if (!p.painted || p.sig === s || n === "radio" && !r.open && open.radio < .01) continue; p.sig = s; const c = on(p.b.getContext("2d"), n), [x, y, w, h] = P[n].rect; c.clearRect(x, y, w, h); P[n].live?.(c, G, W, ui); }
  }
  // The chart gets fewer points when three pictures in a row are slow, or one is very slow; and more again when they are quick.
  let slow = 0, quick = 0, full = 1;
  function sharpness(ms) {
    slow = ms > 60 ? slow + 1 : 0; quick = ms < 12 ? quick + 1 : 0; if ((slow > 2 || ms > 400) && v.s > .4) { slow = quick = 0; chart.resize({}, Math.max(.4, v.s * .75)); } else if (quick > 90 && v.s < full) { quick = 0; chart.resize({}, Math.min(full, v.s * 1.25)); }
  }
  function beat(now) {
    queued = false; if (frozen || document.hidden) return; const dt = Math.min(.12, Math.max(0, (now - last) / 1000)); last = now; const moving = tick(dt), t = performance.now(); words(); draw();
    sharpness(performance.now() - t); wake(moving && !still.matches ? 0 : G.aboard || G.held ? 500 : 220);
  }
  let timer = 0; function wake(wait = 0) { if (frozen || queued) { if (!wait) clearTimeout(timer); else return; } clearTimeout(timer); if (frozen) return; if (wait) timer = setTimeout(() => wake(), wait); else if (!queued) { queued = true; requestAnimationFrame(beat); } }
  document.addEventListener("visibilitychange", () => { last = performance.now(); queued = false; wake(); }); let again = 0; addEventListener("resize", () => { clearTimeout(again); again = setTimeout(() => { layout(); if (frozen) window.DUNEGLASS.draw(); else wake(); }, 120); });

  /* ---- sound: made here, and only when asked for ---- */
  function noise() {
    const A = window.AudioContext; if (!A) return { off: true }; const a = new A(), out = a.createGain(); out.gain.value = .5; out.connect(a.destination); const len = a.sampleRate * 2, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const loop = (freq, q) => { const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = buf; s.loop = true; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(); return g.gain; }, hiss = loop(1800, .6), motor = loop(90, 3), voice = a.createOscillator(), vg = a.createGain(); voice.type = "triangle"; voice.frequency.value = 520; vg.gain.value = 0; voice.connect(vg).connect(out); voice.start();
    const tone = (f, at, long, vol = .15, type = "sine", to = f) => { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + long); o.connect(g).connect(out); o.start(t); o.stop(t + long + .02); }, puff = (f, long, vol) => { const s = a.createBufferSource(), k = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime; s.buffer = buf; k.type = "bandpass"; k.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + long); s.connect(k).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + long); };
    const PLAY = { click: () => puff(900, .07, .5), ring: () => { for (const t of [0, .16, .32, .9, 1.06, 1.22]) tone(1180, t, .13, .12, "square"); }, keep: () => { tone(660, 0, .2); tone(990, .12, .4); }, pencil: () => puff(3200, .22, .3), rub: () => puff(700, .3, .3), engine: () => tone(70, 0, .7, .2, "sawtooth", 96), arrive: () => tone(180, 0, .5, .14, "triangle", 90), flare: () => { puff(500, 1.3, .6); tone(300, 0, .9, .08, "sine", 1400); }, horn: () => { tone(110, 0, 1.4, .2, "sawtooth"); tone(139, 0, 1.4, .16, "sawtooth"); }, echo: () => tone(1500, 0, .09, .06), seen: () => [392, 494, 587, 784].forEach((f, i) => tone(f, i * .11, .8, .11)), ladder: () => { puff(300, .8, .5); [294, 370, 440, 587].forEach((f, i) => tone(f, .5 + i * .16, 1.1, .11)); }, lost: () => tone(420, 0, .6, .1, "sine", 180) };
    return { play: (n) => PLAY[n]?.(), hum: (ui, G, W) => { const t = a.currentTime, r = G.radio.open && G.radio.band >= 0, s = W.strength(); hiss.setTargetAtTime(r ? .11 * (1 - s * .8) * (G.filter ? .4 : 1) : 0, t, .05); vg.gain.setTargetAtTime(r && W.clear() ? .012 + .07 * W.facing() : 0, t, .05); voice.frequency.setTargetAtTime(480 + 60 * Math.sin(G.real * 9) + 50 * Math.sin(G.real * 23), t, .03); motor.setTargetAtTime(ui.kmh / 110 * .5, t, .2); }, stop: () => { a.close(); sound = null; } };
  }

  /* ---- hooks for tests and captures; not part of the ship ---- */
  window.DUNEGLASS = {
    get W() { return W; }, get G() { return G; }, ui, v, act, at: (p) => [chart.X(p), chart.Y(p)], get frames() { return frames; }, freeze: () => { frozen = true; clearTimeout(timer); for (const n in parts) if (!parts[n].painted) paint(n); }, draw: () => { for (const n in parts) if (!parts[n].painted) paint(n); words(); draw(); }, begin: (n) => { begin(n); after(); },
    skip: (s) => { for (let t = 0; t < s - 1e-6; t += .05) tick(.05); after(); draw(); }, until: (f, most = 120) => { for (let t = 0; t < most; t += .05) { if (f(G, W)) { after(); draw(); return true; } tick(.05); } return false; },
  };
  layout(); words(); stage.focus({ preventScroll: true }); last = performance.now(); wake();
})();
