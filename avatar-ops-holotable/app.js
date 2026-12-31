"use strict";
(function () {
  const { GROUND: G, CORE, GLASS: L, POD, TABLE } = window, { clamp } = G, $ = (id) => document.getElementById(id), TAU = Math.PI * 2;
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 700px)");
  let game = CORE.create(Date.now()), S = game.S, screen = "glass", wide = false, held = false, now = 0, last = 0, seenPhase = "";
  const layers = { SKULL: true, FOLDS: true, THREADS: true, AREAS: true, SPARKS: true, SLICES: true, TRACE: true, ROOM: true };
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  /* ---------- glass ---------- */
  const K = 1.5, head = $("head"), hc = head.getContext("2d"); let art = null, zoom = { k: 1, x: 640, y: 360 }, aim = { k: 1, x: 640, y: 360 };
  const VIEWS = { "Whole head": [1, 640, 360, "M27 8c5 0 7 4 6 8l-1 4c6 2 8 4 8 10l-1 14h-4l-1 14h-6l-1-13-1 13h-6l-1-14h-4l-1-14c0-6 2-8 8-10l-1-4c-1-4 1-8 6-8z"], "Cord": [1.75, 730, 520, "M26 7c6 0 8 5 6 9s-7 6-6 13 8 8 7 16-5 9-5 14h-5c0-7 5-9 5-15s-7-9-7-16 5-10 4-13-4-8 1-8z"], "Brain": [1.42, 716, 262, "M27 9c10 0 15 7 15 15 0 7-4 10-4 15 0 6 5 8 9 11v9H7v-9c4-3 9-5 9-11 0-5-4-8-4-15 0-8 5-15 15-15z"] };
  function paintArt() { art = { brain: L.brain(K), head: L.head(K), areas: CORE.AREAS.map((a, i) => L.area(a, i, K)), threads: L.threads(CORE.AREAS) }; paintThreads(); }
  /* The threads are many: each group is painted once, and shown by its share. */
  function paintThreads() {
    const sheet = (f) => { const cv = L.make(1920, 1080), c = cv.getContext("2d"); c.scale(K, K); c.shadowColor = "rgba(255,90,60,.8)"; c.shadowBlur = 2; f(c); return cv; }, t = art.threads;
    art.cord = sheet((c) => L.lines(c, t.cord, 1, ["#d8604e", "#ec9a88", "#b84a40", "#f6d8d0", "#8fc4d0", "#c85a4c"], .62, .95));
    art.burst = sheet((c) => L.lines(c, t.burst, 1, ["#f4785c", "#ff9c82", "#d85848", "#ffd2c0", "#c89ab4"], .6, .95));
    art.to = t.to.map((l) => sheet((c) => L.lines(c, l, 1, ["#f08468", "#ffc0a8", "#ffe8dc", "#a8d8dc"], .5, .75)));
    /* nerves of the shoulders, yellow, under the cord */
    art.nerves = sheet((c) => { const p = L.lcg(5); c.lineJoin = "round"; for (let n = 0; n < 7; n++) { c.strokeStyle = ["#ffcf4a", "#ff8a3c", "#ffe98a"][n % 3]; c.lineWidth = 1.4; c.beginPath(); let x = 706, y = 640 + n * 9; c.moveTo(x, y); const s = n % 2 ? 1 : -1; for (let i = 0; i < 24; i++) { x += s * (4 + p() * 10); y += (p() - .42) * 12; c.lineTo(x, y); } c.stroke(); } });
  }
  const grown = CORE.AREAS.map(() => 0);
  function drawGlass(dt) {
    const c = hc, t = calm.matches ? 0 : now, scanning = S.phase === "scan" ? S.ring : S.phase === "open" || S.phase === "closing" ? 0 : 1, asleep = S.phase === "back" || S.phase === "search" || S.phase === "found";
    CORE.AREAS.forEach((_, i) => { grown[i] = held || calm.matches ? +S.lit[i] : clamp(grown[i] + (S.lit[i] ? dt : -dt) * 1.1); });
    for (const k in zoom) zoom[k] += (aim[k] - zoom[k]) * (held || calm.matches ? 1 : Math.min(1, dt * 5));
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1920, 1080); c.setTransform(K * zoom.k, 0, 0, K * zoom.k, K * (640 - zoom.x * zoom.k), K * (360 - zoom.y * zoom.k));
    if (layers.SKULL) { c.globalAlpha = asleep ? .55 : 1; c.drawImage(art.head, 0, 0, 1280, 720); c.globalAlpha = 1; }
    const down = 10 + 730 * scanning, lightUp = asleep ? .5 : 1; c.save(); c.beginPath(); c.rect(0, 0, 1280, down); c.clip();
    if (layers.FOLDS) { c.globalAlpha = .97 * lightUp; c.drawImage(art.brain.cv, art.brain.x, art.brain.y, art.brain.w, art.brain.h); c.globalAlpha = 1; }
    const total = grown.reduce((a, b) => a + b, 0) / 5;
    if (layers.AREAS) art.areas.forEach((a, i) => { if (!grown[i]) return; const f = calm.matches || held ? 1 : .90 + .10 * Math.sin(t * 2.3 + i * 2); c.globalAlpha = grown[i] * f; c.drawImage(a.cv, a.x, a.y, a.s, a.s); c.globalAlpha = 1; });
    if (layers.THREADS) {
      const put = (cv, a) => { if (a > .01) { c.globalAlpha = Math.min(1, a); c.drawImage(cv, 0, 0, 1280, 720); } };
      put(art.cord, (.30 + .48 * total) * lightUp); put(art.nerves, .5 * (.3 + total * .7) * lightUp); put(art.burst, total * .85); art.to.forEach((cv, i) => put(cv, grown[i])); c.globalAlpha = 1;
    }
    if (layers.SPARKS && total) { c.globalCompositeOperation = "lighter"; art.threads.cord.forEach((p, i) => { if (i % 3) return; const q = ((t * .22 + G.hash(i, 1)) % 1) * (p.length - 1), a = p[q | 0]; L.glow(c, a[0], a[1], 4.5, "255,210,170", total * .8); }); art.threads.to.forEach((ls, n) => { if (!grown[n]) return; ls.forEach((p, i) => { if (i % 2) return; const a = p[(((t * .45 + G.hash(i, n)) % 1) * (p.length - 1)) | 0]; L.glow(c, a[0], a[1], 4.5, "255,240,200", grown[n] * .8); }); }); c.globalCompositeOperation = "source-over"; }
    c.restore();
    if (S.phase === "scan" && S.ring) for (let i = 0; i < 4; i++) { const y = down - i * 15, w = i ? 1.5 : 4; c.strokeStyle = `rgba(150,255,250,${i ? .5 - i * .1 : .95})`; c.lineWidth = w; c.shadowColor = "#5ff"; c.shadowBlur = i ? 0 : 16; c.beginPath(); c.ellipse(760, y, 330, 34, 0, 0, TAU); c.stroke(); c.shadowBlur = 0; }
    c.setTransform(K, 0, 0, K, 0, 0); if (layers.TRACE && !narrow.matches) trace(c, t);
  }
  /** Trace at the foot of the glass, with the time of the link. */
  function trace(c, t) {
    const T = POD.T; c.strokeStyle = "#5fb8c4"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(512, 740); c.lineTo(507, 576); c.lineTo(560, 570); c.moveTo(948, 576); c.lineTo(1020, 576); c.lineTo(1027, 740); c.stroke(); c.strokeStyle = "#eafff4"; c.lineWidth = 5; c.beginPath(); c.moveTo(1008, 576); c.lineTo(1023, 577); c.lineTo(1025, 596); c.stroke();
    c.fillStyle = "rgba(6,36,48,.72)"; c.fillRect(707, 573, 210, 62); c.strokeStyle = "#3fa8a8"; c.lineWidth = 1.4; c.strokeRect(707, 573, 210, 62); c.fillStyle = "#7fd8cc"; c.fillRect(815, 575, 98, 2);
    for (let i = 0; i < 100; i++) { const quiet = S.phase === "open" || S.phase === "closing", n = (.16 + .5 * G.noise(i * .9, 3 + t * 1.4) * G.noise(i / 9, 7)) + (quiet ? 0 : .8 * Math.exp(-(((i - 28) / 5) ** 2)) + .95 * Math.exp(-(((i - 68) / 3) ** 2))) * (.6 + .4 * G.noise(i, t * 2)), h = 46 * clamp(n); c.fillStyle = "#38a4a8"; c.fillRect(710 + i * 2.05, 624 - h, 1.7, h); c.fillStyle = "#c8e8dc"; c.fillRect(710 + i * 2.05, 624 - h * .6, 1.7, h * .6); }
    T(c, "LINK  TIME", 950, 590, 10, "#3f9ab4"); T(c, POD.clock(S.link).replace(".", ":"), 921, 609, 19, "#35b4dc"); CORE.AREAS.forEach((a, i) => T(c, `${a.name.toUpperCase()}  ${S.lit[i] ? "OPEN" : "SHUT"}`, 520, 592 + i * 9, 7.5, "#8fc8d0")); T(c, "SLEEPER", 520, 580, 9, "#7fe0d0");
    for (let i = 0; i < 3; i++) { const y = 654 + i * 10; T(c, `LEAD ${i + 1}`, 870, y + 4, 8, "#8fb0b8"); T(c, `LEAD ${i + 4}`, 976, y + 4, 8, "#8fb0b8"); const g = c.createLinearGradient(904, 0, 966, 0); g.addColorStop(0, "rgba(230,240,236,0)"); g.addColorStop(.5, `rgba(230,240,236,${.5 + .5 * G.noise(t * 3, i * 5)})`); g.addColorStop(1, "rgba(230,240,236,0)"); c.fillStyle = g; c.fillRect(904, y, 62, 4); }
  }

  /* ---------- pod ---------- */
  const parts = Object.entries(POD.PARTS).map(([id, b]) => { const cv = $(id), k = 1.25; cv.width = b[2] * k; cv.height = b[3] * k; return { id, cv, c: cv.getContext("2d"), b, k }; });
  const faceCv = L.make(680, 733), fc = faceCv.getContext("2d"), far = $("far"), fx = far.getContext("2d"), small = L.make(320, 180), sc = small.getContext("2d"), smallIm = sc.createImageData(320, 180); let faceKey = "", farKey = "";
  const eyesOpen = () => (S.phase === "open" ? 1 : S.phase === "closing" ? clamp(S.lid * 1.6) : S.phase === "back" ? clamp((S.t - .6) / .8) : S.phase === "search" || S.phase === "found" ? 1 : 0);
  function drawFace() {
    const open = eyesOpen(), key = open.toFixed(1); if (key === faceKey) return; faceKey = key; fc.setTransform(1, 0, 0, 1, 0, 0); fc.clearRect(0, 0, 680, 733);
    fc.setTransform(6.3, 0, 0, 5.45, 15, 16); L.face(fc, { k: 5.8, open, skin: "#48727c", shade: "#112f3a", light: "#8dbcc6", hair: "#0a1c1e", cloth: "#0f3a38", eye: "#2c5c66", white: "#a9c8cc", lip: "#2a4048" });
  }
  /** Through the other body's eyes. */
  function drawFar() {
    const w = game.where(), low = S.t < CORE.WAKE && S.phase === "there" || S.phase === "lie" && S.t > 1, way = calm.matches ? Math.round(S.way * 4) / 4 : S.way, key = [way.toFixed(3), low, S.phase].join(); if (key === farKey) return; farKey = key;
    const from = calm.matches ? { ...CORE.create().where(), ...w } : w, sway = calm.matches || low ? 0 : Math.sin(S.way * 60) * .012;
    const marks = G.eyes(smallIm.data, 320, 180, { ...from, low, tilt: low ? -.02 : sway }); sc.putImageData(smallIm, 0, 0); fx.imageSmoothingQuality = "high"; fx.drawImage(small, 0, 0, 400, 225); fx.save(); fx.scale(1.25, 1.25);
    for (const m of marks) if (m.seen && m.d > .02) sprite(fx, m); fx.restore();
    fx.globalCompositeOperation = "multiply"; const g = fx.createRadialGradient(200, 110, 60, 200, 110, 260); g.addColorStop(0, "#fff"); g.addColorStop(1, "#5a7a88"); fx.fillStyle = g; fx.fillRect(0, 0, 400, 225); fx.globalCompositeOperation = "source-over";
  }
  function sprite(c, m) {
    const h = m.k, x = m.x, y = m.y; c.strokeStyle = c.fillStyle = "#16343a";
    if (m.id === "mast") { c.lineWidth = Math.max(.8, h * .8); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 34 * h); c.moveTo(x - 7 * h, y); c.lineTo(x, y - 24 * h); c.lineTo(x + 7 * h, y); c.moveTo(x - 5 * h, y - 28 * h); c.lineTo(x + 5 * h, y - 28 * h); c.stroke(); }
    else if (m.id === "tree") { c.lineWidth = Math.max(.8, 1.4 * h); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 26 * h); c.stroke(); for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x + (i % 2 ? 3 : -3) * h, y - (14 + i * 5) * h, (9 - i * 1.4) * h, 3 * h, 0, 0, TAU); c.fill(); } }
    else if (m.id === "rock") { c.fillStyle = "#4a6c6c"; c.beginPath(); c.moveTo(x - 9 * h, y); c.lineTo(x - 7 * h, y - 15 * h); c.lineTo(x - 2 * h, y - 19 * h); c.lineTo(x - .6 * h, y); c.fill(); c.beginPath(); c.moveTo(x + .8 * h, y); c.lineTo(x + 2 * h, y - 16 * h); c.lineTo(x + 7 * h, y - 11 * h); c.lineTo(x + 9 * h, y); c.fill(); }
  }
  function drawPod() {
    drawFace(); const live = S.phase === "there" || S.phase === "lie"; if (live) drawFar(); const t = calm.matches ? 0 : now, stage = { open: 0, closing: 0, scan: 0, areas: 1, tune: 2 }[S.phase] ?? 3;
    for (const p of parts) { p.c.setTransform(p.k, 0, 0, p.k, -p.b[0] * p.k, -p.b[1] * p.k); p.c.clearRect(p.b[0], p.b[1], p.b[2], p.b[3]); if (p.id === "cam") POD.cam(p.c, S, t, faceCv); else if (p.id === "column") POD.column(p.c, S, t, S.safe !== null ? 5 : stage); else POD.right(p.c, S, t, live ? far : null); }
  }

  /* ---------- table ---------- */
  const isle = $("isle"), ic = isle.getContext("2d"), cloud = L.make(1280, 716), cc = cloud.getContext("2d"); let cloudIm = null, tableRoom = null, cloudKey = "", cam = null, spots = []; const look = { yaw: 0, pitch: .20 }, turnTo = { yaw: 0, pitch: .20 };
  function drawTable(dt) {
    tableRoom ||= TABLE.room(); cloudIm ||= cc.createImageData(1280, 716); for (const k in look) look[k] = Math.abs(turnTo[k] - look[k]) < .002 || held || calm.matches ? turnTo[k] : look[k] + (turnTo[k] - look[k]) * Math.min(1, dt * 7);
    const sweep = [["u", 0, [40, 230, 220]], ["v", 1, [236, 190, 40]]].map(([axis, i, rgb]) => ({ axis, rgb, on: S.running === i, at: S.pass[i], echo: S.echo && S.phase !== "back" ? S.echo[axis].filter((e) => S.pass[i] >= e) : [] }));
    const key = [look.yaw.toFixed(3), look.pitch.toFixed(3), S.running, sweep.map((s) => s.on ? s.at.toFixed(2) : s.echo.length).join()].join("|"); cam = G.camera(look.yaw, look.pitch, 1280, 716);
    if (key !== cloudKey) { cloudKey = key; G.table(cloudIm.data, 1280, 716, cam, sweep); cc.putImageData(cloudIm, 0, 0); }
    const k = narrow.matches ? 1.65 : 1, t = calm.matches ? 0 : now, c = ic; c.drawImage(tableRoom, 0, 0); TABLE.orbits(c, S, t, k, false); TABLE.signs(c, S, narrow.matches ? 1.45 : 1, S.phase === "search" || S.phase === "found" ? `Hers: ${S.body.h} m, ${S.body.mark.toLowerCase()} ${S.body.far} m ${S.body.side}` : "Nothing lost, nothing sought"); TABLE.under(c, cam, t); c.drawImage(cloud, 0, 0); TABLE.orbits(c, S, t, k, true); spots = TABLE.flags(c, S, cam, k, S.phase === "search" || S.phase === "found");
  }
  /** The ground under a pointer: the nearest cell on the picture, front first. */
  function pick(x, y) { let best = null; for (let j = 0; j <= 100; j++) for (let i = 0; i <= 100; i++) { const u = i / 100, v = j / 100; if (!G.land(u, v)) continue; const p = cam.to(u, v, G.height(u, v)), d = Math.hypot(p[0] - x, p[1] - y) + p[2] * 6; if (!best || d < best.d) best = { d, u, v, off: Math.hypot(p[0] - x, p[1] - y) }; } return best && best.off < 26 ? best : null; }

  /* ---------- log ---------- */
  let deskKey = "";
  function drawDesk() {
    const key = S.safe + "|" + S.phase; if (key === deskKey) return; deskKey = key; const cv = $("desk"), c = cv.getContext("2d"), r = L.lcg(21); c.setTransform(1, 0, 0, 1, 0, 0);
    let g = c.createLinearGradient(0, 0, 1280, 0); g.addColorStop(0, "#071a4a"); g.addColorStop(.35, "#061024"); g.addColorStop(1, "#0b2030"); c.fillStyle = g; c.fillRect(0, 0, 1280, 716); c.filter = "blur(4px)";
    c.fillStyle = "#0c49b8"; c.beginPath(); c.moveTo(0, 150); c.lineTo(425, 270); c.lineTo(425, 420); c.lineTo(0, 440); c.fill(); for (let i = 0; i < 60; i++) { c.fillStyle = ["#1f74e0", "#0a2c80", "#56a8f4", "#071c58"][r() * 4 | 0]; c.globalAlpha = .5; const x = r() * 420; c.fillRect(x, 160 + x * .28, 4 + r() * 14, 90 + r() * 150); } c.globalAlpha = 1; c.fillStyle = "#1a6fd0"; c.beginPath(); c.moveTo(20, 120); c.lineTo(420, 240); c.lineTo(420, 252); c.lineTo(20, 150); c.fill();
    c.fillStyle = "#03080f"; for (const [x, y, w, h] of [[480, 0, 60, 330], [540, 90, 90, 14], [420, 60, 860, 18], [1000, 0, 26, 420], [1080, 120, 200, 16], [1030, 300, 250, 24]]) c.fillRect(x, y, w, h); c.fillStyle = "#dff6ff"; c.fillRect(1124, 356, 156, 12); c.fillStyle = "#7f98a0"; c.fillRect(586, 142, 22, 40);
    c.filter = "blur(2px)"; c.fillStyle = "#050c18"; c.fillRect(0, 446, 186, 120); c.fillRect(0, 510, 62, 206); c.fillStyle = "#24507a"; c.beginPath(); c.ellipse(92, 447, 94, 12, 0, 0, TAU); c.fill(); for (let i = 0; i < 4; i++) { c.fillStyle = ["#39639c", "#1f3f9c", "#4b7a9c", "#2f5888"][i]; c.fillRect(190 + i * 34, 436 - (i % 2) * 14, 22, 200); c.fillStyle = "#08142c"; c.fillRect(190 + i * 34, 428 - (i % 2) * 14, 22, 14); } c.fillStyle = "#8fa4a8"; c.fillRect(196, 380, 120, 14); c.fillRect(372, 386, 46, 60); c.fillStyle = "#0a1424"; c.save(); c.translate(462, 384); c.rotate(-.42); c.fillRect(-46, -16, 100, 32); c.restore(); c.fillStyle = "#07142a"; c.fillRect(340, 500, 180, 120); c.filter = "none";
    c.setTransform(6.3, 0, 0, 5.35, 470, 14); L.face(c, { k: 5.2, open: S.phase === "open" || eyesOpen() ? .92 : 0, look: -.5, skin: "#33607c", shade: "#0b1f36", light: "#82aac4", hair: "#060d18", cloth: "#1a2c40", eye: "#1c3c4c", white: "#92acbc", lip: "#2c4258" }); c.setTransform(1, 0, 0, 1, 0, 0); g = c.createRadialGradient(760, 330, 160, 720, 360, 760); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,4,14,.72)"); c.fillStyle = g; c.fillRect(0, 0, 1280, 716);
    const p = $("photo").getContext("2d"); p.setTransform(1, 0, 0, 1, 0, 0); p.fillStyle = "#4ff0d6"; p.fillRect(0, 0, 84, 96); p.setTransform(.80, 0, 0, .74, 2, 8); L.face(p, { k: .8, open: 1, skin: "#35b8a4", shade: "#147066", light: "#7ff4e0", hair: "#083c38", cloth: "#0c4a48", eye: "#063430", white: "#a4fcec", lip: "#157a6e" });
  }
  let logView = "cam"; const kept = [];
  function drawLog() {
    drawDesk(); const s = S.saved; $("rec").textContent = S.phase === "open" ? "READY" : s ? "KEPT" : "REC"; $("rec").style.visibility = !s && S.phase !== "open" && !calm.matches && !held && now % 1.6 > 1.1 ? "hidden" : "visible";
    $("state").textContent = S.safe === null ? (S.phase === "open" ? "WAITING" : "ASLEEP") : S.safe ? "SAFE" : "BROKEN";
    const rows = [["Entry", 7 + kept.length - (s ? 1 : 0), 1], ["Place", S.phase === "found" ? `Carrow, ${S.body.h} m` : S.safe === null ? "Pod 4" : "Not known", 1], ["Sleeper", "Quill, A."], ["No.", "4 OST 118"], ["Link", POD.clock(S.link).slice(0, 8)], ["Keeper", "Marsh, O."], ["No.", "0 OST 027"], ["Tries", S.tries]];
    const html = rows.map(([a, b, solo]) => `<div${solo ? ' class="solo"' : ""}><dt>${a}:</dt><dd>${b}</dd></div>`).join(""); if ($("data").dataset.k !== html) { $("data").dataset.k = html; $("data").innerHTML = html; }
    $("ear-keep").disabled = S.phase !== "found" || s; for (const [id, v] of [["ear-cam", "cam"], ["ear-old", "old"], ["ear-todo", "todo"]]) $(id).setAttribute("aria-pressed", logView === v);
    const todo = [["Make one link", S.safe !== null], ["Break it off safely", S.safe === true], ["Find the body on the table", S.phase === "found"], ["Keep the entry", s]].map(([a, d]) => `${d ? "✓" : "–"} ${a}`), old = [...kept, "Entry 6. Lay down by the ford. Woke with cold feet.", "Entry 5. Rhythm slipped twice. Home for soup.", "Entry 4. First steps. The grass is real enough."];
    const list = (logView === "todo" ? todo : old).join("\n"), box = $("sheet"); box.hidden = logView === "cam"; if (box.dataset.k !== list) { box.dataset.k = list; box.replaceChildren(...list.split("\n").map((x) => el("li", { textContent: x }))); }
  }

  /* ---------- sound: own synthesis, off by default ---------- */
  let audio = null, sound = false, nextBeat = 0;
  function tone(f, len, gain = .06, type = "sine", to) { if (!sound) return; const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len); }
  const CUES = { closing: () => tone(90, 1.4, .10, "triangle", 48), scan: () => tone(220, .3), areas: () => tone(520, .6), tune: () => tone(390, .7), there: () => { tone(196, 3, .07); tone(294, 3, .05); tone(440, 3.4, .04); }, lie: () => tone(262, 1.2), leaving: () => tone(330, 3, .05, "sine", 110), back: () => S.safe ? tone(196, 1) : tone(140, 1.2, .12, "sawtooth", 38), search: () => tone(300, .4), found: () => { tone(392, 1.4); tone(588, 1.8, .05); } };

  /* ---------- guide ---------- */
  const go = (id, f, label, o = {}) => ({ id, f, label, ...o });
  function actions() {
    switch (S.phase) {
      case "open": return [go("lid", game.lid, "Close the lid", { key: "Enter", main: 1 })];
      case "scan": return S.t ? [] : [go("scan", game.scan, "Start the scan", { key: "Enter", main: 1 })];
      case "areas": return screen === "glass" ? [] : [go("toglass", () => show("glass"), "To the glass", { key: "Enter", main: 1 })];
      case "tune": return [go("rate", null, "Rate", { range: [40, 90] }), go("lag", null, "Lag", { range: [-50, 50] })];
      case "there": return [go("steady", game.steady, "Steady", { key: "S", main: S.sync < .5 }), go("lie", game.lie, "Lie down", { key: "L", main: S.sync >= .5, off: S.t < CORE.WAKE }), go("off", game.off, "Break off", { key: "B", stop: 1 })];
      case "lie": return [go("steady", game.steady, "Steady", { key: "S" }), go("off", game.off, "Break off", { key: "B", main: S.t >= CORE.LIE, stop: S.t < CORE.LIE })];
      case "back": return [go("up", game.up, "To the table", { key: "Enter", main: 1, off: S.lid < 1 })];
      case "search": { const both = S.pass.every((p) => p === 1), busy = S.running >= 0; if (screen !== "table") return [go("totable", () => show("table"), "To the table", { key: "Enter", main: 1 })]; return [go("p0", () => game.pass(0), "Blue pass", { key: "1", main: !S.pass[0], off: busy || S.pass[0] === 1 }), go("p1", () => game.pass(1), "Gold pass", { key: "2", main: S.pass[0] === 1 && !S.pass[1], off: busy || S.pass[1] === 1 }), go("left", () => turn(-1), "Turn ←", { key: "Q" }), go("right2", () => turn(1), "Turn →", { key: "E" }), go("plant", game.plant, "Plant the flag", { key: "Enter", main: both, off: !both })]; }
      case "found": return S.saved ? [go("again", again, "New link", { key: "Enter", main: 1 })] : screen === "log" ? [go("keep", keep, "Keep the entry", { key: "Enter", main: 1 })] : [go("tolog", () => show("log"), "Open the log", { key: "Enter", main: 1 })];
      default: return [];
    }
  }
  function keep() { if (!game.save()) return false; kept.unshift(`Entry ${7 + kept.length}. ${S.safe ? "Lay down" : "Fell"} at ${S.body.h} m, ${CORE.markWords(S.body)}. ${POD.clock(S.link).slice(3, 8)} there.`); logView = "old"; return true; }
  function again() { game = CORE.create(Date.now()); S = window.THRESHOLD.S = game.S; seenPhase = ""; cloudKey = deskKey = faceKey = farKey = ""; Object.assign(turnTo, { yaw: 0, pitch: .20 }); logView = "cam"; show("glass"); return true; }
  function turn(d) { turnTo.yaw += d * Math.PI / 8; return true; }
  let actKey = "";
  function act(a) { if (!a || a.off || !a.f) return; const ok = a.f(); tone(ok === false ? 160 : 660, .12, .04, ok === false ? "square" : "sine"); draw(0); }
  function guide() {
    const [title, text] = game.task(); if ($("title").textContent !== title) $("title").textContent = title; if ($("text").textContent !== text) $("text").textContent = text;
    const list = actions(), key = S.phase + list.map((a) => a.id + !!a.off + !!a.main + !!a.stop).join();
    if (key !== actKey) {
      const was = document.activeElement?.dataset?.act, inside = $("acts").contains(document.activeElement); actKey = key;
      $("acts").replaceChildren(...list.map((a) => { if (a.range) { const i = el("input", { type: "range", min: a.range[0], max: a.range[1], value: S[a.id] }), o = el("output", { textContent: S[a.id] }); i.dataset.act = a.id; i.oninput = () => { game.tune(a.id === "rate" ? +i.value : S.rate, a.id === "lag" ? +i.value : S.lag); }; return el("label", {}, a.label, i, o); } const b = el("button", { type: "button", className: a.main ? "main" : a.stop ? "stop" : "", disabled: !!a.off }, a.label); if (a.key) b.append(el("kbd", { textContent: a.key })); b.dataset.act = a.id; b.onclick = () => act(actions().find((x) => x.id === a.id)); return b; }));
      if (inside) ($("acts").querySelector(`[data-act="${was}"]:not(:disabled)`) || $("acts").querySelector("button:not(:disabled), input"))?.focus();
    }
    if (S.phase === "tune") for (const i of $("acts").querySelectorAll("input")) { i.value = S[i.dataset.act]; i.nextElementSibling.textContent = S[i.dataset.act]; }
    const p = clamp((S.pulse - 40) / 130); $("g-link").style.setProperty("--v", S.sync.toFixed(3)); $("g-pulse").style.setProperty("--v", p.toFixed(3)); $("n-link").textContent = Math.round(S.sync * 100) + " %"; $("n-pulse").textContent = Math.round(S.pulse);
  }
  function lists() {
    const w = game.wanted(); [...$("tabs").children].forEach((li, i) => { li.className = i === w ? "now" : ""; li.classList.toggle("open", S.lit[i]); });
    $("hits").hidden = S.phase !== "areas" || aim.k !== 1; [...$("hits").children].forEach((b, i) => b.setAttribute("aria-pressed", S.lit[i])); $("room").style.visibility = layers.ROOM ? "visible" : "hidden"; $("slices").style.visibility = layers.SLICES ? "visible" : "hidden";
  }

  /* ---------- screens and time ---------- */
  function show(id) { screen = id; for (const s of ["glass", "pod", "table", "log"]) { $(s).hidden = s !== id; const t = $("tab-" + s); t.setAttribute("aria-selected", s === id); t.tabIndex = s === id ? 0 : -1; } if (id !== "pod") wide = false; if (narrow.matches) scrollTo(0, 0); draw(0); return true; }
  function onPhase() {
    if (held) seenPhase = S.phase; if (S.phase === seenPhase) return; const from = seenPhase; seenPhase = S.phase; CUES[S.phase]?.(); if (!from) return;
    if (S.phase === "scan") aim = { k: 1, x: 640, y: 360 }; const to = { tune: "pod", there: "pod", leaving: "glass", back: "pod", search: "table" }[S.phase]; if (S.phase === "there") wide = true; if (to) show(to); if (S.phase === "search") { if (!narrow.matches) isle.focus({ preventScroll: true }); turnTo.pitch = .52; }
  }
  function draw(dt) {
    onPhase(); const live = S.phase === "there" || S.phase === "lie"; if (!live) wide = false; if (S.phase === "there" && wide && !draw.big && S.t > CORE.WAKE + 4) { wide = false; draw.big = true; } if (S.phase === "open") draw.big = false;
    if (screen === "glass") drawGlass(dt); else if (screen === "pod") { if (wide) drawFar(); else drawPod(); } else if (screen === "table") drawTable(dt); else drawLog();
    $("eyes").hidden = !(wide && screen === "pod"); $("enlarge").hidden = !live; if (wide) { const open = S.phase === "there" && S.t < CORE.WAKE ? clamp((S.t - .8) / 3) * (calm.matches ? 1 : 1 - .75 * Math.exp(-(((S.t - 2.6) / .22) ** 2))) : 1; $("eyes").style.setProperty("--open", open.toFixed(3)); $("far-note").textContent = S.phase === "lie" ? "She lies down." : S.t < CORE.WAKE ? "" : `Near ${game.place().name}`; }
    lists(); guide();
  }
  function frame(ms) { requestAnimationFrame(frame); if (ms - last < 30) return; const dt = Math.min(.1, (ms - last) / 1000 || 0); last = ms; if (!held) { now += dt; game.step(dt); if (sound && S.phase !== "open" && now > nextBeat) { nextBeat = now + 60 / S.pulse; tone(62, .12, .09); } draw(dt); } }

  /* ---------- hands ---------- */
  $("tabs").append(...CORE.AREAS.map((a) => el("li", {}, el("span", { textContent: a.name }), el("b", { textContent: a.id }))));
  const PLACES = ["Back of the head", "Crown", "Behind the brow", "Low in the middle, level with the ear", "Low at the back, above the neck"];
  $("hits").append(...CORE.AREAS.map((a, i) => { const b = el("button", { type: "button", ariaLabel: PLACES[i], onclick: () => { const ok = game.touch(i); tone(ok ? 440 + i * 70 : 150, .5, .07, ok ? "sine" : "square"); draw(0); } }, el("span", { textContent: i + 1 })); Object.assign(b.style, { left: a.x / 12.8 + "%", top: a.y / 7.2 + "%", width: a.r * 2 / 12.8 + "%", height: a.r * 2 / 7.2 + "%" }); return b; }));
  $("menu").append(...Object.keys(layers).map((k) => { const b = el("button", { type: "button", textContent: k, ariaPressed: "true", onclick: () => { layers[k] = !layers[k]; b.setAttribute("aria-pressed", layers[k]); draw(0); } }); return b; }));
  $("views").append(...Object.entries(VIEWS).map(([name, [k, x, y, d]], i) => { const b = el("button", { type: "button", ariaLabel: name, title: name, ariaPressed: String(!i), innerHTML: `<svg viewBox="0 0 54 66" aria-hidden="true"><path d="${d}"/></svg>`, onclick: () => { aim = { k, x, y }; for (const o of $("views").querySelectorAll("button")) o.setAttribute("aria-pressed", o === b); draw(0); } }); return b; }));
  for (const s of ["glass", "pod", "table", "log"]) $("tab-" + s).onclick = () => show(s);
  $("enlarge").onclick = () => { wide = true; draw.big = true; draw(0); $("eyes").focus(); }; $("eyes").onclick = () => { wide = false; draw.big = true; draw(0); $("enlarge").focus(); };
  $("ear-cam").onclick = () => { logView = "cam"; draw(0); }; $("ear-old").onclick = () => { logView = "old"; draw(0); }; $("ear-todo").onclick = () => { logView = "todo"; draw(0); }; $("ear-keep").onclick = () => { keep(); draw(0); };
  $("sound").onclick = () => { sound = !sound; if (sound) { audio ||= new AudioContext(); audio.resume(); } $("sound").setAttribute("aria-pressed", sound); tone(520, .3); };
  /* the big window of the pod also takes a drag: across for the lag, up for the rate */
  let tuning = null; $("right").addEventListener("pointerdown", (e) => { if (S.phase !== "tune") return; tuning = { x: e.clientX, y: e.clientY, rate: S.rate, lag: S.lag, w: $("right").clientWidth }; $("right").setPointerCapture(e.pointerId); }); $("right").addEventListener("pointermove", (e) => { if (tuning) game.tune(tuning.rate - (e.clientY - tuning.y) / tuning.w * 60, tuning.lag + (e.clientX - tuning.x) / tuning.w * 120); }); for (const n of ["pointerup", "pointercancel"]) $("right").addEventListener(n, () => { tuning = null; });
  let grab = null; const spot = (e) => { const r = isle.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1280, (e.clientY - r.top) / r.height * 716]; };
  isle.addEventListener("pointerdown", (e) => { grab = { x: e.clientX, y: e.clientY, yaw: turnTo.yaw, pitch: turnTo.pitch, far: 0 }; isle.setPointerCapture(e.pointerId); });
  isle.addEventListener("pointermove", (e) => { if (!grab) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.far = Math.max(grab.far, Math.hypot(dx, dy)); if (grab.far > 6) { turnTo.yaw = grab.yaw - dx / isle.clientWidth * 3.2; turnTo.pitch = clamp(grab.pitch + dy / isle.clientHeight * 1.2, .16, 1.0); } });
  isle.addEventListener("pointerup", (e) => { const g = grab; grab = null; if (!g || g.far > 6 || S.phase !== "search") return; const [x, y] = spot(e), b = spots.findLast((s) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) || pick(x, y); if (b) { S.said = ""; game.point(b.u, b.v); tone(700, .08, .04); draw(0); } }); isle.addEventListener("pointercancel", () => { grab = null; });
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const f = { F1: "glass", F2: "pod", F3: "table", F4: "log" }[e.key]; if (f) { e.preventDefault(); show(f); return; }
    const at = e.target, k = e.key.length === 1 ? e.key.toUpperCase() : e.key; if (at.getAttribute?.("role") === "tab" && /^Arrow(Left|Right)$/.test(k)) { const ids = ["glass", "pod", "table", "log"], n = ids[(ids.indexOf(screen) + (k === "ArrowRight" ? 1 : 3)) % 4]; show(n); $("tab-" + n).focus(); return; }
    if (at.tagName === "INPUT") return; if ((k === "Enter" || k === " ") && at.closest?.("button, a")) return;
    if (S.phase === "areas" && screen === "glass" && "12345".includes(k) && !$("hits").hidden) { $("hits").children[+k - 1].click(); return; }
    if (screen === "table" && (S.phase === "search" || at === isle)) { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (d) { e.preventDefault(); const y = look.yaw, s = e.shiftKey ? .06 : .015; S.said = ""; game.nudge((d[0] * Math.cos(y) + d[1] * Math.sin(y)) * s, (-d[0] * Math.sin(y) + d[1] * Math.cos(y)) * s); return; } if (k === "Q" || k === "E") { turn(k === "Q" ? -1 : 1); return; } }
    const a = actions().find((x) => x.key && x.key === k); if (a && !e.repeat) { e.preventDefault(); act(a); }
  });

  /* ---------- start ---------- */
  const heat = [0, 1, 3, 2]; $("slices").append(...heat.map((k) => el("div", {}, L.slice(k, k === 3 ? 170 : 160, 130)))); const r = $("room"), rv = L.room(1); r.width = 1280; r.height = 720; r.getContext("2d").drawImage(rv, 0, 0); const w = $("wires"); w.width = 1568; w.height = 882; w.getContext("2d").translate(0, 36); POD.wires(w.getContext("2d"));
  for (const p of parts) Object.assign(p.cv.style, narrow.matches ? {} : { left: p.b[0] / 15.68 + "%", top: (p.b[1] + 36) / 8.82 + "%", width: p.b[2] / 15.68 + "%", height: p.b[3] / 8.82 + "%" });
  narrow.addEventListener("change", () => location.reload()); paintArt();
  /* Hooks for tests and captures, not film interface. */
  window.THRESHOLD = { S, get game() { return game; }, show, layers, look, turnTo, view(k, x, y) { aim = { k, x, y }; }, hold(v = true) { held = v; if (v) draw(0); }, wide(v) { wide = v; draw.big = true; }, advance(t) { for (let i = 0; i < t * 20; i++) { now += .05; game.step(.05); onPhase(); } draw(.05); }, draw: () => draw(0), cam: () => cam };
  document.fonts.ready.then(() => { draw(0); requestAnimationFrame(frame); setTimeout(G.build, 400); });
})();
