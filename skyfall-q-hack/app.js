"use strict";
/* The page of MADEIXA: camera, wall, the other screens, keys, sound. The story is in core.js, the pictures in the other files. */
(() => {
  const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)"), small = matchMedia("(max-width: 760px)");
  const city = CORE.city(), net = NET.make(city), game = CORE.create(1 + Math.floor(Math.random() * 9000)), S = game.S;
  const trace = TRACE.create(), tunnels = TUNNELS.create(), coast = REGION.create();
  const made = {}, paint = { get trace() { return made.trace ||= TRACE.painter(city, net); }, get tunnels() { return made.tunnels ||= TUNNELS.painter(); }, get coast() { return made.coast ||= REGION.painter(); } };   /* each made when its screen opens */
  const layers = { labels: true, grid: true, tubes: true, mesh: true, streets: true, river: true, net: true };
  let view = "wall", at = "room", parked = "", time = 0, held = false, frozen = false, message = "", last = 0, dirty = true, chromeAt = -9, turn = 0;
  const VIEWS = ["wall", "laptop", "tunnels", "coast"], MONITORS = ["above", "pieces", "side", "control"], monitors = Object.fromEntries([...document.querySelectorAll(".monitor")].map((b) => [b.dataset.mon, b]));
  const make = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

  /* ---------- sound: own short tones, off until asked for ---------- */
  let audio = null, loud = false;
  const tone = (freq, from, long, type = "sine", gain = .07, to = freq) => { if (!loud) return; const t = audio.currentTime + from, o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .008); g.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + long + .02); };
  const SOUNDS = { pick: () => tone(1180, 0, .05, "square", .025), turn: () => { tone(130, 0, .7, "sawtooth", .035, 420); tone(900, .05, .5, "sine", .03, 210); }, wrong: () => { tone(190, 0, .25, "square", .04, 120); tone(140, .16, .35, "square", .04, 90); }, right: () => [262, 330, 392, 523].forEach((f, i) => tone(f, i * .13, 1.5, "triangle", .06)), open: () => { tone(80, 0, 1.2, "sine", .1, 240); tone(640, .3, .6, "sine", .03, 960); }, step: () => tone(620, 0, .09, "triangle", .06, 820) };
  $("sound").addEventListener("click", () => { audio ||= new AudioContext(); audio.resume(); loud = !loud; $("sound").setAttribute("aria-pressed", loud); SOUNDS.pick(); });

  /* ---------- camera and sizes ---------- */
  const targets = () => { const box = { room: [0, 0, 1440, 608], wall: [366.5, 28, 697, 366.8] }; for (const m of MONITORS) box[m] = [monitors[m].offsetLeft + 8, monitors[m].offsetTop + 8, 287, 161.5]; return box; };
  function size(canvas, w, h) { const W = Math.max(2, Math.round(w)), H = Math.max(2, Math.round(h)); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } dirty = true; }
  function camera(where, smooth = true) {
    at = where; const room = $("room"), stage = $("stage"); room.dataset.at = small.matches ? "wall" : at; const dpr = Math.min(2, devicePixelRatio || 1);
    if (small.matches) { room.style.transform = ""; const w = document.documentElement.clientWidth; for (const c of [$("paper"), $("net")]) size(c, w * dpr, w * .738 * dpr); for (const m of MONITORS) { monitors[m].classList.toggle("big", m === at); const c = monitors[m].firstElementChild, wide = m === at ? w : w / 2; size(c, wide * dpr, wide * dpr * 1069 / 1900); } $("ui").inert = false; $("touch").tabIndex = 0; return; }
    const [x, y, w, h] = targets()[at], sw = stage.clientWidth, sh = stage.clientHeight; if (!sw || !sh) return; const pad = at === "room" ? 0 : 5, k = Math.min((sw - pad * 2) / w, (sh - pad * 2) / h);
    room.classList.toggle("moves", smooth && !calm.matches); room.style.transform = `translate(${(sw - w * k) / 2 - x * k}px, ${(sh - h * k) * (at === "room" ? .42 : .5) - y * k}px) scale(${k})`;
    const px = 697 * k * dpr; for (const c of [$("paper"), $("net")]) size(c, Math.min(px, 2600), Math.min(px, 2600) / 1.9); for (const m of MONITORS) size(monitors[m].firstElementChild, 287 * k * dpr, 161.5 * k * dpr);
    $("ui").inert = at !== "wall"; for (const m of MONITORS) monitors[m].inert = at !== "room" && at !== m; $("touch").inert = at !== "room" && at !== "wall";
  }
  function fit() {
    for (const box of document.querySelectorAll(".view:not([hidden]) .fit")) {
      const W = +box.dataset.w, H = +box.dataset.h, dpr = Math.min(2, devicePixelRatio || 1), w = $("stage").clientWidth, h = $("stage").clientHeight, k = Math.min(w / W, h / H); box.style.width = W + "px"; box.style.height = H + "px"; box.style.transform = small.matches ? "" : `translate(${(w - W * k) / 2}px, ${(h - H * k) / 2}px) scale(${k})`;
      for (const c of box.querySelectorAll("canvas")) { const r = c.getBoundingClientRect(); if (r.width) size(c, r.width * dpr, r.height * dpr); }
    }
    dirty = true;
  }

  /* ---------- the parts of the wall that are read ---------- */
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const pad3 = (n) => String(n).padStart(3, "0"); let cells = [], cursor = [0, 0];
  function buildWall() {
    const top = el("div", { className: "row top" }, el("span")); for (let c = 0; c < CORE.COLS; c++) top.append(el("i", { textContent: pad3(c + 1), style: "font-style:normal" })); $("pairs").append(el("p", { textContent: "PAIRS IN THE NET" }), top);
    cells = Array.from({ length: CORE.ROWS }, (_, r) => { const row = el("div", { className: "row" }, el("span", { textContent: pad3(r + 1) })), list = Array.from({ length: CORE.COLS }, (_, c) => { const b = el("button", { type: "button", tabIndex: -1 }); b.dataset.at = `${r},${c}`; row.append(b); return b; }); list.state = el("span", { className: "state" }); row.append(list.state); $("pairs").append(row); return list; });
    for (const half of [0, 1]) { const body = el("tbody"); for (let i = 0; i < 13; i++) { const tr = el("tr"); tr.dataset.row = half * 13 + i; tr.append(el("td", { textContent: pad3(half * 13 + i + 1) }), el("td"), el("td")); body.append(tr); } $("tracks").append(el("table", {}, el("caption", { textContent: "ROW / TRACKER" }), el("thead", {}, el("tr", {}, ...["Pt", "Coord", "Stn"].map((t) => el("th", { textContent: t })))), body, el("tfoot", {}, el("tr", {}, el("td", { colSpan: 3, textContent: half ? "OPEN  station in use" : "SHUT  station closed" }))))); }
    $("pan").textContent = "THREAD COUNT: 04.7\n" + Array.from({ length: 5 }, (_, i) => Array.from({ length: 8 }, (_, k) => 1700 + Math.floor(CHROME.noise(i * 9 + k) * 190)).join(",")).join("\n");
    const deck = [["ROOM", () => { if (small.matches) { monitors.above.scrollIntoView({ block: "center" }); monitors.above.focus({ preventScroll: true }); } else { camera("room"); $("touch").focus(); } }], ["TWIST", touch], ["LABELS", "labels"], ["GRID", "grid"], ["TUBES", "tubes"], ["MESH", "mesh"], ["STREETS", "streets"], ["RIVER", "river"], ["NET", "net"], ["HINT", hint], ["CLEAR", () => { game.clear(); sheet(); }], ["HOLD", () => { held = !held; sheet(); }], ["AGAIN", again]];
    deck.forEach(([name, act], i) => { const b = el("button", { type: "button", textContent: name, className: i > 3 && i < 9 ? "five" : "" }); b.dataset.name = name; if (typeof act === "string") b.dataset.layer = act; b.addEventListener("click", () => { if (typeof act === "string") { layers[act] = !layers[act]; dirty = true; sheet(); SOUNDS.pick(); } else act(); }); $("deck").append(b); });
  }
  const CLUES = [["|   <if pair = not hex><( )  {}", "|   |     >take it [ one row, in order ]"], ["|   <if three names><( )  {}", "|   |     >take it [ row = SHUT ]"], ["|   <if pair = not hex & row = SHUT>{}", "|   |     >take it [ 001 to 006 ]"]];
  /* text of the wall from the state */
  function sheet() {
    const { grid, shut, answer, coords } = S.sheet, white = S.phase === "white", hot = new Set(S.picks.map(([r]) => r)), lit = game.lit() && white, on = document.activeElement.closest?.("#pairs button") ? cursor[0] : -1, sealed = S.phase === "rings", shown = (r, c) => sealed && CORE.foreign(grid[r][c]) ? "00" : grid[r][c];   /* a sealed file does not show its word yet */
    cells.forEach((row, r) => { row.forEach((b, c) => { const n = S.picks.findIndex(([y, x]) => y === r && x === c), pair = shown(r, c); if (b.textContent !== pair) b.textContent = pair; b.setAttribute("aria-label", `row ${r + 1}, column ${c + 1}: ${pair}`); b.setAttribute("aria-pressed", n >= 0); b.classList.toggle("lit", lit && answer.some(([y, x]) => y === r && x === c)); b.tabIndex = r === cursor[0] && c === cursor[1] ? 0 : -1; b.disabled = !white; }); row.state.textContent = shut.has(r) ? "SHUT" : "OPEN"; row.state.classList.toggle("shut", shut.has(r)); });
    for (const tr of document.querySelectorAll("#tracks tbody tr")) { const r = +tr.dataset.row; tr.cells[1].textContent = coords[r]; tr.cells[2].textContent = shut.has(r) ? "SHUT" : "OPEN"; tr.classList.toggle("on", hot.has(r) || r === on); }
    $("code").textContent = `>   |  --// file ${S.level + 1} of 3 //--\n>\n${CLUES[S.level].join("\n")}`; if ($("key").value !== S.key) $("key").value = S.key;
    $("keybox").hidden = !white; $("note").hidden = white; const L = CORE.LEVELS[S.level]; $("note").textContent = { rings: `FILE ${S.level + 1} OF 3 — SEALED`, solve: `KEY ACCEPTED — ${L.place}`, map: `${L.place} — ${L.note}`, end: "THREE STATIONS, ONE ROOM" }[S.phase] || "";
    $("touch").setAttribute("aria-label", S.phase === "rings" ? "The net, wound up. Touch it to open the file." : white ? "The net. Touch it and it changes form; so do the pairs." : "The net, untied.");
    for (const b of $("deck").children) { const l = b.dataset.layer; if (l) { b.setAttribute("aria-pressed", layers[l]); b.disabled = ["tubes", "mesh", "streets", "river", "net"].includes(l) && !["map", "end"].includes(S.phase); } else if (["TWIST", "HINT", "CLEAR"].includes(b.dataset.name)) b.disabled = !white; else if (b.dataset.name === "HOLD") b.setAttribute("aria-pressed", held); }
    guide(); dirty = true;
  }

  /* ---------- the line under the screen ---------- */
  const TELL = { wall: () => {
    if (message) return message;
    if (S.phase === "rings") return [`Somebody who signs “the Weaver” sent three sealed files. Touch the net to open the first.`, "File 2. The net has wound itself up again. Touch it.", "File 3, the last one. Touch the net."][S.level];
    if (S.phase === "white") return [`A word is hidden in the pairs ${small.matches ? "below" : "on the right"}. Real pairs use only 0–9 and A–F; four pairs do not. Pick them, then try the key.`, "Now there are three station names in the pairs. The key is the one whose row is SHUT.", "One pair in each column, 001 to 006, makes the key. A pair counts only if its row is SHUT."][S.level];
    if (S.phase === "solve") return "The key fits. Watch the net.";
    if (S.phase === "map") return `The net is the city of Tarnwick, and the key is a closed station: ${CORE.LEVELS[S.level].place}. ${2 - S.level ? `${2 - S.level} more to find.` : ""}`;
    return "The three closed stations point at one room, under Plover Green. The laptop can tell who wrote the files."; },
  laptop: () => message || trace.goal(), tunnels: () => message || tunnels.goal(), coast: () => (message || coast.goal()) + (small.matches && !coast.S.done ? ` The box says: next, ${REGION.ROUTE[coast.S.step + 1]}.` : "") };
  const ACT = { wall: () => ({ rings: [`Open file ${S.level + 1}`, touch], white: S.key ? ["Try the key", tryKey] : ["Turn the net", touch], solve: ["Skip", () => { game.skip(); sheet(); }], map: [`Go to file ${S.level + 2}`, next], end: ["To the laptop", () => open("laptop")] })[S.phase], laptop: () => trace.S.done ? ["Go down there", () => open("tunnels")] : ["Start over", again], tunnels: () => tunnels.S.done ? ["Look at the coast", () => open("coast")] : ["Knock", knock], coast: () => coast.S.done ? ["Back to the wall", () => open("wall")] : ["Start over", again] };
  function guide() {
    const text = TELL[view](); if ($("say").textContent !== text) $("say").textContent = text; $("act").textContent = ACT[view]()[0]; const solved = S.phase === "end" ? 3 : S.level + (S.phase === "map" ? 1 : 0); $("files").hidden = view !== "wall"; [...$("files").children].forEach((li, i) => { li.className = i < solved ? "done" : i === S.level ? "now" : ""; });
    $("hint").hidden = view === "wall" ? S.phase !== "white" : view === "laptop" ? trace.S.done : view === "tunnels" ? tunnels.S.done : coast.S.done;
  }

  /* ---------- what the visitor does ---------- */
  function touch() {
    if (at !== "wall" && !small.matches) { camera("wall"); if (S.phase !== "rings") return; }
    if (S.phase === "solve") { game.skip(); sheet(); return; }
    const did = game.touch(); if (!did) return; if (calm.matches) S.since = 9; message = did === "moved" ? "The net moved, and the pairs moved with it. The key is the same." : ""; SOUNDS[did === "open" ? "open" : "turn"](); cursor = [0, 0]; sheet();
  }
  function pick(r, c) { cursor = [r, c]; if (game.pick(r, c)) { SOUNDS.pick(); message = ""; } sheet(); }
  function tryKey() {
    const said = S.key, was = game.test(); if (was === "empty") { message = "Pick some pairs first, or type the word."; sheet(); return; } if (calm.matches) S.since = 9;
    if (was === "right") { message = ""; SOUNDS.right(); $("touch").focus({ preventScroll: true }); if (small.matches) scrollTo({ top: 0 }); } else { message = `${said} is ${was === "open station" ? "a station, but it is open. The net wants a closed one" : "not the key"}. The net changed, and the pairs too.`; SOUNDS.wrong(); $("keybox").classList.remove("no"); void $("keybox").offsetWidth; $("keybox").classList.add("no"); cursor = [0, 0]; }
    sheet();
  }
  function hint() { SOUNDS.pick(); message = view === "wall" ? game.hint() : { laptop: trace, tunnels, coast }[view].hint(); view === "wall" ? sheet() : guide(); }
  function next() { message = ""; game.next(); sheet(); $("touch").focus({ preventScroll: true }); if (small.matches) scrollTo({ top: 0 }); }
  function again() { message = ""; if (view === "wall") { game.again(); sheet(); $("touch").focus({ preventScroll: true }); } else { ({ laptop: trace, tunnels, coast })[view].again(); if (view === "laptop") { paint.trace.reset(); rows(); } squares(); dirty = true; guide(); } }
  function knock() { message = ""; const room = tunnels.knock(); SOUNDS[room ? "right" : "wrong"](); dirty = true; guide(); }
  function open(name) {
    view = name; message = ""; for (const v of VIEWS) { $(v).hidden = v !== name; $("tab-" + v).setAttribute("aria-selected", v === name); $("tab-" + v).tabIndex = 0; } if (name === "wall") camera(at, false); fit(); guide(); if (name === "laptop") rows(); if (name === "coast") squares(); draw(0);
    ({ wall: $("touch"), laptop: $("rows").children[trace.S.row - 1], tunnels: $("tunnels-map"), coast: $("cells").children[coast.S.cell] })[name].focus({ preventScroll: true }); if (small.matches) scrollTo({ top: 0 });
  }
  VIEWS.forEach((v) => $("tab-" + v).addEventListener("click", () => open(v)));
  $("touch").addEventListener("click", touch); $("hint").addEventListener("click", hint); $("act").addEventListener("click", () => ACT[view]()[1]()); $("keybox").addEventListener("submit", (e) => { e.preventDefault(); tryKey(); }); $("key").addEventListener("input", (e) => { game.type(e.target.value); message = ""; sheet(); });
  $("pairs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pick(...b.dataset.at.split(",").map(Number)); }); $("pairs").addEventListener("focusin", (e) => { cursor = e.target.dataset.at.split(",").map(Number); sheet(); }); $("pairs").addEventListener("focusout", () => setTimeout(sheet));
  for (const m of MONITORS) monitors[m].addEventListener("click", () => { if (at === m) camera(small.matches ? "wall" : "room"); else camera(m); if (small.matches) scrollTo({ top: 0 }); });

  /* the other screens */
  for (const r of trace.list) { const b = el("button", { type: "button" }, ...[String(r.no).padStart(2, "0"), r.route, r.n, r.w].map((t) => el("span", { textContent: t }))); b.addEventListener("click", () => { message = ""; SOUNDS[trace.choose(r.no) ? "step" : "pick"](); if (trace.S.done) SOUNDS.right(); rows(); guide(); dirty = true; }); $("rows").append(b); }
  function rows() { [...$("rows").children].forEach((b, i) => { b.setAttribute("aria-pressed", trace.S.row === i + 1); b.tabIndex = trace.S.row === i + 1 ? 0 : -1; }); document.querySelector("#console pre").replaceChildren(...trace.S.log.slice(-9).map((t) => el("span", { textContent: t }))); }
  for (let i = 0; i < REGION.CELL.cols * REGION.CELL.rows; i++) { const b = el("button", { type: "button", ariaLabel: `square ${REGION.name(i)}: ${Object.entries(REGION.TOWNS).filter(([, p]) => REGION.cellOf(p) === i).map(([n]) => n).join(", ") || "no town"}` }); b.addEventListener("click", () => { message = ""; SOUNDS[coast.watch(i) ? "step" : "pick"](); if (coast.S.done) SOUNDS.right(); squares(); guide(); dirty = true; }); $("cells").append(b); }
  function squares() { [...$("cells").children].forEach((b, i) => { b.setAttribute("aria-pressed", coast.S.cell === i); b.tabIndex = coast.S.cell === i ? 0 : -1; }); }
  const go = (dx, dy, k = 4) => { tunnels.move(...paint.tunnels.along(dx * k, dy * k)); message = ""; dirty = true; guide(); };
  for (const b of $("pad").children) b.addEventListener("click", () => { const [x, y] = b.dataset.go.split(",").map(Number); go(x, y, 9); });
  { let from = null; const c = $("tunnels-map"); c.addEventListener("pointerdown", (e) => { from = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }); c.addEventListener("pointermove", (e) => { if (!from) return; const k = (small.matches ? 500 : 700) / c.getBoundingClientRect().height / 4.55;   /* 4.55 units of the picture are one metre */ go(-(e.clientX - from[0]) * k, -(e.clientY - from[1]) * k, 1); from = [e.clientX, e.clientY]; }); for (const n of ["pointerup", "pointercancel"]) c.addEventListener(n, () => { from = null; }); }

  /* ---------- keys: they act on the screen from the first visit; the bar keeps its own ---------- */
  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.(".site-bar")) return; const typing = e.target.id === "key", arrow = ARROWS[e.key];
    if (e.key === "Escape") { if (view !== "wall") open("wall"); else if (typing) $("touch").focus(); else if (at !== "room") { camera("room"); $("touch").focus(); } return; }
    if (!typing && /^[1-4]$/.test(e.key)) { e.preventDefault(); open(VIEWS[e.key - 1]); return; }
    if (view === "wall") {
      if (!typing && S.phase === "white" && $("ui").inert === false && /^[a-z]$/i.test(e.key)) $("key").focus();   /* the letter then goes into the field */
      if (arrow && e.target.closest("#pairs")) { e.preventDefault(); const r = CORE.clamp(cursor[0] + arrow[1], 0, CORE.ROWS - 1), c = CORE.clamp(cursor[1] + arrow[0], 0, CORE.COLS - 1); cells[r][c].focus(); }
    } else if (view === "laptop" && arrow && e.target.closest("#rows")) { e.preventDefault(); $("rows").children[CORE.clamp([...$("rows").children].indexOf(e.target) + (arrow[0] + arrow[1]), 0, TRACE.ROWS - 1)].focus(); }
    else if (view === "tunnels" && arrow) { e.preventDefault(); go(...arrow); }
    else if (view === "tunnels" && (e.key === "Enter" || e.key === " ") && e.target.id === "tunnels-map") { e.preventDefault(); knock(); }
    else if (view === "coast" && arrow && e.target.closest("#cells")) { e.preventDefault(); const i = [...$("cells").children].indexOf(e.target), x = CORE.clamp(i % 7 + arrow[0], 0, 6), y = CORE.clamp(Math.floor(i / 7) + arrow[1], 0, 2); $("cells").children[y * 7 + x].focus(); }
  });

  /* ---------- drawing ---------- */
  const START = [430, 104, 1060, 782];   /* on a phone: the part of the wall that is seen */
  function info() { const solved = S.phase === "end" ? 3 : S.level + (S.phase === "map" ? 1 : 0); return { time, level: S.level, solved, phase: S.phase, touches: S.touches, form: CORE.FORMS[S.form][0].toUpperCase(), state: S.phase === "rings" ? "SEALED" : S.phase === "white" ? "LOOSE" : "UNTIED", big: `${26 - S.picks.length} ${S.level}.${S.wrong % 10}`, small: `${String(Math.floor(time / 60) % 60).padStart(2, "0")}.${String(Math.floor(time) % 60).padStart(2, "0")}`, log: ["// skein viewer", S.phase === "rings" ? "file is sealed" : `form: ${CORE.FORMS[S.form][0]}`, S.key ? `key: ${S.key}`.slice(0, 20) : "key: none", S.phase === "white" ? "waiting._" : "running._"], net, view: { ...game.view(), still: calm.matches }, story: STORY() }; }
  const STORY = () => ["", "To whoever opens the case.", "", "You will find a net. It is a map, but it does", "not like to be read. Each time you touch it, it", "takes another form, and shuffles its words.", "", "Its keys are stations where no train stops.", ...S.found.map((n, i) => `  ${i + 1}. ${n}`), "", ...(S.phase === "end" ? ["Three doors, and I live between them.", "Come down. Bring wool.", ""] : []), "        the Weaver"];
  function region(ctx, canvas, x, y, w, h) { ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, -x * canvas.width / w, -y * canvas.height / h); }
  function drawWall() {
    const o = info(), box = small.matches ? START : [0, 0, 1900, 1000], paper = $("paper").getContext("2d"), front = $("net").getContext("2d");
    if (dirty || Math.abs(time - chromeAt) > .12) { chromeAt = time; region(paper, $("paper"), ...box); CHROME.paper(paper, 1000, { grid: layers.grid, bare: small.matches }); if (!small.matches) { CHROME.head(paper, { ...o, title: "SKEIN VIEWER" }); CHROME.foot(paper, 1000, o); } }
    front.setTransform(1, 0, 0, 1, 0, 0); front.clearRect(0, 0, $("net").width, $("net").height); region(front, $("net"), ...box); front.save(); front.beginPath(); front.rect(0, 105, 1900, 781); front.clip(); net.draw(front, o.view, time, { layers, level: S.level, off: !layers.net && o.view.map >= 1, names: small.matches ? 22 : 0, weight: small.matches ? 1.4 : 1 }); front.restore();
    const list = small.matches || at === "room" ? MONITORS : MONITORS.includes(at) ? [at] : []; if (!list.length) return; const which = dirty ? list : [list[turn++ % list.length]]; if (!dirty && list.length > 1 && turn % 2) return;
    for (const m of which) { const c = monitors[m].firstElementChild, ctx = c.getContext("2d"); region(ctx, c, 0, 0, 1900, 1069); CHROME.MONITORS[m](ctx, o); }
  }
  function draw(dt) {
    if (view === "wall") drawWall();
    else if (view === "laptop") { const f = $("laptop-frame"), m = $("laptop-map"), a = f.getContext("2d"), b = m.getContext("2d"); if (!small.matches) { region(a, f, 0, 0, 1240, 700); paint.trace.frame(a, calm.matches ? 1 : time); } b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, m.width, m.height); region(b, m, ...(small.matches ? [402, 64, 820, 626] : [0, 0, 1240, 700])); paint.trace.map(b, time, trace, dt, calm.matches || frozen); }
    else if (view === "tunnels") { const c = $("tunnels-map"), x = c.getContext("2d"); region(x, c, ...(small.matches ? [400, 142, 700, 500] : [0, 0, 1500, 700])); paint.tunnels.draw(x, calm.matches ? 0 : time, tunnels); }
    else { const c = $("coast-map"), x = c.getContext("2d"); region(x, c, ...(small.matches ? [440, 0, 620, 700] : [0, 0, 1500, 700])); coast.S.since += calm.matches ? 9 : dt; paint.coast.draw(x, time, coast, make, small.matches); }
    dirty = false;
  }
  function frame(now) {
    const dt = Math.min(.25, (now - last) / 1000); last = now; requestAnimationFrame(frame); if (frozen) return;
    const was = S.phase; if (calm.matches && was === "solve") { S.t = Math.max(S.t, 5.2); if (S.t > 7) game.skip(); } game.step(dt); if (was !== S.phase) sheet();
    if (calm.matches) { time += dt; if (!dirty && was !== "solve" && Math.floor(time) === Math.floor(time - dt)) return; } else if (!held || view !== "wall") time += dt;
    draw(dt);
  }
  const resize = () => {   /* a phone has no room to step back into; a window that grows again gets it back */
    if (small.matches) { if (at === "room") { parked = at; at = "wall"; } } else if (parked) { at = parked; parked = ""; } camera(at, false); fit(); sheet(); if (frozen) draw(0);
  };
  addEventListener("resize", resize); small.addEventListener("change", resize); calm.addEventListener("change", resize);

  buildWall(); resize(); rows(); squares(); $("touch").focus({ preventScroll: true });
  document.fonts.ready.then(() => { dirty = true; }); for (const f of ["Title", "Label", "Mono"]) document.fonts.load(`16px "Madeixa ${f}"`).then(() => { dirty = true; });
  requestAnimationFrame((t) => { last = t; frame(t); });

  /* for tests and captures, not part of the screens */
  window.MADEIXA = { game, S, trace, tunnels, coast, open, camera, sheet, layers, get view() { return view; }, get at() { return at; }, get time() { return time; },
    freeze(t = 12) { frozen = true; time = t; }, run() { frozen = false; }, paint(dt = 9) { dirty = true; draw(dt); dirty = true; draw(0); },
    pose({ level = 0, phase = "white", t = 0, form = 0, seed = 3, picks = [] } = {}) { S.seed = seed; S.level = level; S.phase = "white"; game.touch(); Object.assign(S, { phase, t, form, last: form, since: 9, picks: [] }); for (const [r, c] of picks === "all" ? S.sheet.answer : picks) { const p = S.phase; S.phase = "white"; game.pick(r, c); S.phase = p; } S.found = CORE.LEVELS.slice(0, phase === "white" || phase === "rings" ? level : level + 1).map((l) => l.place); message = ""; sheet(); this.paint(); } };
})();
