"use strict";
/* PLUMBLINE: the desk itself. The case is in story.js, the drawings are in art.js.
   window.PLUMBLINE.* are hooks for tests and captures, not part of the desk. */
(() => {
  const { AGENTS, GRID, VANGRID, FILES, FOLDERS, Case, isFolder } = STORY, $ = (id) => document.getElementById(id);
  const desk = $("desk"), room = $("room"), gate = $("gate"), log = $("log"), wins = $("wins"), wire = $("wire");
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  /* Seconds measured on the trailer (30 frames a second): the tint, the two halves of the line, the tick, and a file of 0-100 %. */
  const TIME = { dim: 270, line: 500, tick: 530, send: 850, look: 900, hold: 900, boot: 1700 };

  /* ---- the clock of the desk: tests stop it and move it by hand ---- */
  const T = { now: 0, held: false, jobs: [], timer: 0 }, time = () => T.held ? T.now : performance.now();
  function arm() { clearTimeout(T.timer); if (!T.held && T.jobs.length) T.timer = setTimeout(() => due(performance.now()), Math.max(0, Math.min(...T.jobs.map((j) => j.at)) - performance.now())); }
  function due(until) { for (;;) { const j = T.jobs.filter((x) => x.at <= until).sort((a, b) => a.at - b.at)[0]; if (!j) break; T.jobs.splice(T.jobs.indexOf(j), 1); if (T.held) T.now = Math.max(T.now, j.at); j.f(); } arm(); }
  function later(ms, f, kind) { const j = { at: time() + ms, f, kind }; T.jobs.push(j); arm(); return j; }
  const drop = (kind) => { T.jobs = T.jobs.filter((j) => j.kind !== kind); };

  let C, S, serial = 0;
  function fresh() {
    C = new Case(); serial++; T.jobs = T.jobs.filter((j) => j.kind === "clock");
    S = { in: false, ring: null, held: null, view: null, on: "f", said: { f: [], t: [] }, met: new Set(), typing: null, choice: null, sending: null, wins: [], z: 1, link: null, tip: true, seen: new Set(), minutes: 0, talk: false, cwd: "", notes: "", done: false };
    wins.replaceChildren(); wins.append(); log.replaceChildren(); log.dataset.view = "";
  }

  /* ---- sound: made here, off until it is asked for ---- */
  let audio = null, loud = false;
  function note(f, at = 0, long = .09, kind = "square", level = .035) { if (!loud || !audio) return; const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at; o.type = kind; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + .006); g.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + long + .02); }
  const SOUND = { ring: () => { for (let i = 0; i < 10; i++) note(i % 2 ? 620 : 780, i * .06, .06, "triangle", .06); }, word: () => note(1250, 0, .035), me: () => note(820, 0, .05), open: () => note(480, 0, .05, "triangle", .05), dim: () => { note(180, 0, .3, "sine", .1); note(270, .05, .3, "sine", .06); }, tick: () => { note(660, 0, .12, "triangle", .07); note(990, .1, .3, "triangle", .07); }, no: () => note(120, 0, .28, "sawtooth", .05), file: () => note(1500, 0, .02) };
  function setSound(on) { loud = on; if (on) { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } $("sound").setAttribute("aria-pressed", on); for (const e of desk.querySelectorAll("[data-set=sound]")) e.checked = on; }

  /* ---- facts: what can be joined to the question ---- */
  const fact = (id, text, cls = "") => `<span class="fact ${cls}" data-fact="${esc(id)}">${esc(text)}</span>`;
  const marked = (file, text) => esc(text).replace(/\[\[(\w+)\|(.+?)\]\]/g, (_, id, t) => `<span class="fact" data-fact="files/${file}/${id}">${t}</span>`);

  /* ---- windows ---- */
  const DB = { people: { name: "ROLLCALL", sub: "Register of persons", label: "Name", icon: "people", version: "v3.0.7" }, vans: { name: "WHEELBASE", sub: "Register of vehicles", label: "Plate", icon: "vans", version: "v2.2.1" } };
  /* Place in the frames, and width. */
  const PLACE = { people: [76, 212, 638], people2: [832, 323, 638], vans: [560, 250, 638], vans2: [260, 400, 638], folder: [432, 190, 638], Van: [96, 236, 640], Pier: [700, 150, 600], Letter: [800, 84, 640], text: [500, 150, 600], terminal: [714, 188, 638], calculator: [1100, 112, 361], notepad: [900, 470, 498], settings: [620, 330, 480], end: [560, 200, 600] };
  const cross = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 1l12 14M14 1L2 15"/></svg>`, dash = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 9h14" stroke-width="4"/></svg>`;
  const visible = (w) => !w.min && (!small() || (w === top() && !S.talk)), small = () => desk.classList.contains("small"), top = () => S.wins.filter((w) => !w.min).sort((a, b) => b.z - a.z)[0];
  const iconOf = (w) => w.type === "file" ? (FILES[w.arg].kind === "photo" ? "photo" : "text") : w.type === "folder" ? "folder" : w.type === "db" ? DB[w.arg].icon : w.type === "end" ? "cases" : w.type;

  function open(type, arg = "") {
    let w = S.wins.find((x) => x.type === type && (type === "folder" || x.arg === arg) && (type !== "db" || (!x.key && !x.busy)));
    if (type === "folder" && w) { w.arg = arg; fill(w); }
    if (type === "file") { S.seen.add(arg); }
    if (!w) {
      const same = S.wins.filter((x) => x.type === type && x.arg === arg).length, spot = PLACE[type === "db" ? arg + (same ? "2" : "") : type === "file" ? (PLACE[arg] ? arg : "text") : type] || PLACE.text;
      w = { id: "w" + ++S.z, type, arg, key: null, text: "", x: spot[0] + 30 * Math.max(0, same - 1), y: spot[1] + 30 * Math.max(0, same - 1), w: spot[2] };
      w.el = document.createElement("section"); w.el.className = "win"; w.el.id = w.id; w.el.tabIndex = -1; w.el.setAttribute("aria-labelledby", w.id + "t");
      w.el.innerHTML = `<header><h2 id="${w.id}t"></h2><button type="button" data-do="min" aria-label="Minimise">${dash}</button><button type="button" data-do="close" aria-label="Close">${cross}</button></header><div class="body"></div>`;
      S.wins.push(w); wins.append(w.el); fill(w);
    }
    SOUND.open(); raise(w); return w;
  }
  const titleOf = (w) => w.type === "file" ? FILES[w.arg].title : w.type === "folder" ? "FILES" : w.type === "db" ? DB[w.arg].name : w.type === "end" ? "CASE CLOSED" : w.type.toUpperCase();
  function raise(w) { w.min = false; w.z = ++S.z; if (small()) S.talk = false; place(w); draw(); }
  function place(w) {
    if (small()) { w.el.style.cssText = ""; return; }
    const u = S.u, W = desk.clientWidth - (S.talk ? 418 * u : 0), H = desk.clientHeight - 88 * u, sx = desk.clientWidth / 1920, sy = desk.clientHeight / 1080;
    w.el.style.setProperty("--w", w.w); w.el.style.zIndex = w.z;
    const wide = w.el.offsetWidth || w.w * u, high = w.el.offsetHeight;
    w.el.style.left = Math.max(0, Math.min(w.moved ? w.x : w.x * sx, W - wide - 2)) + "px"; w.el.style.top = Math.max(0, Math.min(w.moved ? w.y : w.y * sy - 44 * u, H - high)) + "px";
  }
  function shut(w) { S.wins.splice(S.wins.indexOf(w), 1); w.el.remove(); draw(); }

  const tile = (icon, name, attrs) => `<button type="button" class="tile" ${attrs}>${ART.icon(icon)}<span>${esc(name.replace(/_/g, " "))}</span></button>`;
  const iconFor = (path, name) => name === "Trash" ? "trash" : name === "Documents" ? "documents" : name === "Cases" ? "cases" : isFolder(path) ? "folder" : FILES[name].kind === "photo" ? "photo" : "text";
  const pathTo = (folder, name) => { const p = folder ? folder + "/" + name : name; return isFolder(p) ? p : name; };
  const doorTo = (folder, name) => { const p = pathTo(folder, name); return tile(iconFor(p, name), name, isFolder(p) ? `data-folder="${p}"` : `data-file="${name}"`); };

  function card(w) {
    const d = DB[w.arg], c = C.cards(w.arg)[w.key], id = `${w.arg}/${w.key}/`, people = w.arg === "people", label = `Photo of ${people ? c.first + " " + c.last : c.plate}`;
    const strip = `<div class="strip"><button type="button" class="btn" data-do="back">Back</button><p>OFFICE OF PUBLIC INQUIRY<small>${d.name} ${d.version}</small></p></div>`;
    const six = c.grid ? `<div class="six">${c.grid.map((v, i) => `<div><span class="lab">${(people ? GRID : VANGRID)[i]}</span>${fact(id + "g" + i, v, "val")}</div>`).join("")}</div>` : "";
    const head = `<div class="who">${people ? ART.portrait(c.look, label) : ART.vehicle(c.look)}<div><div class="head">${people ? `<span class="fact full" data-fact="${id}name">${esc(c.first)} ${esc(c.last)}</span>` : fact(id + "plate", c.plate, "full")}<span class="state"><span class="lab">STATUS</span>${fact(id + "status", c.status, "val")}</span></div>${six}</div></div>`;
    const rest = c.denied ? `<div class="denied"><div class="mono">${ART.icon("alert")}CLEARANCE<br>DENIED</div><p>This card belongs to one of us. Your desk may not read it.</p></div>`
      : `<h3>RECORD FACTS</h3><dl class="rows">${c.rows.map(([r, k, v]) => `<dt class="lab" data-row="${r}">${k}</dt><dd data-row="${r}">${fact(id + r, v, "val")}</dd>`).join("")}</dl>`;
    return `<div class="card ${w.arg}">${strip}<div class="in">${head}${rest}</div></div>`;
  }
  function searchPage(w) {
    const d = DB[w.arg], first = d.sub.replace(/\b[a-z]/gi, (x, i, s) => i === 0 || s[i - 1] === " " ? `<b>${x}</b>` : x);
    return `<form class="search"><p class="name">${d.name}</p><p class="sub mono">${first}</p>${ART.seal()}<label class="mono" for="${w.id}i">${d.label}</label><input id="${w.id}i" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" value="${esc(w.text)}"${w.busy ? " disabled" : ""}>
      ${w.busy ? `<p class="wait" role="status"><svg viewBox="0 0 40 40" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<path d="M20 4v7" stroke="currentColor" stroke-width="3.500" opacity="${.15 + i / 14}" transform="rotate(${i * 30} 20 20)"/>`).join("")}</svg>Looking...</p>` : `<button type="submit" class="btn">Find</button>`}${w.none ? `<p class="none-found" role="status">${esc(w.none)}</p>` : ""}</form>`;
  }
  const BODY = {
    db: (w) => w.key ? card(w) : searchPage(w),
    file: (w) => { const f = FILES[w.arg]; return f.kind === "photo" ? `<div class="photo-page">${ART.photo(w.arg.toLowerCase(), w.arg === "Van" ? "A van seen from behind at a ferry slip before sunrise. Its plate, GL 4180, is marked in green." : "Dorothea Vance on a pier with a cake with four candles. Printed on the photo: 91 08 19.")}<p>${marked(w.arg, f.note)}</p></div>` : `<div class="page">${f.kind === "letter" ? ART.seal("", "SALLOW COUNTY REGISTRY", "HOLM ISLAND", "light") : ""}<h3>${esc(f.head)}</h3>${f.text.map((p) => `<p>${marked(w.arg, p)}</p>`).join("")}</div>`; },
    folder: (w) => { const all = C.list(w.arg) || [], dirs = all.filter((n) => isFolder(pathTo(w.arg, n))).length, up = w.arg ? w.arg.split("/").slice(0, -1).join("/") : null; return `<div class="folder"><p class="path">./NOkell${w.arg && "/" + esc(w.arg)}</p><div class="files">${up === null ? "" : tile("up", "Back", `data-folder="${up}"`)}${all.map((n) => doorTo(w.arg, n)).join("")}</div><p class="count">${dirs} folder(s) &nbsp;|&nbsp; ${all.length - dirs} file(s)</p></div>`; },
    terminal: () => `<div class="term"><pre>Type help.\n\n</pre><form><label for="cmd">nokell &gt;</label><input id="cmd" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Command"></form></div>`,
    calculator: () => `<div class="calc"><output class="sum">0</output><output class="res">&nbsp;</output><div class="keys">${["C", "DEL", ["1", "far"], ..."23+456-789×0.=/"].map((k) => { const [t, c = ""] = Array.isArray(k) ? k : [k]; return `<button type="button" class="btn ${c}" data-key="${t}">${t}</button>`; }).join("")}</div></div>`,
    notepad: () => `<div class="pad"><textarea aria-label="Notes" spellcheck="false">${esc(S.notes)}</textarea></div>`,
    settings: () => `<div class="plain"><label><input type="checkbox" data-set="sound"${loud ? " checked" : ""}> Sound</label><label><input type="checkbox" data-set="tube"${desk.classList.contains("flat") ? "" : " checked"}> Lines and colours of the tube</label><p></p><button type="button" class="btn" data-do="again">Start the case again</button></div>`,
    end: () => `<div class="plain end"><h3>Dorothea Vance is alive.</h3><ol>${C.links.map(([q, a]) => `<li><b>${esc(q)}</b>${esc(a)}</li>`).join("")}</ol><p>One paper went to the wrong card, and for two years the card was believed before the woman. ROLLCALL has more cards. One of them is yours.</p><button type="button" class="btn" data-do="own">Look up NIA OKELL</button><button type="button" class="btn" data-do="again">Start again</button></div>`,
  };
  function fill(w) { w.el.querySelector("h2").textContent = titleOf(w); const b = w.el.querySelector(".body"); b.innerHTML = BODY[w.type](w); b.scrollTop = 0; }

  function find(w, text) {
    w.text = text; w.none = ""; if (!STORY.plain(text)) { w.none = "Write a " + DB[w.arg].label.toLowerCase() + " first."; fill(w); draw(); w.el.querySelector("input").focus(); return; }
    w.busy = true; fill(w); w.el.focus({ preventScroll: true }); const mine = serial;
    later(TIME.look, () => {
      if (mine !== serial || !S.wins.includes(w)) return; w.busy = false; w.key = C.find(w.arg, text); if (!w.key) w.none = `No card for ${STORY.plain(text)}.`;
      const here = w.el.contains(document.activeElement); fill(w); place(w); draw(); SOUND.open(); if (here) (w.key ? guide().el.id === "goal" ? $("goal") : w.el.querySelector("[data-do=back]") : w.el.querySelector("input")).focus({ preventScroll: true });
    });
  }

  /* ---- terminal and calculator ---- */
  function command(line) {
    const [cmd, ...rest] = line.trim().split(/\s+/), arg = rest.join(" "), here = C.list(S.cwd), row = (a, b) => `  | ${a.padEnd(6)}| ${b.padEnd(27)}|`, bar = `  |-------|----------------------------|`;
    const named = (n) => here.find((x) => x.toLowerCase() === n.replace(/^\.\//, "").toLowerCase());
    switch ((cmd || "").toLowerCase()) {
      case "": return "";
      case "help": return "ls          what is here\ncd <name>   go in; cd .. goes back\nopen <name> open a file\nfind <name> ask ROLLCALL\ndate, whoami, clear, exit";
      case "ls": { const dirs = here.filter((n) => isFolder(pathTo(S.cwd, n))); return ["", bar, row("Type", "Name"), bar, ...(S.cwd ? [row("DIR.", "..")] : []), ...here.map((n) => row(dirs.includes(n) ? "DIR." : "FILE", n)), bar, "", `    ${String(dirs.length).padStart(2, "0")} folders, ${String(here.length - dirs.length).padStart(2, "0")} files`, ""].join("\n"); }
      case "cd": { if (arg === ".." || arg === "/" || !arg) { S.cwd = arg === ".." ? S.cwd.split("/").slice(0, -1).join("/") : ""; return ""; } const n = named(arg); if (!n || !isFolder(pathTo(S.cwd, n))) return `no folder ${arg}`; S.cwd = pathTo(S.cwd, n); return ""; }
      case "open": case "cat": { const n = named(arg); if (!n) return arg ? `no file ${arg}` : "open what?"; const p = pathTo(S.cwd, n); isFolder(p) ? open("folder", p) : open("file", n); return `opened ${n}`; }
      case "find": { const w = open("db", "people"); w.text = arg; fill(w); find(w, arg); return arg ? `asking ROLLCALL for ${arg}` : "find whom?"; }
      case "date": return `${STORY.TODAY} ${hour()}`; case "whoami": return "NIA OKELL, night desk\n(ROLLCALL does not agree about everything)"; case "clear": return null;
      case "exit": return undefined; default: return `${cmd}: not known here. Type help.`;
    }
  }
  /* Sums with the usual order: times and divided first. */
  function sum(text) {
    const parts = text.match(/\d*\.?\d+|[+\-×/]/g) || []; if (!parts.length || parts.length % 2 === 0) return null; const n = parts.map((p, i) => i % 2 ? p : +p); if (n.some((p, i) => i % 2 ? !/[+\-×/]/.test(p) : Number.isNaN(p))) return null;
    for (let i = 1; i < n.length;) if (n[i] === "×" || n[i] === "/") n.splice(i - 1, 3, n[i] === "×" ? n[i - 1] * n[i + 1] : n[i - 1] / n[i + 1]); else i += 2;
    while (n.length > 1) n.splice(0, 3, n[1] === "+" ? n[0] + n[2] : n[0] - n[2]); return Number.isFinite(n[0]) ? String(+n[0].toPrecision(12)) : "cannot be done";
  }
  function press(w, k) {
    let t = w.text; const done = t.endsWith("="); if (k === "C") t = ""; else if (k === "DEL") t = done ? t.slice(0, -1) : t.slice(0, -1); else if (k === "=") t = sum(t) === null ? t : done ? t : t + "="; else if (t.length < 22) t = done ? (/\d|\./.test(k) ? k : sum(t.slice(0, -1)) + k) : t + k;
    w.text = t; const [a, b] = w.el.querySelectorAll("output"); a.textContent = t || "0"; b.textContent = t.endsWith("=") ? sum(t.slice(0, -1)) : "\u00a0";
  }

  /* ---- the call ---- */
  function hour() { const m = 6 * 60 + 52 + S.minutes; return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; }
  const say = (who, text, kind) => { S.said[who].push({ kind, text }); };
  function next() {
    const s = C.next(), mine = serial; if (!s) return;
    const then = (ms, f) => later(ms, () => { if (mine === serial) f(); }, "talk"), who = s.f ? "f" : s.t ? "t" : null;
    if (who) { S.on = who; S.typing = who; then(calm.matches ? 500 : Math.min(1900, 550 + s[who].length * 17), () => { S.typing = null; say(who, s[who], who); SOUND.word(); draw(); next(); }); }
    else if (s.ring) { S.ring = s.ring; S.on = s.ring; show(s.ring); ringing(mine); }
    else if (s.back) { S.on = s.back; then(900, () => { show(s.back); next(); }); }
    else if (s.me) S.choice = s;
    else if (s.gap) then(700, () => { S.minutes += 40; say(S.on, s.gap, "gap"); draw(); then(900, next); });
    else if (s.files) { S.sending = 0; say(S.on, s.files, "send"); const step = () => { S.sending += 7; SOUND.file(); if (S.sending >= 100) { S.sending = null; C.landed = true; draw(); next(); } else { draw(); then(TIME.send * .07, step); } }; then(TIME.send * .07, step); }
    else if ("goal" in s) { C.goal = s.goal; S.tip = !s.goal; S.slow = false; drop("nudge"); then1(s.goal); }
    else if (s.end) { C.over = true; then(1300, () => { S.done = true; open("end"); }); }
    draw();
  }
  /* Nothing for a while: the ? asks to be pressed. */
  function then1(goal) { const mine = serial; later(25000, () => { if (mine === serial && C.goal === goal && !S.tip) { S.slow = true; draw(); } }, "nudge"); }
  function ringing(mine) { if (mine === serial && S.ring) { SOUND.ring(); later(2200, () => ringing(mine), "ring"); } }
  function show(who) { S.view = who; S.talk = true; S.wins.forEach(place); }
  /* Before a button of the call goes away: the focus is in the messages, never on BODY, until the next action comes. */
  const toLog = () => { if ($("talk").contains(document.activeElement)) log.focus({ preventScroll: true }); };
  function pickUp() { toLog(); S.met.add(S.ring); S.held = null; S.ring = null; drop("ring"); draw(); next(); }
  function hold() { S.held = S.ring; drop("ring"); if (S.held === "t") S.view = "f"; else S.talk = small() ? false : S.talk; draw(); }
  function choose(i) { const s = S.choice; if (!s) return; toLog(); S.choice = null; say(S.on, s.me[i][0], "me"); SOUND.me(); C.choose(s, i); draw(); next(); }
  /* A second press while somebody writes brings the message at once. */
  function hurry() { const j = T.jobs.find((x) => x.kind === "talk"); if (j) { j.at = time(); T.held ? due(T.now) : arm(); } }

  function drawTalk() {
    const who = S.view, a = AGENTS[who]; $("talk").hidden = !S.talk || !who; if (!who) return;
    const ring = S.ring === who, state = ring ? S.held ? "Waiting..." : "Ringing..." : "Talking", id = who + state;
    if ($("agent").dataset.now !== id) { $("agent").dataset.now = id; $("agent").innerHTML = `${ART.portrait(a.look, `${a.first} ${a.last}`)}<div><h2>${a.first} ${a.last}</h2><p>${a.job}</p><dl><dt>LINE</dt><dd>${a.line}</dd><dt>CODED</dt><dd>YES</dd><dt>STATUS</dt><dd class="${ring ? "ring caps" : "live"}">${ring ? state : state.toUpperCase()}</dd></dl></div>`; }
    if (log.dataset.view !== who + serial) { log.replaceChildren(); log.dataset.view = who + serial; }
    const said = S.said[who]; let moved = false;
    log.querySelector(".typing")?.remove();
    for (let i = log.childElementCount; i < said.length; i++) { const m = said[i], e = document.createElement("div"); e.className = m.kind; e.textContent = m.kind === "send" ? "" : m.text; log.append(e); moved = true; }
    const send = log.querySelector(".send:last-of-type, .send"); if (send) { const at = S.sending; if (at !== null) send.innerHTML = `<div class="load"><i style="width:${at}%"></i></div>${at}%`; else if (!send.querySelector(".tile")) send.innerHTML = tile("folder", "Landing", `data-folder="Cases/Landing"`); }
    if (S.typing === who) { const e = document.createElement("div"); e.className = "typing " + who; e.textContent = "..."; e.setAttribute("aria-hidden", "true"); log.append(e); moved = true; }
    const key = ring ? "ring" + (S.held || "") : S.choice && S.on === who ? "c" + S.choice.me.map((m) => m[0]).join() : small() && C.question && !S.typing ? "desk" : "", box = $("choices");
    if (box.dataset.now !== key) {
      moved = true; box.dataset.now = key; $("talk").querySelector(".incoming")?.remove();
      if (ring) { $("agent").insertAdjacentHTML("afterend", `<div class="incoming"><svg class="arrow" viewBox="0 0 78 48" aria-hidden="true"><path d="M4 5l35 32L74 5"/></svg><p>${state}</p><div><button type="button" class="take" data-do="take">${ART.icon("phone")}Pick up</button><button type="button" class="hold" data-do="hold">${ART.icon("down")}Wait</button></div></div>`); box.innerHTML = ""; }
      else box.innerHTML = key === "desk" ? `<button type="button" class="reply" data-do="desk">To the desk</button>` : key ? S.choice.me.map((m, i) => `<button type="button" class="reply" data-choice="${i}">${esc(m[0])}</button>`).join("") : "";
    }
    if (moved) log.scrollTop = log.scrollHeight;
  }

  /* ---- what to do now: the ? shows it, and the focus follows it when a button goes away ---- */
  const seen = (e) => e && e.isConnected && e.checkVisibility({ visibilityProperty: true });
  function guide() {
    const q = (s, r = desk) => [...r.querySelectorAll(s)].find(seen);
    if (!S.in) return { el: q("#gate button") || desk, text: "Sign in." };
    if (S.ring) return { el: q("[data-do=take]") || q(`[data-call="${S.ring}"]`) || log, text: `Pick up: ${AGENTS[S.ring].first} ${AGENTS[S.ring].last} is calling.` };
    if (S.choice) return { el: q("[data-choice]") || q(`[data-call="${S.on}"]`) || $("programs"), text: "Answer in the call." };
    if (S.done) return { el: q("[data-do=own]") || $("programs"), text: "The case is closed. Look around." };
    const ask = C.question; if (!ask) return { el: seen(log) ? log : desk, text: "Wait for the officer.", idle: true };
    if (S.link) return { el: q(ask.target.filter((t) => t.includes("/")).map((t) => `[data-fact="${t}"]`).join()) || $("goal"), text: "Press the answer." };
    if (small() && S.talk) return { el: q("[data-do=desk]") || log, text: "Go to the desk." };
    for (const t of ask.target) { const s = reach(t); if (s) return s; }
    return { el: $("goal"), text: "Now press the yellow question at the top, and then the answer." };
  }
  const tab = (w) => desk.querySelector(`#tasks [data-win="${w.id}"]`);
  function reach(t) {
    const q = (s) => [...desk.querySelectorAll(s)].find(seen), [db, key] = t.split("/"), file = db === "files" ? key : t.includes("/") ? null : t;
    if (file) {
      const w = S.wins.find((x) => x.type === "file" && x.arg === file); if (w && visible(w) || !t.includes("/") && S.seen.has(file)) return null; if (w) return { el: tab(w), text: `Open ${FILES[file].title} again.` };
      const f = S.wins.find((x) => x.type === "folder" && x.arg === "Cases/Landing"); if (f && visible(f)) return { el: f.el.querySelector(`[data-file="${file}"]`), text: `Open the file ${file}.` };
      return { el: q("#icons [data-folder='Cases/Landing']") || (f ? tab(f) : $("programs")), text: "Open the folder Landing." };
    }
    const d = DB[db], mine = S.wins.filter((x) => x.type === "db" && x.arg === db), there = mine.find((x) => x.key === key); if (there) return visible(there) ? null : { el: tab(there), text: `Open ${d.name} again.` };
    const free = mine.find((x) => !x.key), other = mine.find((x) => x.key), what = `Write ${key} and press Find.`;
    if (free) { if (!visible(free)) return { el: tab(free), text: `Open ${d.name} again.` }; if (free.busy) return { el: free.el, text: "One moment." }; const i = free.el.querySelector("input"); return C.find(db, i.value) === key ? { el: free.el.querySelector(".btn"), text: "Press Find." } : { el: i, text: what }; }
    if (other) return visible(other) ? { el: other.el.querySelector("[data-do=back]"), text: `Press Back in ${d.name}. ${what}` } : { el: tab(other), text: `Open ${d.name} again.` };
    const item = q(`#menu [data-open="${db}"]`); return item ? { el: item, text: `Open ${d.name}.` } : { el: $("programs"), text: `Open Programs, then ${d.name}. ${what}` };
  }

  /* ---- drawing: only what changed is written again ---- */
  const put = (e, html) => { if (e.dataset.was !== html) { e.dataset.was = html; e.innerHTML = html; } };
  let marked1 = null;
  function draw() {
    const held = document.activeElement, was = held && desk.contains(held) ? [held.id, held.dataset.win, held.dataset.call, held.dataset.folder] : null, open1 = top(), follow = held === log || held === desk;
    const menu = !$("menu").hidden, ask = C.question, small1 = small();
    $("programs").setAttribute("aria-expanded", menu); $("off").hidden = !menu; $("goal").hidden = menu || !ask; $("hint").hidden = menu || !ask; if (ask) $("goal").textContent = ask.ask; $("goal").setAttribute("aria-pressed", !!S.link);
    $("clock").textContent = hour(); put($("user"), ART.icon("badge") + "N. OKELL");
    put($("calls"), ["f", "t"].filter((w) => S.met.has(w) || S.ring === w).map((w) => `<button type="button" data-call="${w}" aria-pressed="${S.talk && S.view === w}"${S.ring === w ? ' class="rings"' : ""}>${ART.icon("phone")}${esc((AGENTS[w].first + " " + AGENTS[w].last).toUpperCase())}</button>`).join(""));
    put($("icons"), [...FOLDERS[""].slice(0, 2).map((n) => doorTo("", n)), ...(C.landed ? [doorTo("Cases", "Landing")] : []), doorTo("", "Trash").replace('class="tile"', 'class="tile bin"')].map((h, i) => h.replace("<button", `<button style="--i:${i}"`)).join(""));
    drawTalk(); desk.classList.toggle("talking", small1 && S.talk);
    for (const w of S.wins) { w.el.hidden = !!w.min; w.el.classList.toggle("top", w === open1); w.el.style.zIndex = w.z; }
    const who = S.view && AGENTS[S.view];
    put($("tasks"), (who ? `<button type="button" class="call${S.ring || S.choice ? " rings" : ""}" data-do="talk" aria-pressed="${small1 && S.talk}">${ART.icon("phone")}${esc(who.last)}</button>` : "") + S.wins.map((w) => `<button type="button" data-win="${w.id}" aria-pressed="${w === open1 && !(small1 && S.talk)}">${ART.icon(iconOf(w))}${esc(titleOf(w))}</button>`).join(""));
    /* the focus first: the ? shows the same place */
    if (S.in) { const now = document.activeElement; if (!seen(now) || now === document.body || follow && now === held) { const again = was && (was[1] && desk.querySelector(`[data-win="${was[1]}"]`) || was[2] && desk.querySelector(`#calls [data-call="${was[2]}"]`)); const g = again || guide().el; if (g !== document.activeElement && (!follow || !guide().idle || held !== log)) g.focus({ preventScroll: true }); } }
    const g = guide(), tip = S.in && S.tip && ask && !S.link && !menu; $("hint").setAttribute("aria-expanded", !!tip); $("tip").hidden = !tip; if (tip) put($("tip"), `<p><b>${esc(ask.hint)}</b>${esc(g.text)}</p><button type="button" data-do="untip" aria-label="Close the hint">✕</button>`);
    const mark = S.in && !g.idle && !S.link ? S.tip || S.ring || S.choice ? g.el : S.slow && ask ? $("hint") : null : null; if (marked1 !== mark) { marked1?.classList.remove("next"); mark?.classList.add("next"); marked1 = mark; }
    fitBar();
  }
  let high = ""; function fitBar() {
    const s = small(), t = s && !$("tip").hidden ? $("tip").offsetHeight + 12 : 0, h = s ? $("top").offsetHeight : 0, now = h + " " + t; if (now !== high) { high = now; desk.style.setProperty("--bar-h", h + "px"); desk.style.setProperty("--tip-h", t + "px"); log.scrollTop = log.scrollHeight; }
    const on = $("tasks").querySelector("[aria-pressed=true]"), box = $("tasks"); if (on && box.scrollWidth > box.clientWidth) box.scrollLeft = on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2;
  }

  /* ---- joining: the desk goes blue, a line leaves both ends and meets in the middle ---- */
  const facts = () => S.wins.filter(visible).flatMap((w) => [...w.el.querySelectorAll(".fact")].filter(seen));
  function startLink() {
    if (S.link || !C.question) return; $("menu").hidden = true; if (small() && S.talk) S.talk = false; if (small() && !top()) { S.tip = true; draw(); tell("Open the window with the answer first."); return; }
    S.link = { pick: null, busy: false }; desk.classList.add("linking"); SOUND.dim();
    for (const f of desk.querySelectorAll(".fact")) { f.tabIndex = 0; f.setAttribute("role", "button"); }
    draw(); const w = top(), first = facts().find((f) => w && w.el.contains(f)) || facts()[0]; first ? first.focus({ preventScroll: true }) : tell("There is no fact on the desk yet. Open a file or a card."); wires(); tell("Choose the answer. Escape goes back.");
  }
  function endLink(back = true) {
    if (!S.link) return; S.link = null; desk.classList.remove("linking"); wire.replaceChildren(); for (const f of desk.querySelectorAll(".fact")) { f.removeAttribute("tabindex"); f.removeAttribute("role"); f.classList.remove("picked"); }
    if (back && !$("goal").hidden) $("goal").focus({ preventScroll: true }); draw();
  }
  const tell = (text) => { $("live").textContent = ""; $("live").textContent = text; };
  const box = (e) => { const r = e.getBoundingClientRect(), d = desk.getBoundingClientRect(), clip = e.closest(".body")?.getBoundingClientRect(), t = Math.max(r.top, clip ? clip.top : -1e9), b = Math.min(r.bottom, clip ? clip.bottom : 1e9); return { l: r.left - d.left, r: r.right - d.left, t: t - d.top, b: Math.max(b, t) - d.top }; };
  const corners = ({ l, r, t, b }, p, k) => { l -= p; r += p; t -= p; b += p; return `<path d="M${l} ${t + k}V${t}H${l + k}M${r - k} ${t}H${r}V${t + k}M${r} ${b - k}V${b}H${r - k}M${l + k} ${b}H${l}V${b - k}"/>`; };
  /* The way of the line: from the question to the right and down, beside the window, into the fact. */
  function route(g, f, u) {
    const gy = (g.t + g.b) / 2, fy = (f.t + f.b) / 2, w = S.link.pick.closest(".win").getBoundingClientRect().left - desk.getBoundingClientRect().left, p = 8 * u;
    const x = Math.max(w - 24 * u > g.r + 20 * u ? w - 24 * u : f.l - 30 * u, 10);
    if (x > g.r + p) return [[g.r + p, gy], [x, gy], [x, fy], [f.l - p, fy]];
    const down = Math.min(Math.max(x, g.l + 6), g.r - 6); return down < f.l - p ? [[down, g.b], [down, fy], [f.l - p, fy]] : [[down, g.b], [down, f.t - p]];
  }
  function wires(done) {
    if (!S.link) return; const u = S.u, k = 13 * u, g = box($("goal")), width = Math.max(1.6, 2.600 * u); let out = "";
    g.t = Math.max(g.t + 9 * u, 10 * u); g.b -= 9 * u; out += corners(g, 5 * u, k); wire.setAttribute("stroke-width", width); wire.classList.toggle("no", done === false);
    const pick = S.link.pick; if (pick && seen(pick)) {
      const f = box(pick); out += corners(f, 7 * u, k);
      if (S.link.busy) {
        const way = route(g, f, u), len = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1])), all = len.reduce((a, b) => a + b, 0), d = "M" + way.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L"), half = all / 2 + 1;
        /* one path, two dashes: the gap in the middle closes */
        const moving = done === undefined && !calm.matches; out += `<path class="way" d="${d}" stroke-dasharray="${half} 0 ${half}">${moving ? `<animate attributeName="stroke-dasharray" from="0 ${all} 0 ${all}" to="${half} 0 ${half} ${all}" dur="${TIME.line}ms" fill="freeze"/>` : ""}</path>`;
        if (done !== undefined) { const i = len.indexOf(Math.max(...len)), a = way[i], b = way[i + 1], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, r = Math.max(20, 37 * u), q = r / 37; out += `<g transform="translate(${x} ${y}) scale(${q})"><circle r="36" stroke-width="3"/><path stroke-width="8" d="${done ? "M-18 0l12 12 23-24" : "M-13-13l26 26M13-13l-26 26"}"/></g>`; }
      }
    }
    wire.innerHTML = out;
    if (S.link.busy && done === undefined && !calm.matches) wire.querySelector("animate")?.beginElement();
  }
  function hover(f) { if (!S.link || S.link.busy || S.link.pick === f) return; S.link.pick = f; const w = S.wins.find((x) => x.el.contains(f)); if (w !== top()) { w.z = ++S.z; draw(); } wires(); }
  function join(f) {
    if (!S.link || S.link.busy) return; hover(f); S.link.pick = f; S.link.busy = true; f.classList.add("picked"); f.scrollIntoView({ block: "nearest" }); wires(); const mine = serial;
    later(TIME.tick, () => {
      if (mine !== serial || !S.link) return; const id = f.dataset.fact, before = C.amended, r = C.link(id); wires(r.ok); r.ok ? SOUND.tick() : SOUND.no(); tell(r.ok ? "It fits. " + r.say : "It does not fit.");
      if (C.amended !== before) { for (const w of S.wins) if (w.type === "db" && w.key) { fill(w); w.el.querySelector(".card").classList.add("changed"); } for (const x of desk.querySelectorAll(".fact")) x.tabIndex = -1; S.link.pick = [...desk.querySelectorAll(`[data-fact="${CSS.escape(id)}"]`)].find(seen) || $("goal"); S.link.pick.focus({ preventScroll: true }); if (S.link.pick !== $("goal")) wires(true); }
      later(TIME.hold, () => {
        if (mine !== serial) return; S.on = r.who; if (S.view !== r.who || !S.talk) show(r.who);
        if (r.ok) { say(r.who, r.about, "about"); say(r.who, r.say, "me"); S.notes += `${C.links.at(-1)[0]}\n  ${r.say}\n\n`; const n = S.wins.find((w) => w.type === "notepad"); if (n) n.el.querySelector("textarea").value = S.notes; S.tip = false; endLink(false); log.focus({ preventScroll: true }); next(); }
        else { say(r.who, r.reply, r.who); endLink(true); }
      });
    });
  }

  /* ---- sign in ---- */
  const BOOT = ["HALYARD DATA MACHINES   MODEL 7", "Night desk, line 14", "", "Memory", "  Bank A", "  Bank B", "Lines", "  Coded calls", "  Boats and radio", "Registers", "  ROLLCALL", "  WHEELBASE", "Papers waiting to be filed: 0", "Doubts waiting to be read: 1"];
  function boot() {
    gate.hidden = false; room.inert = true; const mine = serial; if (calm.matches) return login();
    gate.innerHTML = "<pre></pre>"; BOOT.forEach((l, i) => later(80 + i * TIME.boot / BOOT.length, () => { if (mine === serial && gate.firstChild?.tagName === "PRE") gate.firstChild.textContent += (l && i > 2 && !l.includes(":") ? l.padEnd(small() ? 30 : 44) + "[ OK ]" : l) + "\n"; }, "boot")); later(TIME.boot + 250, () => mine === serial && login(), "boot");
  }
  function login() {
    drop("boot"); gate.innerHTML = `${ART.seal()}<label style="--y:515">User</label><div class="box" style="--y:513">nia.okell</div><label style="--y:589">Password</label><div class="box" id="pass" style="--y:587"></div><button type="button" class="next" data-do="enter">Sign in</button>
      <svg class="warn" viewBox="0 0 1920 90" aria-hidden="true"><path id="bend" d="M100 58Q960 86 1820 58" fill="none"/><text x="960" y="34" text-anchor="middle">This desk works for the Office. Every search is written down.</text><text><textPath href="#bend" startOffset="50%" text-anchor="middle">Look up nobody without a reason, and remember that a card is not a person.</textPath></text></svg>`;
    const mine = serial, type = (n) => { const p = $("pass"); if (mine !== serial || !p) return; p.textContent = "*".repeat(n); if (n < 9) later(55, () => type(n + 1), "pass"); }; calm.matches ? type(9) : type(1); layout(); if (document.activeElement === document.body) desk.focus({ preventScroll: true });
  }
  function enter() { drop("boot"); drop("pass"); S.in = true; gate.hidden = true; gate.innerHTML = ""; room.inert = false; desk.focus({ preventScroll: true }); draw(); if (!S.begun) { S.begun = true; const mine = serial; later(700, () => mine === serial && next()); } }
  function leave() { $("menu").hidden = true; S.in = false; drop("ring"); draw(); gate.hidden = false; room.inert = true; login(); desk.focus({ preventScroll: true }); }
  function again() { fresh(); $("menu").hidden = true; desk.classList.remove("linking"); wire.replaceChildren(); layout(); enter(); }

  /* ---- hands ---- */
  function menu(on) {
    $("menu").hidden = !on; if (on) put($("menu"), `<h2>System</h2><div>${tile("trash", "Trash", 'data-folder="Trash"')}${tile("notepad", "Notepad", 'data-open="notepad"')}${tile("settings", "Settings", 'data-open="settings"')}${tile("terminal", "Terminal", 'data-open="terminal"')}${tile("calculator", "Calculator", 'data-open="calculator"')}</div><h2>Registers</h2><div>${tile("people", "Rollcall", 'data-open="people"')}${tile("vans", "Wheelbase", 'data-open="vans"')}</div><h2>Files</h2><div>${tile("documents", "Documents", 'data-folder="Documents"')}${tile("cases", "Cases", 'data-folder="Cases"')}</div>`);
    draw(); if (on) { const g = guide().el; ($("menu").contains(g) ? g : $("menu").querySelector("button")).focus({ preventScroll: true }); }
  }
  /* The keyboard goes with the window that was opened. */
  function enterWindow(w) { const g = guide().el, i = w.el.querySelector(".body input, .body textarea"); const to = w.el.contains(g) ? g : i || w.el.querySelector(".body button") || (g.id === "goal" ? g : w.el); (matchMedia("(pointer: coarse)").matches && to.matches("input, textarea") ? w.el : to).focus({ preventScroll: true }); draw(); }
  const winOf = (e) => S.wins.find((w) => w.el === e.closest(".win"));
  function act(b) {
    const d = b.dataset, w = winOf(b);
    if (b.id === "programs") return menu($("menu").hidden); if (b.id === "goal") return S.link ? endLink() : startLink(); if (b.id === "hint") { S.tip = !S.tip; S.slow = false; return draw(); } if (b.id === "off") return leave();
    if (S.link && !(d.win || w && d.do !== "close")) return endLink();
    if (d.folder !== undefined) { $("menu").hidden = true; return enterWindow(open("folder", d.folder)); } if (d.file) return enterWindow(open("file", d.file));
    if (d.open) { $("menu").hidden = true; return enterWindow(DB[d.open] ? open("db", d.open) : open(d.open)); }
    if (d.call) { if (S.view === d.call && S.talk) S.talk = false; else show(d.call); if (small()) S.talk = true; S.wins.forEach(place); return draw(); }
    if (d.win) { const x = S.wins.find((y) => y.id === d.win); if (x === top() && !S.link && !(small() && S.talk)) { x.min = true; return draw(); } raise(x); if (S.link) { S.link.pick = null; wires(); } return; }
    if (d.choice) return choose(+d.choice); if (d.key) return press(w, d.key);
    switch (d.do) {
      case "enter": return enter(); case "take": return pickUp(); case "hold": return hold(); case "untip": S.tip = false; draw(); return $("hint").focus();
      case "desk": S.talk = false; draw(); return guide().el.focus({ preventScroll: true }); case "talk": S.talk = !S.talk; return draw();
      case "min": w.min = true; return draw(); case "close": return shut(w); case "back": w.key = null; w.none = ""; w.text = ""; fill(w); draw(); return w.el.querySelector("input").focus({ preventScroll: true });
      case "again": return again(); case "own": { const n = open("db", "people"); n.text = "NIA OKELL"; fill(n); return find(n, n.text); }
    }
  }
  desk.addEventListener("click", (e) => {
    const f = S.link && e.target.closest(".fact"); if (f) return join(f);
    const b = e.target.closest("button"); if (b) return act(b); if (gate.contains(e.target) || e.target.closest("input, textarea, label")) return;
    if (S.link) { const w = winOf(e.target); if (w) { w.z = ++S.z; draw(); wires(); } else endLink(); return; }
    if (e.target.closest(".fact") && C.question) { S.tip = true; draw(); $("tip").querySelector("p").innerHTML = "<b>That may be an answer.</b>Press the yellow question at the top first, and then this again."; $("tip").dataset.was = ""; return; }
    if (e.target.closest("#log")) hurry(); if (!$("menu").hidden && !e.target.closest("#menu")) menu(false);
  });
  desk.addEventListener("submit", (e) => {
    e.preventDefault(); const w = winOf(e.target); if (w.type === "db") return find(w, e.target.querySelector("input").value);
    const i = $("cmd"), line = i.value, pre = w.el.querySelector("pre"), out = command(line); i.value = ""; if (out === undefined) return shut(w); pre.textContent = out === null ? "" : `${pre.textContent}nokell > ${line}\n${out}${out ? "\n" : ""}`; w.el.querySelector(".term").scrollTop = 1e6;
  });
  desk.addEventListener("input", (e) => { const w = winOf(e.target); if (e.target.dataset.set === "sound") setSound(e.target.checked); else if (e.target.dataset.set === "tube") desk.classList.toggle("flat", !e.target.checked); else if (w?.type === "notepad") S.notes = e.target.value; else if (w?.type === "db") { w.text = e.target.value; draw(); } });
  desk.addEventListener("pointerover", (e) => { const f = S.link && e.target.closest?.(".fact"); if (f) hover(f); });
  desk.addEventListener("focusin", (e) => { const f = S.link && e.target.closest?.(".fact"); if (f) { hover(f); f.scrollIntoView({ block: "nearest" }); wires(); return; } const w = winOf(e.target); if (w && w !== top() && !S.link) { w.z = ++S.z; w.min = false; draw(); } });
  desk.addEventListener("scroll", () => S.link && !S.link.busy && wires(), true);
  /* windows are moved by their title */
  desk.addEventListener("pointerdown", (e) => {
    const h = e.target.closest(".win > header"), w = winOf(e.target); if (w && w !== top() && !S.link) { w.z = ++S.z; draw(); } if (!h || small() || S.link || e.button || e.target.closest("button")) return;
    const x0 = e.clientX - w.el.offsetLeft, y0 = e.clientY - w.el.offsetTop, move = (m) => { w.moved = true; w.x = m.clientX - x0; w.y = m.clientY - y0; place(w); }, stop = () => { h.removeEventListener("pointermove", move); h.removeEventListener("pointerup", stop); h.removeEventListener("pointercancel", stop); };
    h.setPointerCapture(e.pointerId); h.addEventListener("pointermove", move); h.addEventListener("pointerup", stop); h.addEventListener("pointercancel", stop);
  });
  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return; const at = document.activeElement, loose = at === document.body || at === desk;
    if (loose && e.key === "Tab" && !e.shiftKey) { const g = S.in ? guide().el : gate.querySelector("button"); if (!g) login(); (g || gate.querySelector("button")).focus(); e.preventDefault(); return; }
    /* The messages are the last stop of the desk: from there Tab would leave it. It goes to the next action, or waits for it. */
    if (at === log && e.key === "Tab" && !e.shiftKey) { e.preventDefault(); const g = guide(); if (!g.idle) g.el.focus(); return; }
    if (e.key === "Enter" && (loose || at === log)) { e.preventDefault(); if (!S.in) return gate.querySelector("button") ? enter() : login(); if (T.jobs.some((j) => j.kind === "talk")) return hurry(); const g = guide(); if (g.idle) return; g.el.focus(); if (at === desk || at === document.body) g.el.matches("button") && g.el.click(); return; }
    if (e.key === "Escape") { if (S.link && !S.link.busy) endLink(); else if (!$("menu").hidden) { menu(false); $("programs").focus(); } else if (S.tip && !$("tip").hidden) { S.tip = false; draw(); } return; }
    if (S.link && !S.link.busy) { const f = at.closest?.(".fact"); if (f && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); return join(f); } const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (step) { e.preventDefault(); const all = facts(), i = all.indexOf(f); all[(i + step + all.length) % all.length]?.focus({ preventScroll: true }); } return; }
    const w = at && winOf(at); if (w?.type === "calculator") { const k = { "*": "×", x: "×", Backspace: "DEL", c: "C", ",": "." }[e.key] || e.key; if (/^([\d+\-×/.=C]|DEL)$/.test(k)) { e.preventDefault(); press(w, k); } }
    if (at?.id === "cmd" && e.key === "ArrowUp") { const last = [...w.el.querySelector("pre").textContent.matchAll(/^nokell > (.+)$/gm)].at(-1); if (last) { at.value = last[1]; e.preventDefault(); } }
  });
  $("sound").addEventListener("click", () => setSound(!loud));

  function layout() {
    const W = desk.clientWidth, H = desk.clientHeight, s = W < 900, was = small(); desk.classList.toggle("small", s); S.u = s ? .94 : Math.max(.7, Math.min(W / 1920, H / 1080)); desk.style.setProperty("--u", S.u);
    if (!s && was && S.view) S.talk = true; draw(); S.wins.forEach(place); if (S.link) wires();
  }
  function tickClock() { later(60000, () => { if (S.in) { S.minutes++; $("clock").textContent = hour(); } tickClock(); }, "clock"); }

  put($("crest"), ART.seal()); fresh(); layout(); new ResizeObserver(layout).observe(desk); tickClock(); desk.focus({ preventScroll: true }); boot();
  window.PLUMBLINE = {
    get case() { return C; }, get S() { return S; }, T, open, find, enter, guide, layout, startLink, endLink, draw, sum, hour, wires, show, place, raise,
    hold() { T.now = performance.now(); T.held = true; clearTimeout(T.timer); }, go() { const d = performance.now() - T.now; T.jobs.forEach((j) => { j.at += d; }); T.held = false; arm(); },
    step(ms) { const end = T.now + ms; due(end); T.now = end; }, idle: () => !T.jobs.some((j) => !["clock", "ring", "nudge"].includes(j.kind)),
  };
})();
