"use strict";
/* WATCHTOWER, a homage to the light table of the tower in Oblivion (2013).
   One small world behind three screens: drones over a coast, a ship, and what
   a fallen drone sees. Times marked GIF are read on the sequences published by
   scifiinterfaces; the rest is the tribute's own. */
(() => {
  const $ = (id) => document.getElementById(id);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const narrow = window.matchMedia("(max-width: 46rem)");
  const HOLD = 240;            /* ms before the ring appears (GIF) */
  const CUT = 700;             /* ms from the drop to the ship (GIF) */
  const WHITE = 1000;          /* ms the mark stays white (GIF) */
  const VIEWS = ["table", "ship", "drone"];
  const KM = 1.2;              /* kilometres in a block */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad = (n, w = 2) => String(Math.floor(Math.abs(n))).padStart(w, "0");
  const turn = (d) => ((d + 540) % 360) - 180;

  const drone = (n, c, r, state = "patrol") => ({ n, c, r, home: [c, r], state });
  const S = {
    view: "table", power: 0, t: 0, sound: false,
    link: true, linkTime: 0, shore: false, pilot: true, feed: "map", deck: 0, deckTo: 0, deckWay: 0,
    drones: [drone(238, 15.2, 15.6), drone(311, 37, 10.8), drone(274, 12.6, 24.4), drone(205, 24.6, 11.6), drone(219, 21, 21.6), drone(246, 34.6, 25.2), drone(252, 38.4, 25.4), drone(267, 39.2, 29.2), drone(283, 44.6, 20.6), drone(290, 30.6, 28.8), drone(304, 46.2, 28.4), drone(327, 40.6, 17, "sowing"), drone(333, 29.4, 16.4, "sowing")],
    mast: [32.4, 22.6], barges: [[36.4, 27.2], [41.6, 23.4], [33.4, 31.2]],
    next: 0, fallIn: 6000, cursor: [7, 3], shown: 238,
    ring: null, sent: null, cutIn: 0,
    ship: { c: 28.6, r: 23.6, hdg: 70, alt: 33600, pitch: 0, spd: 330, target: null, since: 0, auto: "hold", site: false, turnBy: 0, climbBy: 0 },
    eye: { x: 640, y: 268, phase: "scan", t: 0, who: null },
    pan: 330, clip: { t: 12, way: 1 },
  };
  let say = "", saidBy = "";

  /* ---- helpers for the page: write only what changed ---- */
  const last = new Map();
  const put = (id, name, value) => {
    const key = id + " " + name;
    if (last.get(key) === value) return;
    last.set(key, value);
    if (name === "text") $(id).textContent = value;
    else if (name === "html") $(id).innerHTML = value;
    else if (value == null) $(id).removeAttribute(name);
    else $(id).setAttribute(name, value);
  };
  const show = (id, on) => put(id, "display", on ? null : "none");
  const forget = (...ids) => [...last.keys()].forEach((k) => ids.includes(k.split(" ")[0]) && last.delete(k));
  const tell = (text, by = "") => { say = text; saidBy = by; put("say", "text", text); };

  /* ---- sound: made here, off by default ---- */
  let audio = null, alarmAt = 0;
  function beep(from, to, length, type = "sine", level = 0.06, after = 0) {
    if (!S.sound || !audio) return;
    const o = audio.createOscillator(), v = audio.createGain(), at = audio.currentTime + after;
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + length);
    v.gain.setValueAtTime(0.0001, at);
    v.gain.exponentialRampToValueAtTime(level, at + 0.015);
    v.gain.exponentialRampToValueAtTime(0.0001, at + length);
    o.connect(v).connect(audio.destination);
    o.start(at);
    o.stop(at + length + 0.02);
  }
  const SOUND = {
    on: () => { beep(110, 220, 0.5, "sine", 0.05); beep(330, 660, 0.35, "sine", 0.03, 0.25); },
    touch: () => beep(1250, 1180, 0.05, "sine", 0.03),
    alarm: () => { beep(520, 500, 0.16, "triangle", 0.05); beep(390, 380, 0.2, "triangle", 0.05, 0.19); },
    hold: () => beep(420, 880, 0.22, "sine", 0.05),
    send: () => { beep(660, 1320, 0.18, "sine", 0.05); beep(1320, 1760, 0.22, "sine", 0.04, 0.14); },
    ping: () => beep(1760, 1740, 0.6, "sine", 0.05),
  };

  /* ---- the map ---- */
  const cellOf = (c, r) => [clamp(Math.floor(c / 4), 0, 12), clamp(Math.floor((r - 4) / 4), 0, 6)];
  const cellName = ([i, j]) => "ABCDEFG"[j] + (i + 1);
  const middle = ([i, j]) => [i * 4 + 2, j * 4 + 6];
  const lat = (r) => `${(71.4185 - r * 0.0108).toFixed(5)}'N`;
  const lon = (c) => `${(8.2064 + c * 0.0321).toFixed(5)}'W`;
  const fallen = () => S.drones.find((d) => d.state === "fallen");
  const inCell = (d, cell) => { const [i, j] = cellOf(d.c, d.r); return i === cell[0] && j === cell[1]; };
  const near = (c, r, reach = 1.7) => S.drones.filter((d) => Math.hypot(d.c - c, d.r - r) < reach).sort((a, b) => Math.hypot(a.c - c, a.r - r) - Math.hypot(b.c - c, b.r - r))[0];
  const overShip = (c, r) => Math.hypot(S.ship.c - c, S.ship.r - r) < 2.6;
  const closed = (c, r) => {
    let inside = false;
    for (let i = 0, j = CLOSED.length - 1; i < CLOSED.length; j = i++) {
      const [x1, y1] = CLOSED[i], [x2, y2] = CLOSED[j];
      if ((y1 > r) !== (y2 > r) && c < ((x2 - x1) * (r - y1)) / (y2 - y1) + x1) inside = !inside;
    }
    return inside;
  };
  function toClear(c, r) {                      /* blocks to the nearest open air */
    for (let d = 0.5; d < 30; d += 0.5) for (let a = 0; a < 360; a += 15) {
      const x = c + d * Math.cos(a / 57.3), y = r + d * Math.sin(a / 57.3);
      if (x > 1 && x < 51 && y > 1 && y < 35 && !closed(x, y)) return d;
    }
    return 30;
  }

  function fall(n) {
    if (!S.power || fallen()) return;
    const number = n || [238, 311, 274][S.next++ % 3];
    const d = S.drones.find((x) => x.n === number);
    d.state = "fallen";
    [d.c, d.r] = d.home;
    S.shown = d.n;
    alarmAt = 0;
    tell(`Drone ${d.n} is down in ${cellName(cellOf(d.c, d.r))}. Hold it, then drag it to the ship.`, "fall");
    drawMarks();
  }
  function attend() {
    const d = fallen();
    if (!d) { tell("No drone is down now."); return; }
    S.cursor = cellOf(d.c, d.r);
    S.shown = d.n;
    follow(d.c);
    tell(`Drone ${d.n}, ${cellName(S.cursor)}: ${lat(d.r)}, ${lon(d.c)}. Enter picks up its coordinates.`);
    drawCursor();
  }
  /* pick up, carry, drop: the same three steps for finger, mouse and keys */
  function pick(d) {
    if (d.state !== "fallen") { S.shown = d.n; tell(`Drone ${d.n} is ${d.state === "sowing" ? "sowing" : d.state === "known" ? "waiting for the ship" : "on patrol"}. Nothing to send.`); return false; }
    S.ring = { n: d.n, c: d.c, r: d.r, t: 0 };
    S.shown = d.n;
    SOUND.hold();
    tell(`Coordinates of drone ${d.n} in hand. Take them to the ship in ${cellName(cellOf(S.ship.c, S.ship.r))}.`);
    drawCarry();
    return true;
  }
  function carry(c, r) {
    if (!S.ring) return;
    S.ring.c = clamp(c, 0, 52);
    S.ring.r = clamp(r, 0, 36);
    follow(S.ring.c);
    drawCarry();
  }
  function drop() {
    const held = S.ring;
    if (!held) return false;
    S.ring = null;
    if (!overShip(held.c, held.r)) {
      tell(`Not sent: let go over the ship, in ${cellName(cellOf(S.ship.c, S.ship.r))}.`);
      drawCarry();
      return false;
    }
    const d = S.drones.find((x) => x.n === held.n);
    d.state = "known";
    S.sent = d.n;
    S.cutIn = CUT;
    SOUND.send();
    tell(`Coordinates of drone ${d.n} sent.`);
    drawCarry();
    drawMarks();
    return true;
  }
  const COLOR = { patrol: C.cyan, sowing: C.cream, fallen: C.hot, known: C.hot };
  const place = (c, r) => `translate(${n2(gx(c))} ${n2(gy(r))})`;
  const digits = (n, y, color) => text(0, y, n, 5, color, { a: "middle", "stroke": "#10181b", "stroke-width": 1.6, "paint-order": "stroke", ls: 0.04 });
  function drawMarks() {
    put("marks", "html",
      S.barges.map(([c, r]) => g(ICON.barge(C.white, "#8edcec", "#a9c9cc", 0.62), { transform: place(c, r) })).join("") +
      g(ICON.mast(C.white, 0.95) + text(0, 24, "31", 4.4, C.cream, { a: "middle" }), { transform: place(...S.mast) }) +
      g(g(ICON.ship(C.white, 0.78), { id: "shipTurn" }), { id: "shipMark", transform: place(S.ship.c, S.ship.r) }) +
      S.drones.map((d) => g(rect(-20, -20, 40, 40, "transparent") + g(ICON.drone(COLOR[d.state], 0.82), d.state === "fallen" ? { class: "blink" } : {}) + (d.state === "known" ? ring(0, 0, 11, C.hot, 1) : "") + digits(d.n, -12, d.state === "patrol" ? "#cfe6ea" : C.cream),
        { id: "d" + d.n, transform: place(d.c, d.r), ...(d.state === "fallen" ? { class: "fallen" } : {}) })).join(""));
    forget("shipMark", "shipTurn", ...S.drones.map((d) => "d" + d.n));
  }
  function drawCursor() {
    const [i, j] = S.cursor, x = gx(i * 4), y = gy(j * 4 + 4), w = 4 * BLOCK, [c, r] = middle(S.cursor);
    put("cursor", "html", rect(x, y, w, w, "#d8fbf8", { opacity: 0.07 }) + path(`M${n2(x + 5)} ${n2(y + 15)}V${n2(y + 5)}H${n2(x + 15)}M${n2(x + w - 15)} ${n2(y + 5)}H${n2(x + w - 5)}V${n2(y + 15)}M${n2(x + w - 5)} ${n2(y + w - 15)}V${n2(y + w - 5)}H${n2(x + w - 15)}M${n2(x + 15)} ${n2(y + w - 5)}H${n2(x + 5)}V${n2(y + w - 15)}`, C.cream, 1.4));
    put("cell0", "text", `CELL ${cellName(S.cursor)} ${closed(c, r) ? "CLOSED AIR" : "OPEN AIR"}`);
    put("cell1", "text", `LAT ${lat(r)}`);
    put("cell2", "text", `LON ${lon(c)}`);
  }
  function drawCarry() {
    const h = S.ring;
    const goal = h ? g(ring(0, 0, overShip(h.c, h.r) ? 27 : 23, overShip(h.c, h.r) ? C.cream : C.white, 1.3, { "stroke-dasharray": "9 4.6" }), { transform: place(S.ship.c, S.ship.r) }) : "";
    put("carry", "html", h ? goal + g(ring(0, 0, 38, "#e9fbfb", 3.4) + ring(0, 0, 19, "#e9fbfb", 1.2) +
      rect(-85, -17.5, 50, 15, "#eefcfb") + text(-82, -12.9, lat(S.drones.find((d) => d.n === h.n).r), 4.2, "#1b3038", { ls: 0.02 }) + text(-82, -6.8, lon(S.drones.find((d) => d.n === h.n).c), 4.2, "#1b3038", { ls: 0.02 }) +
      rect(-74, -21.5, 9, 3, C.deep) + rect(-59, -21.5, 12, 3, C.deep) + fill("M-35 -18.5H-28A34 34 0 0 0 -33 -1H-35Z", C.deep) + digits(h.n, -11, "#ffffff"), { transform: place(h.c, h.r) }) : "");
  }
  function move(dx, dy) {
    if (!S.power) return;
    if (S.feed !== "map") feed("map");
    S.cursor = [clamp(S.cursor[0] + dx, 0, 12), clamp(S.cursor[1] + dy, 0, 6)];
    const at = middle(S.cursor);
    if (S.ring) carry(...(cellOf(S.ship.c, S.ship.r).join() === S.cursor.join() ? [S.ship.c, S.ship.r] : at));
    else {
      follow(at[0]);
      const here = S.drones.filter((d) => inCell(d, S.cursor));
      if (here[0]) S.shown = (here.find((d) => d.state === "fallen") || here[0]).n;
      const things = [...here.map((d) => `drone ${d.n}${d.state === "fallen" ? ", down" : ""}`), ...(cellOf(S.ship.c, S.ship.r).join() === S.cursor.join() ? ["the ship"] : []), ...(cellOf(...S.mast).join() === S.cursor.join() ? ["the station"] : [])];
      tell(`${cellName(S.cursor)}: ${things.join(", ") || (closed(...at) ? "closed air" : "nothing")}.`);
    }
    drawCursor();
  }
  function enter() {
    if (S.ring) { drop(); return; }
    const here = S.drones.filter((d) => inCell(d, S.cursor));
    const d = here.find((x) => x.state === "fallen") || here[0];
    if (d) pick(d);
    else if (fallen()) attend();
    else tell(`${cellName(S.cursor)}: no drone here.`);
  }

  /* ---- the rest of the table ---- */
  function power(on = !S.power) {
    S.power = on ? 1 : 0;
    S.linkTime = 0;
    S.fallIn = 6000;
    if (!on) {
      S.ring = null;
      const d = fallen();
      if (d) d.state = "patrol";
      drawCarry();
      drawMarks();
    }
    put("table", "data-power", on ? "on" : "off");
    put("power", "text", on ? "Switch the table off" : "Switch the table on");
    put("glass", "hidden", on ? "" : null);
    if (on) SOUND.on();
    tell(on ? "Table on. All drones on patrol." : "The table is dark. Touch the glass.");
  }
  function feed(kind) {
    S.feed = kind;
    S.clip = { t: 12, way: still ? 0 : 1 };
    S.ring = null;
    drawCarry();
    show("mapLayer", kind === "map");
    show("feedLayer", kind !== "map");
    if (kind !== "map") {
      put("feedLayer", "html", feedPanel(kind));
      forget("feedTime", "feedLat", "feedLon", "playhead", "near", "far", "farMast", "clouds", "skyImage");
      S.pan = 253;
    } else follow(gx(middle(S.cursor)[0]), true);
    for (const k of ["map", "sky", "ship"]) put("feed_" + k, "class", k === kind ? "on" : "");
    fit();
    tell({ map: "Main map.", sky: "Sky camera: the coast from the relay.", ship: "Ship camera: the coast at dusk." }[kind]);
  }
  function rotate(way) {
    if (S.deckTo !== S.deck) return;
    S.deckTo = S.deck + way * 90;
    S.deckWay = way;
    SOUND.touch();
    tell(`The deck turns ${way < 0 ? "left" : "right"}, to ${((S.deckTo % 360) + 360) % 360}°.`);
  }
  function toggle(name) {
    S[name] = !S[name];
    SOUND.touch();
    if (name === "link") { S.linkTime = 0; tell(S.link ? "Link with shore open." : "Link with shore closed."); }
    else tell(`${name === "shore" ? "Shore" : "Pilot"} channel ${S[name] ? "on" : "off"}.`);
    drawSwitches();
  }
  function drawSwitches() {
    put("linkWord", "html", S.link ? word("ONLINE", 122.8, 52.4, 17.6, "#c9cea6", { gap: 35, w: 1.5 }) : word("OFFLINE", 119, 52.4, 17.6, "#8fb4be", { gap: 26, w: 1.5 }));
    show("portrait", S.link);
    show("noSignal", !S.link);
    for (const [id, x] of [["shore", 75.3], ["pilot", 187]]) {
      const on = S[id], cx = id === "shore" ? 46.3 : 156.5;
      put(id + "Switch", "html", dot(cx, 647.5, 9.6, "#3c4e55") + (on ? rect(cx - 1.4, 642.5, 2.8, 10, "#2fd62f") : ring(cx, 647.5, 5, C.bg, 2.4)) + word(on ? "ON" : "OFF", x, 647.9, 13.9, on ? C.hot : "#5f8089", { gap: 18, w: 1.4 }));
      put(id + "Name", "fill", on ? C.deep : C.dim);
    }
    put("arrowLeft", "class", S.deckWay <= 0 ? "lit" : "");
    put("arrowRight", "class", S.deckWay > 0 ? "lit" : "");
  }
  /* voice bars: heads move, stems follow */
  const level = (i, t, seed) => Math.max(0.04, (0.5 + 0.5 * Math.sin(t * 7.1 + i * 1.93 + seed)) * (0.55 + 0.45 * Math.sin(t * 3.3 + i * 0.71 + seed * 2)) * Math.sin(((i % 37) + 0.8) / 38 * Math.PI) ** 0.35);
  function drawBars(id, on, seed) {
    const box = $(id), up = +(box.getAttribute("data-up") || 0);
    [...box.children].forEach((bar, i) => {
      const [stem, a, b, third] = bar.children, two = third ? 1 : 0;
      const h = on ? up * level(i, still ? 1.7 : Math.floor(S.t / 90) * 0.09, seed) : 2 * (id === "voiceBars" ? 0 : 1);
      const x = +a.getAttribute("x") + 0.6, y = +(two ? third : b).getAttribute("y") + 0.6;
      stem.setAttribute("d", `M${n2(x)} ${n2(y - h)}V${n2(two ? y + h : y)}`);
      a.setAttribute("y", n2(y - h - 0.6));
      if (two) b.setAttribute("y", n2(y + h - 0.6));
      const tone = h > up * 0.72 ? (i % 11 === 5 ? C.hot : C.cream) : C.node;
      a.setAttribute("fill", tone);
      if (two) b.setAttribute("fill", tone);
    });
  }

  let barsAt = -1;
  function drawTable() {
    const s = S.linkTime / 1000;
    put("clock", "text", `${pad(s / 3600)}:${pad((s / 60) % 60)}:${pad(s % 60)}`);
    const beat = still ? S.link + "" + S.shore + S.pilot : Math.floor(S.t / 90);
    if (beat !== barsAt) {
      barsAt = beat;
      drawBars("voiceBars", S.link, 1);
      drawBars("shoreBars", S.shore, 4);
      drawBars("pilotBars", S.pilot, 9);
    }
    const d = S.drones.find((x) => x.n === S.shown);
    put("idNumber", "text", d.n);
    put("idIcon", "html", ICON.drone(COLOR[d.state], 1.3));
    for (const m of S.drones) put("d" + m.n, "transform", place(m.c, m.r));
    put("shipMark", "transform", place(S.ship.c, S.ship.r));
    put("shipTurn", "transform", `rotate(${Math.round(S.ship.hdg - 90)})`);
    const a = Math.round(S.deck);
    put("deck", "transform", `translate(1210 586.5) rotate(${a})`);
    put("deckAngle", "text", `${((a % 360) + 360) % 360}°`);
    put("needle", "transform", `translate(900.4 613) rotate(${Math.round(S.ship.hdg)})`);
    put("gsNow", "text", Math.round(S.ship.spd));
    put("altNow", "text", Math.round(S.ship.alt / 100));
    put("wndNow", "text", 24 + (still ? 0 : Math.round(3 * Math.sin(S.t / 5000))));
    if (S.feed !== "map") {
      const t = S.clip.t;
      put("feedTime", "text", `14:31:${pad(t)}:${pad((t % 1) * 24)}`);
      put("playhead", "x", n2(430 + (t / 60) * 690));
      const c = S.feed === "ship" ? S.ship.c : 20 + t * 0.2, r = S.feed === "ship" ? S.ship.r : 14 + t * 0.1;
      put("feedLat", "text", lat(r));
      put("feedLon", "text", lon(c));
      if (S.feed === "ship") {
        put("far", "transform", `translate(${n2(-t * 2)} 0)`);
        put("near", "transform", `translate(${n2(-t * 7)} 0)`);
        put("farMast", "transform", `translate(${n2(1010 - t * 7)} 224)`);
      } else {
        put("skyImage", "transform", `translate(${n2(-t * 4)} ${n2(-t * 2)})`);
        put("clouds", "transform", `translate(${n2(-t * 11)} ${n2(-t)})`);
      }
    }
  }

  /* ---- the ship ---- */
  function bearing(c, r) {
    const s = S.ship, dx = c - s.c, dy = r - s.r;
    return { off: turn((Math.atan2(dx, -dy) * 180) / Math.PI - s.hdg), dist: Math.hypot(dx, dy) };
  }
  const goalOf = () => {
    const s = S.ship;
    if (s.auto === "home") return S.mast;
    const d = S.drones.find((x) => x.n === s.target);
    return d ? [d.c, d.r] : null;
  };
  function shipMode() {
    const s = S.ship;
    if (closed(s.c, s.r)) return "storm";
    if (s.auto === "home") return "home";
    return s.target ? "coords" : "cruise";
  }
  function receive(n) {
    Object.assign(S.ship, { target: n, since: 0, site: false, auto: "" });
  }
  function steer(dh, dp) {
    const s = S.ship;
    if (s.site) return;
    if (s.auto === "home" || s.auto === "follow" || s.auto === "hold") s.auto = "";
    s.hdg = (s.hdg + dh + 360) % 360;
    s.pitch = clamp(s.pitch + dp, -9, 9);
  }
  function auto(kind) {
    const s = S.ship;
    s.site = false;
    if (kind === "follow" && !s.target) { tell("No mark to follow. A coordinate has to come from the table first."); return; }
    s.auto = s.auto === kind ? "" : kind;
    s.pitch = 0;
    tell(s.auto === "home" ? "Emergency return: the auto-pilot flies to station 31." : s.auto === "follow" ? `The auto-pilot follows the mark of drone ${s.target}.` : "Hands on.");
  }
  function fly(ms) {
    const s = S.ship, sec = ms / 1000;
    s.since += ms;
    s.hdg = (s.hdg + s.turnBy * 42 * sec + 360) % 360;
    s.pitch = clamp(s.pitch + s.climbBy * 5 * sec, -9, 9);
    const goal = goalOf();
    if (s.auto === "home" || s.auto === "follow") {
      const { off } = bearing(...goal);
      s.hdg = (s.hdg + clamp(off, -48 * sec, 48 * sec) + 360) % 360;
    }
    if (s.site || s.auto === "hold") return;
    s.alt = clamp(s.alt + s.pitch * 190 * sec, 900, 42000);
    const step = 1.7 * (s.spd / 330) * sec;
    if (goal) {
      const { off, dist } = bearing(...goal);
      if (dist < Math.max(0.9, step) && Math.abs(off) < 100) {
        if (s.auto === "home") {
          Object.assign(s, { auto: "hold", pitch: 0, alt: 33600 });
          tell(s.target ? `Back at station 31. The mark of drone ${s.target} is still there.` : "Back at station 31.");
        } else {
          Object.assign(s, { site: true, auto: "" });
          tell(`Over drone ${s.target}. Wake it and see what it sees.`, "site");
          SOUND.ping();
        }
        return;
      }
    }
    const was = closed(s.c, s.r);
    s.c = clamp(s.c + Math.sin(s.hdg / 57.2958) * step, 0.5, 51.5);
    s.r = clamp(s.r - Math.cos(s.hdg / 57.2958) * step, 1.5, 34.5);
    if (!was && closed(s.c, s.r)) { tell("Storm zone. Turn back to open air.", "storm"); SOUND.alarm(); }
    else if (was && !closed(s.c, s.r)) tell("Open air again.");
  }
  function drawShip() {
    const s = S.ship, mode = shipMode(), goal = goalOf();
    show("hudCruise", mode === "cruise");
    show("hudMessage", mode === "coords" || mode === "home");
    show("hudCoords", mode === "coords");
    show("hudHome", mode === "home");
    show("hudStorm", mode === "storm");
    put("tape", "transform", `rotate(${n2(-s.hdg)} 640 359.5)`);
    put("heading", "text", Math.round(s.hdg) || 360);
    const spd = s.site ? 0 : s.spd, alt = Math.round(s.alt);
    const q = { cruise: "", coords: "B", home: "B", storm: "C" }[mode];
    put("force" + q, "text", (2 + Math.abs(s.pitch) * 0.12 + Math.abs(s.turnBy) * 0.4).toFixed(1));
    put("hold" + q, "text", "3.8");
    put("torque" + q, "text", (s.site ? 0.12 : 0.55).toFixed(2));
    const far = goal ? bearing(...goal).dist * KM : Math.hypot(S.mast[0] - s.c, S.mast[1] - s.r) * KM;
    put("range" + q, "text", far.toFixed(1));
    if (mode === "storm") {
      put("speedC", "text", spd);
      put("altC", "text", alt);
      put("stormNote", "text", `OPEN AIR IN ${(toClear(s.c, s.r) * KM).toFixed(1)} KM`);
    } else {
      const p = mode === "cruise" ? "a" : "b", sBase = Math.floor(spd / 50) * 50, aBase = Math.floor(alt / 500) * 500;
      [sBase + 150, sBase + 100, sBase, sBase - 50].forEach((v, i) => put(`${p}Spd${i}`, "text", v < 0 || v === spd ? "" : v));
      [aBase + 1000, aBase + 500, aBase - 500, aBase - 1000].forEach((v, i) => put(`${p}Alt${i}`, "text", v));
      put(p + "SpdNow", "text", spd);
      put(p + "AltNow", "html", `${Math.floor(alt / 1000)}<tspan font-size="12.4" dx="3">${pad(alt % 1000, 3)}</tspan>`);
    }
    if (mode === "cruise") put("ladder", "transform", `translate(0 ${n2((s.pitch - 1) * 26.1)})`);
    if (mode === "coords") {
      const { off, dist } = bearing(...goal), x = s.site ? 0 : clamp(off * 4.56, -150, 150), y = s.site ? 0 : clamp(s.pitch * 24, -80, 110);
      const up = still ? 1 : clamp((s.since - 80) / 260, 0, 1);
      put("mark", "transform", `translate(${n2(640 + x)} ${n2(359.5 + y)})`);
      put("mark", "opacity", n2(up));
      put("mark", "color", s.since < WHITE ? "#e6f6f5" : C.hot);
      put("markNumber", "text", s.target);
      put("markNumber", "fill", s.since < WHITE ? "#0a0a0a" : "#f3fbfa");
      const side = Math.sign(off), out = Math.abs(off) > 33 && !s.site;
      put("turnHint", "d", out ? `M${640 + side * 214} 349.5L${640 + side * 226} 359.5L${640 + side * 214} 369.5` : "M0 0");
      put("coordNote", "text", s.site ? "OVER THE DRONE" : out ? `TURN ${off < 0 ? "LEFT" : "RIGHT"} ${Math.round(Math.abs(off))}°` : "");
      put("coordNote", "y", 519);
      put("shipFacts", "text", `Heading ${Math.round(s.hdg)}°, mark ${Math.abs(off) < 2 || s.site ? "ahead" : Math.round(Math.abs(off)) + "° to the " + (off < 0 ? "left" : "right")}, ${(dist * KM).toFixed(1)} km.`);
    } else put("shipFacts", "text", `Heading ${Math.round(s.hdg)}°, speed ${spd}, altitude ${alt}${mode === "storm" ? ", in the storm" : mode === "home" ? `, ${far.toFixed(1)} km to the station` : ""}.`);
    put("wake", "disabled", s.site ? null : "");
    put("follow", "aria-pressed", s.auto === "follow");
    put("home", "aria-pressed", s.auto === "home");
  }

  /* ---- the drone ---- */
  const BODIES = [{ who: "pilot", x: 612, y: 176, reach: 125 }, { who: "goat", x: 876, y: 338, reach: 105 }];
  const seen = () => BODIES.find((b) => Math.hypot(b.x - S.eye.x, b.y - S.eye.y) < b.reach) || null;
  function look(x, y) {
    const e = S.eye;
    e.x = clamp(x, 300, 980);
    e.y = clamp(y, 110, 430);
    if (e.phase !== "scan" && (seen() || {}).who !== e.who) Object.assign(e, { phase: "scan", who: null });
  }
  function analyze() {
    const e = S.eye, body = seen();
    Object.assign(e, { phase: "analyze", t: 0, who: body ? body.who : null });
    tell("Analyzing.");
    SOUND.touch();
  }
  function verdict() {
    const e = S.eye;
    e.phase = e.who === "pilot" ? "clear" : e.who ? "refused" : "scan";
    if (e.who === "pilot") {
      const n = S.ship.target, d = S.drones.find((x) => x.n === n);
      SOUND.ping();
      if (d && S.ship.site) {
        d.state = "patrol";
        Object.assign(S.ship, { target: null, site: false, auto: "hold" });
        S.fallIn = 24000;
        drawMarks();
        tell(`Clear: it knows its pilot. Drone ${n} flies again.`, "clear");
      } else tell("Clear: it knows the pilot of station 31.", "clear");
    } else if (e.who) { SOUND.alarm(); tell("Refused: a goat has no badge. It keeps chewing."); }
    else tell("Nothing warm there. Move the ring onto a body.");
  }
  function drawEye() {
    const e = S.eye, n = S.ship.target || S.shown;
    put("reticle", "transform", `translate(${n2(e.x)} ${n2(e.y)}) scale(.966)`);
    put("modeLabel", "text", e.phase === "refused" ? "GUARD MODE" : "SCANNING MODE");
    put("eyeNumber", "html", word(String(n), 1016, 579.5, 20.5, O.bright, { w: 2.6, gap: 26, a: "end" }));
    const from = S.drones.find((d) => d.n === n);
    put("eyeLat", "text", lat(from.home[1] + (e.y - 224) * 0.001));
    put("eyeLon", "text", lon(from.home[0] + (e.x - 580) * 0.001));
    show("verdictBox", e.phase === "clear" || e.phase === "refused");
    put("verdict", "text", e.phase === "clear" ? "CLEAR" : "REFUSED");
    put("analyzing", "text", e.phase === "analyze" ? "ANALYZING" : "");
    show("octagon", e.phase !== "clear");
    put("whoMatch", "text", e.phase === "clear" ? "98% MATCH" : e.phase === "refused" ? "NO MATCH" : e.phase === "analyze" ? `${Math.min(97, Math.floor(e.t / 16.5))}%` : "");
    put("whoName", "text", e.phase === "clear" ? "SIROCCO, PILOT 08" : e.phase === "refused" ? "UNKNOWN, FOUR LEGS" : "");
    const beat = e.phase === "analyze" && !still ? Math.floor(e.t / 80) : e.phase;
    if (last.get("teeth") !== beat) {
      last.set("teeth", beat);
      [...$("voiceTeeth").children].forEach((bar, i) => {
        const h = 3 + (i % 9 < 3 || i > 30 ? 3 : 0) + (typeof beat === "number" ? 9 * level(i, beat * 0.13, 3) : 0);
        bar.setAttribute("height", n2(h));
        bar.setAttribute("y", n2(240 - h));
      });
    }
    const x = still ? 0 : -(e.x - 640) * 0.03, y = still ? 0 : -(e.y - 268) * 0.03;
    put("ground", "transform", `translate(${n2(x)} ${n2(y)})`);
  }

  /* ---- one clock ---- */
  function step(ms) {
    S.t += ms;
    if (S.view === "table") {
      if (S.power) {
        if (S.link) S.linkTime += ms;
        if (!fallen() && !S.drones.some((d) => d.state === "known") && (S.fallIn -= ms) <= 0) fall();
        if (!still) S.drones.forEach((d, i) => {
          if (d.state === "fallen" || d.state === "known") return;
          const a = S.t / 6000 + i * 1.7, k = d.state === "sowing" ? 0.25 : 0.55;
          d.c = d.home[0] + k * Math.sin(a);
          d.r = d.home[1] + k * 0.6 * Math.cos(a * 1.3);
        });
        if (S.deck !== S.deckTo) {                 /* a quarter turn in 3 s (dossier) */
          S.deck = still ? S.deckTo : S.deckWay > 0 ? Math.min(S.deckTo, S.deck + ms * 0.03) : Math.max(S.deckTo, S.deck - ms * 0.03);
          if (S.deck === S.deckTo) drawSwitches();
        }
        if (S.feed !== "map") S.clip.t = (S.clip.t + S.clip.way * ms / 1000 + 60) % 60;
        if (fallen() && (alarmAt -= ms) <= 0) { alarmAt = 2400; SOUND.alarm(); }
        if (S.cutIn > 0 && (S.cutIn -= ms) <= 0) { receive(S.sent); go("ship"); return; }
      }
      drawTable();
    } else if (S.view === "ship") {
      fly(ms);
      drawShip();
    } else {
      if (S.eye.phase === "analyze" && (S.eye.t += ms) >= 1650) verdict();
      drawEye();
    }
  }
  let before = 0, saved = 0;
  function frameStep(now) {
    const ms = Math.min(100, now - before || 16);
    before = now;
    /* with reduced motion the ship moves in steps of half a second */
    if (still && S.view === "ship" && !S.ship.turnBy && !S.ship.climbBy) { if ((saved += ms) >= 500) { step(saved); saved = 0; } }
    else step(ms);
    window.requestAnimationFrame(frameStep);
  }

  /* ---- views ---- */
  const HELLO = { ship: "The ship holds near station 31. Steer, or wait for a coordinate from the table.", drone: "Move the ring onto a body and press Enter." };
  function go(view) {
    if (view !== S.view) { S.ring = null; S.ship.turnBy = S.ship.climbBy = 0; drawCarry(); }
    S.view = view;
    for (const v of VIEWS) {
      put("view-" + v, "hidden", v === view ? null : "");
      put("tab-" + v, "aria-selected", v === view);
      put("tab-" + v, "tabindex", v === view ? 0 : -1);
    }
    if (view === "ship") tell(S.ship.site ? `Over drone ${S.ship.target}. Wake it and see what it sees.` : S.ship.target ? `Receiving coordinates: drone ${S.ship.target}. Steer until the mark is in the middle.` : HELLO.ship);
    if (view === "drone") { Object.assign(S.eye, { phase: "scan", who: null }); tell(HELLO.drone); }
    if (view === "table") tell(!S.power ? "The table is dark. Touch the glass." : fallen() ? `Drone ${fallen().n} is down in ${cellName(cellOf(fallen().c, fallen().r))}. Hold it, then drag it to the ship.` : S.ship.target ? `Drone ${S.ship.target} waits for the ship.` : "Table on. All drones flying.");
    fit();
    drawTable();
    drawShip();
    drawEye();
  }
  /* narrow screens show a window of each picture */
  function fit() {
    const small = narrow.matches;
    put("mapSvg", "viewBox", small ? `${n2(S.pan)} 14 452 668` : "246 0 906 720");
    put("shipSvg", "viewBox", small ? "270 66 740 590" : "0 0 1280 720");
    put("droneSvg", "viewBox", small ? "150 0 980 536" : "0 0 1280 536");
  }
  function follow(c, snap) {
    if (!narrow.matches) return;
    const x = snap ? c : gx(c);
    const at = snap ? x - 226 : x < S.pan + 90 ? x - 90 : x > S.pan + 362 ? x - 362 : S.pan;
    S.pan = clamp(at, 253, 697);
    fit();
  }

  /* ---- pointer ---- */
  function point(svg, e) {
    const box = svg.getBoundingClientRect(), [x, y, w, h] = svg.getAttribute("viewBox").split(" ").map(Number);
    return [x + ((e.clientX - box.left) / box.width) * w, y + ((e.clientY - box.top) / box.height) * h];
  }
  const inBlocks = ([x, y]) => [(x - gx(0)) / BLOCK, (y - gy(0)) / BLOCK];
  let press = null;
  const map = $("mapSvg");
  map.addEventListener("pointerdown", (e) => {
    if (!S.power || S.feed !== "map" || press || (e.target.closest && e.target.closest("[data-do]"))) return;
    const at = point(map, e), [c, r] = inBlocks(at), d = near(c, r);
    press = { id: e.pointerId, x: e.clientX, pan: S.pan, d, timer: 0, at: [c, r] };
    if (r > 4 && r < 32) { S.cursor = cellOf(c, r); drawCursor(); }
    if (d) {
      S.shown = d.n;
      if (d.state === "fallen") { e.preventDefault(); press.timer = window.setTimeout(() => { if (press && pick(d)) carry(...press.at); }, HOLD); }
      else pick(d);
    } else if (overShip(c, r)) tell(S.ring ? say : "The ship. Drag the coordinates of a fallen drone here.");
    if (map.setPointerCapture) map.setPointerCapture(e.pointerId);
  });
  map.addEventListener("pointermove", (e) => {
    if (!S.power || S.feed !== "map") return;
    const at = inBlocks(point(map, e));
    if (press && e.pointerId === press.id) {
      press.at = at;
      if (S.ring) carry(...at);
      else if (!press.d && narrow.matches) {
        const box = map.getBoundingClientRect();
        S.pan = clamp(press.pan - ((e.clientX - press.x) / box.width) * 452, 253, 697);
        fit();
        return;
      }
    }
    if (at[1] > 4 && at[1] < 32 && at[0] > 0 && at[0] < 52) {
      const cell = cellOf(...at);
      if (cell.join() !== S.cursor.join()) { S.cursor = cell; drawCursor(); }
    }
  });
  const release = (cancel) => (e) => {
    if (!press || e.pointerId !== press.id) return;
    window.clearTimeout(press.timer);
    const d = press.d;
    press = null;
    if (S.ring) { if (cancel) { S.ring = null; drawCarry(); } else drop(); }
    else if (d && d.state === "fallen" && !cancel) tell(`Drone ${d.n} is down. Keep the finger on it until the ring appears, then drag.`);
  };
  map.addEventListener("pointerup", release(false));
  map.addEventListener("pointercancel", release(true));

  const eyeSvg = $("droneSvg");
  eyeSvg.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || e.buttons) look(...point(eyeSvg, e)); });
  eyeSvg.addEventListener("pointerdown", (e) => { look(...point(eyeSvg, e)); analyze(); });
  const shipSvg = $("shipSvg");
  let grip = null;
  shipSvg.addEventListener("pointerdown", (e) => { grip = [e.clientX, e.clientY]; if (shipSvg.setPointerCapture) shipSvg.setPointerCapture(e.pointerId); });
  shipSvg.addEventListener("pointermove", (e) => {
    if (!grip) return;
    const k = 1280 / shipSvg.getBoundingClientRect().width / 4.56;
    steer(-(e.clientX - grip[0]) * k, (e.clientY - grip[1]) * k * 0.18);
    grip = [e.clientX, e.clientY];
  });
  for (const type of ["pointerup", "pointercancel"]) shipSvg.addEventListener(type, () => { grip = null; });

  /* ---- commands: the same list for buttons, keys and parts of the picture ---- */
  const DO = {
    power: () => power(), link: () => toggle("link"), shore: () => toggle("shore"), pilot: () => toggle("pilot"),
    "feed:map": () => feed("map"), "feed:sky": () => feed("sky"), "feed:ship": () => feed("ship"),
    turnLeft: () => rotate(-1), turnRight: () => rotate(1), attend, enter, fall: () => { fall(); attend(); },
    up: () => move(0, -1), down: () => move(0, 1), left: () => move(-1, 0), right: () => move(1, 0),
    back: () => { S.clip.t = (S.clip.t + 50) % 60; }, forward: () => { S.clip.t = (S.clip.t + 10) % 60; }, reverse: () => { S.clip.way = -1; }, play: () => { S.clip.way = S.clip.way === 1 ? 0 : 1; },
    follow: () => auto("follow"), home: () => auto("home"), wake: () => S.ship.site && go("drone"),
    port: () => steer(-6, 0), starboard: () => steer(6, 0), climb: () => steer(0, 1), dive: () => steer(0, -1),
    eyeLeft: () => look(S.eye.x - 34, S.eye.y), eyeRight: () => look(S.eye.x + 34, S.eye.y), eyeUp: () => look(S.eye.x, S.eye.y - 28), eyeDown: () => look(S.eye.x, S.eye.y + 28),
    analyze, table: () => go("table"),
    sound: () => {
      S.sound = !S.sound;
      if (S.sound && !audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (S.sound) SOUND.touch();
      put("sound", "aria-pressed", S.sound);
      put("sound", "text", S.sound ? "Sound on" : "Sound off");
    },
  };
  const NEEDS_POWER = new Set(["link", "shore", "pilot", "feed:map", "feed:sky", "feed:ship", "turnLeft", "turnRight", "attend", "enter", "fall", "up", "down", "left", "right"]);
  function run(name) {
    if (NEEDS_POWER.has(name) && !S.power) { tell("The table is dark. Switch it on first."); return; }
    DO[name]();
  }
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-do]"); if (b && b.getAttribute("disabled") == null) run(b.getAttribute("data-do")); });
  const KEYS = {
    table: { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", Enter: "enter", a: "attend", d: "fall", 1: "feed:map", 2: "feed:sky", 3: "feed:ship", l: "turnLeft", r: "turnRight", s: "shore", p: "pilot", k: "link", o: "power" },
    ship: { f: "follow", h: "home", Enter: "wake" },
    drone: { ArrowUp: "eyeUp", ArrowDown: "eyeDown", ArrowLeft: "eyeLeft", ArrowRight: "eyeRight", Enter: "analyze", " ": "analyze", t: "table" },
  };
  const HELM = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const f = ["F1", "F2", "F3"].indexOf(e.key);
    if (f >= 0) { e.preventDefault(); go(VIEWS[f]); return; }
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key, on = e.target.closest && e.target.closest("[data-do], [role=tab], a, button");
    if (on && (key === "Enter" || key === " ")) {      /* the focused control has it; parts of the picture are not real buttons */
      if (on.getAttribute("role") === "button") { e.preventDefault(); run(on.getAttribute("data-do")); }
      return;
    }
    if (on && on.getAttribute("role") === "tab" && (key === "ArrowLeft" || key === "ArrowRight")) {
      e.preventDefault();
      const v = VIEWS[(VIEWS.indexOf(S.view) + (key === "ArrowRight" ? 1 : 2)) % 3];
      go(v);
      $("tab-" + v).focus();
      return;
    }
    if (key === "m") { run("sound"); return; }
    if (S.view === "table" && !S.power && (key === "Enter" || key === " ")) { e.preventDefault(); power(true); return; }
    if (S.view === "table" && key === "Escape" && S.ring) { S.ring = null; drawCarry(); tell("Let go. Nothing sent."); return; }
    if (S.view === "ship" && HELM[key]) {
      e.preventDefault();
      if (!e.repeat) steer(HELM[key][0] * 2, 0);
      if (HELM[key][0]) S.ship.turnBy = HELM[key][0]; else S.ship.climbBy = HELM[key][1];
      return;
    }
    const name = KEYS[S.view][key];
    if (name) { e.preventDefault(); run(name); }
  });
  window.addEventListener("keyup", (e) => { if (HELM[e.key]) { if (HELM[e.key][0]) S.ship.turnBy = 0; else S.ship.climbBy = 0; } });
  window.addEventListener("blur", () => { S.ship.turnBy = S.ship.climbBy = 0; });
  for (const v of VIEWS) $("tab-" + v).addEventListener("click", () => go(v));
  narrow.addEventListener("change", fit);

  /* ---- first drawing ---- */
  put("leftSvg", "html", tableLeft());
  put("mapSvg", "html", tableMap());
  put("rightSvg", "html", tableRight());
  put("shipSvg", "html", shipHud());
  put("droneSvg", "html", droneView());
  drawMarks();
  drawCursor();
  drawSwitches();
  put("feed_map", "class", "on");
  go("table");
  window.WATCHTOWER = { S, step, go, run, power, fall, pick, carry, drop, receive, look, verdict, closed, bearing, drawMarks, drawCursor, drawSwitches, feed, said: () => [say, saidBy] };
  window.requestAnimationFrame(frameStep);
})();
