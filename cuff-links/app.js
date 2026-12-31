/* FOOTPATH — a homage to the wrist map of a 2019 game: its screens, the map under the sight, keys, pointer, sound.
   Positions are in style.css, measured on frames of 1920 × 1080. Time moves only through step(). */
"use strict";

(() => {
  const T = TEXTS, P = TRIP, R = RELIEF, I = ICONS;
  const $ = (id) => document.getElementById(id);
  const NS = "http://www.w3.org/2000/svg", TAU = Math.PI * 2;
  const place = (id) => T.places.find((p) => p.id === id), errand = (id) => T.errands.find((e) => e.id === id), xy = (p) => [p.x, p.y];
  const media = window.matchMedia("(prefers-reduced-motion: reduce)"), narrow = window.matchMedia("(max-width: 900px), (max-aspect-ratio: 11/10)");
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

  /* ---- a node from a description; "button.name" gives class names ---- */
  function h(tag, attrs, ...kids) {
    const [name, ...cls] = tag.split("."), svg = name === "svg" || h.svg, e = svg ? document.createElementNS(NS, name) : document.createElement(name), was = h.svg;
    if (attrs?.class) cls.push(attrs.class);
    if (cls.length) e.setAttribute("class", cls.join(" "));
    if (name === "button") e.setAttribute("type", "button");
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || (v === false && !k.startsWith("aria-")) || k === "class") continue;
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k === "key" || k === "nav") e.setAttribute(`data-${k}`, v);
      else e.setAttribute(k, v === true && !k.startsWith("aria-") ? "" : String(v));
    }
    h.svg = svg;
    for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) e.append(typeof kid === "object" ? kid : String(kid));
    h.svg = was;
    return e;
  }
  const S = {
    screen: "map", phase: "idle", errand: null, load: null, points: [], trip: null, reports: [], done: [], stones: 0, given: 0,
    grade: { care: 0, pace: 0, load: 0, way: 0 }, pick: null, chosen: null, from: "map", fast: false, still: false, calm: media.matches, sound: false, clock: 0, shown: 0,
    view: { x: 1920, y: 1010, zoom: .85, turn: 0, tilt: .35, sx: 0, sy: 0 }, goal: null, relief: null, focus: null, plan: null, ready: false, light: {},
  };
  const draw = ([tag, attrs, ...kids]) => { const was = h.svg; h.svg = true; const e = h(tag, attrs, ...kids.flat(0).filter(Boolean).map(draw)); h.svg = was; return e; };
  const icon = (name, cls) => draw(I.icon(name, cls));
  const cap = (k) => h("kbd.cap", {}, k);
  const pad = (n, len, dot = 0) => { const s = n.toFixed(dot).padStart(len, "0"), k = s.search(/[1-9]|0(\.|$)/); return [k > 0 ? h("i.zero", {}, s.slice(0, k)) : null, s.slice(Math.max(0, k))]; };

  /* ---- sound: a few short tones of our own, off until asked for ---- */
  const audio = { ctx: null };
  function tone(freq, len = .07, gain = .05, type = "sine", to = freq, wait = 0) {
    if (!S.sound || !audio.ctx) return;
    const c = audio.ctx, t = c.currentTime + wait, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + .02);
  }
  const sounds = {
    move: () => tone(1240, .035, .022), ok: () => { tone(620, .09, .05); tone(930, .16, .04, "sine", 940, .05); }, no: () => tone(190, .12, .05, "triangle", 150),
    point: () => tone(880, .1, .05, "sine", 1180), step: () => tone(120 + 20 * (S.clock % 2), .03, .035, "triangle", 70), ask: () => { tone(520, .22, .045, "sine", 500); tone(780, .3, .035, "sine", 760, .1); },
    row: () => tone(700 + 90 * S.shown, .08, .04), seal: () => { for (const [i, f] of [523, 659, 784, 1046].entries()) tone(f, .7, .035, "sine", f, i * .07); },
  };
  function setSound(on) {
    S.sound = on; $("sound").setAttribute("aria-pressed", on);
    if (on) { try { audio.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); audio.ctx.resume?.(); } catch { S.sound = false; } }
    sounds.ok();
  }
  const say = (text) => { $("said").textContent = text; };

  /* ---- the state of things ---- */
  const load = () => S.load || { back: [], left: [], right: [], hands: [], shelf: [] };
  const target = () => S.errand && place(errand(S.errand).to);
  const missing = () => (S.errand ? errand(S.errand).must.filter((id) => !P.has(load(), id)) : []);
  const closed = () => { const p = S.points[S.points.length - 1], t = target(); return !!t && S.points.length > 1 && p[0] === t.x && p[1] === t.y; };
  function replan() { S.plan = S.points.length > 1 ? P.route(S.relief, S.points, load()) : null; }
  const metres = (a, b) => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]));
  const here = () => (S.trip ? S.trip.pos : xy(place(S.phase === "arrived" ? errand(S.errand).to : "home")));
  const everything = () => S.done.length === T.errands.length;

  function take(id) {
    S.errand = id; S.load = P.shelf(errand(id)); S.points = [xy(place("home"))]; S.phase = "taken"; S.trip = null; S.plan = null; S.chosen = errand(id).must[0];
    sounds.ok(); go("load");
  }
  /* The load is settled at the shelf; on the way it stays as it is. */
  const packing = () => S.phase === "taken" || S.phase === "packed";
  function packed() {
    if (missing().length) return refuse(`Still on the shelf: ${missing().map((id) => T.things[id].name).join(", ")}`);
    S.phase = "packed"; replan(); sounds.ok(); go("draw");
  }
  function setOff() {
    if (!closed()) return refuse(`The route does not reach ${target().name} yet`);
    S.trip = P.start(S.relief, errand(S.errand), load(), S.points, S.light[S.errand]); S.phase = "walking"; S.still = false; S.fast = false;
    sounds.ok(); go("walk"); say(`On the way to ${target().name}. ${Math.round(S.trip.plan.d)} metres.`);
  }
  function arrive() { S.phase = "arrived"; sounds.seal(); R.lift(S.relief, ...xy(target()), 330); go("desk"); say(`You are at ${target().name}.`); }
  function handOver() {
    const r = P.report(S.trip); S.report = r; S.reports.push(r); S.stones += r.n; S.given += r.given;
    for (const k in r.points) S.grade[k] += r.points[k];
    if (!S.done.includes(S.errand)) S.done.push(S.errand);
    S.shown = S.calm ? r.rows.length + 2 : 0; S.clock = 0; sounds.ok(); go("report");
  }
  function home() {
    S.trip = null; S.errand = null; S.load = null; S.points = []; S.plan = null; S.phase = "idle"; S.pick = null; glide({ ...xyView(place("home")), zoom: .85, turn: 0, tilt: .35 });
    go("map");
  }
  function refuse(text) { say(text); sounds.no(); S.word = text; hud(); render(); S.word = ""; return false; }
  const xyView = (p) => ({ x: p.x, y: p.y });

  /* ---- moving between screens ---- */
  function go(screen, focus = null) {
    if (screen === "menu" && ["map", "draw", "walk"].includes(S.screen)) S.from = S.screen;
    S.screen = screen; S.focus = focus;
    if (screen === "errands") { S.pick = S.errand || (T.errands.find((e) => !S.done.includes(e.id)) || T.errands[0]).id; frameBoth(); }
    if (screen === "map") glide(S.trip ? {} : { ...xyView(place("home")), zoom: .85, tilt: .35, turn: 0 });
    if (screen === "draw") frameLeg();
    if (screen === "walk" && S.trip) glide({ x: S.trip.pos[0], y: S.trip.pos[1], zoom: 1.15, tilt: .75, turn: ahead(xy(place("home")), xy(target())) });
    if (screen === "report" || screen === "desk" || screen === "record") glide({ x: here()[0], y: here()[1], zoom: 1, tilt: .6, turn: 0 });
    render(true); fit(); wake();
  }
  function back() {
    const to = { errands: "map", load: "map", draw: "map", menu: S.from, system: "menu", record: S.phase === "reported" ? null : "map", walk: null, map: null }[S.screen];
    if (S.screen === "record" && S.phase === "reported") return home();
    if (to) { sounds.move(); go(to === "menu" ? "menu" : resume(to)); }
  }
  /* The screen that goes with what is going on, for whoever comes back from a menu. */
  const resume = (to) => (S.phase === "walking" ? "walk" : S.phase === "arrived" ? "desk" : to);
  function forward() { return S.phase === "taken" ? go("load") : S.phase === "packed" ? go("draw") : S.phase === "walking" ? go("walk") : S.phase === "arrived" ? go("desk") : go("errands"); }

  /* ---- the view ---- */
  function glide(goal) { S.goal = { ...S.view, ...S.goal, ...goal }; if (S.calm) { Object.assign(S.view, pickView(S.goal)); S.goal = null; } dirty = true; wake(); }
  const pickView = ({ x, y, zoom, turn, tilt }) => ({ x: R.clamp(x, 0, R.W), y: R.clamp(y, 0, R.H), zoom: R.clamp(zoom, .32, 3), turn, tilt: R.clamp(tilt, 0, 1.05) });
  const now = () => S.goal || S.view;
  function frameBoth() {
    const a = place("home"), b = place(errand(S.pick).to), box = narrow.matches ? [300, 200] : [560, 420];
    const zoom = Math.min(box[0] / Math.max(60, Math.abs(a.x - b.x)), box[1] / Math.max(60, Math.abs(a.y - b.y)), 1.1) * (narrow.matches ? 2.1 : 1);
    glide({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, zoom, turn: 0, tilt: .3 });
  }
  /* While drawing and walking the house one goes to is up, so the card never lies over the way ahead. */
  const ahead = (from, to) => { const t = Math.atan2(to[1] - from[1], to[0] - from[0]) + Math.PI / 2, was = now().turn; return was + Math.atan2(Math.sin(t - was), Math.cos(t - was)); };
  function frameLeg() { const p = S.points[S.points.length - 1] || xy(place("home")); glide({ x: p[0], y: p[1], zoom: .95, tilt: .5, turn: ahead(xy(place("home")), xy(target())) }); }
  const TILTS = [0, .35, .75, 1];
  const map = {
    closer: () => glide({ zoom: now().zoom * 1.3 }), farther: () => glide({ zoom: now().zoom / 1.3 }),
    turnL: () => glide({ turn: now().turn - Math.PI / 8 }), turnR: () => glide({ turn: now().turn + Math.PI / 8 }),
    tilt: () => glide({ tilt: TILTS[(TILTS.findIndex((t) => t >= now().tilt - .01) + 1) % TILTS.length] }), centre: () => glide({ x: here()[0], y: here()[1] }),
    pan(dx, dy) { const v = now(), k = 1 / v.zoom, c = Math.cos(v.turn), s = Math.sin(v.turn), dv = dy / Math.cos(v.tilt); glide({ x: v.x + (dx * c - dv * s) * k, y: v.y + (dx * s + dv * c) * k }); },
  };

  /* ---- drawing the route ---- */
  function point(p = [now().x, now().y]) {
    if (closed()) return refuse("The route is closed. Take a point back to change it");
    const t = target(), last = S.points[S.points.length - 1];
    if (Math.hypot(p[0] - t.x, p[1] - t.y) < Math.max(45, 26 / S.view.zoom)) p = xy(t);
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 10) return refuse("Move the sight first");
    S.points.push(p); replan(); sounds.point();
    const l = S.plan.legs[S.plan.legs.length - 1];
    say(`Point ${S.points.length - 1}. ${Math.round(l.d)} metres, climbs ${Math.round(l.up)}, ${Math.round(l.min)} minutes, water ${l.water.toFixed(1)}.${closed() ? " The route is closed." : ""}`);
    S.focus = closed() ? "setoff" : "point"; glide({ x: p[0], y: p[1] }); render(); wake();
  }
  function undo() { if (S.points.length < 2) return sounds.no(); S.points.pop(); replan(); sounds.move(); const p = S.points[S.points.length - 1]; S.focus = "point"; glide({ x: p[0], y: p[1] }); render(); }
  function follow() {
    const way = S.relief.trails.find((t) => t.to === target().id).line, out = [way[0]];
    let run = 0;
    for (let i = 1; i < way.length; i++) { run += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]); if (run > 55 || i === way.length - 1) { out.push(way[i]); run = 0; } }
    S.points = out; replan(); sounds.ok(); S.focus = "setoff"; glide({ x: target().x, y: target().y }); render();
    say(`The old trail: ${Math.round(S.plan.d)} metres, ${Math.round(S.plan.min)} minutes.`);
  }

  /* ---- parts shared by the screens ---- */
  const act = (key, label, k, fn, more = {}) => h("button.act", { key, onclick: fn, ...more }, k ? cap(k) : null, h("span", {}, label));
  const head = (...cols) => h("div.head", { "aria-hidden": "true" }, cols.map((c) => h("span", {}, c)));
  const heading = (text, cls = "") => h(`h3.mark${cls}`, {}, text);
  const portrait = (id) => draw(I.bust(T.people[id]));
  const bar = (label, share, value) => h("div.stat", {}, h("span", {}, label), h("b", { style: `--v:${R.clamp(share, 0.02, 1).toFixed(3)}` }), h("em.sr-only", {}, value));

  function task() {
    const e = S.errand && errand(S.errand), steps = { idle: everything() ? "Every house has what it needed. Walk any of them again." : "Choose an errand.", taken: "Choose what to carry, and where.", packed: closed() ? "Set off." : `Draw a way to ${target()?.name}.`, walking: `Walk to ${target()?.name}.`, arrived: "Hand the load over.", reported: "Read the thanks." };
    return h("div.task", {}, e ? h("p", {}, icon("errand"), `[Errand ${e.id}] ${e.name}`) : null, h("p.step", {}, h("i.box"), S.word || steps[S.phase]));
  }
  const tabs = () => h("nav.tabs", { "aria-label": "Screens of the wrist link" }, [["load", "Load", "load"], ["errands", "Errands", "errand"], ["record", "Record", "cairn"], ["system", "System", "system"]].map(([id, label, i]) => h("button", { key: `tab-${id}`, "aria-label": label, title: label, disabled: id === "load" && !packing(), onclick: () => go(id) }, icon(i))));
  const controls = (extra) => h("div.ctrl", { role: "group", "aria-label": "Map" },
    h("div", {}, h("button", { key: "farther", onclick: map.farther, "aria-label": "Zoom out" }, cap("−")), h("button", { key: "closer", onclick: map.closer, "aria-label": "Zoom in" }, cap("+")), h("span", {}, "Zoom out/zoom in")),
    h("div", {}, h("button", { key: "turnL", onclick: map.turnL, "aria-label": "Turn left" }, cap("Q")), h("button", { key: "turnR", onclick: map.turnR, "aria-label": "Turn right" }, cap("E")), h("span", {}, "Turn the relief")),
    h("div", {}, h("button", { key: "tilt", onclick: map.tilt }, cap("T"), h("span", {}, "Tilt the relief"))),
    h("div", {}, h("button", { key: "centre", onclick: map.centre }, cap("C"), h("span", {}, "Centre on you"))), extra ? h("div", {}, extra) : null);
  function dests() {
    const at = here(), show = T.places.filter((p) => metres(at, xy(p)) > 4 || S.phase === "arrived");
    return h("div.dests", { role: "group", "aria-label": "Places" }, h("i.line"), draw(["svg", { viewBox: "0 0 24 240", class: "strand", preserveAspectRatio: "none" }, ["path", { d: "M12 0C4 40 20 70 12 110S6 160 13 176 8 204 12 240" }], ["path", { d: "M14 0C22 50 6 80 13 118S18 150 11 172 15 210 12 236" }]]),
      show.map((p, i) => h("div.dest", { style: `--i:${i}`, class: S.errand && target() === p ? "on" : null }, h("span.far", {}, `${metres(at, xy(p))} m`),
        h("button", { key: `to-${p.id}`, "aria-label": `Show ${p.name}`, onclick: () => { S.focus = `to-${p.id}`; sounds.move(); glide(xyView(p)); } }, h("i.ring", {}, icon(p.icon)), h("span.tag", {}, h("span.face", {}, portrait(p.who)), h("span", {}, p.name))))));
  }

  /* ---- the screens ---- */
  const screens = {
    map() {
      const w = P.weigh(load()), first = S.phase === "idle" ? ["Choose an errand", "Enter"] : S.phase === "taken" ? ["Choose the load", "Enter"] : ["Draw the way", "Enter"];
      const stats = [["Pace on the flat", R.pace(0, 0, 0, w.share) / 90, `${Math.round(R.pace(0, 0, 0, w.share))} m a minute`], ["Balance", 1 - w.sway / 100, w.word], ["Footing on stone", .78 - .3 * w.share, ""], ["Wading", P.has(load(), "waders") && S.load ? .9 : .4, ""], ["Steep ground", P.has(load(), "rope") && S.load ? .9 : .35, ""],
        ["Breath", 1, "full"], ["Weight you can carry", 1 - w.share, `${w.kg} of ${P.MOST} kg`], ["Frail things safe", S.load ? 1 - Math.min(1, w.crushed.length * .5 + w.tipping.length * .5) : 1, ""], ["Relay cover", S.relief ? S.relief.cover.reduce((a, c) => a + (c === 2), 0) / S.relief.cover.length : .2, ""], ["Houses reached", S.done.length / 3, `${S.done.length} of 3`]];
      const must = S.errand ? errand(S.errand).must.filter((id) => P.has(load(), id)).length : 0;
      return { title: "Relief/Errands", body: [
        h("div.sub", {}, h("h2", {}, T.region)), task(), tabs(), act("menu", "Open menu", "M", () => go("menu"), { class: "openmenu" }), controls(),
        h("div.strip", {}, h("b", {}, "You"), h("i.aim")),
        h("div.card", {}, h("div.acts", {}, act("next", ...first, forward), act("tab2", "Look at the errands", null, () => go("errands"), { hidden: S.phase === "idle" }), act("desk", "Your record", null, () => go("record"))),
          h("div.sums", {}, h("span", {}, icon("errand"), "Load for the errand", h("b", {}, `×${must}`)), h("span", {}, icon("load"), "Other things", h("b", {}, `×${w.count - must}`))),
          h("div.stats", {}, stats.map((s) => bar(...s)))), dests()] };
    },
    menu() {
      const items = [["load", "Load", "Check and move what you carry.", "load"], ["errands", "Errands", "See who waits for what.", "errand"], ["record", "Record", "Stones, and who put them there.", "cairn"], ["system", "System", "Sound, motion, start over.", "system"]].filter(([id]) => id !== "load" || packing());
      return { title: "Relief/Errands", body: [strand(), h("div.menu", { role: "group", "aria-label": "Menu" }, items.map(([id, name, about, i], k) => h("button.item", { key: `menu-${id}`, nav: true, style: `--k:${k}`, onclick: () => { sounds.ok(); go(id); } }, icon(i), h("span.name", {}, name), h("span.about", {}, about)))),
        h("div.side", {}, h("p", {}, cap("↵"), "Select"), act("back", "Back to the map", "Esc", back)), dests()], focus: `menu-${items[0][0]}` };
    },
    errands() {
      const e = errand(S.pick), free = T.errands.filter((x) => x.id !== S.pick && !S.done.includes(x.id)), over = T.errands.filter((x) => x.id !== S.pick && S.done.includes(x.id)), mine = S.errand === S.pick && S.phase !== "idle";
      const kg = P.sum(e.must), size = (s) => e.must.filter((id) => T.things[id].size === s).length, w = P.weigh(load());
      const row = (x) => h("button.row.errand", { key: `errand-${x.id}`, nav: true, "aria-pressed": x.id === S.pick, onclick: () => { S.pick = x.id; S.focus = `errand-${x.id}`; sounds.move(); frameBoth(); render(); } }, icon("errand"), h("i.no", {}, x.id), h("span.name", {}, `${x.name}: ${place(x.to).name}`), h("span.num", {}, `≈${20 + 8 * x.must.length + 70}`), h("span.num", {}, `${P.sum(x.must).toFixed(1)}kg`));
      const group = (cls, name, list, i) => [h(`div.group.${cls}`, {}, icon(i), h("span", {}, name), h("b", {}, `x${list.length}`)), ...list.map(row)];
      const st = S.phase === "arrived" ? 2 : S.phase === "walking" ? 1 : 0;
      return { title: "Errands", body: [
        h("div.list.errandlist", {}, head("NO", "NAME", "STONES", "WEIGHT"), group("blue", "Open", free, "errand"), group("green", "Chosen", [e], "tick"), over.length ? group("grey", "Handed over", over, "cairn") : null),
        h("button.big", { key: "take", onclick: () => (mine ? forward() : take(e.id)), disabled: !mine && (S.phase === "walking" || S.phase === "arrived") }, cap("↵"), h("span", {}, mine ? "Go on with this errand" : S.done.includes(e.id) ? "Walk it again" : "Take this errand")),
        h("ol.steps", {}, ["Chosen", "On the way", "Handed over"].map((s, i) => h("li", { class: i === st ? "on" : null, "aria-current": i === st ? "step" : null }, s))),
        h("p.tagline", {}, e.tag), h("div.why", {}, h("p", {}, e.why), h("p", {}, `For ${T.people[place(e.to).who].name}. In a straight line: ${metres(xy(place("home")), xy(place(e.to)))}\u00a0m.`)),
        controls(), h("div.tray", { "aria-label": "What it adds" }, h("div", {}, ["S", "M", "L"].map((s) => h("span", {}, h("i.size", {}, s), h("em", { class: size(s) ? null : "zero" }, size(s) ? `${w.count ? w.count : 0}(+${size(s)})` : "0")))), h("div.sum", {}, icon("weight"), h("em", {}, `${w.kg.toFixed(1)}(+${kg.toFixed(1)}) kg`))), dests()], focus: "take" };
    },
    load() {
      const l = load(), w = P.weigh(l), e = errand(S.errand), t = T.things[S.chosen], at = P.where(l, S.chosen);
      const move = (slot) => { const why = P.refuse(l, S.chosen, slot); if (why) return refuse(why); if (P.put(l, S.chosen, slot)) sounds.ok(); S.focus = `thing-${S.chosen}`; changed(); };
      const row = (id) => {
        const x = T.things[id], on = id === S.chosen, slot = P.where(l, id);
        return h("div.thing", { class: on ? "on" : null }, h("button.row", { key: `thing-${id}`, nav: true, "aria-pressed": on, "aria-label": `${x.name}, ${x.kg} kg, size ${x.size}${x.frail ? ", frail" : ""}. ${T.slots.find((s) => s.id === slot).name}`,
          onclick: () => { if (S.chosen !== id) { S.chosen = id; sounds.move(); S.focus = `thing-${id}`; return render(); } move(slot === "shelf" ? best(l, id) : "shelf"); } },
        h("i.kind", { class: e.must.includes(id) ? "must" : null }, icon(x.tool ? "system" : e.must.includes(id) ? "errand" : "load")), h("span.name", {}, x.name), x.frail ? icon("frail", "i frail") : null, h("i.size", {}, x.size), h("span.num", {}, x.kg.toFixed(1))),
        on ? h("div.moves", { role: "group", "aria-label": `Move ${x.name} to` }, h("em", {}, "Move to"), T.slots.map((s, i) => h("button", { key: `move-${s.id}`, title: s.name, "aria-label": s.name, "aria-pressed": s.id === slot, disabled: !!P.refuse(l, id, s.id), onclick: () => move(s.id) }, icon(s.icon), cap(i + 1))), slot === "back" ? [h("button", { key: "up", "aria-label": "Higher on the back", title: "Higher", onclick: () => { P.lift(l, id, 1) ? sounds.move() : sounds.no(); S.focus = `thing-${id}`; changed(); } }, "▲"), h("button", { key: "lower", "aria-label": "Lower on the back", title: "Lower", onclick: () => { P.lift(l, id, -1) ? sounds.move() : sounds.no(); S.focus = `thing-${id}`; changed(); } }, "▼")] : null) : null);
      };
      const groups = T.slots.filter((s) => l[s.id].length || s.id === "shelf").map((s) => [h(`div.group.${s.id === "shelf" ? "green" : "blue"}`, {}, icon(s.icon), h("span", {}, s.name), h("b", {}, `x${l[s.id].length}`)), ...(s.id === "back" ? [...l.back].reverse() : l[s.id]).map(row), l[s.id].length ? null : h("p.empty", {}, "Empty")]);
      const warn = [...w.crushed.map((c) => `${T.things[c.id].name}: ${c.kg.toFixed(1)} kg on top of it`), ...w.tipping.map((id) => `${T.things[id].name} does not stay level there`), Math.abs(w.lean) > 1.5 ? `${Math.abs(w.lean).toFixed(1)} kg more on the ${w.lean > 0 ? "right" : "left"}` : null, w.middle > 1.9 ? "Heavy things sit high" : null].filter(Boolean);
      const lack = missing().length;
      return { title: "Load", body: [task(),
        h("div.figure", { "aria-hidden": "true" }, draw(I.carrier(l, R.clamp(w.lean * 1.4, -14, 14), S.chosen))),
        h("div.list.things", {}, head("NAME", "SIZE", "WEIGHT"), groups),
        h("div.below", {}, h("button.big.ghost", { key: "ask", onclick: () => { for (const id of e.must) if (!P.has(l, id)) P.put(l, id, "back"); P.arrange(l); sounds.ok(); S.focus = "confirm"; changed(); }, hidden: !lack }, cap("L"), h("span", {}, "Load what is asked for")),
          h("button.big.ghost", { key: "confirm", onclick: packed, "aria-disabled": lack ? "true" : null, class: lack ? "off" : null }, cap("↵"), h("span", {}, lack ? `${plural(lack, "thing")} still missing` : "Ready: draw the way"))),
        h("button.act.arrange", { key: "arrange", onclick: () => { P.arrange(l); sounds.ok(); changed(); } }, cap("A"), h("span", {}, "Arrange the load")),
        h("div.details", {}, head("DETAILS"), draw(I.picture(S.chosen)), h("h3", {}, t.name), h("div.meter", {}, icon("weight"), h("span", {}, "Weight"), h("em", {}, `${t.kg.toFixed(1)}kg`), h("b", { style: `--v:${(t.kg / 16).toFixed(2)}` })),
          h("div.meter.swing", { class: w.word === "steady" ? null : "bad" }, icon("walk"), h("span", {}, "Balance of it all"), h("em", {}, w.count ? w.word : "nothing yet"), h("b", { style: `--v:${(1 - w.sway / 100).toFixed(2)}` })),
          h("p", {}, t.about), warn.length ? h("ul.warn", {}, warn.map((x) => h("li", {}, x))) : null,
          h("div.who", {}, portrait(target().who), h("small", {}, target().name), h("b", {}, T.people[target().who].name), h("span", {}, icon("errand"), e.name)))], focus: lack ? "ask" : "confirm" };
    },
    draw() {
      const p = S.plan, light = S.light[S.errand], shut = closed(), n = S.points.length - 1, last = p && p.legs[p.legs.length - 1];
      return { title: "Draw the Way", body: [h("div.sub", {}, h("h2", {}, T.region)), task(), tabs(), controls(act("follow", "Follow the old trail", "O", follow)),
        h("div.strip", {}, h("b", { id: "under" }, under()), h("i.aim")),
        h("div.card.small", {}, h("div.acts", {}, shut ? act("setoff", "Set off", "Enter", setOff) : act("point", "Set a point", "Enter", () => point()), act("undo", "Take back", "⌫", undo, { disabled: n < 1 }), shut ? null : act("aim", `Look at ${target().short}`, null, () => { S.focus = "point"; glide(xyView(target())); render(); })),
          h("div.sums", {}, h("span", {}, last ? `Leg ${n}` : "No point yet", h("b", {}, last ? `${Math.round(last.d)} m` : "—")), h("span", {}, "Left, in a line", h("b", {}, `${shut ? 0 : metres(S.points[n], xy(target()))} m`))),
          last ? h("p.leg", {}, `climbs ${Math.round(last.up)} m · steepest ${Math.round(Math.atan(last.steep) * 57.3)}° · water ${last.water ? `${last.water.toFixed(1)} m deep` : "none"}`) : h("p.leg", {}, "Move the relief under the sight, or click the ground.")),
        h("div.tray.way", { "aria-label": "The whole route" }, h("div", {}, h("span", {}, h("i.size", {}, "m"), h("em", {}, p ? Math.round(p.d) : 0)), h("span", {}, h("i.size", {}, "↑"), h("em", {}, p ? Math.round(p.up) : 0)), h("span", { class: p && p.min > light ? "bad" : null }, h("i.size", {}, icon("sun")), h("em", {}, `${p ? Math.round(p.min) : 0}/${light} min`)), h("span", { class: p && p.breath > 78 ? "bad" : null }, h("i.size", {}, icon("breath")), h("em", {}, p ? `-${Math.round(p.breath)}` : 0))), profile()), dests()], focus: shut ? "setoff" : "point" };
    },
    walk() {
      const t = S.trip, e = t.event, left = Math.max(0, Math.round(t.plan.d - t.d));
      const cost = (n, name) => h("em", { class: n > 0 ? "minus" : n < 0 ? "plus" : "nil" }, n > 0 ? `-${n}` : n < 0 ? `+${-n}` : "0", h("small", {}, name));
      return { title: "On the Way", body: [h("div.sub", {}, h("h2", {}, T.region)), task(), tabs(), controls(),
        h("div.strip", { class: e ? "ask" : null }, h("b", {}, e ? T.events[e.kind].title : "You"), h("em", { id: "left" }, `${left} m to ${target().name}`), h("i.aim")),
        e ? h("div.card.event", { role: "group", "aria-label": T.events[e.kind].title }, h("p", {}, T.events[e.kind].text(e)), h("div.answers", {}, P.options(t, e).map((o, i) => h("button.answer", { key: `answer-${i}`, nav: true, disabled: !!o.tool, onclick: () => choose(o.id) }, cap(i + 1), h("span", {}, T.answers[o.id]), o.tool ? h("em.lack", {}, `no ${T.things[o.tool].name.toLowerCase().replace("folding ", "")}`) : [h("em", {}, `${o.min}`, h("small", {}, "min")), cost(o.breath, "breath"), cost(o.harm, "load")]))))
          : h("div.card.small", {}, h("div.acts", {}, act("stop", S.still ? "Walk on" : "Stop", "Space", () => { S.still = !S.still; S.focus = "stop"; sounds.move(); render(); wake(); }), act("fast", S.fast ? "Slower" : "Faster", "F", () => { S.fast = !S.fast; S.focus = "fast"; sounds.move(); render(); }, { "aria-pressed": S.fast })), h("div.sums", {}, h("span", {}, "Underfoot", h("b", { id: "foot" }, foot())), h("span", {}, "Load", h("b", {}, t.w.word)))),
        h("div.tray.way", { "aria-label": "The rest of the route" }, h("div", {}, h("span", {}, h("i.size", {}, "m"), h("em", { id: "gone" }, `${Math.round(t.d)}/${Math.round(t.plan.d)}`)), h("span", {}, h("i.size", {}, icon("sun")), h("em", { id: "spent" }, `${Math.round(t.min)}/${t.light} min`))), profile()), dests()], focus: e ? "answer-0" : "stop" };
    },
    desk() {
      const p = target(), who = T.people[p.who];
      return { title: "Hand Over", small: p.name, body: [h("div.optionshead", {}, icon("house"), "At the door"),
        h("div.buttons", {}, [["hand", "Hand the load over", `${T.things[errand(S.errand).must[0]].name} for ${who.name}.`, handOver], ["see", "Look at your record", "Stones, and who put them there.", () => go("record")]].map(([key, name, about, fn]) => h("button.option", { key, nav: true, onclick: fn }, h("span", {}, name), h("small", {}, about)))),
        h("p.mid", {}, S.trip.load && `${plural(P.carried(S.trip.load).length, "piece")}, ${Math.round(S.trip.whole)}% whole`),
        h("div.client", {}, heading(who.job), portrait(p.who), h("small", {}, p.name), h("b", {}, who.name), heading("Errand", ".two"), h("p", {}, `Asked for: ${errand(S.errand).must.length}`), h("p", {}, `Brought: ${P.carried(S.trip.load).filter((id) => !T.things[id].tool).length}`), h("p", {}, `On the way: ${Math.round(S.trip.min)} min`))], focus: "hand" };
    },
    report() {
      const r = S.report, full = r.rows.length + 2, n = r.rows.slice(0, S.shown).reduce((a, x) => a + x.n, 0), sealed = S.shown >= r.rows.length + 1, who = T.people[place(r.errand.to).who];
      return { title: "Results", body: [
        h("div.rhead", {}, icon("errand"), h("small", {}, `Errand ${r.errand.id} / ${place(r.errand.to).name}`), h("h2", {}, r.errand.name), h("em", {}, `#${S.done.length}/3`)),
        h("div.table", {}, head("DETAILS", "STONES"), h("ul", {}, r.rows.map((x, i) => h("li", { class: `${x.good ? "good" : ""}${i < S.shown ? "" : " wait"}`, }, h("span", {}, x.name), h("em", {}, x.value), h("b.pill", {}, icon("cairn"), x.n)))),
          h("h3", {}, "The way"), h("p", {}, "Walked, and climbed", h("em", {}, `${r.metres}m +${r.up}m`)), h("h3", {}, "Left for others"), h("p", {}, "Stones you put on a cairn", h("em", {}, r.given))),
        h("div.rate", {}, heading("How it went"), h("i.arrow", {}, h("b", { style: `--v:${sealed ? 1 : 0};--w:${r.score / 100}` }))), seal(r, sealed),
        h("div.sumup", {}, heading("Stones for this errand"), h("i.arrow.blue", {}, icon("cairn"), h("em", {}, n ? `+${n}` : ""))),
        h("div.from", {}, heading(`On your cairn, from ${who.name.split(" ")[0]}`), h("p", {}, icon("cairn"), h("em", {}, pad(S.shown >= full ? r.n : 0, 4)))),
        h("p.quote", { class: S.shown >= full ? null : "wait" }, `“${who.thanks}”`),
        act("next", S.shown < full ? "Skip" : "Next", "Enter", () => { if (S.shown < full) { S.shown = full; sounds.seal(); return render(); } S.phase = "reported"; sounds.ok(); go("record"); }, { class: "next" })], focus: "next" };
    },
    record() {
      const total = Object.values(S.grade).reduce((a, b) => a + b, 0), rank = T.ranks.find(([n]) => total >= n)[1], by = (id) => S.reports.filter((r) => r.errand.to === id).reduce((a, r) => a + r.n, 0), sum = (k) => S.reports.reduce((a, r) => a + r[k], 0);
      const lines = [["Stones on your cairn", S.stones], ["From the three houses", S.stones, "blue"], ["Left for other walkers", S.given, "green"], ["Walked", [(sum("metres") / 1000).toFixed(1), "km"]], ["Pieces handed over", sum("pieces")], ["Weight handed over", [Math.round(sum("kg")), "kg"]]];
      const after = S.phase === "reported";
      return { title: "Record", body: [h("div.optionshead", {}, icon("cairn"), "All"),
        h("div.list.thanks", {}, head("HOUSE", "STONES"), T.places.slice(1).map((p) => h("div.row.fixed", { class: after && target() === p ? "on" : null }, icon(p.icon), h("span.name", {}, p.name), icon("cairn"), h("span.num", {}, by(p.id)))), S.reports.length ? null : h("p.empty", {}, "No stone yet. Hand something over.")),
        h("h2.you", {}, "You"), h("div.badge", {}, draw(plate()), h("small", {}, "Walker"), h("em", {}, pad(total, 3)), h("b", {}, rank)), rose(),
        h("dl.totals", {}, lines.map(([k, v, cls]) => h("div", { class: cls }, h("dt", {}, k), h("dd", {}, Array.isArray(v) ? [v[0], h("small", {}, `[${v[1]}]`)] : v)))),
        everything() && after ? h("p.end", {}, "Lamps, bees and an hour. Hollow Reach is one valley again.") : null,
        act("home", after ? "Walk home" : S.phase === "arrived" ? "Back to the door" : "Back to the map", after ? "Enter" : "Esc", () => (after ? home() : go(resume("map"))), { class: "next" })], focus: "home" };
    },
    system() {
      const items = [["sound", S.sound ? "Sound: on" : "Sound: off", "Short tones of our own.", () => { setSound(!S.sound); render(); }], ["calm", S.calm ? "Motion: calm" : "Motion: full", "Calm shows each stop of the walk and no movement.", () => { S.calm = !S.calm; sounds.ok(); render(); wake(); }], ["keys", "Keys", "Everything the keyboard does.", () => keys(true)], ["again", "Start over", "Empty the cairn and the record.", () => { Object.assign(S, { reports: [], done: [], stones: 0, given: 0, grade: { care: 0, pace: 0, load: 0, way: 0 } }); S.relief.cover.fill(0); cover(); home(); say("Everything starts again."); }]];
      return { title: "System", body: [h("div.options", {}, items.map(([key, name, about, fn]) => h("button.option", { key, nav: true, onclick: () => { S.focus = key; fn(); } }, h("span", {}, name), h("small", {}, about)))), act("back", "Back", "Esc", () => go("menu"), { class: "next" })], focus: "sound" };
    },
  };
  const best = (l, id) => ["back", "hands", "left", "right"].find((s) => !P.refuse(l, id, s)) || "back";
  /* The load changed: the route costs something else now, and the walk has not begun. */
  function changed() { if (missing().length) S.phase = "taken"; replan(); render(); hud(); }
  function choose(id) { if (!P.answer(S.trip, id)) return sounds.no(); sounds.ok(); S.focus = "stop"; say(`${T.answers[id]}. Breath ${Math.round(S.trip.breath)}, load ${Math.round(S.trip.whole)} percent.`); S.still = false; render(); hud(); wake(); }

  function under() {
    const v = now(), r = S.relief; if (!r) return "";
    const deep = r.depth(v.x, v.y), deg = Math.round(Math.atan(r.grade(v.x, v.y)) * 57.3), what = deep > .1 ? `Water, ${deep.toFixed(1)} m deep` : r.stony(v.x, v.y) > .5 ? "Stone" : r.height(v.x, v.y) < 45 ? "Low ground" : "Meadow";
    const p = T.places.find((q) => Math.hypot(q.x - v.x, q.y - v.y) < 45);
    return `${p ? p.name : what} · ${deg}° · ${Math.round(r.height(v.x, v.y))} m`;
  }
  function foot() { const t = S.trip, s = t.samples[Math.min(t.i, t.samples.length - 1)]; return s.depth > .12 ? "water" : R.hard(s) === 2 ? "steep" : s.stone > .5 ? "stone" : Math.abs(s.slope) > .2 ? "slope" : "meadow"; }
  /* The height along the route, coloured by how hard each metre is. */
  function profile() {
    const s = (S.trip ? S.trip.plan : S.plan)?.samples, colours = ["#2f9fe0", "#d8d820", "#ee3344"], w = 460, hh = 46;
    if (!s) return h("p.empty", {}, "The height of the way shows here.");
    const all = s.reduce((a, p) => a + p.d, 0), lo = Math.min(...s.map((p) => p.z)), hi = Math.max(lo + 40, ...s.map((p) => p.z)), y = (z) => hh - 3 - (z - lo) / (hi - lo) * (hh - 8);
    const lines = ["", "", ""]; let d = 0, prev = `0 ${y(s[0].z).toFixed(1)}`, area = `M0 ${hh}L0 ${y(s[0].z).toFixed(1)}`;
    for (const p of s) { d += p.d; const at = `${(d / all * w).toFixed(1)} ${y(p.z).toFixed(1)}`; lines[R.hard(p)] += `M${prev}L${at}`; area += `L${at}`; prev = at; }
    return draw(["svg", { viewBox: `0 0 ${w} ${hh}`, class: "profile", preserveAspectRatio: "none", role: "img", "aria-label": "Height along the route" }, ["path", { d: `${area}L${w} ${hh}z`, fill: "rgba(40,110,150,.3)" }], ...lines.map((l, i) => ["path", { d: l || "M0 0", stroke: colours[i], fill: "none", "stroke-width": 2.6, "vector-effect": "non-scaling-stroke" }]), S.trip ? ["path", { d: "M0 0V46", id: "nowline", stroke: "#c8f8f8", "stroke-width": 2, transform: `translate(${(S.trip.d / S.trip.plan.d * w).toFixed(1)} 0)` }] : null]);
  }
  const strand = () => draw(["svg", { viewBox: "0 0 1500 200", class: "wave", preserveAspectRatio: "none", "aria-hidden": "true" }, ...[["M0 118C120 122 210 78 420 84S760 128 1000 104 1300 120 1500 112", 5, .95], ["M0 122C160 130 230 70 440 82S700 140 980 120 1260 60 1500 100", 2, .5], ["M0 114C140 100 300 104 460 86S800 84 960 130 1280 150 1500 128", 2, .35]].map(([d, w, o]) => ["path", { d, "stroke-width": w, opacity: o }])]);
  /* The seal: rings that wait, then a neon plover under its word. */
  function seal(r, on) {
    const rings = [94, 87, 80, 73, 66].map((k) => ["circle", { cx: 100, cy: 100, r: k, class: "ring" }]);
    const e = draw(["svg", { viewBox: "0 0 200 200", class: on ? "seal on" : "seal", role: "img", "aria-label": on ? r.seal : "Not sealed yet" }, ...(on ? [["circle", { cx: 100, cy: 100, r: 90, class: "neon" }], ["circle", { cx: 100, cy: 100, r: 82, class: "neon thin" }], ["path", { d: I.plover, class: "neon", transform: "translate(26 26) scale(1.12)" }]] : rings), on ? ["text", { x: 100, y: 158, "text-anchor": "middle", class: "word" }] : null]);
    if (on) e.querySelector?.("text")?.append(r.seal);
    return e;
  }
  /* Four sides of a walk, as a rose with facets; the long points grow with the record. */
  function rose() {
    const sides = [["care", "Care of the load", "vase"], ["way", "Hard ground", "roof"], ["load", "Weight", "weight"], ["pace", "Time", "sun"]], top = Math.max(...Object.values(S.grade), 1), c = 200;
    const at = (a, r) => [c + Math.sin(a) * r, c - Math.cos(a) * r].map((v) => v.toFixed(1)).join(" "), out = [], full = [];
    sides.forEach(([k], i) => {
      const a = i * TAU / 4, n = S.grade[k], r = 96 + 10 * Math.min(9, n), inner = 58, best = n && n === top;
      full.push(at(a, 190), at(a + TAU / 8, 70));
      out.push(["path", { d: `M${c} ${c}L${at(a - TAU / 8, inner)}L${at(a, r)}z`, fill: best ? "#7c7c12" : "#0b8a58" }], ["path", { d: `M${c} ${c}L${at(a, r)}L${at(a + TAU / 8, inner)}z`, fill: best ? "#4c4c08" : "#04543a" }]);
    });
    return h("div.rose", { role: "img", "aria-label": sides.map(([k, n]) => `${n} ${S.grade[k]}`).join(", ") }, draw(["svg", { viewBox: "0 0 400 400", "aria-hidden": "true" }, ["path", { d: `M${full.join("L")}z`, class: "outer" }], ...out, ...sides.map(([, , i], k) => ["g", { transform: `translate(${at(k * TAU / 4, 52).replace(" ", ",")}) scale(1.35) translate(-12 -12)` }, ["path", { d: I.sign[i], fill: "#c8f8f0", "fill-rule": "evenodd" }]])]),
      sides.map(([k, name], i) => h("p", { class: `s${i}` }, h("em", {}, pad(S.grade[k], 2)), h("span", {}, name))));
  }
  const plate = () => ["svg", { viewBox: "0 0 460 160", class: "plate", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" }, ["rect", { width: 460, height: 160, fill: "#41505a" }], ["path", { d: "M0 96l90-50 60 34 80-62 70 58 60-22 100 44v62H0z", fill: "#5d6d77" }], ["path", { d: "M0 124l120-34 110 26 120-30 110 22v52H0z", fill: "#2a363e" }], ["path", { d: "M260 0h200v160H260z", fill: "#0a1218", opacity: .55 }], ["g", { transform: "translate(30 -56) scale(.42)" }, ...I.carrier({ back: ["slates", "sugar"], left: ["wax"], right: [], hands: [] }, 0, null).slice(2)]];

  /* ---- the row at the bottom: load, light, breath, weight, stones ---- */
  function hud() {
    const t = S.trip, w = P.weigh(load()), whole = t ? Math.round(t.whole) : 100, breath = t ? t.breath : 100, light = S.errand ? S.light[S.errand] : 0, left = t ? Math.max(0, light - t.min) : light;
    const state = [whole, Math.round(breath), light, Math.round(left), w.kg.toFixed(1), S.stones, S.given, S.screen].join();
    if (state === hud.last) return; hud.last = state;
    const seg = [0, 1, 2, 3].map((i) => h("b", { style: `--v:${R.clamp(breath / 25 - i, 0, 1).toFixed(2)}` }));
    $("hud").replaceChildren(...[
      h("div.g1", {}, icon("vase", "sq"), h("div.red", { "aria-label": `Load ${whole} percent whole` }, h("b", { style: `--v:${whole / 100}` }), h("em", {}, `${whole}/100 %`)), icon("breath", "sq"), h("div.blue", { "aria-label": `Breath ${Math.round(breath)} percent` }, seg)),
      light ? h("div.g2", {}, icon("sun", "sq"), h("div.orange", { "aria-label": `${Math.round(left)} minutes of light` }, h("b", { style: `--v:${R.clamp(left / light, 0, 1).toFixed(2)}` }), h("em", {}, `${Math.round(left)} min`))) : null,
      h("div.g3", { class: w.share > .45 ? "heavy" : null }, icon("weight", "sq"), h("p.now", { "aria-label": `Load ${w.kg.toFixed(1)} kilos` }, h("em", {}, pad(w.kg, 5, 1)), h("small", {}, "kg")), h("p.most", { "aria-label": `Most ${P.MOST} kilos` }, h("em", {}, P.MOST.toFixed(1)), h("small", {}, "kg"))),
      h("div.g4", {}, icon("cairn", "sq"), h("p", { "aria-label": `${S.stones} stones on your cairn` }, h("em", {}, pad(S.stones, 4))), S.given ? [icon("given", "sq"), h("p", { "aria-label": `${S.given} left for others` }, h("em", {}, pad(S.given, 4)))] : null)].filter(Boolean));
  }

  /* ---- writing a screen: everything again, with the focus kept ---- */
  function render(fresh = false) {
    const keep = S.focus || (!fresh && document.activeElement?.getAttribute?.("data-key")) || null;
    const { title, small, body, focus } = screens[S.screen]();
    $("stage").setAttribute("data-screen", S.screen); $("stage").setAttribute("data-phase", S.phase);
    $("title").replaceChildren(...[small ? h("small", {}, small) : null, h("h1", {}, title)].filter(Boolean));
    $("body").replaceChildren(...body.filter(Boolean));
    hud(); S.focus = null;
    const find = (k) => k && $("body").querySelector(`[data-key="${k}"]:not([hidden]):not([disabled])`);
    (find(keep) || find(focus) || find("next"))?.focus({ preventScroll: !fresh || !narrow.matches });
    if (fresh && narrow.matches) window.scrollTo?.(0, 0);
    dirty = true;
  }
  /* What changes at every step of a walk or of the sight, without writing the screen again. */
  function touch() {
    const set = (id, text) => { const e = $(id); if (e && e.textContent !== text) e.textContent = text; };
    if (S.screen === "draw") set("under", under());
    if (S.screen === "walk" && S.trip) {
      const t = S.trip;
      set("left", `${Math.max(0, Math.round(t.plan.d - t.d))} m to ${target().name}`); set("foot", foot()); set("gone", `${Math.round(t.d)}/${Math.round(t.plan.d)}`); set("spent", `${Math.round(t.min)}/${t.light} min`);
      $("nowline")?.setAttribute("transform", `translate(${(t.d / t.plan.d * 460).toFixed(1)} 0)`);
    }
    hud();
  }

  /* ---- the map: ground from relief.js, lines from here ---- */
  let dirty = true, box = { w: 0, h: 0, k: 1 }, image = null, words = null, moving = 0;
  const ratio = () => Math.min(2, window.devicePixelRatio || 1);
  function fit() {
    const r = $("stage").getBoundingClientRect(), g = $("ground").getBoundingClientRect(), n = narrow.matches;
    const rem = n ? Math.max(6.6, Math.min(9, r.width / 52)) : Math.min(r.width / 192, r.height / 108);
    document.documentElement.style.fontSize = `${rem}px`; $("stage").style.setProperty("--tilt", n ? 0 : -8.2e-5 * 10 / rem); $("stage").classList.toggle("narrow", n);
    const b = $("ground").getBoundingClientRect(); box = { w: b.width || g.width, h: b.height || g.height, k: n ? .62 : rem / 10 };
    dirty = true; backdrop(); wake();
  }
  /* The sight in px of the map: where the strip begins. In the list of errands the map sits at the right. */
  function sight() {
    if (narrow.matches) return [box.w / 2, box.h / 2];
    const wide = { errands: [1300, 590], map: [900, 536], draw: [900, 536], walk: [900, 536] }[S.screen] || [900, 536], ox = (box.w - 1920 * box.k) / 2;
    return [ox + wide[0] * box.k, wide[1] * box.k];
  }
  function paint() {
    if (!S.relief || !box.w) return;
    const quality = moving > 0 ? .5 : Math.min(ratio(), 1400 / box.w, 1), w = Math.max(2, Math.round(box.w * quality)), hh = Math.max(2, Math.round(box.h * quality)), c = $("relief"), ctx = c.getContext("2d");
    const shown = !["report", "record", "system", "desk", "load"].includes(S.screen) || S.screen === "report";
    const [sx, sy] = sight(), v = S.view, zoom = v.zoom * box.k;
    if (shown) {
      if (Math.abs(Math.sin((v.turn - S.relief.lit) / 2)) > (moving > 0 ? .3 : .04)) R.paint(S.relief, v.turn); // the light always comes from the upper left
      if (c.width !== w || c.height !== hh || !image) { c.width = w; c.height = hh; image = ctx.createImageData(w, hh); words = new Uint32Array(image.data.buffer); }
      R.draw(S.relief, { ...v, zoom: zoom * quality, sx: sx * quality, sy: sy * quality }, words, w, hh);
      ctx.putImageData(image, 0, 0);
    }
    ink({ ...v, zoom, sx, sy });
  }
  function ink(v) {
    const c = $("ink"), q = ratio(), W = Math.round(box.w * q), H = Math.round(box.h * q), ctx = c.getContext("2d");
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.scale(q, q);
    if (["record", "system", "desk", "load"].includes(S.screen)) return;
    const k = Math.max(.72, box.k * (narrow.matches ? 1.2 : 1)), at = (p, z) => R.project(S.relief, v, p[0], p[1], z);
    const path = (pts) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...at(p)) : ctx.moveTo(...at(p)))); };
    const stroke = (colour, width, dash = []) => { ctx.strokeStyle = colour; ctx.lineWidth = width * k; ctx.setLineDash(dash.map((d) => d * k)); ctx.stroke(); ctx.setLineDash([]); };
    const text = (s, x, y, size = 19, align = "center") => { ctx.font = `${size * k}px "Footpath Text", sans-serif`; ctx.textAlign = align; ctx.shadowColor = "#1070c0"; ctx.shadowBlur = 14 * k; ctx.fillStyle = "#c8f8f8"; ctx.fillText(s, x, y); ctx.fillText(s, x, y); ctx.shadowBlur = 0; };
    const report = S.screen === "report"; ctx.globalAlpha = report ? .35 : S.screen === "menu" ? .45 : 1;
    ctx.lineJoin = "round";
    for (const t of S.relief.trails) { path(t.line); stroke("rgba(96,190,224,.62)", 2); }
    /* rings around the sight, very thin */
    if (S.screen !== "errands" && !report) for (const r of [74, 355]) { ctx.beginPath(); ctx.arc(v.sx, v.sy, r * k, 0, TAU); stroke("rgba(40,120,190,.5)", 1.2); }

    const home = place("home"), you = here();
    if (S.screen === "errands") { const b = place(errand(S.pick).to); path([xy(home), xy(b)]); stroke("rgba(200,224,216,.85)", 2.6); }
    if (S.screen === "draw") scan(ctx, at, v, k);
    if ((S.screen === "draw" || S.screen === "map") && S.points.length > 1) way(ctx, at, k, S.plan.samples, S.points);
    if (S.screen === "draw" && !closed()) {
      const last = S.points[S.points.length - 1], here = [v.x, v.y], len = Math.hypot(here[0] - last[0], here[1] - last[1]);
      if (len > 8) for (const s of R.sample(S.relief, last, here)) dot(ctx, at([s.x, s.y], s.z), 2.4 * k, ["#4fb4ea", "#d8d820", "#ff3a4a"][R.hard(s)]);
    }
    if (S.trip) {
      const t = S.trip; way(ctx, at, k, t.samples, S.points, t.i);
      /* the four vanes: white, and orange when hard ground is near; they turn towards it */
      const next = t.events.find((e) => !e.done && e.i >= t.i && e.kind !== "gust" && e.kind !== "cairn"), s = next && t.samples[next.i], near = s ? 1 - R.clamp((Math.hypot(s.x - t.pos[0], s.y - t.pos[1]) - 20) / 130, 0, 1) : 0;
      if (S.screen === "walk") vanes(ctx, v, k, near, s ? Math.atan2(at([s.x, s.y])[1] - v.sy, at([s.x, s.y])[0] - v.sx) : 0);
    }
    for (const c of T.cairns) { const [x, y] = at([c.x, c.y]); mark(ctx, "cairn", x, y, 18 * k, "#7ccaec"); }
    for (const p of T.places) {
      const [x, y] = at(xy(p)), goal = S.screen === "errands" ? p.id === errand(S.pick).to : S.errand && target() === p;
      if (x < -60 || y < -60 || x > box.w + 60 || y > box.h + 60) continue;
      if (goal) for (const r of [66, 74, 80]) { ctx.beginPath(); ctx.arc(x, y, r * k, 0, TAU); stroke("rgba(50,140,210,.45)", 1.2); }
      if (p.id !== "home" || S.screen !== "map" || S.trip) ring(ctx, x, y, 22 * k, k); mark(ctx, p.icon, x, y, 24 * k, "#7ccaec");
      if (goal) { dot(ctx, [x - 22 * k, y - 23 * k], 13 * k, "#0c2a40"); ctx.beginPath(); ctx.arc(x - 22 * k, y - 23 * k, 12 * k, 0, TAU); stroke("#7ccaec", 1.8); mark(ctx, "errand", x - 22 * k, y - 23 * k, 17 * k, "#a8e4fa"); }
      if (!report && S.screen !== "menu" && !(S.screen === "map" && p.id === "home")) text(S.screen === "errands" && (goal || p.id === "home") ? `${goal ? "To" : "From"}: ${p.name}` : p.name, x, y + 46 * k);
    }
    if (S.screen !== "errands" && S.screen !== "report") arrow(ctx, at(you), k, S.trip ? S.trip.turn - v.turn : -.35);
    else if (S.screen === "errands") arrow(ctx, at(xy(home)), k * .9, -2.6);
    if (S.screen === "draw") { ctx.strokeStyle = "#e8ffff"; ctx.lineWidth = 2 * k; ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; ctx.moveTo(v.sx + Math.cos(a) * 9 * k, v.sy + Math.sin(a) * 9 * k); ctx.lineTo(v.sx + Math.cos(a) * 24 * k, v.sy + Math.sin(a) * 24 * k); } ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  const dot = (ctx, [x, y], r, colour) => { ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
  const paths = {};
  function mark(ctx, name, x, y, size, colour) { const p = (paths[name] ||= new Path2D(I.sign[name])); ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 24, size / 24); ctx.fillStyle = colour; ctx.shadowColor = "#1070c0"; ctx.shadowBlur = 8; ctx.fill(p, "evenodd"); ctx.restore(); }
  function ring(ctx, x, y, r, k) { ctx.strokeStyle = "#7ccaec"; ctx.lineWidth = 3.4 * k; ctx.shadowColor = "#1070c0"; ctx.shadowBlur = 10 * k; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x, y, r, i * TAU / 4 + .16, (i + 1) * TAU / 4 - .16); ctx.stroke(); } ctx.shadowBlur = 0; }
  function arrow(ctx, [x, y], k, turn) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.strokeStyle = "rgba(160,225,250,.8)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(24, 0); ctx.lineTo(0, 24); ctx.lineTo(-24, 0); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = "#e8ffff"; ctx.lineWidth = 3; ctx.beginPath(); for (const a of [-TAU / 4, TAU / 12, TAU * 5 / 12]) { ctx.moveTo(Math.cos(a) * 25, Math.sin(a) * 25); ctx.lineTo(Math.cos(a) * 35, Math.sin(a) * 35); } ctx.stroke();
    ctx.rotate(turn); ctx.fillStyle = "#fff"; ctx.shadowColor = "#3aa0f0"; ctx.shadowBlur = 12; ctx.beginPath(); ctx.moveTo(19, 0); ctx.lineTo(-14, -13); ctx.lineTo(-7, 0); ctx.lineTo(-14, 13); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  /* The route: a pale line, its hard metres in yellow and red, its points as blue discs; what is walked, dotted. */
  function way(ctx, at, k, samples, points, done = 0) {
    const first = S.points[0], colours = ["rgba(206,232,226,.9)", "#d8d820", "#ff3a4a"], spots = [at(first), ...samples.map((s) => at([s.x, s.y], s.z))];
    for (const level of [0, 1, 2]) { ctx.strokeStyle = colours[level]; ctx.lineWidth = (level ? 3.6 : 2.6) * k; ctx.beginPath(); samples.forEach((s, i) => { if (i >= done && R.hard(s) === level) { ctx.moveTo(...spots[i]); ctx.lineTo(...spots[i + 1]); } }); ctx.stroke(); }
    for (let i = 0; i < done; i += 1) dot(ctx, spots[i], 2.6 * k, "#2f86e8");
    if (S.trip) { ctx.strokeStyle = "rgba(206,232,226,.9)"; ctx.lineWidth = 2.6 * k; ctx.beginPath(); ctx.moveTo(...at(S.trip.pos)); if (spots[done + 1]) ctx.lineTo(...spots[done + 1]); ctx.stroke(); }
    else points.forEach((p, i) => { if (i) { const q = at(p); dot(ctx, q, 7.5 * k, "#0d5ea8"); ctx.strokeStyle = "#a8e4fa"; ctx.lineWidth = 2 * k; ctx.stroke(); } });
  }
  /* Marks on the ground around the sight: blue goes, yellow is slow, red is hard. */
  function scan(ctx, at, v, k) {
    const step = 18, n = 7, x0 = Math.round(v.x / step), y0 = Math.round(v.y / step);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const d = Math.hypot(i, j); if (d > n + .3) continue;
      const x = (x0 + i) * step, y = (y0 + j) * step, g = S.relief.grade(x, y), w = S.relief.depth(x, y), level = w > .55 || g > .85 ? 2 : w > .12 || g > .5 ? 1 : 0, [px, py] = at([x, y]);
      ctx.globalAlpha = .85 * (1 - d / (n + 2)); ctx.fillStyle = ["#2f9fe0", "#d8d820", "#ff3a4a"][level]; const s = (level ? 4.4 : 3) * k; ctx.fillRect(px - s / 2, py - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  }
  function vanes(ctx, v, k, near, towards) {
    const turn = near > .05 ? towards : S.calm ? 0 : S.clock * .5, shake = near > .05 && !S.calm ? Math.sin(S.clock * (4 + near * 14)) * .12 * near : 0;
    ctx.save(); ctx.translate(v.sx - 58 * k, v.sy - 62 * k); ctx.scale(k, k); ctx.rotate(turn);
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(R.mix((i - 1.5) * TAU / 4, (i - 1.5) * .85, near) + shake); // a cross that closes towards the hard ground
      ctx.fillStyle = near > .05 ? `rgb(${Math.round(R.mix(248, 250, near))},${Math.round(R.mix(248, 170, near))},${Math.round(R.mix(240, 70, near))})` : "#f8f8f0"; ctx.shadowColor = near > .05 ? "#f0a040" : "#9fd8f0"; ctx.shadowBlur = 8 + 14 * near;
      ctx.beginPath(); ctx.moveTo(6, -2.5); ctx.lineTo(22, -5.5); ctx.lineTo(28, 0); ctx.lineTo(22, 5.5); ctx.lineTo(6, 2.5); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }

  /* ---- behind and in front of the map: a dim place out of focus, a forearm with two lit plates, and long glints
     with split colours. Small canvases, blurred by the style sheet. ---- */
  function backdrop() {
    const kind = ["load"].includes(S.screen) ? "studio" : ["desk"].includes(S.screen) ? "door" : ["report", "record"].includes(S.screen) ? "dark" : "field";
    if (backdrop.kind === kind) return; backdrop.kind = kind; $("stage").setAttribute("data-back", kind);
    const c = $("backdrop"), g = $("glare"), a = c.getContext("2d"), b = g.getContext("2d"), W = 480, H = 270;
    c.width = g.width = W; c.height = g.height = H;
    const quad = (x, pts, colour) => { x.fillStyle = colour; x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.closePath(); x.fill(); };
    const split = (pts, bright, d = 2.2) => { b.globalCompositeOperation = "lighter"; for (const [dx, colour] of [[-d, `rgba(${bright},0,0,1)`], [0, `rgba(0,${bright},0,1)`], [d, `rgba(0,0,${bright},1)`]]) quad(b, pts.map(([x, y]) => [x + dx, y - dx * .6]), colour); };
    let n = 9; const rnd = () => ((n = (n * 16807) % 2147483647) / 2147483647), wash = (...stops) => { const l = a.createLinearGradient(0, 0, 0, H); stops.forEach(([o, col]) => l.addColorStop(o, col)); a.fillStyle = l; a.fillRect(0, 0, W, H); };
    if (kind === "studio") { wash([0, "#1f2a31"], [.72, "#1e2930"], [.8, "#26343c"], [.9, "#3a4a54"], [1, "#46565f"]); return; }
    if (kind === "dark") { wash([0, "#020406"], [1, "#010408"]); quad(b, [[290, 252], [480, 247], [480, 260]], "rgba(10,70,120,.8)"); quad(b, [[350, 266], [480, 264], [480, 270], [350, 270]], "rgba(90,20,20,.5)"); return; }
    if (kind === "door") {
      wash([0, "#0b1a22"], [.5, "#050d14"], [1, "#04090f"]); const l = a.createLinearGradient(0, 0, 150, 60); l.addColorStop(0, "#5b9fb8"); l.addColorStop(.35, "#1d4a5c"); l.addColorStop(1, "rgba(5,14,20,0)"); a.fillStyle = l; a.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) { a.fillStyle = `rgba(90,180,205,${.05 + rnd() * .16})`; const x = rnd() * 260, y = 130 + rnd() * 140; a.fillRect(x, y, 6 + rnd() * 14, 6 + rnd() * 14); }
      quad(a, [[330, 0], [420, 0], [470, 270], [330, 270]], "rgba(16,38,48,.8)"); quad(a, [[430, 10], [480, 30], [480, 230], [452, 220]], "rgba(10,22,30,.9)"); split([[0, 126], [146, 100], [152, 110], [0, 136]], 150, 1.6); return;
    }
    wash([0, "#1c2526"], [.5, "#243032"], [1, "#121b20"]);
    for (let i = 0; i < 900; i++) { a.fillStyle = `rgba(${50 + rnd() * 50},${62 + rnd() * 50},${40 + rnd() * 30},.22)`; a.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 9, 1 + rnd() * 2); }
    quad(a, [[300, 270], [330, 196], [400, 168], [480, 178], [480, 270]], "#26343d"); quad(a, [[330, 270], [360, 214], [420, 196], [480, 206], [480, 270]], "#1a262e"); quad(a, [[180, 270], [190, 236], [260, 224], [320, 214], [330, 270]], "#0a1014");
    split([[0, 48], [128, 6], [176, 0], [214, 0], [0, 62]], 92); split([[66, 270], [130, 238], [158, 230], [166, 250], [112, 270]], 100); split([[294, 238], [308, 200], [328, 204], [314, 250]], 95, 1.6); split([[408, 110], [438, 97], [458, 112], [412, 136]], 72);
  }

  /* ---- time ---- */
  let asked = false, last = 0;
  const WALK = 46; // metres a second on the screen, so a kilometre takes about twenty
  const busy = () => !!S.goal || moving > 0 || (S.screen === "walk" && S.trip && !S.trip.event && !S.trip.done && !S.still) || (S.screen === "report" && S.report && S.shown < S.report.rows.length + 2);
  function wake() { if (!asked) { asked = true; requestAnimationFrame(frame); } }
  function frame(t) {
    asked = false; const dt = Math.min(.1, (t - (last || t)) / 1000 || .016); last = t;
    step(dt); if (busy()) wake(); else last = 0;
  }
  function step(dt) {
    S.clock += dt;
    if (moving > 0) { moving -= dt; if (moving <= 0) dirty = true; }
    if (S.goal) {
      const v = S.view, g = pickView(S.goal), f = 1 - Math.exp(-dt * 9); let off = 0;
      for (const k of ["x", "y", "zoom", "turn", "tilt"]) { const d = g[k] - v[k]; v[k] += d * f; off = Math.max(off, Math.abs(d) * (k === "x" || k === "y" ? v.zoom : 300)); }
      if (off < .6) { Object.assign(v, g); S.goal = null; }
      moving = .12; dirty = true;
    }
    if (S.screen === "walk" && S.trip && !S.trip.event && !S.trip.done && !S.still) {
      const t = S.trip, was = t.i;
      if (S.calm) { wait -= dt; if (wait <= 0) { P.walk(t, S.fast ? 260 : 130); wait = .8; } } else P.walk(t, WALK * dt * (S.fast ? 3 : 1));
      if (t.i !== was) sounds.step();
      if (S.calm) Object.assign(S.view, { x: t.pos[0], y: t.pos[1] }); else { S.view.x = R.mix(S.view.x, t.pos[0], Math.min(1, dt * 5)); S.view.y = R.mix(S.view.y, t.pos[1], Math.min(1, dt * 5)); if (S.goal) { S.goal.x = t.pos[0]; S.goal.y = t.pos[1]; } }
      moving = .12; dirty = true;
      if (t.event) { sounds.ask(); S.focus = "answer-0"; render(); say(`${T.events[t.event.kind].title}. ${T.events[t.event.kind].text(t.event)}`); } else if (t.done) return arrive();
    }
    if (S.screen === "report" && S.shown < S.report.rows.length + 2) { tally += dt; if (tally > .42) { tally = 0; S.shown++; (S.shown > S.report.rows.length ? sounds.seal : sounds.row)(); render(); if (S.shown === S.report.rows.length + 2) say(`${S.report.seal}. ${S.report.n} stones.`); } }
    touch();
    if (dirty && (moving <= 0 || !settled())) { dirty = false; paint(); }
  }
  let wait = 0, tally = 0;
  const settled = () => !S.goal && !(S.screen === "walk" && S.trip && !S.trip.event && !S.still) && moving <= 0;

  /* ---- keys ---- */
  function keys(open) { $("keys").hidden = !open; $("help").setAttribute("aria-pressed", open); if (open) $("close-keys").focus(); else { S.focus = null; render(true); } }
  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function press(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key, low = k.length === 1 ? k.toLowerCase() : k, inBar = !!e.target?.closest?.(".site-bar"), use = (fn) => { e.preventDefault(); fn(); return true; };
    if (!$("keys").hidden) { if (k === "Escape" || low === "h") use(() => keys(false)); return; }
    if (low === "h") return use(() => keys(true));
    if (low === "n") return use(() => { setSound(!S.sound); if (S.screen === "system") render(); });
    if (inBar && (k === "Enter" || k === " " || k === "Tab")) return;
    const click = (key) => { const b = $("body").querySelector(`[data-key="${key}"]:not([disabled]):not([hidden])`); if (b) use(() => b.click()); return !!b; };
    if (ARROWS[k]) {
      const rows = [...$("body").querySelectorAll("[data-nav]:not([disabled])")], i = rows.indexOf(document.activeElement);
      if (rows.length && (k === "ArrowUp" || k === "ArrowDown") && S.screen !== "draw") return use(() => { const j = i < 0 ? 0 : (i + (k === "ArrowDown" ? 1 : -1) + rows.length) % rows.length; rows[j].focus(); sounds.move(); if (S.screen === "load" || S.screen === "errands") rows[j].click(); });
      if (["map", "draw", "walk", "errands"].includes(S.screen)) return use(() => map.pan(ARROWS[k][0] * (e.shiftKey ? 220 : 70) * box.k, ARROWS[k][1] * (e.shiftKey ? 220 : 70) * box.k));
      return;
    }
    if (k === "Escape") return use(back);
    if (k === "Enter" && !document.activeElement?.closest?.("#stage button")) return void (click("take") || click("next") || click("point") || click("setoff") || click("answer-0") || click("hand") || click("home") || click("confirm"));
    if (["map", "draw", "walk", "errands"].includes(S.screen)) {
      const f = { "+": map.closer, "=": map.closer, "-": map.farther, q: map.turnL, e: map.turnR, t: map.tilt, c: map.centre }[low];
      if (f) return use(() => { sounds.move(); f(); });
    }
    if (low === "m" && !["report", "desk"].includes(S.screen)) return use(() => (S.screen === "menu" ? back() : go("menu")));
    if (S.screen === "draw") { if (k === "Backspace" || k === "Delete") return use(undo); if (low === "o") return use(follow); }
    if (S.screen === "walk") { if (/^[1-3]$/.test(k) && S.trip.event) return click(`answer-${k - 1}`); if (k === " " && !S.trip.event) return click("stop"); if (low === "f") return click("fast"); }
    if (S.screen === "load") { if (/^[1-5]$/.test(k)) return click(`move-${T.slots[k - 1].id}`); if (low === "a") return click("arrange"); if (low === "l") return click("ask"); }
  }

  /* ---- pointer on the map: drag moves, wheel and pinch come closer, right button or two fingers turn and tilt ---- */
  const held = new Map(); let gesture = null;
  function pointer(g) {
    const spot = (e) => { const r = g.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, live = () => ["map", "draw", "walk", "errands"].includes(S.screen);
    const shift = (dx, dy) => { const v = S.view, k = 1 / (v.zoom * box.k), c = Math.cos(v.turn), s = Math.sin(v.turn), dv = dy / Math.cos(v.tilt); Object.assign(v, pickView({ ...v, x: v.x - (dx * c - dv * s) * k, y: v.y - (dx * s + dv * c) * k })); S.goal = null; moving = .15; dirty = true; wake(); };
    g.addEventListener("pointerdown", (e) => { if (!live()) return; g.setPointerCapture?.(e.pointerId); held.set(e.pointerId, spot(e)); gesture = { moved: 0, turn: e.button === 2 || e.shiftKey }; });
    g.addEventListener("pointermove", (e) => {
      const was = held.get(e.pointerId); if (!was) return;
      const p = spot(e), dx = p[0] - was[0], dy = p[1] - was[1]; gesture.moved += Math.hypot(dx, dy);
      if (held.size === 2) {
        const other = [...held].find(([id]) => id !== e.pointerId)[1], a = [was[0] - other[0], was[1] - other[1]], b = [p[0] - other[0], p[1] - other[1]];
        Object.assign(S.view, pickView({ ...S.view, zoom: S.view.zoom * Math.hypot(...b) / Math.max(1, Math.hypot(...a)), turn: S.view.turn + Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]) })); S.goal = null; moving = .15; dirty = true; wake();
      } else if (gesture.moved > 5) { if (gesture.turn) { Object.assign(S.view, pickView({ ...S.view, turn: S.view.turn + dx * .006, tilt: S.view.tilt + dy * .004 })); S.goal = null; moving = .15; dirty = true; wake(); } else shift(dx, dy); }
      held.set(e.pointerId, p);
    });
    const up = (e) => {
      if (!held.has(e.pointerId)) return; held.delete(e.pointerId);
      if (e.type === "pointerup" && gesture.moved <= 5 && !gesture.turn && !held.size && S.relief) {
        const [sx, sy] = sight(), p = R.pick(S.relief, { ...S.view, zoom: S.view.zoom * box.k, sx, sy }, ...spot(e));
        if (S.screen === "draw") point(p); else if (S.screen !== "walk") glide({ x: p[0], y: p[1] });
      }
    };
    g.addEventListener("pointerup", up); g.addEventListener("pointercancel", up); g.addEventListener("contextmenu", (e) => e.preventDefault());
    g.addEventListener("wheel", (e) => { if (!live()) return; e.preventDefault(); glide({ zoom: now().zoom * Math.exp(-e.deltaY * .0016) }); }, { passive: false });
  }

  /* ---- first page ---- */
  function cover() { const r = S.relief; R.lift(r, 1740, 1060, 740); if (S.done.length) for (const id of S.done) R.lift(r, ...xy(place(errand(id).to)), 330); }
  function survey() {
    const r = S.relief = R.make(7, T.places), home = place("home");
    for (const e of T.errands) {
      const to = place(e.to), line = R.trail(r, xy(home), xy(to)), l = P.shelf(e); for (const id of e.must) P.put(l, id, "back");
      r.trails.push({ to: to.id, line }); S.light[e.id] = Math.round(P.route(r, line.filter((_, i) => i % 8 === 0 || i === line.length - 1), l).min * 1.35 / 5) * 5 + 10;
    }
    cover(); S.ready = true;
  }
  $("plane").append(h("i.marks", { "aria-hidden": "true" }, Array.from({ length: 11 }, () => h("i"))), h("i.edge", { "aria-hidden": "true" }), h("p.link", { "aria-hidden": "true" }, T.link), h("header", { id: "title" }), h("p.unlinked", {}, "Unlinked"), h("div", { id: "body" }), h("div", { id: "hud", role: "group", "aria-label": "You and your load" }));
  document.addEventListener("keydown", press); pointer($("ground"));
  $("sound").addEventListener("click", () => { setSound(!S.sound); if (S.screen === "system") render(); }); $("help").addEventListener("click", () => keys($("keys").hidden)); $("close-keys").addEventListener("click", () => keys(false));
  window.addEventListener("resize", fit); narrow.addEventListener?.("change", fit); media.addEventListener?.("change", () => { S.calm = media.matches; });
  render(true); fit();
  setTimeout(() => { survey(); render(); dirty = true; fit(); document.fonts?.ready?.then?.(() => { dirty = true; wake(); }); }, 30);
  window.FOOTPATH = { S, go, step, take, point, follow, undo, setOff, choose, handOver, home, map, render, paint, fit, sight, glide, survey, pan: map.pan };
})();
