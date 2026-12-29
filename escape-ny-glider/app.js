"use strict";
/* ESTEL: the page. Three screens: the opening map, the navigation screen of the
   glider and the control room that follows it. The city, the flight, the
   lettering and the picture are in their own files. window.ESTEL is for tests
   and captures, not from the film. */
(function () {
  const { CITY, FLIGHT, LETTERS, RENDER } = window;
  const $ = (id) => document.getElementById(id), SVG = "http://www.w3.org/2000/svg";
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const city = { ...CITY, list: CITY.buildings() };

  const S = {
    tab: "map", view: "nose", cut: null, paused: false, frozen: false,
    help: true, auto: false, hold: { left: 0, right: 0, up: 0, down: 0, brake: 0 }, latch: false, pointer: null,
    clock: 0, said: "", reading: -1,
  };
  let f = FLIGHT.begin(city, 0);

  /* ================= the navigation screen ================= */
  const VIEWS = {
    nose: { title: "NOSE SIGHT", turn: 0, zoom: 2.8 },
    tail: { title: "TAIL SIGHT", turn: 180, tilt: -7, zoom: 1.8 },
    port: { title: "PORT SIGHT", turn: -90, tilt: -9, zoom: 1.7 },
    starboard: { title: "STARBOARD SIGHT", turn: 90, tilt: -9, zoom: 1.7 },
    down: { title: "DOWN SIGHT", turn: 0, tilt: -90, zoom: 1.2 },
  };
  const glass = $("glass"), g = glass.getContext("2d");
  let picture = null;
  try { picture = RENDER.create($("city"), city); } catch (e) { picture = null; }

  const shown = () => S.cut ?? S.view;
  /* The camera sits in the glider. It trembles a little, because the one of the film flew over a model by hand and rail. */
  function eye() {
    const v = VIEWS[shown()], still = calm.matches || S.frozen, t = S.clock;
    const shake = still ? [0, 0] : [Math.sin(t * 7.3) * 0.03 + Math.sin(t * 17.1 + 1) * 0.018, Math.sin(t * 8.9 + 2) * 0.03 + Math.sin(t * 21.3) * 0.016];
    const ratio = size.w / size.h, tall = ratio < 1.3, zoom = tall ? v.zoom * 0.88 : v.zoom;
    const done = f.phase === "landed" && shown() === "down";
    const y = done ? f.roof.h + 46 : Math.max(f.y, 1.5) + 1.6;
    const roll = calm.matches || v.tilt !== undefined ? 0 : f.bank * 0.7;
    const view = RENDER.camera([done ? f.roof.x : f.x, y, done ? f.roof.z : f.z], f.yaw + v.turn + shake[0], (v.tilt ?? f.pitch) + shake[1], roll);
    view.lens = [zoom, zoom * ratio];
    return view;
  }
  const size = { w: 1200, h: 673 };
  function fit() {
    const r = $("stage").getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const k = Math.min(dpr, 1600 / Math.max(1, r.width)), w = Math.max(2, Math.round(r.width * k)), h = Math.max(2, Math.round(r.height * k));
    if (glass.width !== w || glass.height !== h) { glass.width = w; glass.height = h; }
    size.w = w; size.h = h;
    if (picture) picture.resize(w, h);
  }

  /* The cross: measured on the frame, in its 1200 px, from the middle. Solid at the ends, dots in the middle. */
  const DASHES = [[-323, -270], [-261, -224], [-215, -186], [-177, -158], [-148, -132], [-123, -113], [-103, -94], [-86, -78], [-71, -64], [-56, -51], [-42, -37], [-30, -26], [-19, -14], [-8, -5],
    [8, 12], [17, 22], [28, 33], [40, 45], [53, 58], [67, 73], [82, 89], [98, 105], [114, 123], [132, 148], [156, 177], [185, 216], [224, 262], [269, 326]];
  const POSTS = [[-172, -121], [-112, -63], [-53, -6], [6, 52], [63, 108], [117, 168]];
  const RUNGS = [[-173, 4, 31], [-173, 41, 67], [-117, 4, 36], [-59, 3, 18], [58, -15, -1], [115, -33, -1], [173, -64, -39], [173, -28, -3]];
  function cross(cx, cy, u) {
    g.strokeStyle = "#23808f"; g.lineWidth = 3 * u; g.lineCap = "round"; g.beginPath();
    const line = (x0, y0, x1, y1) => { g.moveTo(cx + x0 * u, cy + y0 * u); g.lineTo(cx + x1 * u, cy + y1 * u); };
    DASHES.forEach(([a, b]) => line(a, 0, b, 0));
    POSTS.forEach(([a, b]) => line(0, a, 0, b));
    RUNGS.forEach(([y, a, b]) => line(a, y, b, y));
    for (const x of [-325, 326]) { line(x, -45, x, -5); line(x, 6, x, 45); }
    g.stroke();
  }
  const pad = (n, to) => String(n).padStart(to, "0");
  function labels() {
    const r = FLIGHT.readings(f), v = VIEWS[shown()];
    if (f.phase === "landed") return { top: "ROOF REACHED", low: ["OFF. " + pad(f.result.miss, 2), "SPD. " + f.result.speed] };
    if (f.phase === "crashed") return { top: "NO SIGNAL", low: ["HGT. " + r.height, "SPD. --"] };
    if (f.warn && f.warn.seconds < 6) return { top: "IMPACT IN: " + f.warn.seconds.toFixed(1) + " S", low: ["GAP: " + pad(Math.round(f.warn.metres), 3)] };
    if (f.phase === "flying" && r.distance < 330 && r.above < 110) return { top: null, count: ["TOUCH IN: " + r.above, "METRES"], low: ["HGT. " + r.height, "SPD. " + r.speed] };
    return { top: v.title, low: ["HGT. " + r.height, "SPD. " + r.speed] };
  }
  function drawGlass() {
    const { w, h } = size, tall = w / h < 1.3, u = (w / 1200) * (tall ? 1.72 : 1), cx = w / 2, cy = h / 2, L = LETTERS;
    const view = eye();
    if (picture) picture.draw(view, calm.matches || S.frozen ? 7 : Math.floor(S.clock * 24) % 64);
    g.clearRect(0, 0, w, h);
    if (f.phase === "crashed") { g.fillStyle = "rgba(11,15,10,.72)"; g.fillRect(0, 0, w, h); }
    if (shown() === "nose") cross(cx, cy, tall ? u * 0.8 : u);
    marker(view, cx, cy, u);
    g.fillStyle = "#4db4ad"; g.shadowColor = "rgba(77,180,173,.55)"; g.shadowBlur = 5 * u;
    const text = labels(), size_ = 47 * u, put = (t, x, y) => L.drawSegments(g, t, x, y, size_), wide = (t) => L.segmentWidth(t) * (size_ / 48);
    const top = tall ? h * 0.09 : 74 * u, low = tall ? h * 0.8 : 535 * u;
    if (text.top) put(text.top, cx - wide(text.top) / 2, top);
    if (text.count) {
      const [a, b] = text.count;
      if (tall) { put(a, cx - wide("TOUCH IN: 88") / 2, top); put(b, cx - wide(b) / 2, top + size_ * 1.45); }
      else { put(a, cx - 340 * u, top); put(b, cx + 180 * u, top); }
    }
    if (text.low.length === 1) put(text.low[0], cx - wide(text.low[0]) / 2, low);
    else { put(text.low[0], cx - 293 * u, low); put(text.low[1], cx + 62 * u, low); }
    g.shadowBlur = 0;
  }
  /* The red dot over the roof; an arrow at the edge if the roof is out of the picture. */
  function marker(view, cx, cy, u) {
    if (f.phase === "landed" || f.phase === "crashed") return;
    const { w, h } = size, p = RENDER.project(view, w, h, [f.roof.x, f.roof.h + 2, f.roof.z]);
    if (p && p[0] > 8 && p[0] < w - 8 && p[1] > 8 && p[1] < h - 8) {
      g.fillStyle = "#b5241a"; g.shadowColor = "rgba(214,48,26,.7)"; g.shadowBlur = 6 * u;
      g.beginPath(); g.arc(p[0], p[1], 6.4 * u, 0, 7); g.fill(); g.shadowBlur = 0;
      g.fillStyle = "#f0793f"; g.beginPath(); g.arc(p[0] + 1.8 * u, p[1] + 1.2 * u, 1.4 * u, 0, 7); g.fill();
      return;
    }
    if (shown() !== "nose") return;
    const a = FLIGHT.aim(f), way = Math.atan2(-a.rise, a.side), r = [w * 0.42, h * 0.3];
    g.save(); g.translate(cx + Math.cos(way) * r[0], cy + Math.sin(way) * r[1]); g.rotate(way);
    g.fillStyle = "#c62f1f"; g.beginPath(); g.moveTo(16 * u, 0); g.lineTo(-9 * u, 11 * u); g.lineTo(-9 * u, -11 * u); g.fill(); g.restore();
  }

  /* ---- what to do now, in plain words ---- */
  function advice() {
    const r = FLIGHT.readings(f), a = FLIGHT.aim(f);
    if (f.phase === "ready") return "Bring the red dot to the middle of the cross. Press and hold on the picture where you want to go, or use the arrow keys: the flight starts when you steer.";
    if (f.phase === "landed") return `You are down, ${f.result.miss} m from the middle of the roof, at ${f.result.speed} knots. R flies it again, N flies to the other roof.`;
    if (f.phase === "crashed") return {
      wall: "The glider met a wall.", street: "The glider came down in the streets, short of the roof.", water: "The glider came down on the water.", lost: "The glider left the area.",
      roof: "That was a roof, but not the marked one.", fast: `Too fast for the roof: ${f.result.speed} knots, and the limit is 79. Pull the brake (B) earlier.`,
      steep: "Too steep: raise the nose just before the roof.", banked: "One wing touched first: level the wings before the roof.",
    }[f.result.why] + " Press R to fly it again.";
    if (S.paused) return "Paused. Press P to go on.";
    if (S.auto) return "The autopilot is flying. Steer, or press O, to take over.";
    if (f.warn && f.warn.seconds < 6) return a.rise > 0 ? "Something is ahead. Nose up ↑, or turn away." : "Something is ahead. Turn away.";
    if (f.stall) return "Too slow to fly: the nose drops to gain speed.";
    if (Math.abs(a.side) > 90) return FLIGHT.over(f, f.roof, 3) ? "The roof is right below you. Keep the wings level." : "The roof is behind you. Turn back, or press R to start again.";
    if (Math.hypot(a.side, a.rise) < 5) return a.flat < 330 ? `Close now${f.brake ? ", brake out" : ": pull the brake with B"}. Keep the dot in the middle.` : S.help ? "Good. The glider now holds the dot on the cross." : "Good. Keep the dot on the cross.";
    const side = a.side < -2.5 ? "left ←" : a.side > 2.5 ? "right →" : "", rise = a.rise > 2.5 ? "nose up ↑" : a.rise < -2.5 ? "nose down ↓" : "";
    return "The roof is off the cross. Go " + [side, rise].filter(Boolean).join(" and ") + ".";
  }
  function say(text) { if (text !== S.said) { S.said = text; $("say").textContent = text; } }

  /* ---- steering ---- */
  function hands() {
    const h = S.hold; let turn = h.right - h.left, nose = h.up - h.down;
    if (S.pointer) {
      const lens = VIEWS.nose.zoom * (size.w / size.h < 1.3 ? 0.88 : 1), deg = (v) => (Math.atan(v / lens) * 180) / Math.PI;
      turn = clamp(deg(S.pointer[0]) * 0.17, -1, 1); nose = clamp(deg(S.pointer[1] * size.h / size.w) * 0.45, -1, 1);
    }
    return { turn, nose, brake: S.latch || !!h.brake, help: S.help, auto: S.auto || S.tab === "room" };
  }
  function steering() { // any touch of the stick starts the flight and takes over from the autopilot
    if (S.auto) press("auto", (S.auto = false));
    if (f.phase === "ready") FLIGHT.start(f);
    if (S.paused) setPause(false);
  }
  const press = (id, on) => $(id).setAttribute("aria-pressed", String(!!on));
  function setPause(on) { S.paused = on; press("pause", on); }
  function setView(name) { S.view = name; S.cut = null; Object.keys(VIEWS).forEach((v) => press("view-" + v, v === name)); }
  function begin(index = f.index) {
    f = FLIGHT.begin(city, index); S.cut = null; S.latch = false; S.reading = -1; Object.keys(S.hold).forEach((k) => { S.hold[k] = 0; }); S.pointer = null;
    press("brake", false); setPause(false); setView("nose"); CITY.ROOFS.forEach((_, i) => { press("roof-" + i, i === index); if (pins[i]) pins[i].setAttribute("aria-pressed", String(i === index)); });
    if (S.auto || S.tab === "room") FLIGHT.start(f);
    paint();
  }

  /* ---- time ---- */
  function advance(dt) {
    S.clock += dt;
    if (S.paused || f.phase !== "flying") return;
    const was = f.phase; let left = dt;
    while (left > 1e-6 && f.phase === "flying") { const d = Math.min(1 / 60, left); FLIGHT.step(f, d, hands()); left -= d; }
    const a = FLIGHT.aim(f), helped = S.help || hands().auto;
    /* the film cuts between views; here only for the last metres, and never with reduced motion */
    if (S.view === "nose" && helped && !calm.matches && f.phase === "flying" && a.flat < 62 && a.up < 40) S.cut = "down";
    if (f.phase !== was) { S.cut = f.phase === "landed" ? "down" : "nose"; S.pointer = null; chime(f.phase === "landed"); }
    if (f.warn && f.warn.seconds < 6) tick();
  }
  let last = null, slow = 0;
  function frame(now) {
    window.requestAnimationFrame(frame);
    const dt = last === null ? 0 : Math.min(0.06, (now - last) / 1000); last = now;
    if (S.frozen || document.hidden) return;
    advance(dt); wind();
    slow += dt;
    const moving = f.phase === "flying" && !S.paused; // a waiting picture is drawn less often
    if (S.tab === "flight" && (moving || slow > 0.04)) { slow = 0; paint(); }
    else if (S.tab === "room" && slow > 0.12) { slow = 0; paint(); }
  }
  function paint() {
    if (S.tab === "flight") { fit(); drawGlass(); say(picture ? advice() : "This browser does not offer WebGL 2, so the city cannot be drawn. The map and the control room still work."); }
    if (S.tab === "room") room();
  }

  /* ================= the opening map ================= */
  const el = (tag, attrs = {}, ...kids) => { const n = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); kids.forEach((k) => n.appendChild(k)); return n; };
  const path = (pts, close) => "M" + pts.map((p) => p.map((v) => Math.round(v * 10) / 10).join(" ")).join("L") + (close ? "Z" : "");
  const onMap = ([x, z]) => [772 + (x + 130) * 0.078 + (z - 2500) * 0.043, 318 - (z - 2500) * 0.128];
  function openingMap() {
    const svg = el("svg", { viewBox: "0 0 1568 666", role: "img", "aria-label": "Map: the island of Noctera in orange inside a green tide barrier, blue coasts and circles around it", preserveAspectRatio: "xMidYMid slice" });
    svg.setAttribute("class", "drawn");
    const add = (cls, tag, attrs) => svg.appendChild(el(tag, { class: cls, ...attrs }));
    for (let r = 62; r < 440; r += 20.8) add("ring", "circle", { cx: 778, cy: 324, r });
    for (const [x, y] of [[778, 0], [0, 324], [454, 0], [1102, 0]]) add("ray", "line", { x1: x, y1: y, x2: 1556 - x, y2: 648 - y });
    /* coasts, own */
    const coasts = [
      [[838, 0], [822, 44], [830, 72], [806, 96], [798, 140], [770, 168], [764, 214], [742, 250], [724, 296], [700, 330], [690, 372], [684, 420], [662, 470], [604, 500], [566, 546], [548, 520], [560, 470], [592, 424], [600, 382], [578, 356], [560, 402], [536, 440], [520, 486], [496, 520], [470, 560], [410, 578], [366, 640], [372, 666]],
      [[892, 0], [872, 40], [884, 66], [866, 104], [872, 160], [856, 214], [866, 262], [884, 286], [918, 264], [952, 272], [964, 244], [1000, 256], [1034, 240], [1012, 196], [996, 158], [1002, 110], [1030, 128], [1040, 92], [1072, 70], [1066, 30], [1080, 0]],
      [[1568, 344], [1500, 352], [1452, 340], [1424, 296], [1400, 244], [1352, 262], [1310, 226], [1262, 262], [1216, 270], [1170, 312], [1120, 322], [1090, 300], [1050, 286], [1006, 290], [972, 330], [940, 318], [912, 344], [882, 330], [862, 312], [846, 352], [812, 396], [804, 436], [776, 470], [742, 496], [708, 536], [716, 584], [700, 620], [726, 666]],
      [[902, 292], [924, 286], [926, 302], [906, 306], [902, 292]],
    ];
    coasts.forEach((c) => add("coast", "path", { d: path(c), pathLength: 1 }));
    add("isle", "path", { d: path(CITY.ISLAND.map(onMap), true) });
    add("barrier", "path", { pathLength: 1, d: path([[690, 512], [664, 462], [676, 396], [660, 352], [694, 296], [722, 262], [738, 196], [764, 132], [790, 104], [874, 98], [896, 128], [884, 190], [858, 262], [862, 306], [838, 372]]) });
    const words = (cls, text, x, y, right) => { const p = LETTERS.strokePath(text), k = 0.94; return el("path", { class: "cap " + cls, d: p.d, transform: `translate(${right ? x - p.width * k : x} ${y}) scale(${k})` }); };
    svg.appendChild(el("g", { class: "tag g" }, words("g", "TIDE", 268, 126), words("g", "BARRIER", 268, 178), el("line", { class: "lead", x1: 272, y1: 169, x2: 746, y2: 169 })));
    svg.appendChild(el("g", { class: "tag o" }, words("o", "ISLAND OF", 1138, 366, true), words("o", "NOCTERA", 1138, 418, true), el("line", { class: "lead", x1: 776, y1: 407, x2: 1140, y2: 407 })));
    $("mapScreen").appendChild(svg);
    const narrow = window.matchMedia("(max-width: 640px)"), crop = () => svg.setAttribute("viewBox", narrow.matches ? "252 0 904 666" : "0 0 1568 666");
    crop(); narrow.addEventListener("change", crop);
  }

  /* ================= the control room ================= */
  const pins = [];
  let trail, craft;
  const turned = ([x, z]) => [z, x + 1000]; // the island lies along the wall
  const onWall = ([x, y]) => [clamp(x, 560, 4200), clamp(y, 70, 1890)]; // a glider beyond the edge waits at the edge
  function neonMap() {
    const svg = el("svg", { viewBox: "460 0 3830 1960", role: "group", "aria-label": "Street map of Noctera in neon tubes, one colour for each district, with the way of the glider" });
    const halo = el("g", { class: "halo" }), tubes = el("g"); svg.append(halo, tubes);
    const tube = (colour, width, d) => { for (const [group, k] of [[halo, 2.2], [tubes, 1]]) group.appendChild(el("path", { class: "tube", d, stroke: `var(--neon-${colour})`, "stroke-width": width * k })); };
    const lines = (list) => list.map((l) => path(l.map(turned))).join("");
    const frame = [[500, 330], [800, 24], [3950, 24], [4250, 330], [4250, 1630], [3950, 1936], [800, 1936], [500, 1630]];
    svg.appendChild(el("path", { class: "tube", d: path(frame, true), stroke: "#3fa3a6", "stroke-width": 9 }));
    for (const id of Object.keys(CITY.DISTRICTS)) tube(id.toLowerCase(), 26, lines(CITY.streets(id, 150)));
    tube("shore", 40, path(CITY.ISLAND.map(turned), true));
    tube("shore", 24, lines([[[146, 1572], [330, 1552]], [[236, 1740], [412, 1702]], [[500, 2160], [676, 2280]]]));
    /* the far banks: a green tube, a red one beside it and blue lamps */
    const bank = CITY.EAST_BANK.filter(([x, z]) => x < 760 && z > 700), far = CITY.FAR_BANK.filter(([x]) => x < 800), west = [[-930, 640], [-820, 900], [-880, 1180], [-900, 1600], [-960, 2050]];
    for (const line of [bank, far, west]) {
      const side = line === west ? -1 : 1;
      tube("bank", 34, path(line.map(([x, z]) => turned([x + side * 26, z])))); tube("line", 24, path(line.map(([x, z]) => turned([x, z]))));
      line.forEach((p, i) => { if (i) { const q = turned([(p[0] + line[i - 1][0]) / 2, (p[1] + line[i - 1][1]) / 2]); svg.appendChild(el("circle", { cx: q[0], cy: q[1], r: 15, fill: "#3a8cff" })); } });
    }
    for (const [id, x, z] of [["E", -20, 1360], ["F", -440, 1880], ["G", 210, 2010], ["H", -470, 2290], ["K", 40, 3120]]) {
      const [cx, cy] = turned([x, z]), p = LETTERS.strokePath(id);
      svg.appendChild(el("rect", { x: cx - 72, y: cy - 86, width: 144, height: 172, fill: "#020303" }));
      svg.appendChild(el("path", { class: "tube", d: p.d, stroke: `var(--neon-${id.toLowerCase()})`, "stroke-width": 7.5, transform: `translate(${cx - p.width * 1.7} ${cy - 61}) scale(3.4)` }));
    }
    trail = el("path", { class: "trail" }); craft = el("path", { class: "craft", d: "M62 0L-34 -40L-14 0L-34 40Z" });
    svg.appendChild(trail);
    CITY.ROOFS.forEach((r, i) => {
      const [x, y] = turned([r.x, r.z]), pin = el("g", { class: "pin", role: "button", tabindex: 0, "aria-pressed": String(i === 0), "aria-label": `Roof ${i + 1}, ${r.name}` }, el("circle", { cx: x, cy: y, r: 90, style: "fill:transparent;stroke:none" }), el("circle", { cx: x, cy: y, r: 30 }));
      pin.addEventListener("click", () => begin(i));
      pin.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); begin(i); } });
      pins.push(pin); svg.appendChild(pin);
    });
    svg.appendChild(craft);
    $("neonScreen").appendChild(svg);
  }
  function followOnMap() {
    trail.setAttribute("d", path([...f.track.filter((p) => p[2] > 560).map(([x, , z]) => onWall(turned([x, z]))), onWall(turned([f.x, f.z]))]));
    craft.setAttribute("transform", `translate(${onWall(turned([f.x, f.z])).join(" ")}) rotate(${f.yaw})`);
  }

  /* ---- wall of lamps: every row is one figure in binary, eleven columns ---- */
  const bits = (n) => clamp(n, 0, 2047).toString(2).padStart(11, "0");
  const ROWS = [["Height", (r) => r.height, "m"], ["Speed", (r) => r.speed, "knots"], ["Distance to the roof", (r) => r.distance, "m"], ["Course", (r) => r.course, "degrees"], ["Time in flight", (r) => r.seconds, "s"]];
  const LAMP = { white: ["#fffbe2", "#f3dc98"], amber: ["#ffbf1e", "#e08500"], red: ["#ff2a18", "#c80d00"], green: ["#32ff78", "#0fae45"], blue: ["#5b8dff", "#2448d8"] };
  function sheet(id, ratio) { // a canvas as sharp as the screen; returns its context and its width
    const c = $(id), r = c.getBoundingClientRect(), k = Math.min(2, window.devicePixelRatio || 1), w = Math.max(2, Math.round(r.width * k)), h = Math.round(w / ratio);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return [c.getContext("2d"), w, h];
  }
  function lamp(c, x, y, rx, ry, colour, on = 1) {
    if (on <= 0) { c.fillStyle = "#241d1a"; c.beginPath(); c.ellipse(x, y, rx * 0.8, ry * 0.8, 0, 0, 7); c.fill(); return; }
    const [core, rim] = LAMP[colour]; c.globalAlpha = on;
    c.shadowColor = rim; c.shadowBlur = 24 * lampScale; c.fillStyle = core; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); c.shadowBlur = 0; c.globalAlpha = 1;
  }
  let lampScale = 1;
  function drawLamps() {
    const [c, w, h] = sheet("lamps", 2.44), k = w / 2562, r = FLIGHT.readings(f), beat = calm.matches || S.frozen ? 0 : Math.floor(S.clock * 2);
    lampScale = k; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#474440"; c.fillRect(0, 0, w, h); c.setTransform(k, 0, 0, k, 0, 0);
    const flying = f.phase === "flying";
    for (let n = 0; n < 4; n++) {
      const mirror = n % 2, X = (x) => (mirror ? 628 - x : x);
      c.save(); c.translate(8 + n * 640, 0); c.fillStyle = "#0d0b0b"; c.fillRect(0, 14, 628, 1022);
      c.fillStyle = "#37302a"; c.fillRect(6, 52, 616, 76);
      [..."rrrwrwrrwrr"].forEach((s, i) => lamp(c, X(112 + i * 40.5), 90, 14, 16, s === "w" ? "white" : "red"));
      ROWS.forEach(([, read], row) => {
        const y = 180 + row * 70, on = row < 4 || n !== 1, code = bits(read(r)), before = bits(Math.max(0, read(r) - 1)), colour = ["white", "amber", "red", "white", "amber"][row];
        const indent = [40, 0, -8, 6, 34][(row + n) % 5];
        for (let i = 0; i < 11; i++) {
          const x = (mirror ? 140 : 232) + indent + i * 23.5;
          lamp(c, x, y, 10, 17, colour, on ? 1 : 0);
          if (code[i] === "1") lamp(c, x, y - 30, 10, 15, colour, on ? 1 : 0); else if (before[i] === "1") lamp(c, x, y + 30, 10, 15, colour, on ? 1 : 0);
        }
        /* square lamps: lit while the row is safe */
        const fine = [r.above > 0, r.speed < 80, true, true, flying][row];
        c.fillStyle = fine ? "#fff0d2" : "#5d5852"; c.shadowColor = "#e8a862"; c.shadowBlur = fine ? 18 * k : 0; c.beginPath(); c.roundRect(X(180) - 19, y - 25, 38, 50, 10); c.fill(); c.shadowBlur = 0;
        c.fillStyle = "#6d0c0a"; for (let i = 0; i < 3; i++) if ((row * 7 + i * 3 + n + beat) % 4) c.fillRect(X(100) - 32 + i * 22, y - 10, 14, 20);
        for (const x of [545, 592]) { c.fillStyle = "#2c2724"; c.beginPath(); c.ellipse(X(x), y, 11, 19, 0, 0, 7); c.fill(); }
      });
      dial(c, X(262), 646, n, r, flying);
      c.fillStyle = "#1c1a19"; for (const x of [40, 400, 480, 560]) c.fillRect(X(x) - (mirror ? 60 : 0), 545, 60, 230);
      c.fillStyle = "#52400f"; for (let i = 0; i < 9; i++) c.fillRect(X(490 + (i % 3) * 20), 590 + Math.floor(i / 3) * 40, 9, 24);
      c.fillStyle = "#070606"; c.fillRect(24, 850, 580, 76); c.fillRect(24, 942, 580, 76); c.fillStyle = "#23201f"; for (let i = 0; i < 4; i++) c.fillRect(54 + i * 138, 880, 96, 14);
      if (S.reading === n) { c.strokeStyle = "#ffcf6a"; c.lineWidth = 6; c.strokeRect(5, 19, 618, 1012); }
      c.restore();
    }
  }
  /* Coloured bars behind a round milky glass: descent, bank, warning, brake. */
  function dial(c, x, y, n, r, flying) {
    c.save(); c.beginPath(); c.arc(x, y, 92, 0, 7); c.fillStyle = "#5f605f"; c.fill(); c.strokeStyle = "#2c2a29"; c.lineWidth = 9; c.stroke(); c.clip();
    const bar = (colour, bx, by, bw, bh, on = true) => { if (!on) return; const [core, rim] = LAMP[colour]; c.shadowColor = rim; c.shadowBlur = 26 * lampScale; c.fillStyle = core; c.beginPath(); c.roundRect(x + bx, y + by, bw, bh, 9); c.fill(); c.shadowBlur = 0; };
    if (n === 0) { const fall = clamp(-f.pitch / 28, 0, 1); bar("green", -34, -78, 26, 32, fall < 0.5); bar("green", 8, -78, 26, 32, fall < 0.5); bar("green", -62, 22, 124, 34); }
    if (n === 1) { bar("red", -48, -4, 28, 78, f.bank < 8); bar("green", 28, -52, 28, 44, f.bank > -8); bar("green", 28, 2, 28, 66, f.bank > -20); }
    if (n === 2) { bar("red", -14, -70, 28, 140, !!f.warn); bar("green", -60, 18, 120, 30, !f.warn); }
    if (n === 3) { bar("blue", -8, -62, 26, 124); bar("red", 24, -62, 26, 124, flying ? f.brake : true); }
    c.restore();
  }

  /* ---- radars: what is around the glider, and its way down seen from the side ---- */
  function drawRadars() {
    const [c, w, h] = sheet("radars", 2), k = w / 1200; lampScale = k;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#0f0d0b"; c.fillRect(0, 0, w, h); c.setTransform(k, 0, 0, k, 0, 0);
    for (let n = 0; n < 2; n++) {
      c.save(); c.translate(n * 600, 0);
      const face = c.createLinearGradient(0, 0, 500, 600); face.addColorStop(0, "#5d4f42"); face.addColorStop(1, "#2a231d");
      c.fillStyle = face; c.beginPath(); c.moveTo(24, 40); c.lineTo(560, 14); c.lineTo(588, 574); c.lineTo(52, 588); c.fill();
      c.fillStyle = "#040706"; c.beginPath(); c.arc(302, 300, 214, 0, 7); c.fill(); c.strokeStyle = "#7a6c5c"; c.lineWidth = 7; c.stroke();
      for (let i = 0; i < 16; i++) { const right = i > 6, row = right ? i - 7 : i; const hot = (i * 5 + n + Math.floor(f.time / 3)) % 4 !== 1; c.fillStyle = hot ? "#ff2a1c" : "#4a120d"; c.shadowColor = "#ff1a0a"; c.shadowBlur = hot ? 14 * k : 0; c.fillRect(right ? 530 + (row % 2) * 4 : 42 + (row % 2) * 16, (right ? 168 : 92) + row * (right ? 40 : 30), right ? 36 : 22, 12); }
      c.shadowBlur = 0; c.save(); c.beginPath(); c.arc(302, 300, 208, 0, 7); c.clip(); c.translate(302, 300);
      const blob = (x, y, r, a) => { c.globalAlpha = a; c.shadowColor = "#12ff78"; c.shadowBlur = 14 * k; c.fillStyle = "#35ff8f"; c.beginPath(); c.ellipse(x, y, r, r * 0.8, 0, 0, 7); c.fill(); c.shadowBlur = 0; c.globalAlpha = 1; };
      if (n === 0) {
        const a = (f.yaw * Math.PI) / 180, put = (x, z) => { const dx = x - f.x, dz = z - f.z; return [(dx * Math.cos(a) - dz * Math.sin(a)) * 0.42, -(dx * Math.sin(a) + dz * Math.cos(a)) * 0.42]; };
        for (const b of city.list) { const [x, y] = put(b.x, b.z); if (x * x + y * y > 44000) continue; const high = b.h > f.y - 20; c.globalAlpha = high ? 0.95 : 0.2; c.fillStyle = "#1fb860"; c.fillRect(x - 3, y - 3, high ? 9 : 5, high ? 9 : 5); }
        c.globalAlpha = 1; f.track.slice(-26).forEach((p, i, all) => { const [x, y] = put(p[0], p[2]); blob(x, y, i % 4 ? 5 : 9, 0.25 + (0.75 * i) / all.length); }); blob(0, 0, 11, 1);
        const [x, y] = put(f.roof.x, f.roof.z), far = Math.hypot(x, y), m = far > 190 ? 190 / far : 1; c.strokeStyle = "#d9ffe6"; c.lineWidth = 4; c.strokeRect(x * m - 9, y * m - 9, 18, 18);
      } else {
        const s = f.roof.start, span = Math.hypot(f.roof.x - s.x, f.roof.z - s.z), put = (p) => [-150 + (Math.hypot(p[0] - s.x, p[2] - s.z) / span) * 280, 120 - ((p[1] - f.roof.h) / (s.y - f.roof.h)) * 250];
        c.strokeStyle = "#0f6b3a"; c.lineWidth = 3; c.setLineDash([4, 12]); c.beginPath(); c.moveTo(...put([s.x, s.y, s.z])); c.lineTo(130, 120); c.stroke(); c.setLineDash([]);
        [...f.track, [f.x, f.y, f.z]].forEach((p, i, all) => blob(...put(p), i === all.length - 1 ? 12 : i % 5 ? 6 : 10, 0.45 + (0.55 * i) / all.length));
        c.strokeStyle = "#d9ffe6"; c.lineWidth = 4; c.beginPath(); c.moveTo(112, 126); c.lineTo(148, 126); c.stroke();
      }
      c.restore(); c.restore();
    }
  }
  function room() {
    followOnMap(); drawLamps(); drawRadars();
    const r = FLIGHT.readings(f), state = { ready: "The glider is waiting.", flying: `The autopilot flies the glider to roof ${f.index + 1}, ${f.roof.name}, while you are here. Press F to take over.`, landed: `The glider is down on roof ${f.index + 1}. Choose a roof on the map to fly again.`, crashed: "The glider was lost. Choose a roof on the map to fly again." }[f.phase];
    const [name, read, unit] = ROWS[S.reading] ?? [], text = name ? `${name}: ${read(r)} ${unit}, or ${bits(read(r))} in lamps. ${state}` : state;
    if (text !== S.roomSaid) { S.roomSaid = text; $("roomSay").textContent = text; }
  }
  const readNext = () => { S.reading = S.reading >= ROWS.length - 1 ? 0 : S.reading + 1; paint(); };

  /* ================= sound: own synthesis, off until asked ================= */
  let audio = null, gust = null, nextTick = 0;
  function setSound(on) {
    if (on && !audio) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      audio = new A(); const n = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const noise = audio.createBufferSource(); noise.buffer = n; noise.loop = true; gust = { low: audio.createBiquadFilter(), gain: audio.createGain() }; gust.low.type = "bandpass"; gust.low.Q.value = 0.8; gust.gain.gain.value = 0;
      noise.connect(gust.low).connect(gust.gain).connect(audio.destination); noise.start();
    }
    S.sound = on; if (audio) audio[on ? "resume" : "suspend"]();
    press("sound", on);
  }
  function wind() { if (!S.sound || !gust) return; const on = f.phase === "flying" && !S.paused; gust.gain.gain.setTargetAtTime(on ? 0.015 + f.speed * 0.0011 : 0, audio.currentTime, 0.2); gust.low.frequency.setTargetAtTime(180 + f.speed * 14, audio.currentTime, 0.2); }
  function tone(hz, from, long) { const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + from; o.type = "triangle"; o.frequency.value = hz; v.gain.setValueAtTime(0.09, t); v.gain.exponentialRampToValueAtTime(0.001, t + long); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + long); }
  function tick() { if (S.sound && audio && S.clock > nextTick) { nextTick = S.clock + clamp(f.warn.seconds / 8, 0.12, 0.7); tone(940, 0, 0.09); } }
  function chime(good) { if (S.sound && audio) (good ? [392, 523, 659] : [220, 147]).forEach((hz, i) => tone(hz, i * 0.16, 0.4)); }

  /* ================= tabs, keys, buttons ================= */
  function open(tab) {
    S.tab = tab; S.pointer = null; Object.keys(S.hold).forEach((k) => { S.hold[k] = 0; });
    for (const t of ["map", "flight", "room"]) { $("view-" + t).hidden = t !== tab; $("tab-" + t).setAttribute("aria-selected", String(t === tab)); }
    if (tab === "map" && f.phase === "flying") setPause(true);
    if (tab === "room") { if (f.phase === "ready") FLIGHT.start(f); setPause(false); }
    window.scrollTo(0, 0); paint();
  }
  const toggle = {
    brake: () => press("brake", (S.latch = !S.latch)),
    help: () => press("help", (S.help = !S.help)),
    auto: () => { press("auto", (S.auto = !S.auto)); if (S.auto) { FLIGHT.start(f); setPause(false); } },
    pause: () => setPause(!S.paused),
    sound: () => setSound(!S.sound),
  };
  const STICK = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", a: "left", d: "right", w: "up", s: "down", " ": "brake" };
  const KEYS = {
    i: () => open("map"), f: () => open("flight"), c: () => open("room"), p: toggle.pause, m: toggle.sound,
    r: () => { begin(); if (S.tab === "map") open("flight"); }, n: () => begin((f.index + 1) % CITY.ROOFS.length), b: toggle.brake, h: toggle.help, o: toggle.auto, l: () => { if (S.tab === "room") readNext(); },
    Enter: () => { if (S.tab === "map") open("flight"); },
  };
  Object.keys(VIEWS).forEach((v, i) => { KEYS[i + 1] = () => { setView(v); if (S.tab !== "flight") open("flight"); paint(); }; $("view-" + v).addEventListener("click", () => { setView(v); paint(); }); });
  const isButton = (t) => !!t && (t.tagName === "BUTTON" || t.tagName === "A");
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ((k === " " || k === "Enter") && isButton(e.target)) return;
    if (S.tab === "flight" && STICK[k]) { e.preventDefault(); if (!e.repeat) { S.hold[STICK[k]] = 1; if (k !== " " || f.phase !== "ready") steering(); } return; }
    if (!KEYS[k] || e.repeat) return;
    e.preventDefault(); KEYS[k]();
  });
  window.addEventListener("keyup", (e) => { const s = STICK[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (s) S.hold[s] = 0; });
  window.addEventListener("blur", () => { Object.keys(S.hold).forEach((k) => { S.hold[k] = 0; }); S.pointer = null; });

  const stage = $("stage"), at = (e) => { const r = stage.getBoundingClientRect(); return [clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1), clamp(1 - ((e.clientY - r.top) / r.height) * 2, -1, 1)]; };
  stage.addEventListener("pointerdown", (e) => { if (e.button) return; e.preventDefault(); if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId); S.pointer = at(e); steering(); });
  stage.addEventListener("pointermove", (e) => { if (S.pointer) S.pointer = at(e); });
  for (const type of ["pointerup", "pointercancel"]) stage.addEventListener(type, () => { S.pointer = null; });
  for (const id of ["left", "right", "up", "down"]) {
    const b = $(id);
    b.addEventListener("pointerdown", () => { S.hold[id] = 1; steering(); });
    for (const type of ["pointerup", "pointercancel", "pointerleave", "blur"]) b.addEventListener(type, () => { S.hold[id] = 0; });
    b.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); S.hold[id] = 1; steering(); } });
    b.addEventListener("keyup", () => { S.hold[id] = 0; });
  }
  const click = (id, fn) => $(id).addEventListener("click", fn);
  Object.entries(toggle).forEach(([id, fn]) => click(id, fn));
  click("go", KEYS.Enter); click("again", KEYS.r); click("other", KEYS.n); click("read", readNext);
  for (const t of ["map", "flight", "room"]) click("tab-" + t, () => open(t));
  CITY.ROOFS.forEach((_, i) => click("roof-" + i, () => begin(i)));
  click("lamps", (e) => { const r = $("lamps").getBoundingClientRect(); S.reading = clamp(Math.floor(((e.clientX - r.left) / r.width) * 4), 0, 3); paint(); });
  window.addEventListener("resize", paint);

  openingMap(); neonMap(); setView("nose");
  window.requestAnimationFrame(frame);

  window.ESTEL = {
    S, get flight() { return f; }, open, begin, paint, labels, advice, setView,
    /* tests and captures: stop the clock, then move it by hand */
    freeze(on = true) { S.frozen = on; }, step(s) { for (let t = 0; t < s - 1e-9; t += 1 / 30) advance(1 / 30); paint(); },
    place(where) { Object.assign(f, where); FLIGHT.look(f); paint(); },
    picture: () => !!picture,
  };
})();
