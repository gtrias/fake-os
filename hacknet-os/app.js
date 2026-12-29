"use strict";
/* BURROW: the page. Every button runs a line of the terminal, so pointer and
   keyboard do the same. The rules are in core.js, the drawings in art.js. */
(() => {
  const $ = (id) => document.getElementById(id), desk = $("desk");
  const { PROGRAMS, SERVICES, THEMES, HELP, TOTAL, PROXY } = BURROW_CORE;
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 900px)");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const STORE = "fake-os.burrow";

  /* ---- sound: made here, off by default ---- */
  let audio = null;
  const TONES = { tick: [[880, .03]], in: [[330, .06], [495, .08]], open: [[520, .06], [780, .12]], won: [[392, .1], [523, .1], [784, .25]], bad: [[150, .16]], mail: [[660, .08], [880, .16]], alarm: [[240, .2], [200, .3]], caught: [[180, .3], [120, .7]], beep: [[980, .05]] };
  function play(name) {
    if (!os?.S.sound) return;
    audio ??= new AudioContext(); audio.resume();
    let at = audio.currentTime + .01;
    for (const [f, d] of TONES[name] ?? []) {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = "square"; o.frequency.value = f; g.gain.setValueAtTime(.035, at); g.gain.exponentialRampToValueAtTime(.0005, at + d);
      o.connect(g).connect(audio.destination); o.start(at); o.stop(at + d); at += d;
    }
  }

  let os = null;
  os = BURROW_CORE.create({ sound: play });
  const S = os.S;
  const say = (text) => { $("said").textContent = text; };

  /* ---- terminal ---- */
  const lines = $("lines"), input = $("line"), shown = [];
  function drawTerminal() {
    const stick = lines.scrollTop + lines.clientHeight > lines.scrollHeight - 30, from = shown.length ? S.lines.indexOf(shown[0].line) : 0;
    if (!shown.length || from !== 0) {
      const lost = shown.length && S.lines.length ? shown.findIndex((s) => s.line === S.lines[0]) : -1; // the oldest lines fall off
      shown.splice(0, lost > 0 ? lost : shown.length).forEach((s) => s.el.remove());
    }
    S.lines.forEach((line, i) => {
      let s = shown[i];
      if (!s) { s = shown[i] = { line, el: document.createElement("p"), text: null }; if (line.cls) s.el.className = line.cls; lines.append(s.el); }
      if (s.text !== line.text) s.el.textContent = s.text = line.text;
    });
    $("prompt").textContent = os.prompt();
    if (stick) lines.scrollTop = lines.scrollHeight;
  }
  const history = []; let back = 0;
  function run(line) {
    if (booting) endBoot();
    if (line.trim()) { history.push(line); back = history.length; }
    os.run(line); lines.scrollTop = lines.scrollHeight; frame(0);
  }
  $("ask").addEventListener("submit", (e) => { e.preventDefault(); const v = input.value; input.value = ""; run(v); lines.scrollTop = lines.scrollHeight; });

  function complete() {
    const words = input.value.split(" "), last = words[words.length - 1].toLowerCase(), n = os.node();
    if (!input.value.trim()) return false;
    let list = words.length === 1 ? [...HELP.flatMap(([a]) => a.split("·").map((x) => x.trim().split(" ")[0])).filter((x) => /^[a-z]+$/.test(x)), ...Object.keys(PROGRAMS)] : [];
    if (words[0] === "theme") list = words.length > 1 ? Object.keys(THEMES) : list;
    else if (words[0] === "connect" && words.length > 1) list = Object.keys(S.nodes).filter((ip) => S.nodes[ip].known);
    else if (words.length > 1 && n?.admin) list = Object.keys(S.path.reduce((d, k) => d[k], n.fs));
    const fits = [...new Set(list)].filter((x) => x.toLowerCase().startsWith(last));
    if (!fits.length) return true;
    let same = fits[0]; for (const f of fits) while (!f.toLowerCase().startsWith(same.toLowerCase())) same = same.slice(0, -1);
    words[words.length - 1] = same; input.value = words.join(" ") + (fits.length === 1 ? " " : "");
    if (fits.length > 1) os.out(fits.join("  "));
    return true;
  }
  input.addEventListener("keydown", (e) => {
    if (e.key === "Tab" && !e.shiftKey && complete()) e.preventDefault();
    if (e.key === "ArrowUp" || e.key === "ArrowDown") { back = Math.max(0, Math.min(history.length, back + (e.key === "ArrowUp" ? -1 : 1))); input.value = history[back] ?? ""; e.preventDefault(); }
  });

  /* ---- display ---- */
  const button = (line, text, cls = "bar", more = "") => `<button type="button" class="${cls}" data-run="${esc(line)}" ${more}>${text}</button>`;
  const backTo = (line, label) => button(line, "&lt;-", "back-to", `aria-label="${label}"`);
  const backShow = (view = S.conn ? "node" : "none") => `<button type="button" class="back-to" data-show="${view}" aria-label="Back">&lt;-</button>`;
  let picks = [], picked = null;
  const VIEWS = {
    none() {
      const known = Object.entries(S.nodes).filter(([, n]) => n.known);
      return `<div class="none"><h3 class="title">Disconnected</h3><div class="bars">${known.map(([ip, n]) => button(`connect ${ip}`, `${esc(n.name)}<br>${ip}`)).join("")}</div></div>`;
    },
    wait: (v) => `<div class="none"><h3 class="title">Looking for</h3><p class="sub">${esc(v.ip)}</p></div>`,
    node(v, n) {
      const off = n.admin ? "" : " off", shell = S.procs.some((p) => p.app === "shell" && p.ip === S.conn && p.state === "run");
      return `<div class="who">${BURROW_ART.MACHINE}<div><h3 class="title">Connected to<br>${esc(n.name)}</h3><p class="at">@ ${S.conn}</p></div></div>
        ${n.admin ? '<p class="yours">This machine answers to you</p>' : ""}
        <div class="bars">${button("login", "Login", n.admin ? "bar off" : "bar")}${button("probe", "Probe System")}${button("ls", "View Files", "bar" + off)}${button("cd /log", "View Logs", "bar" + off)}${button("scan", "Scan Network", "bar" + off)}${n.admin && !shell ? button("shell", "Leave a Shell") : ""}</div>
        <div class="end">${button("dc", "Disconnect", "bar out")}</div>`;
    },
    ports(v, n) {
      const ready = os.open(n) >= n.need && !(n.proxy && !n.proxy.down) && !(n.firewall && !n.firewall.solved), shells = S.procs.filter((p) => p.app === "shell" && p.state === "run").length;
      const guard = (down, text, act) => `<div class="guard${down ? " down" : ""}"><span>${text}</span>${act}</div>`;
      const have = S.nodes[S.home].fs.bin;
      return `<div class="page"><h3 class="title">Ports</h3><p class="sub">${esc(n.name)} @${S.conn}</p><p class="sub need">Ports needed to get in: ${n.need}</p>${backShow()}
        ${n.proxy ? guard(n.proxy.down, n.proxy.down ? "Proxy flooded" : 'Proxy standing <b id="load"></b>', n.proxy.down ? "" : `${button("overload", `Overload, ${shells} ${shells === 1 ? "shell" : "shells"}`, "")}<i id="flood"></i>`) : ""}
        ${n.firewall ? guard(n.firewall.solved, n.firewall.solved ? "Firewall answered" : "Firewall standing", n.firewall.solved ? "" : button("analyze", "Analyze", "")) : ""}
        <div class="split"><ul class="ports">${Object.entries(n.ports).map(([port, up]) => {
          const app = Object.keys(PROGRAMS).find((a) => PROGRAMS[a].port === +port), name = `Port: ${port}<small>- ${SERVICES[port]}</small>${BURROW_ART.LOCK(up)}`;
          return `<li>${up ? `<div class="port open">${name}<span class="sr-only">, open</span></div>` : button(`${app} ${port}`, `${name}<span class="sr-only">, closed. Run ${app}</span>`, "port", `title="${app} ${port}${have[app + ".exe"] ? "" : " (you do not have it yet)"}"`)}</li>`;
        }).join("")}</ul>${n.firewall && !n.firewall.solved && S.grid ? `<div class="pick"><p>One capital in each row:</p>${S.grid.map((row, r) => `<div class="row">${[...row].map((c, i) => `<button type="button" data-pick="${r},${i}" aria-pressed="${picks[r] === i}">${c}</button>`).join("")}</div>`).join("")}<p class="answer">${S.grid.map((row, r) => row[picks[r]] ?? "_").join("")}</p><button type="button" class="act" data-answer>Answer</button></div>` : ""}</div>
        ${n.admin ? "" : `<div class="short">${button("skeleton", "Get in: skeleton", ready ? "bar" : "bar off")}</div>`}</div>`;
    },
    files(v, n) {
      const rows = [], here = S.path.join("/"), act = (line, text, what) => button(line, text, "", `aria-label="${text} ${esc(what)}"`);
      const walk = (dir, path) => {
        for (const [name, item] of Object.entries(dir)) {
          const full = [...path, name].join("/"), inside = here === path.join("/"), depth = path.length ? " in" : "";
          if (typeof item === "object") { rows.push(`<li class="file${depth}">${button(`cd /${full}`, `/${esc(name)}`, here === full ? "bar here" : "bar")}</li>`); if (here.startsWith(full)) walk(item, [...path, name]); } else if (inside) rows.push(`<li class="file${depth}">${button(`cat ${name}`, esc(name))}${S.conn === S.home ? "" : act(`scp ${name}`, "Copy", name)}${act(`rm ${name}`, "Delete", name)}</li>`);
        }
        if (path.length && here === path.join("/")) { const files = Object.values(dir).filter((x) => typeof x === "string").length; rows.push(`<li class="file in">${files > 1 ? act("rm *", "Delete all", "") : files ? "" : "<p>empty</p>"}</li>`); }
      };
      walk(n.fs, []);
      return `<div class="page files"><h3 class="title">${esc(n.name)}, files</h3>${backShow()}<ul class="tree">${rows.join("")}</ul></div>`;
    },
    file: (v) => `<div class="page"><h3 class="title">${esc(v.file)}</h3>${backTo("ls", "Back to the folder")}<div class="text">${esc(v.text)}</div></div>`,
    login(v, n) {
      const c = S.creds[S.conn];
      return `<div class="page"><h3 class="title">Login</h3><p class="sub">${esc(n.name)} @${S.conn}</p>${backShow()}<form id="login"><label>User <input name="user" autocomplete="off" autocapitalize="none" value="${c ? c[0] : ""}"></label><label>Password <input name="pass" autocomplete="off" autocapitalize="none" value="${c ? c[1] : ""}"></label><button class="bar short">Login</button></form>${c ? "<p class=\"text\">You read these on the waybill.</p>" : ""}</div>`;
    },
    provider: () => `<div class="provider"><h3 class="title">Cable Cooperative</h3><p class="yours">The keeper's desk is yours</p><div class="bars">${S.alarm ? button("newip", "Give the attic a new address") : ""}<button type="button" class="bar" data-lines="cd /home|cat members.txt">Members</button>${button("dc", "Leave")}</div></div>`,
    mail: () => `<div class="page files"><h3 class="title">Messages</h3>${backShow()}<ul class="tree">${S.mail.map((m, i) => `<li class="file">${button(`mail ${i + 1}`, `${m.read ? "" : "&bull; "}${esc(m.from)}: ${esc(m.subject)}`, m.read ? "bar" : "bar here")}</li>`).join("")}</ul></div>`,
    message(v) {
      const m = S.mail[v.i], ips = [...new Set(m.text.match(/\d+\.\d+\.\d+\.\d+/g) ?? [])];
      return `<div class="page"><h3 class="title">${esc(m.subject)}</h3><p class="sub">From ${esc(m.from)}</p>${backTo("mail", "Back to the messages")}<div class="text">${esc(m.text)}</div><div class="short">${ips.filter((ip) => S.nodes[ip]).map((ip) => button(`connect ${ip}`, `Connect to ${esc(S.nodes[ip].name)}`)).join("")}</div></div>`;
    },
    help: () => `<div class="page"><h3 class="title">Commands</h3>${backShow()}<dl class="list">${HELP.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl></div>`,
  };
  let viewKey = "";
  function drawView() {
    if (S.grid !== picked) { picked = S.grid; picks = []; }
    const v = S.view, n = os.node(), html = (VIEWS[v.name] && (n || !["node", "ports", "files", "login", "provider"].includes(v.name)) ? VIEWS[v.name] : VIEWS.none)(v, n);
    const view = $("view"), held = view.contains(document.activeElement) ? document.activeElement.dataset : null, key = v.name + S.conn + S.path + (v.file ?? v.i ?? ""), top = key === viewKey ? view.scrollTop : 0;
    view.innerHTML = html; view.scrollTop = top; viewKey = key;
    if (held) ([...view.querySelectorAll("button")].find((b) => (held.run && b.dataset.run === held.run) || (held.pick && b.dataset.pick === held.pick)) ?? view.querySelector("button"))?.focus({ preventScroll: true });
  }

  /* ---- memory ---- */
  const cards = new Map();
  const words = (text) => esc(text).replace(/`([^`]+)`/g, '<button type="button" class="cmd" data-run="$1">$1</button>');
  function makeCard(p) {
    const el = document.createElement("article"); el.className = `block ${p.app}`;
    const title = p.app === "shell" ? `Shell@${p.ip}` : `app:${p.app}`;
    el.innerHTML = `<h3><span>${title}</span><span>IP: ${p.ip}</span></h3>` + (p.app === "shell"
      ? `<div class="ctl">${button(`kill ${p.pid}`, "Close", "")}${button(`overload ${p.pid}`, "Overload", "")}${button(`cancel ${p.pid}`, "Cancel", "")}</div>`
      : p.app === "guide" ? '<canvas aria-hidden="true"></canvas><div class="sheet" aria-live="polite" tabindex="0"></div>'
        : p.app === "notes" ? `<div class="sheet" tabindex="0"></div><div class="acts"><button type="button" class="bar" data-type="note ">Add note</button>${button(`kill ${p.pid}`, "Close", "bar out")}</div>` : `<canvas role="img" aria-label="${p.app} at work"></canvas>`);
    $("blocks").append(el);
    return { el, canvas: el.querySelector("canvas"), sheet: el.querySelector(".sheet"), seen: "" };
  }
  const NOTES = "In short\n\n`probe`\nshows the ports.\n\n`skeleton`\ngets in, when enough\nare open.\n\n`scan`\nfinds what is next\nto a machine.\n\nWipe the log:\n`cd /log`\n`rm *`\n\nTake a file home:\nscp <file>";
  let mb = 1;
  function drawMemory() {
    const used = os.memory(), live = S.procs.filter((p) => p.state !== "closing").length;
    $("used").innerHTML = `<i style="width:${Math.min(100, used / TOTAL * 100)}%"></i><span>USED RAM: ${used}mb / ${TOTAL}mb</span><b>${live}</b>`;
    mb = narrow.matches ? .9 : $("blocks").clientHeight / (TOTAL - 15);
    for (const [pid, c] of cards) if (!S.procs.some((p) => p.pid === pid)) { c.el.remove(); cards.delete(pid); }
    let fresh = false;
    for (const p of S.procs) {
      let c = cards.get(p.pid);
      if (!c) { cards.set(p.pid, c = makeCard(p)); fresh = true; }
      c.el.classList.toggle("closing", p.state === "closing");
      c.el.style.height = `${Math.max(p.mem * mb, p.app === "shell" ? 38 : 0) * p.size}px`; c.el.style.setProperty("--keep", p.size);
      const text = p.app === "guide" ? S.step : p.app === "notes" ? S.notes.length + "n" : "";
      if (c.sheet && c.seen !== text) {
        if (p.app === "guide") { const [head, body] = os.GUIDE[S.step]; c.sheet.innerHTML = `<h4>Guide</h4><p class="first"><b>${S.step + 1}/${os.GUIDE.length} ${esc(head)}</b></p>${words(body)}`; c.el.classList.toggle("new", S.step > 0); clearTimeout(c.timer); c.timer = setTimeout(() => c.el.classList.remove("new"), 1100); c.sheet.scrollTop = 0; } else c.sheet.innerHTML = words(NOTES) + S.notes.map((n) => "\n\n- " + esc(n)).join("");
        c.seen = text;
      }
    }
    if (fresh) $("blocks").scrollTop = 1e6; // only the column moves, never the page
    $("no-room").hidden = !(S.noRoom > 0);
  }
  let look = { hi: "#00b0f0", tint: "16, 60, 80" };
  function context(canvas) {
    const d = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    const g = canvas.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    return [g, w, h];
  }
  function drawPictures() {
    for (const p of S.procs) {
      const c = cards.get(p.pid), paint = BURROW_ART.PICTURES[p.app];
      if (!c?.canvas || !paint || p.state === "closing") continue; // what closes only folds
      const [g, w, h] = context(c.canvas), time = PROGRAMS[p.app]?.time;
      if (w && h > 4) paint(g, w, h, Math.min(w / 250, h / (p.mem - 16)), { seed: p.seed, t: p.state === "done" ? time : p.t, q: p.state === "done" ? 1 : time ? Math.min(.999, p.t / time) : 0, still: calm.matches }, look);
    }
  }

  /* ---- network ---- */
  function drawNetwork() {
    const map = $("map"), box = map.getBoundingClientRect(), w = box.width, h = box.height, u = Math.max(.9, desk.clientWidth / 1920) * (narrow.matches ? .95 : 1);
    const held = map.contains(document.activeElement) ? document.activeElement.dataset.run : null;
    const known = Object.entries(S.nodes).filter(([, n]) => n.known), at = (n) => [n.x / 100 * w, 10 + n.y / 100 * (h - 20)];
    let html = "";
    for (const [ip, n] of known) for (const l of n.links) if (S.nodes[l]?.known && (n.admin || S.nodes[l].admin) && !(S.nodes[l].links.includes(ip) && l < ip)) { const [a, b] = at(n), [c, d] = at(S.nodes[l]); html += `<line class="link" x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`; }
    for (const [ip, n] of known) {
      const here = S.conn === ip, kind = here ? (n.admin && ip !== S.home ? "won" : ip === S.home ? "home" : "here") : ip === S.home ? "home" : S.alarm ? "alarm" : n.admin ? "mine" : "known", [x, y] = at(n);
      html += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="spot${here ? " here" : ""}" role="button" tabindex="0" data-run="connect ${ip}" aria-label="${esc(n.name)}, ${ip}${here ? ", connected" : ""}${n.admin ? ", yours" : ""}">${BURROW_ART.spot(kind, u, esc(narrow.matches ? n.name.split(" ").slice(1).join(" ") || n.name : n.name), narrow.matches ? 0 : n.x > 60 ? -1 : 1)}</g></g>`;
    }
    map.innerHTML = html;
    if (held) map.querySelector(`[data-run="${held}"]`)?.focus({ preventScroll: true });
    if (S.flash) { const net = map.closest(".net"); net.classList.remove("flash"); void net.offsetWidth; net.classList.add("flash"); S.flash = 0; }
  }

  /* ---- bar, theme, clock, alarm ---- */
  function drawBar() {
    const n = os.node();
    $("location").textContent = n ? `Location: ${n.name}@${S.conn}` : "Location: nowhere"; $("home-ip").textContent = `Home IP: ${S.home}`;
    $("sound").setAttribute("aria-pressed", S.sound);
  }
  function drawTheme() {
    desk.dataset.theme = S.theme;
    const css = getComputedStyle(desk); look = { hi: css.getPropertyValue("--hi").trim(), tint: css.getPropertyValue("--tint").trim() };
    const [g, w, h] = context($("wall")); BURROW_ART.WALLS[S.theme](g, w, h); stripAt = -9;
  }
  let warned = 0;
  function drawTrace() {
    const t = S.trace; $("trace").hidden = !t;
    if (!t) { warned = 0; return; }
    BURROW_ART.sign($("trace-left"), Math.max(0, t.left).toFixed(2));
    const level = t.left < 10 ? 3 : t.left < 30 ? 2 : 1;
    if (level > warned) { warned = level; say(`Trace: ${Math.ceil(t.left)} seconds left`); }
    const beat = Math.floor(t.left / (t.left < 10 ? .5 : t.left < 30 ? 1 : 5)); if (beat !== drawTrace.beat) { drawTrace.beat = beat; play("beep"); }
  }
  function drawMode() {
    const dark = $("dark"), alarm = $("alarm");
    desk.dataset.mode = S.mode; drawTheme();
    $("ash").hidden = $("red").hidden = alarm.hidden = S.mode !== "alarm";
    if (S.mode === "alarm") { alarm.innerHTML = `<svg></svg>Ask the provider for a new address<br>Provider:&nbsp;&nbsp;&nbsp; ${S.alarm.ip}<br>The attic:&nbsp;&nbsp; ${S.home}<br><span id="alarm-left"></span>`; BURROW_ART.sign(alarm.firstChild, "THEY FOUND THE ATTIC"); say(`They found the attic. Connect to the provider, ${S.alarm.ip}, get in and ask for a new address.`); }
    if (S.mode === "over") { dark.hidden = false; dark.innerHTML = `The line went quiet at the end.\n\nSomeone knocked. The attic was empty by then.\nWhat you had done up to your last finished job is still on the disk.\n\n${button("restart", "Start the machine again")}`; dark.querySelector("button").focus(); say("The time is over. Start the machine again."); }
    else if (!booting) { dark.hidden = S.mode !== "dark"; dark.textContent = S.mode === "dark" ? "line held from the other side\nmachine stopped\n\nstarting again..." : ""; }
    if ((S.mode === "dark" || S.mode === "over") && narrow.matches) desk.scrollIntoView(); // the black screen starts at the top
  }

  /* ---- start: own lines, about three seconds, any key passes ---- */
  const BOOT = "attic board, 761 MB\nmemory ............ all of it\ndisk .............. turning\nnetwork card ...... one cable, plugged in\nclock ............. a little late\n\nloading  panels.sys    four of them\nloading  threads.sys   network\nloading  colours.sys   6 themes\n\nBURROW is awake\n\nplacing the panels .......".split("\n");
  let booting = 0;
  function boot() {
    if (calm.matches) return endBoot();
    booting = 1e-3; desk.classList.add("boot"); $("dark").hidden = false; $("dark").textContent = "";
  }
  function endBoot() {
    booting = 0; desk.classList.remove("boot"); $("dark").hidden = true;
    if (!S.lines.length) { os.out("BURROW"); os.out("Follow the guide in the RAM column, or type: help"); os.out(); }
    if (!narrow.matches && document.activeElement === document.body) input.focus({ preventScroll: true });
  }
  const skip = () => { if (booting) endBoot(); };

  /* ---- one frame ---- */
  let pressing = false; // a button that is being pressed must not be drawn again under the finger
  for (const [type, on] of [["pointerdown", true], ["pointerup", false], ["pointercancel", false], ["blur", false]]) addEventListener(type, () => { pressing = on; });
  let last = 0, stripAt = -9, count = 0, since = 0, frozen = false;
  function frame(dt) {
    const D = S.dirty;
    if (booting) { booting += dt; $("dark").textContent = BOOT.slice(0, Math.floor(booting * 5.500)).join("\n"); if (booting * 5.500 > BOOT.length + 3) endBoot(); }
    if (D.has("forget")) { try { localStorage.removeItem(STORE); } catch { /* storage may be shut */ } picks = []; }
    if (D.has("save")) { try { localStorage.setItem(STORE, JSON.stringify({ theme: S.theme, check: S.check })); } catch { os.out("This browser keeps nothing", "bad"); } }
    if (D.has("theme")) drawTheme();
    if (D.has("boot")) boot();
    if (D.has("mode")) drawMode();
    if (D.has("term")) drawTerminal();
    if (D.has("view") && !pressing) drawView();
    if (D.has("ram")) drawMemory();
    if (D.has("net") && !pressing) drawNetwork();
    if (D.has("bar") || D.has("theme")) drawBar();
    if (D.has("mail")) { const n = S.mail.filter((m) => !m.read).length; $("post").classList.toggle("new", n > 0); $("post").setAttribute("aria-label", n ? `Messages, ${n} new` : "Messages"); }
    const wait = pressing ? ["view", "net"].filter((x) => D.has(x)) : []; D.clear(); wait.forEach((x) => D.add(x));
    drawTrace(); drawPictures();
    const proxy = os.node()?.proxy, flood = $("flood");
    if (proxy && flood) { const q = proxy.load / (PROXY * proxy.factor) * 100; flood.style.width = q + "%"; $("load").textContent = Math.floor(q) + "%"; }
    if (S.alarm) { desk.style.setProperty("--gone", `${(1 - S.alarm.left / S.alarm.total) * 100}%`); $("alarm-left").textContent = `Time left:   ${Math.max(0, Math.ceil(S.alarm.left))}`; }
    if (!narrow.matches && (stripAt < 0 || (!calm.matches && S.clock - stripAt > .1))) { stripAt = S.clock; const [g, w, h] = context($("strip")); BURROW_ART.strip(g, w, h, calm.matches ? 0 : S.clock, look.tint); }
  }
  function loop(now) {
    const dt = Math.min(.25, (now - last) / 1000); last = now; count++;
    if (now - since > 1000) { $("rate").textContent = Math.round(count * 1000 / (now - since)); count = 0; since = now; }
    if (!frozen) { if (!booting) os.tick(dt); frame(dt); }
    requestAnimationFrame(loop);
  }

  /* ---- pointer and keys ---- */
  function act(target) {
    const b = target.closest?.("[data-run], [data-lines], [data-show], [data-type], [data-pick], [data-answer]");
    if (!b) return false;
    const d = b.dataset;
    if (d.lines) d.lines.split("|").forEach(run);
    else if (d.run !== undefined) run(d.run);
    else if (d.show) { S.view = { name: d.show === "node" && os.node()?.provider && os.node().admin ? "provider" : d.show }; os.mark("view"); frame(0); }
    else if (d.type) { input.value = d.type; input.focus(); }
    else if (d.pick) { const [r, i] = d.pick.split(",").map(Number); picks[r] = i; os.mark("view"); frame(0); }
    else if (S.grid) { run(`solve ${S.grid.map((row, r) => row[picks[r]] ?? "-").join("")}`); }
    return true;
  }
  document.addEventListener("click", (e) => {
    if (booting && desk.contains(e.target)) return skip();
    if (act(e.target)) return;
    if (e.target.closest?.(".terminal") && !getSelection().toString()) input.focus({ preventScroll: true });
  });
  document.addEventListener("submit", (e) => { if (e.target.id === "login") { e.preventDefault(); run(`login ${e.target.user.value} ${e.target.pass.value}`); } });
  document.addEventListener("keydown", (e) => {
    if (booting && !e.ctrlKey && !e.metaKey && e.key !== "Tab") return skip();
    if (e.key === "Escape") input.focus();
    if ((e.key === "Enter" || e.key === " ") && e.target.closest?.(".spot")) { e.preventDefault(); act(e.target); }
  });
  $("next-theme").addEventListener("click", () => { const all = Object.keys(THEMES); run(`theme ${all[(all.indexOf(S.theme) + 1) % all.length]}`); });
  $("over-again").addEventListener("click", () => { if (confirm("Start over? What you have done is forgotten.")) run("reset"); });
  $("big").addEventListener("click", (e) => { const on = e.currentTarget.getAttribute("aria-pressed") !== "true"; e.currentTarget.setAttribute("aria-pressed", on); desk.style.setProperty("--zoom", on ? 1.3 : ""); if (!on) desk.style.removeProperty("--zoom"); os.mark("ram", "net", "theme"); });
  new ResizeObserver(() => { os.mark("ram", "net", "theme"); lines.scrollTop = lines.scrollHeight; }).observe(desk);

  BURROW_ART.sign($("trace-word"), "TRACE :");
  let kept = null;
  try { kept = JSON.parse(localStorage.getItem(STORE)); } catch { /* nothing kept */ }
  if (kept?.check) { S.theme = Object.hasOwn(THEMES, kept.theme) ? kept.theme : "rust"; os.unpack(kept.check); }
  boot();
  requestAnimationFrame((now) => { last = since = now; frame(0); loop(now); });

  // For captures and tests; not part of the desktop.
  window.BURROW = { os, S, run, frame, skip, freeze(on = true) { frozen = on; }, step(s) { for (let t = 0; t < s - 1e-9; t += .05) os.tick(.05); frame(0); } };
})();
