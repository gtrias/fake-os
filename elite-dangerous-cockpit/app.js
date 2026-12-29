"use strict";
/* The pilot's hands: keys, mouse and touch, the two side panels, the chart, the menu of the
   berth, sound and the loop. The rules are in flight.js and the drawing in view.js.
   window.WHEELHOUSE is for tests and captures. */
(function () {
  const F = window.FLIGHT, W = window.VIEW, V = W.V, $ = (id) => document.getElementById(id), { clamp, title } = F;
  const stage = $("stage"), calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; V.calm = calm;
  /* Seconds, measured on the clip of the left panel: head .2, triangles .27 and .13 to fade, frame .14, cold contents .2. */
  const OPEN = { head: .2, grow: .27, fade: .13, frame: .14, cool: .2 }, TAB = .25;
  let quality = 1, S = F.fresh(), now = 0, last = 0, hush = { text: "", until: 0 }, live = [], lastGuide = "", lastLog = null, held = false;
  const keys = new Set(), pulse = { fast: 0, slow: 0 }, stick = { on: false, x: 0, y: 0, id: null }, pressed = { fast: false, slow: false };
  const ui = { side: 0, page: { left: "places", right: "home" }, t: 0, shut: 0, tab: 9, chart: false, menu: false, filter: "all", seen: 0 };

  /* ---------- small helpers ---------- */
  function h(tag, props = {}, ...kids) {
    const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v === null || v === undefined || v === false) continue; if (k === "class") e.className = v; else if (k === "click") e.addEventListener("click", v); else if (k === "text") e.textContent = v; else if (k === "live") { const f = () => { const s = v(); if (e.textContent !== s) e.textContent = s; }; f(); live.push(f); } else if (k === "part") e.style.setProperty("--part", v); else if (k === "color") e.style.setProperty("--c", v); else e.setAttribute(k, v === true ? "" : v); }
    for (const kid of kids.flat()) if (kid) e.appendChild(typeof kid === "string" ? document.createTextNode(kid) : kid); return e;
  }
  const NS = "http://www.w3.org/2000/svg";
  /* Icons of the tribute: lines on a square of 24. */
  const ICON = {
    filter: "M4 6h2M9 6h11M4 12h2M9 12h11M4 18h2M9 18h11", chart: "M12 4v9M12 13l-7 5M12 13l7 5M12 4l-1.500 1.500M5 18h.1M19 18h.1M9 4.500a3 3 0 1 0 6 0a3 3 0 1 0-6 0", turn: "M12 3l4 8h-8zM6 14a7 7 0 1 0 12 0", crate: "M4 7l8-3 8 3v10l-8 3-8-3zM4 7l8 3 8-3M12 10v10", legs: "M5 6h14M8 6l-3 12M16 6l3 12M3 18h5M16 18h5", berth: "M4 17h16M7 13h10M12 3v7M9 7l3 3 3-3", next: "M4 12h10M10 7l5 5-5 5M19 6v12", sound: "M4 10v4h4l5 4V6L8 10zM16 9q2 3 0 6M18.500 7q4 5 0 10", again: "M18 8a7 7 0 1 0 1 6M19 4v5h-5", play: "M12 3a9 9 0 1 0 .1 0M10 8l6 4-6 4z", back: "M18 6l-8 6 8 6zM7 6v12", ahead: "M6 6l8 6-8 6zM17 6v12", tank: "M12 3q6 8 6 12a6 6 0 0 1-12 0q0-4 6-12z", hull: "M5 19l8-8M11 7a4 4 0 0 1 6-3l-3 3 3 3 3-3a4 4 0 0 1-5 5", hand: "M7 12V7M10 12V5M13 12V5M16 13V8M7 12q-3-2-3 0l4 7h7q2-2 1-7", skin: "M12 3a9 9 0 1 0 .1 0M12 7a5 5 0 1 0 .1 0", mark: "M7 4h10v16l-5-4-5 4z", port: "M12 2.500l8 4.700v9.600l-8 4.700-8-4.700V7.200zM12 8v8M9.500 10l2.500-2 2.500 2v4l-2.500 2-2.500-2z", house: "M4 11l8-7 8 7M7 10v9h10v-9", crest: "M5 20q2-9 9-10l5 2-5 1q-1 5-5 7M12 10L7 4M14 10l-1-8M16 10l4-6",
  };
  const icon = (name) => { const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", ICON[name]); for (const [k, v] of [["fill", "none"], ["stroke", "currentColor"], ["stroke-width", "1.6"], ["stroke-linejoin", "round"], ["stroke-linecap", "round"]]) p.setAttribute(k, v); s.appendChild(p); return s; };
  /* The pilot, drawn: a face, short hair and the collar of a jacket. */
  function face() {
    const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 68 68"); s.setAttribute("aria-hidden", "true");
    for (const [d, f] of [["M0 0h68v68H0z", "#38304c"], ["M0 40h68v28H0z", "#241c30"], ["M8 68q3-18 26-18t26 18z", "#7c5a30"], ["M26 44h16v12l-8 6-8-6z", "#b87c58"], ["M20 26q0-15 14-15t14 15q0 22-14 24-14-2-14-24z", "#d09870"], ["M17 28q-1-20 17-21 19 1 17 21l-4-2q-1-8-7-10-9 5-19 4z", "#2c1a18"], ["M25 29h7v2h-7zM36 29h7v2h-7z", "#201010"], ["M33 31l-1 7h4", "#a06848"], ["M29 42q5 3 10 0l-5 2z", "#8c3c34"]]) { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.setAttribute("fill", f); s.appendChild(p); }
    return s;
  }
  function empty(e) { while (e.firstChild) e.removeChild(e.firstChild); }

  /* ---------- sound: own synthesis, off by default ---------- */
  const sound = {
    on: false, box: null, hum: null,
    toggle() { this.on = !this.on; if (this.on) { this.box ??= new window.AudioContext(); this.box.resume(); this.hum ??= this.engine(); this.tone(330, 495, .16); } else if (this.hum) this.hum.gain.gain.value = 0; const b = $("sound"); b.textContent = this.on ? "Sound on" : "Sound off"; b.setAttribute("aria-pressed", String(this.on)); },
    engine() { const b = this.box, o = b.createOscillator(), o2 = b.createOscillator(), f = b.createBiquadFilter(), gain = b.createGain(); o.type = "sawtooth"; o2.type = "triangle"; o.frequency.value = 44; o2.frequency.value = 66.6; f.type = "lowpass"; f.frequency.value = 180; gain.gain.value = 0; o.connect(f); o2.connect(f); f.connect(gain); gain.connect(b.destination); o.start(); o2.start(); return { o, o2, f, gain }; },
    follow() { if (!this.on || !this.hum) return; const v = Math.abs(S.v) / 290, j = S.jump && S.jump.phase === "count" ? S.jump.t / F.TIME.count : 0; this.hum.o.frequency.value = 40 + 46 * v + 160 * j * j; this.hum.o2.frequency.value = 61 + 60 * v + 210 * j; this.hum.f.frequency.value = 150 + 500 * v + 1400 * j; this.hum.gain.gain.value = S.mode === "down" ? .012 : .03 + .03 * v + .06 * j; },
    tone(from, to, long, loud = .05, type = "sine", after = 0) { if (!this.on) return; const b = this.box, t = b.currentTime + after, o = b.createOscillator(), g = b.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g); g.connect(b.destination); o.start(t); o.stop(t + long + .05); },
    click() { this.tone(1900, 900, .035, .035, "square"); }, line() { this.tone(880, 880, .05, .03, "triangle"); this.tone(1175, 1175, .07, .03, "triangle", .07); }, open() { for (let i = 0; i < 5; i++) this.tone(1400 + i * 260, 1200 + i * 260, .03, .018, "square", .2 + i * .05); }, thud() { this.tone(110, 38, .4, .2, "triangle"); }, good() { [392, 494, 587].forEach((f, i) => this.tone(f, f, .3, .05, "triangle", i * .1)); }, no() { this.tone(180, 150, .18, .06, "square"); },
  };

  /* ---------- actions ---------- */
  function tell(text) { hush = { text, until: now + 2600 }; $("live").textContent = text; sound.no(); }
  function act(name, ...rest) {
    if (name === "left" || name === "right") return side(name); if (name === "chart") return chart(!ui.chart); if (name === "again") return again(); if (name === "sound") return sound.toggle();
    const said = F.DO[name](S, ...rest); if (said) tell(said); else sound.click(); refresh();
  }
  function go() {
    if (ui.chart) { const b = $("card").querySelector("button"); if (!b.disabled && S.course !== map.pick) b.click(); else chart(false); return; }
    const g = F.guide(S); if (g.wait) return;
    if (g.hold) { pulse[g.hold] = S.t + .45; return; }
    act(g.act);
  }
  function again() { S = F.fresh(); lastLog = null; ui.seen = 0; hush.until = 0; chart(false, true); if (ui.side) side(ui.side < 0 ? "left" : "right", true); menu(true); refresh(); stage.focus({ preventScroll: true }); }

  /* ---------- S2: the side panels ---------- */
  const QUAD = { left: [[235, 252], [1302, 234], [1331, 790], [284, 904]], right: [[624.5, 246], [1688.5, 256], [1639.6, 890], [613.5, 786]] };
  const PAGES = { left: [["places", "PLACES"], ["orders", "ORDERS"], ["nearby", "NEARBY"], ["target", "TARGET"]], right: [["home", null, "house", "Pilot and ship"], ["energy", "ENERGY"], ["cargo", "CARGO"], ["scanner", "SCANNER"], ["log", "LOG"], ["help", "KEYS"], ["voice", null, "sound", "Sound"]] };
  function side(name, quick) {
    const want = name === "left" ? -1 : 1; if (ui.chart) chart(false);
    if (ui.side === want) { ui.shut = quick || calm ? 0 : OPEN.head; ui.closing = want; ui.side = 0; $("panel").hidden = true; ui.menuKey = ""; stage.focus({ preventScroll: true }); if (!ui.shut) V.turn = 0; press(); return; }
    if (S.mode === "jump" && !quick) return tell("Eyes ahead during a jump.");
    ui.side = want; ui.t = calm || quick || stage.classList.contains("flat") ? 9 : 0; ui.shut = 0; ui.tab = 9; $("panel").hidden = false; build(); sound.open(); lay(); press(); $("sheet").querySelector("[aria-selected=true]").focus({ preventScroll: true });
  }
  const which = () => (ui.side < 0 ? "left" : "right");
  function openAt(name, page) { ui.page[name] = page; if (ui.side !== (name === "left" ? -1 : 1)) side(name); else build(); }
  /* The matrix that takes the sheet of 1080 × 600 to four points of the page. */
  function matrix(q) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d;
    const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, c = y1 - y0 + g * y1, e = y3 - y0 + k * y3, w = 1080, t = 600;
    return `matrix3d(${[a / w, c / w, 0, g / w, b / t, e / t, 0, k / t, 0, 0, 1, 0, x0, y0, 0, 1].map((v) => +v.toFixed(9)).join(",")})`;
  }
  function lay() {
    const flat = V.narrow || V.u < .5; stage.classList.toggle("flat", flat); stage.style.setProperty("--u", V.u.toFixed(4) + "px"); const t = V.turn; V.turn = 0; const m = W.spot("dash", 958.5 - 156, 684); V.turn = t; if (m) { stage.style.setProperty("--mx", m[0].toFixed(1) + "px"); stage.style.setProperty("--my", m[1].toFixed(1) + "px"); }
    if (!ui.side || flat) return; const x0 = (V.w - 1920 * V.u) / 2, y0 = V.h - 1080 * V.u, away = (1 - Math.abs(V.turn)) * 1500 * ui.side; $("panel").style.transform = matrix(QUAD[which()].map(([x, y]) => [x0 + (x + away) * V.u, y0 + y * V.u]));
  }
  function build(keep) {
    const name = which(), page = ui.page[name], sheet = $("sheet"); live = []; empty(sheet);
    const tabs = h("div", { class: "tabs", role: "tablist", "aria-label": name === "left" ? "Places and orders" : "Ship" }, PAGES[name].map(([id, word, pic, label]) => { const b = h("button", { type: "button", role: "tab", class: word ? "" : "small", "aria-selected": String(id === page), "aria-label": label, click: () => { if (id === "voice") return act("sound"); if (id === ui.page[name]) return; ui.page[name] = id; ui.tab = calm ? 9 : 0; build(true); sound.click(); } }, word || icon(pic)); return b; }));
    sheet.appendChild(tabs); sheet.appendChild(h("div", { class: "page", role: "tabpanel" }, PAGE[page]())); if (keep) tabs.querySelector("[aria-selected=true]").focus({ preventScroll: true });
  }
  const away = (id) => F.span(F.distance(S, id));
  function rowsOf(kind) {
    const rows = []; if (kind !== "suns") for (const c of [...S.contacts].sort((a, b) => F.distance(S, a.id) - F.distance(S, b.id))) { if (kind === "nearby" && c.kind !== "ship" && c.kind !== "station" && c.kind !== "field") continue; rows.push(h("button", { type: "button", class: "row" + (S.target === c.id ? " on" : ""), "data-id": c.id, click: () => { S.target = c.id; S.aim = null; sound.click(); build(); find(c.id); } }, h("i", { text: { station: "PORT", field: "FIELD", buoy: "LAMP", ship: "SHIP" }[c.kind] }), h("b", { text: S.target === c.id ? `< ${c.name} >` : c.name }), h("em", { live: () => away(c.id) }))); }
    if (kind === "all" || kind === "suns") for (const s of F.SYSTEMS.filter((q) => q.id !== S.system).sort((a, b) => F.lightYears(S.system, a.id) - F.lightYears(S.system, b.id))) { const l = F.lightYears(S.system, s.id), far = l > F.JUMP.reach; rows.push(h("button", { type: "button", class: "row" + (far ? " far" : S.course === s.id ? " on" : ""), "data-id": s.id, click: () => { act("course", s.id); build(); find(s.id); } }, h("i", { text: "SUN" }), h("b", { text: S.course === s.id ? `< ${s.name} >` : s.name }), h("em", { text: far ? "TOO FAR" : l.toFixed(2) + "ly" }))); }
    return rows;
  }
  function find(id) { const e = [...$("sheet").querySelectorAll("[data-id]")].find((q) => q.getAttribute("data-id") === id); if (e) e.focus({ preventScroll: true }); }
  const PAGE = {
    places() {
      const o = F.orderOf(S), to = S.course ? F.system(S.course).name : "NONE";
      return [h("div", { class: "trip" }, h("div", {}, h("small", { text: "SYSTEM" }), F.system(S.system).name), h("div", { class: "leap" }, "NEXT JUMP"), h("div", {}, h("small", { text: "COURSE" }), to), h("div", { class: "leap" }, S.course ? "1 JUMP" : "NO JUMP"), h("div", {}, h("small", { text: "ORDER FOR" }), S.crates > 0 ? F.system(o.system).name : "NOBODY")),
        h("div", { class: "body" }, h("div", { class: "side" }, "SHOW", h("button", { type: "button", "aria-label": "Show: " + ui.filter, click: () => { ui.filter = { all: "near", near: "suns", suns: "all" }[ui.filter]; build(); $("sheet").querySelector(".side button").focus({ preventScroll: true }); } }, icon("filter"), { all: "ALL", near: "NEAR", suns: "SUNS" }[ui.filter]), h("span", { class: "low", text: "CHART" }), h("button", { type: "button", "aria-label": "Open the chart", click: () => chart(true) }, icon("chart")), "TURN TO", h("button", { type: "button", "aria-label": "Turn to the target", click: () => act("align") }, icon("turn"))),
          h("div", { class: "list" }, h("div", { class: "head" }, h("span", { text: "PLACE" }), h("span", { text: "DISTANCE" })), h("div", { class: "rows" }, rowsOf(ui.filter))))];
    },
    orders() {
      const jobs = F.ORDERS.slice(0, S.order + 1).map((o, i) => { const done = S.done[i], here = i === S.order; return h("div", { class: "job" + (done ? " done" : "") }, icon("crate"), h("b", {}, `${o.crates} CRATES OF ${o.goods}`, h("u", { part: (done ? 100 : 100 * (o.crates - S.crates) / o.crates) + "%" }), h("small", { text: `${o.who}, ${o.desk}` })), h("em", { text: done ? `${done.whole} WHOLE` : here ? `${o.crates - S.crates}/${o.crates}` : "" })); });
      return [h("p", { class: "note", text: "ALL ORDERS" }), ...jobs, h("p", { class: "note", text: S.done.length === F.ORDERS.length ? "Nothing left to deliver today." : S.order === 0 && S.done.length ? "One more order waits at the berth." : F.orderOf(S).line })];
    },
    nearby() { const c = F.home(S), port = c.kind !== "buoy"; return [h("p", { class: "note", text: "WHO IS NEAR" }), h("div", { class: "rows" }, rowsOf("nearby")), port ? h("button", { type: "button", class: "wide-button", disabled: Boolean(S.berth), click: () => { act("ask"); build(); $("sheet").querySelector("[aria-selected=true]").focus({ preventScroll: true }); } }, S.berth ? `BERTH ${S.berth.n} IS YOURS` : `ASK ${c.name} FOR A BERTH`) : h("p", { class: "note", text: "Nobody here gives berths." })]; },
    target() { const c = S.contacts.find((q) => q.id === S.target); return [h("p", { class: "note", text: "TARGET" }), h("div", { class: "facts" }, h("p", {}, h("span", { text: "NAME" }), h("span", { text: c.name })), h("p", {}, h("span", { text: "WHAT IT IS" }), h("span", { text: c.what })), ...c.lines.map((l, i) => h("p", {}, h("span", { text: i ? "MORE" : "ABOUT" }), h("span", { text: l }))), h("p", {}, h("span", { text: "DISTANCE" }), h("span", { live: () => away(c.id) })), h("p", {}, h("span", { text: "TURN NEEDED" }), h("span", { live: () => { const o = F.off(S, c.id).map((v) => Math.round(v * 57.3)); return `${Math.abs(o[0])}° ${o[0] < 0 ? "LEFT" : "RIGHT"}, ${Math.abs(o[1])}° ${o[1] < 0 ? "DOWN" : "UP"}`; } }))), h("button", { type: "button", class: "wide-button", click: () => { act("next"); build(); $("sheet").querySelector(".wide-button").focus({ preventScroll: true }); } }, "NEXT TARGET")]; },
    home() {
      const g = (pic, small, word, part, color) => h("div", { class: "gauge", color }, icon(pic), h("div", {}, h("small", { text: small }), h("span", { live: word }), h("p", {}, (() => { const u = h("u"); const f = () => u.style.setProperty("--part", part().toFixed(0) + "%"); f(); live.push(f); return u; })(), h("span", { live: () => Math.round(part()) + "%" })))), o = F.orderOf(S);
      const b = (pic, word, f) => h("button", { type: "button", click: f }, icon(pic), word), step = () => F.guide(S);
      return h("div", { class: "home" }, h("div", { class: "pilot" }, h("div", { class: "who" }, face(), h("div", {}, h("small", { text: "PILOT" }), h("span", { text: "AINA ROS" }))),
        g("crate", "CRATES", () => S.whole === o.crates ? "ALL WHOLE" : `${o.crates - S.whole} CRACKED`, () => 100 * S.whole / o.crates, "#f0a008"), g("skin", "SKIN", () => S.skin > 95 ? "WHOLE" : S.skin > 1 ? "MENDING" : "GONE", () => S.skin, "#f0dcff"), g("tank", "TANK", () => S.fuel > .9 ? "FULL" : S.fuel > .4 ? "PLENTY" : "ENOUGH", () => S.fuel * 100, "#50a8f8"), g("hull", "HULL", () => S.hull > 99 ? "SOUND" : "DENTED", () => S.hull, "#f01818"),
        h("div", { class: "facts" }, h("p", {}, h("span", { text: "ORDERS DELIVERED" }), h("span", { live: () => `${S.done.length} OF ${F.ORDERS.length}` })), h("p", {}, h("span", { text: "BUMPS" }), h("span", { live: () => String(S.bumps) })), h("p", {}, h("span", { text: "OUT SINCE" }), h("span", { live: () => F.minutes(S.t) })))),
      h("div", { class: "craft" }, h("div", { class: "who" }, (() => { const s = icon("crest"); return s; })(), h("div", {}, h("small", { text: "TWO-ENGINE FREIGHTER" }), h("span", { text: "HOOPOE" }), h("small", { text: "HOME PORT: THREE PINES" }))),
        h("div", { class: "grid" }, b("legs", "LEGS", () => act("legs")), b("chart", "CHART", () => chart(true)), b("berth", "ASK FOR A BERTH", () => act("ask")), b("turn", "TURN TO TARGET", () => act("align")), b("next", "NEXT TARGET", () => act("next")), b("sound", "SOUND", () => act("sound")), b("again", "START AGAIN", again)),
        h("div", { class: "play" }, h("button", { type: "button", "aria-label": "Stop", click: () => act("stop") }, icon("back")), h("button", { type: "button", "aria-label": "Next step", click: go }, icon("play"), " ", h("span", { live: () => step().button.toUpperCase() })), h("button", { type: "button", "aria-label": "Full ahead", click: () => act("full") }, icon("ahead")))));
    },
    energy() {
      const what = ["Speed", "Turns", "Mends the skin", "Reach of the scanner"], value = [() => Math.round(F.top(S)) + " m/s", () => Math.round((.15 + .1 * S.shares[1]) * 57.3) + "°/s", () => (.5 * S.shares[2]).toFixed(1) + " %/s", () => F.span(1500 + 2500 * S.shares[3])];
      return [h("p", { class: "note", text: "Twelve parts of energy. What one column takes, the fullest of the others gives." }), h("div", { class: "shares" }, ["PUSH", "TURN", "SKIN", "EYES"].map((n, i) => { const bars = [3, 2, 1, 0].map((k) => { const e = h("i"); const f = () => { e.className = S.shares[i] > k ? "on" : ""; }; f(); live.push(f); return e; }); return h("div", {}, n, h("u", {}, bars), h("button", { type: "button", "aria-label": "Less for " + n, click: () => act("share", i, -1) }, "−"), h("button", { type: "button", "aria-label": "More for " + n, click: () => act("share", i, 1) }, "+"), h("p", { text: what[i] }), h("p", { live: value[i] })); }))];
    },
    cargo() { const o = F.orderOf(S); return [h("p", { class: "note", text: "IN THE BAY" }), h("div", { class: "facts" }, [["GOODS", () => S.crates ? o.goods : "NOTHING"], ["CRATES", () => String(S.crates)], ["WHOLE", () => String(S.crates ? S.whole : 0)], ["FOR", () => S.crates ? o.who : "-"], ["AT", () => S.crates ? o.desk : "-"], ["BAY", () => S.unload !== null ? "OPEN" : "SHUT"]].map(([a, b]) => h("p", {}, h("span", { text: a }), h("span", { live: b })))), h("p", { class: "note", text: "A bump cracks a crate only when the skin is gone, or when the belly touches a berth with the legs in." })]; },
    scanner() { return [h("p", { class: "note", text: "The rings are ten, a tenth of the range each. The first two are true to scale; the others close up, so that what is near has more room. A pole goes up to what is higher than the ship, and down to what is lower. The two lines are the sides of the window." }), h("div", { class: "facts" }, h("p", {}, h("span", { text: "RANGE, RIM TO SHIP" }), h("span", { live: () => F.span(S.range) })), h("p", {}, h("span", { text: "REACH OF THE EYES" }), h("span", { live: () => F.span(1500 + 2500 * S.shares[3]) }))), h("div", { class: "side", style: "flex-direction:row;margin-top:14px" }, h("button", { type: "button", style: "width:160px", click: () => act("range", -1) }, "NEARER"), h("button", { type: "button", style: "width:160px", click: () => act("range", 1) }, "FARTHER"))]; },
    log() { return [h("p", { class: "note", text: "WHAT HAPPENED" }), h("div", { class: "rows", tabindex: "0" }, [...S.log].reverse().map((l) => h("p", { class: "note" }, `${F.minutes(l.t)}  >  ${l.text}`)))]; },
    help() { return h("div", { class: "help" }, [["Next step", "Enter"], ["Steer, or slide over a berth", "arrows"], ["Faster, or up", "W"], ["Slower, or down", "S"], ["Turn to the target", "A"], ["Next target", "T"], ["Legs", "G"], ["Ask for a berth", "B"], ["Places, orders, who is near", "Q"], ["Ship, energy, cargo", "E"], ["Chart", "M"], ["Jump, or call it off", "J"], ["More for push, turn, skin, eyes", "1 2 3 4"], ["Scanner: nearer, farther", "- +"], ["Close a panel", "Esc"], ["Mouse or finger", "drag the window"]].map(([a, b]) => h("p", {}, a, h("b", { text: b })))); },
  };
  /* The mosaic: small triangles from the middle to the sides, then gone. */
  function tiles(t) {
    const g = $("tiles").getContext("2d"), grow = clamp(t / OPEN.grow, 0, 1), fade = clamp((t - OPEN.grow) / OPEN.fade, 0, 1); g.clearRect(0, 0, 1080, 600); if (t < 0 || fade >= 1) return; g.lineWidth = 2.8;
    /* side 42, height 38, a row every 51, a third of them missing: measured on the clip */
    for (let r = 0; r < 12; r++) for (let c = 0; c < 42; c++) {
      const x = 24 + c * 25, y = 3 + r * 50, n = ((r * 73 + c * 151 + r * c * 7) % 97) / 97, far = Math.hypot((x - 540) / 540, (y - 280) / 300) / 1.42, born = far * .7 + n * .22; if (grow < born || n < .3) continue;
      const old = (grow - born) * 1.15, up = (r + c) % 2, foot = y + (up ? 38 : 0), tip = y + (up ? 0 : 38); g.globalAlpha = (1 - fade * .82) * clamp(1.15 - old * (.6 + n * .8), .1, 1); g.strokeStyle = ["#40a8d0", "#d08cb0", "#8850a8", "#c888c0"][Math.floor(n * 41 + r / 3) % 4]; g.beginPath(); g.moveTo(x - 21, foot); g.lineTo(x + 21, foot); g.lineTo(x, tip); g.closePath(); g.stroke();
    }
    g.globalAlpha = 1;
  }
  function turnHead(dt) {
    if (ui.still) return;
    if (ui.side) {
      ui.t += dt; ui.tab += dt; const e = clamp(ui.t / OPEN.head, 0, 1); V.turn = V.narrow ? 0 : ui.side * e * e * (3 - 2 * e); const t = ui.t - OPEN.head * .85, a = OPEN.grow, b = a + OPEN.fade, c = b + OPEN.frame, d = c + OPEN.cool;
      const phase = t < b ? "tiles" : t < c || ui.tab < TAB ? "frame" : t < d ? "cool" : "on"; if (ui.phase !== phase) { ui.phase = phase; $("panel").setAttribute("data-phase", phase); } if (t < b + .2 && !calm) tiles(t); lay();
    } else if (ui.shut > 0) { ui.shut = Math.max(0, ui.shut - dt); V.turn = V.narrow ? 0 : ui.closing * ui.shut / OPEN.head; }
  }

  /* ---------- S7: the chart ---------- */
  const map = { yaw: .5, tilt: .5, zoom: 1, pick: "saltern", mid: [0, 0, 0], tab: "data", marks: new Set(), w: 0, h: 0, spots: [], drag: null };
  function chart(open, quick) {
    if (open === ui.chart) return; if (open && S.mode === "jump") return tell("Eyes ahead during a jump."); if (open && ui.side) side(which(), true);
    ui.chart = open; $("chart").hidden = !open; press(); if (!open) refresh();
    if (open) { const o = F.orderOf(S); map.pick = S.course || (o.system !== S.system && S.crates ? o.system : F.SYSTEMS.find((s) => s.id !== S.system && F.lightYears(S.system, s.id) <= F.JUMP.reach).id); map.mid = F.system(S.system).at.map((v, i) => (v + F.system(map.pick).at[i]) / 2); map.tab = "data"; column(); card(); drawMap(); sound.open(); refresh(); const b = $("card").querySelector("button"); (b.disabled ? $("column").querySelector(".foot button") : b).focus({ preventScroll: true }); }
    else if (!quick) stage.focus({ preventScroll: true });
  }
  function column() {
    const s = F.system(map.pick), box = $("column"), l = F.lightYears(S.system, s.id), data = (a, b) => h("p", {}, h("span", { text: a }), h("span", { text: b })); empty(box);
    const tab = (id, word) => h("button", { type: "button", role: "tab", "aria-selected": String(map.tab === id), click: () => { map.tab = id; column(); $("column").querySelector("[aria-selected=true]").focus({ preventScroll: true }); } }, word);
    const inside = map.tab === "data" ? [h("p", { class: "full", text: s.note }), data("SUN:", s.sun.toUpperCase()), data("DISTANCE:", s.id === S.system ? "YOU ARE HERE" : l.toFixed(2) + " LIGHT YEARS"), data("IN REACH:", l <= F.JUMP.reach ? "YES" : "NO"), data("PEOPLE:", s.people), data("TRADE:", s.trade.toUpperCase()), data("BERTHS:", s.home ? "YES" : "NO")]
      : map.tab === "suns" ? F.SYSTEMS.map((q) => { const d = F.lightYears(S.system, q.id); return h("button", { type: "button", class: (q.id === map.pick ? "on" : "") + (d > F.JUMP.reach ? " far" : ""), "data-sun": q.id, click: () => { choose(q.id); [...$("column").querySelectorAll("[data-sun]")].find((e) => e.getAttribute("data-sun") === q.id).focus({ preventScroll: true }); } }, h("span", { text: (map.marks.has(q.id) ? "* " : "") + q.name }), h("span", { text: q.id === S.system ? "HERE" : d.toFixed(1) + "ly" })); })
        : [data("ORANGE LINE", "Your course"), data("BLUE RING", "The sun you chose"), data("POLE", "Height over the plane"), data("GREY LINE", "One jump apart"), data("DRAG, ARROWS", "Turn the chart"), data("WHEEL, - +", "Nearer, farther")];
    for (const e of [h("div", { class: "title" }, h("b", { text: "REEDS" }), h("span", {}, W.clock(S.clock), h("small", { text: "9 REED, YEAR 212" }))), h("p", { class: "line" }, h("span", { text: "ORDERS DELIVERED" }), h("span", { text: `${S.done.length} OF ${F.ORDERS.length}` })), h("div", { class: "picks", role: "tablist", "aria-label": "Chart" }, tab("data", "DATA"), tab("suns", "SUNS"), tab("key", "KEY")), h("h2", { text: title(s.name) }), h("div", { class: "data" }, inside), h("div", { class: "foot" }, h("button", { type: "button", click: () => { choose(S.system); } }, "WHERE YOU ARE"), h("button", { type: "button", click: () => chart(false) }, "CLOSE"))]) box.appendChild(e);
  }
  function choose(id) { map.pick = id; map.mid = [...F.system(id).at]; column(); card(); drawMap(); sound.click(); }
  function card() {
    const s = F.system(map.pick), l = F.lightYears(S.system, s.id), box = $("card"), can = s.id !== S.system && l <= F.JUMP.reach, data = (a, b) => h("p", {}, h("span", { text: a }), h("span", { text: b })); empty(box);
    for (const e of [h("p", { text: s.name }), data("DISTANCE:", l.toFixed(2) + "LY"), data("SUN:", s.sun.toUpperCase()), data("PEOPLE:", s.people), data("TRADE:", s.trade.toUpperCase()), data("BERTHS:", s.home ? "YES" : "NO"), h("div", { class: "do" }, h("button", { type: "button", disabled: !can, click: () => { act("course", s.id); column(); card(); drawMap(); [...$("column").querySelectorAll(".foot button")].pop().focus({ preventScroll: true }); } }, icon("turn"), h("span", { text: !can ? (s.id === S.system ? "You are here" : "Too far") : S.course === s.id ? "Course set" : "Set course" })), h("button", { type: "button", click: () => { map.mid = [...s.at]; map.zoom = 1.6; drawMap(); } }, icon("chart"), h("span", { text: "Look from near" })), h("button", { type: "button", "aria-pressed": String(map.marks.has(s.id)), click: () => { if (!map.marks.delete(s.id)) map.marks.add(s.id); column(); card(); drawMap(); [...$("card").querySelectorAll("button")].pop().focus({ preventScroll: true }); } }, icon("mark"), h("span", { text: map.marks.has(s.id) ? "Forget it" : "Remember it" })))]) box.appendChild(e);
  }
  /* A point of the chart, in light years, on the page. */
  function onMap(p) { const x = p[0] - map.mid[0], y = p[1] - map.mid[1], z = p[2] - map.mid[2], c = Math.cos(map.yaw), s = Math.sin(map.yaw), x2 = x * c - z * s, z2 = x * s + z * c, ct = Math.cos(map.tilt), st = Math.sin(map.tilt), far = 17 / map.zoom, depth = far + z2 * ct - y * st, k = map.h * 1.15 / Math.max(1, depth); return [map.w * (V.narrow ? .5 : .38) + x2 * k, map.h * .52 - (y * ct + z2 * st) * k, depth, k]; }
  const DUST = (() => { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: 90 }, () => [(r() - .5) * 46, (r() - .5) * 9, (r() - .5) * 46, r()]); })();
  function drawMap() {
    const c = $("suns"), r = $("map").getBoundingClientRect(), k = V.k, g = c.getContext("2d"); map.w = r.width; map.h = r.height; c.width = Math.round(r.width * k); c.height = Math.round(r.height * k); g.setTransform(k, 0, 0, k, 0, 0); const back = g.createLinearGradient(0, 0, 0, map.h); back.addColorStop(0, "#1c1712"); back.addColorStop(.3, "#17171a"); back.addColorStop(1, "#0c0c10"); g.fillStyle = back; g.fillRect(0, 0, map.w, map.h);
    const seg = (a, b, color, wide, dash) => { if (a[2] < 2 || b[2] < 2) return; g.strokeStyle = color; g.lineWidth = wide; g.setLineDash(dash || []); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]); }, plane = -4, size = Math.max(11, map.h * .0165);
    for (let i = -24; i <= 24; i += 2) { seg(onMap([i, plane, -24]), onMap([i, plane, 24]), "#60687028", 1); seg(onMap([-24, plane, i]), onMap([24, plane, i]), "#60687028", 1); }
    for (const [i, a] of DUST.entries()) { const p = onMap(a); if (p[2] < 2) continue; if (a[3] < .55) { const b = DUST[(i + 1) % DUST.length], q = onMap(b); if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 24) seg(p, q, "#9098a026", 1, [6, 6]); } g.fillStyle = ["#787878", "#686868", "#c8b830", "#a83028"][a[3] > .9 ? 2 : a[3] > .85 ? 3 : i % 2]; g.beginPath(); g.arc(p[0], p[1], Math.min(4.5, 3 * p[3] / 40 + 1), 0, 7); g.fill(); }
    const all = F.SYSTEMS.map((s) => ({ s, p: onMap(s.at), f: onMap([s.at[0], plane, s.at[2]]) }));
    for (const a of all) for (const b of all) if (a.s.id < b.s.id && F.lightYears(a.s.id, b.s.id) <= F.JUMP.reach) seg(a.p, b.p, "#90a0a060", 1.2);
    for (const { p, f, s } of all) { seg(p, f, s.id === map.pick ? "#40c0c0b0" : "#58909080", 1.4); g.fillStyle = "#187878"; g.beginPath(); g.ellipse(f[0], f[1], Math.max(3, .2 * f[3]), Math.max(1.4, .2 * f[3] * Math.sin(map.tilt)), 0, 0, 7); g.fill(); }
    if (S.course) { const a = onMap(F.system(S.system).at), b = onMap(F.system(S.course).at); seg(a, b, "#f8880040", 11); seg(a, b, "#f88800", 3.4); }
    map.spots = [];
    for (const { s, p } of all.sort((a, b) => b.p[2] - a.p[2])) {
      if (p[2] < 2) continue; const r2 = clamp(.17 * p[3], 4, 15), color = { yellow: "#f0f020", orange: "#f09030", blue: "#58a8f8", red: "#f02828", white: "#e0e8f8" }[s.sun], far = F.lightYears(S.system, s.id) > F.JUMP.reach; map.spots.push([s.id, p[0], p[1], r2]);
      if (s.id === map.pick) { g.strokeStyle = "#18e0e0"; g.lineWidth = 2.6; g.beginPath(); g.ellipse(p[0], p[1], 34, 19, 0, 0, 7); g.stroke(); g.fillStyle = "#f89018"; g.beginPath(); for (const [x, y] of [[0, -20], [-13, -46], [0, -54], [13, -46]]) g.lineTo(p[0] + x, p[1] + y); g.fill(); }
      g.globalAlpha = far ? .55 : 1; g.fillStyle = color; g.beginPath(); g.arc(p[0], p[1], r2, 0, 7); g.fill(); if (map.marks.has(s.id)) { g.strokeStyle = "#f8f8f8"; g.lineWidth = 1.5; g.strokeRect(p[0] - r2 - 5, p[1] - r2 - 5, r2 * 2 + 10, r2 * 2 + 10); } g.font = `${size}px "Wheelhouse", sans-serif`; g.fillStyle = s.id === S.system || s.id === S.course ? "#f89018" : "#b8b8b8"; g.fillText(s.id === S.system ? s.name + " - YOU" : s.name, p[0] + r2 + 9, p[1] + size * .4); g.globalAlpha = 1;
    }
    const p = onMap(F.system(map.pick).at), cw = Math.max(V.narrow ? 200 : 230, map.w * .244), right = p[0] + 58 + cw < map.w; $("card").style.setProperty("--cx", clamp(right ? p[0] + 58 : p[0] - 58 - cw, 4, Math.max(4, map.w - cw - 4)) + "px"); $("card").style.setProperty("--cy", clamp(p[1] - map.h * .3, map.h * .1, Math.max(map.h * .1, map.h - (V.narrow ? 236 : 320))) + "px");
  }

  /* ---------- the menu of the berth ---------- */
  function menu(force) {
    const open = S.mode === "down" && S.unload === null && !ui.chart, box = $("menu"); ui.menu = open; const key = [open, S.crates, S.order, S.over, S.course, ui.line].join(); if (!force && key === ui.menuKey) { box.hidden = !open || Boolean(ui.side); return; }
    ui.menuKey = key; box.hidden = !open || Boolean(ui.side); if (!open) return; const had = box.contains(document.activeElement); empty(box); const o = F.orderOf(S), g = F.guide(S), port = F.home(S), done = S.crates === 0;
    const say = ui.line || (S.over ? "BOTH ORDERS DELIVERED" : done ? `${S.whole} OF ${o.crates} CRATES WHOLE` : `${S.crates} CRATES ABOARD`), small = (pic, word, f) => h("button", { type: "button", "aria-label": word, title: word, click: f }, icon(pic));
    for (const e of [h("header", {}, icon("port"), h("span", { text: port.name })), h("p", { text: say }), ...(S.over ? S.done.map((d) => h("p", { text: `${d.goods}: ${d.whole} OF ${d.crates}, ${F.minutes(d.time)}` })) : []), h("div", { class: "icons" }, small("tank", "Tank", () => { ui.line = "TANK FULL"; }), small("hull", "Hull", () => { ui.line = "SKIN AND HULL MENDED"; }), small("crate", "Orders", () => openAt("left", "orders")), small("chart", "Chart", () => chart(true))), h("button", { type: "button", class: "long" + (g.id === "takeoff" ? "" : " on"), click: go }, g.id === "takeoff" ? "THE NEXT STEP" : g.button.toUpperCase()), h("button", { type: "button", class: "long" + (g.id === "takeoff" ? " on" : ""), click: () => act("takeOff") }, "TAKE OFF")]) box.appendChild(e);
    if (had) box.querySelector(".long").focus({ preventScroll: true });
  }

  /* ---------- the strip ---------- */
  function press() { for (const [id, on] of [["left", ui.side < 0], ["right", ui.side > 0], ["chart", ui.chart]]) document.querySelector(`[data-act=${id}]`).setAttribute("aria-expanded", String(on)); }
  const put = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  function refresh() {
    let g = F.guide(S); const low = S.mode === "hover"; if (ui.chart) g = S.course === map.pick || $("card").querySelector("button").disabled ? { id: "chart-close", say: S.course ? `The course is set: ${title(F.system(S.course).name)}.` : "Choose a sun within eight light years.", button: "Close the chart" } : { id: "chart-set", say: `${title(F.system(map.pick).name)} is ${F.lightYears(S.system, map.pick).toFixed(2)} light years away.`, button: "Set course" };
    put($("say"), now < hush.until ? hush.text : g.say); put($("go"), g.button); $("go").setAttribute("aria-disabled", String(Boolean(g.wait)));
    if (g.id !== lastGuide) { lastGuide = g.id; if (now >= hush.until) $("live").textContent = g.say; }
    put(document.querySelector("[data-hold=slow] span"), low ? "Down" : "Slower"); put(document.querySelector("[data-hold=fast] span"), low ? "Up" : "Faster"); document.querySelector("[data-act=legs]").setAttribute("aria-pressed", String(S.legs || S.mode === "down"));
    S.news = S.crates > 0 && ui.seen <= S.order ? 1 : 0; if (ui.side < 0 && ui.page.left === "orders") ui.seen = S.order + 1;
    for (const f of live) f(); menu();
    const newest = S.log[S.log.length - 1]; if (newest && newest !== lastLog) { const first = lastLog === null; lastLog = newest; ui.line = ""; if (!first) { if (/^Bump|belly|mark:/.test(newest.text)) sound.thud(); else if (/whole|yours|Down/.test(newest.text)) sound.good(); else sound.line(); } if (ui.side > 0 && ui.page.right === "log") build(true); }
  }

  /* ---------- hands ---------- */
  function hold() {
    const k = (a) => (keys.has(a) ? 1 : 0), panel = ui.side !== 0 || ui.chart; let x = 0, y = 0;
    if (!panel) { x = k("arrowright") - k("arrowleft"); y = k("arrowup") - k("arrowdown"); if (stick.on) { x = x || stick.x; y = y || stick.y; } }
    return { x, y, fast: Math.max(k("w"), pressed.fast ? 1 : 0, S.t < pulse.fast ? 1 : 0), slow: Math.max(k("s"), pressed.slow ? 1 : 0, S.t < pulse.slow ? 1 : 0) };
  }
  const KEYS = { a: "align", t: "next", g: "legs", b: "ask", q: "left", e: "right", m: "chart", j: "jump" };
  function keydown(e) {
    const on = e.target, inBar = on.closest && on.closest(".site-bar"), key = e.key.toLowerCase(), own = on === stage || on === document.body;
    if (inBar || e.ctrlKey || e.metaKey || e.altKey || key === "tab" || key === "shift") return;
    if (key === "enter") { if (own && !e.repeat) { e.preventDefault(); go(); } else if (own && F.guide(S).hold) { e.preventDefault(); go(); } return; }
    if (key === "escape") { if (ui.chart) { e.preventDefault(); chart(false); } else if (ui.side) { e.preventDefault(); side(which()); } else if (S.mode === "jump") act("jump"); return; }
    if (key.startsWith("arrow")) {
      if (ui.chart) { e.preventDefault(); turnMap(key === "arrowleft" ? -.12 : key === "arrowright" ? .12 : 0, key === "arrowup" ? .08 : key === "arrowdown" ? -.08 : 0); return; }
      if (ui.side) { e.preventDefault(); const tab = on.getAttribute && on.getAttribute("role") === "tab", list = [...$("sheet").querySelectorAll(tab && /left|right/.test(key) ? "[role=tab]" : "button")].filter((b) => !b.disabled), i = list.indexOf(on), to = list[(i + (/right|down/.test(key) ? 1 : -1) + list.length) % list.length]; if (to) to.focus({ preventScroll: false }); return; }
      e.preventDefault(); keys.add(key); return;
    }
    if (key === "w" || key === "s") { keys.add(key); return; } if (e.repeat) return;
    if (KEYS[key]) { act(KEYS[key]); return; } if ("1234".includes(key)) { act("share", Number(key) - 1); return; }
    if (key === "+" || key === "=" || key === "-") { if (ui.chart) { map.zoom = clamp(map.zoom * (key === "-" ? .85 : 1.18), .5, 3); drawMap(); } else act("range", key === "-" ? -1 : 1); }
  }
  function turnMap(yaw, tilt) { map.yaw += yaw; map.tilt = clamp(map.tilt + tilt, .08, 1.4); drawMap(); }
  /* What a finger can touch on the dashboard itself. */
  function touched(x, y) {
    const d = W.back("dash", x, y); if (d) { const [a, b] = d; if (S.mode !== "hover" && a > 1165 && a < 1250 && b > 846 && b < 1016) return ["throttle", b]; if (S.mode !== "hover" && a > 840 && a < 1074 && b > 1006 && b < 1040) return ["range", a]; if (Math.hypot(a - 706, b - 819) < 40) return ["align"]; if (!V.narrow && a > 1470 && a < 1604 && b > 840 && b < 1000) return ["share", clamp(Math.floor((a - 1472) / 32.5), 0, 3)]; if (!V.narrow && a > 80 && a < 432 && b > 770 && b < 1030) return ["next"]; }
    if (!V.narrow) { const t = W.back("top", x, y); for (const [i, [cx, cy]] of W.icons.entries()) if (Math.hypot(t[0] - cx, t[1] - cy) < 26) return ["panel", [["left", "nearby"], ["left", "orders"], ["right", "home"], ["right", "log"], ["right", "cargo"], ["right", "energy"]][i]]; }
    return null;
  }
  const where = (e) => { const r = $("view").getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function wire() {
    window.addEventListener("keydown", keydown); window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase())); window.addEventListener("blur", () => { keys.clear(); pressed.fast = pressed.slow = false; });
    const hud = $("hud"); let lever = false;
    hud.addEventListener("pointerdown", (e) => {
      const [x, y] = where(e), hit = touched(x, y); hud.setPointerCapture(e.pointerId); stage.focus({ preventScroll: true }); e.preventDefault();
      if (hit) { const [what, v] = hit; if (what === "throttle") { lever = true; stick.id = e.pointerId; set(v); } else if (what === "range") { const i = clamp(Math.round((v - 860) / 48.5), 0, 4); S.range = 1000 * 2 ** i; sound.click(); refresh(); } else if (what === "panel") openAt(...v); else act(what, v); return; }
      Object.assign(stick, { on: true, x: 0, y: 0, id: e.pointerId, x0: x, y0: y }); const s = $("stick"); s.hidden = false; s.style.left = x + "px"; s.style.top = y + "px"; s.style.setProperty("--x", "0px"); s.style.setProperty("--y", "0px");
    });
    const set = (b) => { if (S.mode === "fly") S.throttle = clamp((1006.5 - b) / 150.7, 0, 1); };
    hud.addEventListener("pointermove", (e) => { if (e.pointerId !== stick.id) return; const [x, y] = where(e); if (lever) { const d = W.back("dash", x, y); set(d[1]); return; } if (!stick.on) return; const dx = x - stick.x0, dy = y - stick.y0; stick.x = clamp(dx / 90, -1, 1); stick.y = clamp(-dy / 90, -1, 1); $("stick").style.setProperty("--x", stick.x * 42 + "px"); $("stick").style.setProperty("--y", -stick.y * 42 + "px"); });
    for (const t of ["pointerup", "pointercancel"]) hud.addEventListener(t, (e) => { if (e.pointerId !== stick.id) return; lever = false; stick.on = false; stick.x = stick.y = 0; stick.id = null; $("stick").hidden = true; });
    for (const b of [...document.querySelectorAll("[data-hold]"), $("go")]) {
      const what = () => (b === $("go") ? F.guide(S).hold : b.getAttribute("data-hold"));
      b.addEventListener("pointerdown", () => { const w = what(); if (w) { pressed[w] = true; held = true; } }); for (const t of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(t, () => { pressed.fast = pressed.slow = false; });
      b.addEventListener("click", () => { if (held) { held = false; return; } if (b === $("go")) go(); else pulse[what()] = S.t + .45; }); b.addEventListener("contextmenu", (e) => { if (held) e.preventDefault(); });
    }
    for (const b of document.querySelectorAll("[data-act]")) b.addEventListener("click", () => act(b.getAttribute("data-act")));
    $("sound").addEventListener("click", () => sound.toggle()); $("again").addEventListener("click", again);
    const suns = $("suns");
    suns.addEventListener("pointerdown", (e) => { suns.setPointerCapture(e.pointerId); map.drag = { x: e.clientX, y: e.clientY, far: 0 }; });
    suns.addEventListener("pointermove", (e) => { const d = map.drag; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.far += Math.abs(dx) + Math.abs(dy); d.x = e.clientX; d.y = e.clientY; if (d.far > 5) turnMap(-dx * .006, dy * .005); });
    suns.addEventListener("pointerup", (e) => { const d = map.drag; map.drag = null; if (!d || d.far > 5) return; const r = suns.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, least = 30; for (const [id, a, b] of map.spots) { const l = Math.hypot(a - x, b - y); if (l < least) { least = l; best = id; } } if (best) choose(best); }); suns.addEventListener("pointercancel", () => { map.drag = null; });
    suns.addEventListener("wheel", (e) => { e.preventDefault(); map.zoom = clamp(map.zoom * Math.exp(-e.deltaY * .0012), .5, 3); drawMap(); }, { passive: false });
    window.addEventListener("resize", resize);
  }
  function resize() { const r = $("view").getBoundingClientRect(); W.size(Math.max(280, Math.round(r.width)), Math.max(240, Math.round(r.height)), Math.min(window.devicePixelRatio || 1, 2) * quality); lay(); if (ui.chart) drawMap(); }

  /* ---------- the loop ---------- */
  let frozen = false, beat = 0, slow = 0;
  /* A slow computer gets fewer pixels, then no glow, then fewer pixels again. */
  function ease(ms) { if (frozen || document.hidden || ms > 400) return; slow = slow * .95 + ms * .05; if (slow < 42) return; slow = 0; if (quality < .8 && V.shine) V.shine = false; else if (quality > .6) { quality = quality > .8 ? .75 : .55; resize(); } }
  function step(time) {
    last = now; now = time; const dt = clamp((now - last) / 1000, 0, .1); if (last) ease(now - last); turnHead(dt);
    if (!frozen && !ui.chart) for (let left = dt; left > 0; left -= 1 / 60) F.step(S, Math.min(left, 1 / 60), hold()); /* time stands still while the chart covers the window */
    S.meter = (S.meter || S.shares.map((v) => v * 3)).map((v, i) => v + (S.shares[i] * 3 - v) * Math.min(1, dt * (calm ? 60 : 4)));
    if (now - beat > 100 || now < beat) { beat = now; refresh(); } sound.follow(); if (!ui.chart) W.draw(S, ui);
  }
  W.start({ world: $("world"), hud: $("hud") }); wire(); resize(); refresh();
  if (document.fonts) Promise.all(["Wheelhouse", "Wheelhouse Figures"].map((f) => document.fonts.load(`20px "${f}"`))).catch(() => {});
  const loop = (t) => { window.requestAnimationFrame(loop); step(t); }; window.requestAnimationFrame(loop);
  stage.focus({ preventScroll: true }); /* the keys work from the first moment, without a click */

  window.WHEELHOUSE = {
    get S() { return S; }, F, W, ui, map, act, go, side, chart, choose, openAt, step, hold, refresh, drawMap, build, hand: () => { ui.still = true; V.turn = ui.side; lay(); tiles(ui.t - OPEN.head * .85); W.draw(S, ui); },
    /* For captures: time stops, and the state is what the script says. */
    freeze(on = true) { frozen = on; if (on) { quality = 1; V.shine = true; resize(); } }, set(change) { Object.assign(S, change); W.draw(S, ui); refresh(); }, later(s, h2) { for (let t = 0; t < s; t += 1 / 60) F.step(S, 1 / 60, h2); },
  };
})();
