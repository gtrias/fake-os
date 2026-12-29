"use strict";
/* PRECINCT OS: the desktop, its windows, and the night. The story is in story.js, the pictures in pictures.js.
   Times of the film's design are in frames of 25 a second, counted on the moving pictures of the studio. */
(() => {
  const S = STORY, $ = (id) => document.getElementById(id), desk = $("desk"), FRAME = 40;
  const still = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 700px)"), touch = matchMedia("(pointer: coarse)");

  /* A small builder. Text is always text, never markup. */
  function el(tag, props = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === false || v === null) continue;
      if (k === "on") for (const [type, fn] of Object.entries(v)) n.addEventListener(type, fn);
      else if (k === "text") n.textContent = v;
      else if (k === "class") n.className = v;
      else n.setAttribute(k, v === true ? "" : v);
    }
    n.append(...kids.flat().filter((x) => x !== undefined && x !== null && x !== false));
    return n;
  }
  function icon(name, cls) {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), u = document.createElementNS("http://www.w3.org/2000/svg", "use");
    u.setAttribute("href", `#i-${name}`); if (cls) s.setAttribute("class", cls); s.setAttribute("aria-hidden", "true"); s.append(u); return s;
  }
  const button = (props, ...kids) => el("button", { type: "button", ...props, on: typeof props.on === "function" ? { click: props.on } : props.on }, ...kids);

  /* ---- time. Nothing runs between two events; a test stops the clock and moves it by hand ---- */
  const clock = (() => {
    let now = 0, last = performance.now(), frozen = false, timer = 0, frame = 0, jobs = [], moves = [];
    const draw = () => { for (const m of [...moves]) { const k = Math.min(1, (now - m.from) / m.ms); m.draw(k); if (k === 1) { moves.splice(moves.indexOf(m), 1); m.done?.(); } } };
    function run(to) {
      for (;;) {
        const ends = moves.map((m) => m.from + m.ms), due = Math.min(...jobs.map((j) => j.at), ...ends);
        if (due > to) break;
        now = Math.max(now, due); draw();
        const j = jobs.find((x) => x.at <= now); if (j) { jobs.splice(jobs.indexOf(j), 1); j.fn(); }
      }
      now = to; draw(); wake();
    }
    const sync = () => { const t = performance.now(); if (!frozen) now += t - last; last = t; };
    const tick = () => { frame = timer = 0; sync(); run(now); };
    function wake() {
      cancelAnimationFrame(frame); clearTimeout(timer); frame = timer = 0; if (frozen) return;
      if (moves.length) frame = requestAnimationFrame(tick);
      else if (jobs.length) timer = setTimeout(tick, Math.max(0, Math.min(...jobs.map((j) => j.at)) - now));
    }
    return {
      later(ms, fn) { sync(); const j = { at: now + ms, fn }; jobs.push(j); wake(); return j; },
      clear() { jobs = []; moves = []; wake(); },
      drop(j) { jobs = jobs.filter((x) => x !== j); },
      move(ms, fn, done) { if (still.matches) { fn(1); done?.(); return; } sync(); moves.push({ from: now, ms, draw: fn, done }); fn(0); wake(); },
      advance(ms) { sync(); run(now + ms); },
      freeze() { sync(); frozen = true; wake(); },
      get busy() { return moves.length > 0; },
      get waiting() { return jobs.length; },
    };
  })();
  const { later, move } = clock, pause = (ms, fn) => (still.matches ? fn() : later(ms, fn));
  /* A value from a list of measured frames. */
  const between = (list, k) => { const f = k * (list.length - 1), i = Math.min(list.length - 2, Math.floor(f)); return list[i] + (list[i + 1] - list[i]) * (f - i); };

  /* ---- sound: own synthesis, off until asked ---- */
  const sound = (() => {
    let ctx = null, on = false;
    function tone(f, long, gain, type = "sine", at = 0) {
      const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + long + .05);
    }
    const NOTES = {
      open: () => tone(660, .07, .05, "triangle"), notice: () => { tone(392, .25, .06); tone(523, .35, .06, "sine", .11); }, block: () => tone(1250, .03, .025, "square"), wrong: () => tone(170, .16, .06, "triangle"),
      done: () => [523, 659, 784].forEach((f, i) => tone(f, .4, .05, "sine", i * .09)), sent: () => { tone(880, .12, .05); tone(1174, .16, .04, "sine", .06); }, shot: () => tone(210, .05, .05, "square"),
      bell: () => [0, 1.6, 3.2].forEach((at) => [[147, 3, .12], [294, 2.4, .07], [352, 1.8, .05], [441, 1.3, .035], [588, .9, .025]].forEach(([f, l, g]) => tone(f, l, g, "sine", at))),
    };
    return { play(name) { if (on) NOTES[name](); }, toggle() { on = !on; if (on) { ctx ??= new AudioContext(); ctx.resume(); NOTES.notice(); } else ctx?.suspend(); return on; } };
  })();

  /* ---- the night ---- */
  const fresh = () => ({ step: 0, phase: "intro", hint: 0, said: "", read: new Set(["m3", "m5", "m6", "m7", "s1", "s2", "d1", "r1"]), flags: new Set(S.mail.filter((m) => m.flag).map((m) => m.id)), trash: new Set(), sent: [], likes: false, follows: false, recent: ["handover", "open"], found: null, came: [] });
  let G = fresh();
  const FIND_CLIP = 4, WHO = 5, REPLIES = 6, MORNING = 7;
  const HOURS = ["02:10", "02:41", "03:04", "03:29", "03:52", "04:36", "05:02", "06:12"];
  const letters = () => Math.min(4, G.step), opened = () => Math.min(4, G.step);
  const note = () => (G.step < WHO ? S.parts[G.step].note : ["He is up in the ferry clock, with tea for two. His ferry leaves at 06:12.", "The mail is out. Somebody may write back.", "End of the shift. The bell has struck."][G.step - WHO]);

  /* ---- windows ---- */
  const wins = new Map(); let top = 20, front = null, opener = null;
  const register = (id, node, o = {}) => { wins.set(id, { id, node, ...o }); node.addEventListener("focusin", () => raise(id)); node.addEventListener("pointerdown", () => raise(id)); drag(node); };
  const shown = () => [...wins.values()].filter((w) => !w.node.hidden);
  function raise(id) {
    const w = wins.get(id); if (!w || (front === id && w.node.style.zIndex)) return;
    w.node.style.zIndex = ++top; front = id; if (narrow.matches) for (const x of wins.values()) x.node.inert = x.node !== w.node && !x.node.hidden && !x.node.matches(".pic") && covers(w.node);
    dock();
  }
  const covers = (node) => !node.matches(".pic, #notice, #stick");
  /* The focus goes to the first thing to do in a window, or to the window itself. */
  function enter(id) {
    const w = wins.get(id); if (!w || w.node.hidden) return desk.focus({ preventScroll: true });
    raise(id); const first = w.node.querySelector("[data-first]"), typing = first?.matches("input");
    (first && !(typing && touch.matches) ? first : w.node).focus({ preventScroll: true });
  }
  function place(node, [x, y, w, h]) { node.style.left = `${x * 100}%`; node.style.top = `${y * 100}%`; if (w) node.style.width = `${w * 100}%`; if (h) node.style.height = `${h * 100}%`; }
  /* Makes a window, or brings back the one that is there. o: kind, title, rect, build(node), quiet, close() */
  function open(id, o) {
    const old = wins.get(id); if (old) { o.again?.(old.node); if (!o.quiet) enter(id); return old.node; }
    if (!o.quiet && document.activeElement?.dataset?.k) opener = document.activeElement;
    const node = el("section", { class: `win ${o.kind}`, id: `w-${id}`, "data-win": id, tabindex: "-1", "aria-label": o.title }); $("wins").append(node); place(node, o.rect); o.build(node);
    register(id, node, { closes: true, title: o.title, kind: o.kind, close: o.close }); node.style.zIndex = ++top; front = id;
    if (!o.quiet) { sound.play("open"); enter(id); } dock(); return node;
  }
  function close(id, { quiet } = {}) {
    const w = wins.get(id); if (!w?.closes) return; const had = w.node.contains(document.activeElement); w.close?.(); w.node.remove(); wins.delete(id);
    const next = shown().sort((a, b) => b.node.style.zIndex - a.node.style.zIndex)[0]; front = null; if (next) raise(next.id); dock();
    if (had && !quiet) { if (opener?.isConnected && opener.checkVisibility() && !next?.kind) { opener.focus({ preventScroll: true }); opener = null; } else if (next) enter(next.id); else desk.focus(); }
  }
  const titleOf = (w) => w.title || { stick: "Stick", notice: "Device status" }[w.id];
  function step(node, dx, dy) {
    const a = desk.getBoundingClientRect(), r = node.getBoundingClientRect(), edge = 50 * a.height / 844;
    const x = Math.max(70 - r.width, Math.min(a.width - 70, r.left - a.left + dx)), y = Math.max(edge * .55, Math.min(a.height - edge - 26, r.top - a.top + dy));
    node.style.left = `${x / a.width * 100}%`; node.style.top = `${y / a.height * 100}%`; node.style.transform = "";
  }
  function drag(node) {
    let from = null; const head = node.querySelector("header"), grip = node.querySelector(".grip");
    head.addEventListener("pointerdown", (e) => { if (e.button || e.target.closest("button:not(.grip)") || node.matches(".max")) return; from = { x: e.clientX, y: e.clientY }; head.setPointerCapture(e.pointerId); node.classList.add("moving"); });
    head.addEventListener("pointermove", (e) => { if (!from) return; step(node, e.clientX - from.x, e.clientY - from.y); from = { x: e.clientX, y: e.clientY }; });
    for (const end of ["pointerup", "pointercancel", "lostpointercapture"]) head.addEventListener(end, () => { from = null; node.classList.remove("moving"); });
    head.addEventListener("dblclick", (e) => { if (!e.target.closest("button:not(.grip)") && node.matches(".pic, .paper, .files, .mail, .web")) node.classList.toggle("max"); });
    grip.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); step(node, d[0] * 24, d[1] * 24); });
  }
  const grip = (title, ...kids) => button({ class: "grip", "aria-label": `${title} window. Arrows move it.` }, ...(kids.length ? kids : [title]));
  const larger = (node) => button({ "aria-label": "Larger or smaller", title: "Larger", class: "sign", on: () => node.classList.toggle("max") }, "☐");
  const cross = (id, title, cls = "shut") => button({ class: `${cls} sign`, "aria-label": `Close ${title}`, title: "Close", on: () => close(id) }, "×");

  /* ---- fixed parts of the desktop ---- */
  const ROWS = [["Desktop", "folder", "desktop"], ["Archive", "folder", "archive"], ["Reports", "folder", "reports"], ["Rota", "cal", "rota"], ["Lost items", "folder", "lost"], ["Stick", "folder", "stick"]];
  const TREE = [["Streets", "streets"], ["Night_reports", "reports", ["winter", "spring", "summer", "autumn"]], ["Lost_property", "lost"], ["Permits", "permits"], ["Rota", "rota"], ["Notices", "notices"], ["Canteen", "own"], ["Stick", "stick"]];
  const ICONS = [
    ["doc", "Handover_ tonight.doc", () => paper("handover")], ["doc", "Night_desk_ rules.doc", () => paper("rules")], ["img", "Front_door_ IMG", () => picture("Front_door")], ["doc", "Ferry_ times.doc", () => paper("ferry")], ["doc", "Open_all_ night.doc", () => paper("open")], ["img", "Canteen_ IMG", () => picture("Canteen")], ["doc", "Tea_fund.doc", () => paper("tea")],
    ["disc", "Stick", () => toNotice()], ["folder", "Night_reports", () => files("reports")], ["folder", "Lost_property", () => files("lost")], ["folder", "Streets", () => files("streets")], ["img", "Harbour_ IMG", () => picture("Harbour")], ["folder", "Permits", () => files("permits")], ["folder", "Notices", () => files("notices")],
  ];
  const DOCK = [
    ["notice", "disc", "Notice of the stick", () => toNotice()], ["files", "folder", "Files", () => files("desktop"), "f"], ["pics", "img", "Pictures", () => (opened() ? files("part1") : files("own")), "b"], ["mail", "mail", "Copperline Mail", () => mail(), "g"], ["web", "web", "Vidbin", () => web(), "b"],
    ["help", "H", "Keys and help", () => help(), "wide"], ["paper", "doc", "Handover", () => paper("handover"), "d wide"], ["letter", "doc", "His letter", () => letter(), "d wide"],
  ];
  const rowButton = (key, name, act, ...kids) => button({ "data-k": key, on: act }, ...kids, el("span", { text: name }));
  function drawSide() {
    keep(() => {
      $("rows").replaceChildren(...ROWS.map(([name, ic, id]) => el("li", {}, button({ "data-k": `row-${id}`, on: () => { files(id); drawer(false); } }, icon(ic), el("span", { text: name }), el("span", { class: "state" }, el("i", { class: `dot${id === "stick" && opened() < 4 ? " no" : ""}` }), id === "stick" && opened() < 4 ? "LOCK" : "OPEN")))));
      $("tree").replaceChildren(...TREE.flatMap(([name, id, sub]) => [
        el("li", { class: sub ? "open" : id === "stick" && opened() < 4 ? "shut" : "" }, rowButton(`tree-${id}`, name, () => { files(id); drawer(false); }, el("i", { class: "tri" }), icon("folder"))),
        ...(sub || []).map((s) => el("li", { class: "sub" }, rowButton(`tree-${s}`, S.folders[s].name, () => { files(s); drawer(false); }, el("i", { class: "tri" }), icon("folder")))),
      ]));
      const all = S.files.length + S.mail.length; $("count").textContent = `${all + opened()} FILES`; $("n-recent").textContent = String(G.recent.length).padStart(2, "0"); $("n-found").textContent = G.found ? String(G.found.length).padStart(2, "0") : "00";
      const cards = G.found?.length ? G.found.slice(0, 2) : G.recent.slice(0, 2).map((id) => { const f = S.files.find((x) => x.id === id); return { type: "doc", id, name: f.name, line: f.text.replace(/\s+/g, " ").slice(0, 80) }; });
      $("cards").replaceChildren(...cards.map((c, i) => button({ "data-k": `card-${i}`, on: () => { show(c); drawer(false); } }, icon("folder"), el("b", { text: c.name }), el("small", { text: c.line }))));
      $("hour").textContent = HOURS[G.step]; if ($("log").textContent !== note()) $("log").textContent = note();
      $("where").textContent = opened() < 4 ? `Stick, ${opened()} of 4 parts open` : "Stick, open";
      const parts = Array.from({ length: Math.min(4, opened() + 1) }, (_, i) => i);
      $("volume").replaceChildren(el("li", {}, button({ "data-k": "vol", on: () => files("stick") }, el("i", { class: "tri down" }), icon("folder"), "For whoever is awake")), ...parts.map((i) => el("li", { class: "part" }, button({ "data-k": `part-${i}`, on: () => (i < opened() ? files(`part${i + 1}`) : toNotice()) }, el("i", { class: "tri" }), icon(i < opened() ? "folder" : "lock"), `Part_${i + 1}`), el("small", { text: i < opened() ? (i ? "his letter" : "48 pictures, his letter") : "locked, asks a riddle" }))));
    });
  }
  /* Draws a part again and gives the focus back to the same control, or to the next action. */
  function keep(change, fallback) {
    const at = document.activeElement, k = at?.dataset?.k, home = at?.closest?.("[data-win]"); change();
    if (at?.isConnected || document.activeElement !== document.body) return;
    const again = k && document.querySelector(`[data-k="${k}"]`); if (again?.checkVisibility()) again.focus({ preventScroll: true }); else if (fallback) fallback(); else if (home?.isConnected) enter(home.dataset.win); else toNotice();
  }
  function dock() {
    const w = wins.get(front), here = { notice: "notice", files: "files", mail: "mail", web: "web", letter: "letter" }[front] || (w?.kind?.includes("pic") ? "pics" : front === "help" ? "help" : front?.startsWith?.("doc-") ? "paper" : "");
    for (const b of $("dock").children) { b.classList.toggle("here", b.dataset.app === here); b.classList.toggle("news", b.dataset.app === "mail" && G.step === REPLIES && !G.sent.every((id) => G.read.has(`y-${id}`))); }
    if (!$("winlist").hidden) drawWinlist();
  }
  const drawer = (on) => { $("side").classList.toggle("out", on); if (!on && $("side").contains(document.activeElement) && narrow.matches) enter(front || "notice"); };

  /* ---- menus ---- */
  function drawMenu() {
    const line = (name, key, act) => button({ on: () => { menu(false); act(); } }, name, el("kbd", { text: key }));
    $("menu").replaceChildren(...(narrow.matches ? [line("File directory", "", () => { drawer(true); $("rows").querySelector("button").focus(); })] : []), line("Notice of the stick", "S", toNotice), line("Search", "/", toSearch), line("Mail", "M", () => mail()), line("Files", "F", () => files("desktop")), line("Next window", "W", nextWindow), line("Side by side", "T", tidy), line("Close all pictures", "P", () => closePictures()), line("Keys and help", "H", help), line("Start the night again", "", again));
  }
  function menu(on, back) { if (on) { drawMenu(); winlist(false); } $("menu").hidden = !on; $("b-menu").setAttribute("aria-expanded", on); if (on) $("menu").querySelector("button").focus(); else if (back) $("b-menu").focus(); }
  function drawWinlist() {
    keep(() => $("winlist").replaceChildren(...shown().sort((a, b) => b.node.style.zIndex - a.node.style.zIndex).map((w) => button({ "data-k": `win-${w.id}`, on: () => { winlist(false); enter(w.id); } }, titleOf(w), el("kbd", { text: w.id === front ? "in front" : "" }))), button({ "data-k": "win-tidy", on: () => { winlist(false); tidy(); } }, "Side by side", el("kbd", { text: "T" })), button({ "data-k": "win-close", on: () => { winlist(false); closePictures(); } }, "Close all pictures", el("kbd", { text: "P" }))), () => $("winlist").querySelector("button").focus());
  }
  function winlist(on, back) { $("winlist").hidden = !on; $("b-wins").setAttribute("aria-expanded", on); if (on) { menu(false); drawWinlist(); $("winlist").querySelector("button").focus(); } else if (back) $("b-wins").focus(); }
  function nextWindow() { const list = shown().sort((a, b) => a.node.style.zIndex - b.node.style.zIndex); if (list.length) enter(list[0].id); }
  /* All pictures in rows, so that they can be compared. */
  function tidy() {
    const list = shown().filter((w) => w.kind?.includes("pic")); if (!list.length || narrow.matches) return enter(front || "notice");
    const cols = Math.ceil(Math.sqrt(list.length * 1.2)), rows = Math.ceil(list.length / cols), cw = .85 / cols, ch = .88 / rows, a = desk.clientWidth / desk.clientHeight;
    list.forEach((w, i) => { const p = find(w.id.slice(4)), wide = Math.min(cw - .006, (ch - .045) * p.ratio / a); w.node.classList.remove("max"); raise(w.id); place(w.node, [.147 + (i % cols) * cw, .055 + Math.floor(i / cols) * ch, wide]); });
    enter(list.at(-1).id);
  }
  function closePictures() { const had = document.activeElement?.closest?.(".pic"); for (const w of shown()) if (w.kind?.includes("pic")) close(w.id, { quiet: true }); const a = document.activeElement; if (had || a === document.body || !a.checkVisibility()) enter(front || "notice"); }

  /* ---- papers and pictures ---- */
  const show = (r) => (r.type === "doc" ? paper(r.id) : r.type === "mail" ? mail(S.mail.find((m) => m.id === r.id).box, r.id) : r.type === "letter" ? letter(r.id) : picture(r.id));
  const slim = (node, id, title, onStep) => el("header", {}, onStep ? button({ class: "sign", "aria-label": "One before", on: () => onStep(-1) }, "◂") : "", onStep ? button({ class: "sign", "aria-label": "Next one", on: () => onStep(1) }, "▸") : "", grip(title, icon("folder"), title), larger(node), cross(id, title));
  let cascade = 0;
  function sheetOf(id, title, text, rect, quiet) {
    const fill = (node) => { const [head, ...rest] = text.split("\n\n"); const name = head.length < 60 && !/[.,]$/.test(head) ? head : null; node.replaceChildren(slim(node, id, title), el("div", { class: "scroll", tabindex: "0", "data-first": true, role: "document", "aria-label": title }, name ? el("h2", { text: name }) : "", ...(name ? rest : [head, ...rest]).map((t) => el("p", { text: t })))); };
    return open(id, { kind: "paper slim", title, rect: rect || [.335 + (cascade = (cascade + 1) % 4) * .022, .12 + cascade * .035, .32, .62], quiet, build: fill });
  }
  function paper(id) { const f = S.files.find((x) => x.id === id); G.recent = [id, ...G.recent.filter((x) => x !== id)].slice(0, 9); sheetOf(`doc-${id}`, f.name, f.text); drawSide(); }
  /* His letter lies at the left of the notice, so that both can be read. */
  function letter(i = letters() - 1, quiet) {
    if (i < 0) return toNotice(); const l = S.letters[i]; if (wins.get("letter")?.title !== l.name) close("letter", { quiet: true });
    return sheetOf("letter", l.name, l.text, [.153, .175, .22, .72], quiet);
  }
  const find = (id) => S.pictures.find((p) => p.id === id) || S.own.find((p) => p.id === id);
  const drawn = new Map();
  function canvasOf(p) { const c = PICTURES.draw(p, G.came.length); c.setAttribute("role", "img"); c.setAttribute("aria-label", p.alt); return c; }
  function picture(id, rect, quiet) {
    const p = find(id), key = `pic-${id}`, title = `${p.id}, ${p.place}`;
    const list = S.byNo.includes(p) ? S.byNo : S.own;
    return open(key, { kind: "pic slim", title, quiet, rect: narrow.matches ? [.03 + Math.random() * .05, .1 + (rect ? rect[1] * .5 : .12), .88] : rect || [.3 + (cascade = (cascade + 1) % 5) * .03, .12 + cascade * .04, Math.min(.4, .3 * p.ratio)], build(node) {
      const turn = (d) => { const n = list[(list.indexOf(p) + d + list.length) % list.length], r = [parseFloat(node.style.left) / 100, parseFloat(node.style.top) / 100, parseFloat(node.style.width) / 100]; close(key, { quiet: true }); const now = picture(n.id, narrow.matches ? null : r); now.querySelector("header button:nth-child(" + (d < 0 ? 1 : 2) + ")").focus({ preventScroll: true }); };
      if (!drawn.has(id)) drawn.set(id, canvasOf(p)); const c = drawn.get(id);
      node.append(slim(node, key, title, turn), el("div", { class: "view" }, c)); node.tabIndex = -1;
      node.addEventListener("keydown", (e) => { if (e.target.matches(".grip")) return; if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); turn(e.key === "ArrowLeft" ? -1 : 1); } });
    } });
  }

  /* ---- the explorer ---- */
  let at = "desktop", results = null;
  function contents(id) {
    if (id === "own") return { name: "Canteen", path: "Archive › Canteen", up: "archive", items: S.own.map((p) => ["img", `${p.id}_ IMG`, () => picture(p.id)]) };
    if (/^part\d$/.test(id)) { const i = id[4] - 1, items = [["doc", S.letters[i].name, () => letter(i)]]; if (!i) items.unshift(...S.byNo.map((p) => ["img", `${p.id}_ 02-50_IMG`, () => picture(p.id)])); return { name: `Part_${i + 1}`, path: `Stick › Part_${i + 1}`, up: "stick", items }; }
    const f = S.folders[id], items = [];
    if (id === "stick") for (let i = 0; i < 4; i++) items.push(i < opened() ? ["folder", `Part_${i + 1}`, () => files(`part${i + 1}`)] : ["disc", `Part_${i + 1} locked`, () => toNotice()]);
    if (id === "desktop") items.push(["folder", "Archive", () => files("archive")], ["folder", "Stick", () => files("stick")]);
    for (const s of f.sub || []) items.push(["folder", S.folders[s].name, () => files(s)]);
    for (const x of S.files) if (x.folder === id) items.push(["doc", x.name, () => paper(x.id)]);
    if (id === "desktop") for (const p of S.own) items.push(["img", `${p.id}_ IMG`, () => picture(p.id)]);
    return { ...f, items };
  }
  function drawFiles(node) {
    const f = results ? { name: "Search", path: `Search › “${results.query}”`, up: "desktop" } : contents(at), n = results ? results.list.length : f.items.length;
    const tool = (name, act, cls) => button({ class: cls, "data-k": `tool-${name}`, on: act }, name);
    const heroes = at === "part1" ? S.pictures.filter((p) => !p.more) : null;
    const head = el("header", {}, el("div", { class: "tools" }, tool("UP", () => files(f.up || "desktop")), tool("HOME", () => files("desktop")), tool("SEARCH", toSearch), heroes && !results ? tool("OPEN ALL WITH LIGHT", () => burst()) : "", tool("SIDE BY SIDE", tidy, "wide"), tool("CLOSE PICTURES", closePictures, "wide")), grip(f.name, " "), larger(node), cross("files", f.name));
    const old = node.querySelector("header"); if (old) { for (const b of head.querySelectorAll(".tools")) old.querySelector(".tools").replaceWith(b); } else node.append(head);
    node.querySelector(".path")?.remove(); node.querySelector(".scroll")?.remove();
    const body = el("div", { class: "scroll" });
    if (results) {
      const mark = (line) => { const words = S.plain(results.query).split(" ").filter(Boolean); if (!words.length) return [line]; const out = [], re = new RegExp(`\\b(${words.join("|")})`, "gi"); let i = 0; for (const m of line.matchAll(re)) { out.push(line.slice(i, m.index), el("mark", { text: m[0] })); i = m.index + m[0].length; } out.push(line.slice(i)); return out; };
      body.append(n ? el("div", { class: "hits" }, results.list.map((r, i) => button({ "data-k": `hit-${i}`, "data-first": !i, on: () => show(r) }, icon({ mail: "mail", picture: "img" }[r.type] || "doc"), el("b", { text: r.name }), el("i", { text: r.where }), el("small", {}, ...mark(r.line))))) : el("p", { class: "none", text: `Nothing with “${results.query}”. One word is best: “phone”, “clock”, “Quill”.` }));
    } else body.append(el("div", { class: "grid", role: "group", "aria-label": `${f.name}. Arrows move, Enter opens.` }, f.items.map(([kind, name, act], i) => fileIcon(kind, name, act, `item-${at}-${i}`, !i))));
    node.append(el("p", { class: "path" }, icon("folder"), f.path, el("span", { text: `${n} ${n === 1 ? "item" : "items"}` })), body); rove(body.querySelector(".grid")); wins.get("files") && (wins.get("files").title = f.name); node.setAttribute("aria-label", f.name);
  }
  const fileIcon = (kind, name, act, key, first) => button({ class: `file ${kind}`, "data-k": key, "data-first": first, on: act }, icon({ img: "img", disc: "disc", folder: "folder" }[kind] || "doc"), el("span", {}, ...name.split(" ").map((t) => el("span", { text: t }))));
  function files(id, quiet) { at = id; results = null; return open("files", { kind: "files", title: contents(id).name, rect: [.1067, .199, .786, .6007], quiet, build: drawFiles, again: (n) => { drawFiles(n); raise("files"); } }); }
  function search(query) {
    const list = S.search(query, letters()); G.found = list; results = { query: query.trim().slice(0, 40), list };
    open("files", { kind: "files", title: "Search", rect: [.1067, .199, .786, .6007], build: drawFiles, again: (n) => { drawFiles(n); raise("files"); } }); drawSide();
  }
  const toSearch = () => { $("q").focus(); $("q").select(); };
  /* Arrows go to the icon that lies there. */
  function rove(group) {
    if (!group) return; const all = [...group.children]; all.forEach((b, i) => { b.tabIndex = i ? -1 : 0; });
    group.addEventListener("focusin", (e) => { const b = e.target.closest("button"); for (const x of all) x.tabIndex = x === b ? 0 : -1; });
    group.addEventListener("keydown", (e) => {
      const i = all.indexOf(document.activeElement); if (i < 0) return; const box = (b) => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = box(all[i]);
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; let to = e.key === "Home" ? all[0] : e.key === "End" ? all.at(-1) : null;
      if (d) { let best = Infinity; for (const b of all) { const [bx, by] = box(b), along = (bx - x) * d[0] + (by - y) * d[1], off = Math.abs((bx - x) * d[1]) + Math.abs((by - y) * d[0]); if (along > 4 && along + off * 3 < best) { best = along + off * 3; to = b; } } }
      if (d || to) e.preventDefault(); to?.focus();
    });
  }

  /* ---- Copperline Mail ---- */
  let box = "inbox", reading = null, tab = "all", writing = false, ticked = new Set();
  const allMail = () => [...G.sent.map((id, i) => { const p = S.places.find((x) => x.id === id); return { id: `y-${id}`, box: "inbox", time: `04:${String(48 + i * 2).padStart(2, "0")}`, dot: "blue", from: `${p.who}, ${p.name}`, subject: `RE: ${S.invitation.subject}`, text: p.reply }; }), ...G.sent.map((id) => ({ id: `x-${id}`, box: "sent", time: "04:41", dot: "green", from: `To: ${S.places.find((x) => x.id === id).to}`, subject: S.invitation.subject, text: S.invitation.text })), ...S.mail].map((m) => (G.trash.has(m.id) ? { ...m, box: "trash" } : m));
  const inBox = (b) => allMail().filter((m) => (b === "flagged" ? G.flags.has(m.id) : b === "archive" ? /archive|works/i.test(m.from) : m.box === b));
  const BOXES = [["inbox", "INBOX", "▣"], ["flagged", "FLAGGED", "◂"], ["sent", "SENT", "▴"], ["drafts", "DRAFTS", "▢"], ["junk", "JUNK", "▤"]], DARK = [["trash", "TRASH"], ["archive", "ARCHIVE"]];
  function drawMail(node) {
    keep(() => {
      const many = (b) => { const n = inBox(b).length; return n && b !== "sent" && b !== "drafts" ? ` [${n}]` : ""; }, full = { flagged: "FLAGGED", recovered: "RECOVERED", trash: "TRASH", archive: "ARCHIVE", junk: "JUNK", inbox: "INBOX", sent: "SENT", drafts: "DRAFTS" };
      const go = (b) => button({ "data-k": `box-${b[0]}`, "aria-current": !writing && box === b[0] ? "true" : undefined, class: DARK.includes(b) ? "dark" : b[0] === "recovered" ? "last" : undefined, on: () => { box = b[0]; reading = null; writing = false; tab = "all"; drawMail(node); } }, b[2] ? el("i", { text: b[2], "aria-hidden": "true" }) : "", b[1] + many(b[0]));
      const ready = G.step >= WHO, act = (name, title, fn, cls) => button({ class: `do ${cls || ""}`, "data-k": `do-${name}`, title, on: fn }, name), one = () => allMail().find((m) => m.id === reading);
      const list = inBox(box), step2 = (d) => { const i = list.findIndex((m) => m.id === reading), m = list[(i + d + list.length) % list.length]; if (m) read(m.id); };
      const read = (id) => { reading = reading === id ? null : id; if (reading) G.read.add(id); drawMail(node); dock(); node.querySelector(`[data-k="mail-${id}"]`)?.scrollIntoView({ block: "nearest" }); };
      const seen = list.filter((m) => (tab === "unread" ? !G.read.has(m.id) || m.id === reading : tab === "flagged" ? G.flags.has(m.id) : true));
      const oldScroll = node.querySelector(".list .scroll")?.scrollTop || 0;
      const tools = [act("NEXT", "Next message", () => step2(1)), act("BACK", "Message before", () => step2(-1)), act("FLAG", "Flag this message", () => { const m = one(); if (m) { G.flags.has(m.id) ? G.flags.delete(m.id) : G.flags.add(m.id); drawMail(node); } }), act("ALL READ", "Everything in this folder is read", () => { list.forEach((m) => G.read.add(m.id)); drawMail(node); dock(); }, "wide"), act(box === "trash" ? "RESTORE" : "TRASH", "Move this message", () => { const m = one(); if (m) { G.trash.has(m.id) ? G.trash.delete(m.id) : G.trash.add(m.id); reading = null; drawMail(node); } }, "wide")];
      const head = node.querySelector("header"); if (head) head.querySelector(".tools").replaceChildren(...tools); else node.append(el("header", {}, icon("mail", "env"), grip("COPPERLINE MAIL", "COPPERLINE"), el("span", { class: "tools", style: "display:contents" }, ...tools), larger(node), cross("mail", "Copperline Mail")));
      node.querySelector(".mbody")?.remove();
      const side = el("nav", { class: "boxes", "aria-label": "Mail folders" }, button({ class: "gap", "data-k": "compose", "aria-current": writing ? "true" : undefined, on: () => { writing = true; drawMail(node); } }, el("i", { text: "+", "aria-hidden": "true" }), "COMPOSE"), ...BOXES.map(go), el("span", { style: "height:3px;flex:none" }), ...DARK.map(go), el("div", { class: "arch" }, ...["Winter", "Spring", "Summer", "Autumn"].map((t) => button({ "data-k": `arch-${t}`, title: "Night reports", on: () => files(t.toLowerCase()) }, icon("folder"), t, el("i", { class: "dot" })))), go(["recovered", "RECOVERED"]));
      let pane;
      if (writing) pane = el("div", { class: "list" }, el("h2", { text: "COMPOSE" }), el("div", { class: "scroll write" }, ...(ready ? composer(node) : [el("p", { text: "Nothing to send yet. First find out who left the stick, and where that person is." }), button({ "data-k": "to-notice", "data-first": true, on: toNotice }, "BACK TO THE NOTICE")])));
      else pane = el("div", { class: "list" }, el("h2", { text: `${full[box]}${many(box)}` }), el("div", { class: "tabs" }, ...[["all", "ALL"], ["unread", `UNREAD [${list.filter((m) => !G.read.has(m.id)).length}]`], ["flagged", "FLAGGED"]].map(([id, name]) => button({ "data-k": `tab-${id}`, "aria-pressed": String(tab === id), on: () => { tab = id; drawMail(node); } }, name)), el("span", { text: box === "junk" ? "NO CASE NUMBER" : "NEWEST FIRST" })),
        el("div", { class: "scroll" }, ...(seen.length ? seen.map((m, i) => button({ class: `card ${m.dot}${!i && !reading && box === "inbox" ? " on" : ""}`, "data-k": `mail-${m.id}`, "data-first": m.id === reading || (!i && !reading), "aria-expanded": String(m.id === reading), on: () => read(m.id) }, el("span", { class: "t" }, G.read.has(m.id) ? el("span") : el("i"), el("span", { text: m.subject }), el("time", { text: m.time })), el("span", { class: "b", style: "display:block" }, el("small", { text: m.from }), m.id === reading ? m.text : `${m.text.slice(0, 96).replace(/\s\S*$/, "")} …`))) : [el("p", { class: "none", style: "color:#fff", text: "Nothing here." })])));
      node.append(el("div", { class: "mbody" }, side, pane)); const sc = node.querySelector(".list .scroll"); if (!writing) sc.scrollTop = oldScroll;
    });
  }
  function composer(node) {
    if (G.step > WHO) return [el("p", { text: `Sent to ${G.sent.length || "nobody"}. The answers are in the inbox.` }), button({ "data-k": "to-inbox", "data-first": true, on: () => { writing = false; box = "inbox"; drawMail(node); enter("mail"); } }, "INBOX")];
    return [
      el("p", {}, el("b", { text: S.invitation.subject })), el("p", { text: S.invitation.text }),
      el("fieldset", {}, el("legend", { text: "TO: who is awake?" }), ...S.places.map((p, i) => { const c = el("input", { type: "checkbox", value: p.id, "data-k": `tick-${p.id}`, "data-first": !i, on: { change: (e) => { e.target.checked ? ticked.add(p.id) : ticked.delete(p.id); } } }); c.checked = ticked.has(p.id); return el("label", {}, c, p.name, el("span", { text: p.to })); }), (() => { const c = el("input", { type: "checkbox", disabled: true }); c.checked = true; return el("label", {}, c, "You, after the shift"); })()),
      button({ "data-k": "send", on: send }, "SEND"),
    ];
  }
  function mail(b, id) { if (b) { box = b; reading = id || null; writing = false; tab = "all"; if (id) G.read.add(id); } return open("mail", { kind: "mail", title: "Copperline Mail", rect: [.478, .045, .51, .888], build(node) { drawMail(node); node.addEventListener("keydown", mailKeys); }, again: drawMail }); }
  /* Up and down in the folders or in the messages, left and right between them. */
  function mailKeys(e) {
    const d = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: "nav", ArrowRight: ".list .scroll" }[e.key], node = e.currentTarget, group = e.target.closest("nav, .list .scroll"); if (!d || !group) return; e.preventDefault();
    const list = (where) => [...where.querySelectorAll("button, input:not(:disabled)")]; if (typeof d === "string") { const to = node.querySelector(d); if (to !== group) (to.querySelector('[aria-current="true"], [data-first]') || list(to)[0])?.focus(); return; }
    const all = list(group), to = all[all.indexOf(e.target) + d]; to?.focus();
  }

  /* Each notice comes in from the right, one every 0.56 s, and the pile goes up when it is full. */
  const TOAST = [363, 333, 303, 299, 291, 286, 282, 280, 278, 277, 277].map((x) => (x - 277) / 98);
  function send() {
    G.sent = S.places.filter((p) => ticked.has(p.id)).map((p) => p.id); G.came = G.sent; for (const id of G.sent) G.read.add(`x-${id}`); G.step = REPLIES; G.phase = "sending"; const pile = $("toasts"), room = Math.max(1, Math.floor((pile.clientHeight - 100) / unit(125)) + 1);
    drawSide(); hideNotice(); writing = false; box = "sent"; reading = null; drawMail(wins.get("mail").node); raise("mail"); desk.focus({ preventScroll: true });
    const all = G.sent.map((id) => S.places.find((p) => p.id === id)); if (!all.length) all.push({ to: "nobody. You will go alone.", none: true });
    all.forEach((p, i) => pause(300 + i * 560, () => {
      const t = el("div", { class: "toast" }, el("b", { text: p.none ? "NO MAIL SENT" : "MAIL SENT" }), el("p", {}, el("span", { text: "TO:" }), p.to), el("p", {}, el("span", { text: "SUBJECT:" }), "The light in the ferry clock")); t.style.top = `${unit(125) * i}px`; pile.append(t); sound.play("sent");
      move(10 * FRAME, (k) => { t.style.transform = `translateX(${between(TOAST, k) * 100}%)`; });
      if (i >= room) move(8 * FRAME, (k) => { pile.scrollTop = unit(125) * (i - room + Math.min(1, k * 1.4)); });
    }));
    pause(300 + all.length * 560 + 1500, () => { pile.replaceChildren(); G.phase = "ask"; box = "inbox"; drawMail(wins.get("mail")?.node || mail()); dock(); notice(); });
  }
  const unit = (n) => n * parseFloat(getComputedStyle($("side")).getPropertyValue("--u"));

  /* ---- Vidbin ---- */
  let playing = null;
  const known = () => G.step >= FIND_CLIP, unlocked = () => G.step >= WHO;
  function drawWeb(node) {
    keep(() => {
      const page = node.querySelector(".ups"), top0 = page?.scrollTop || 0; node.querySelector(".tab")?.remove(); node.querySelector(".addr")?.remove(); node.querySelector(".vpage")?.remove();
      if (!node.querySelector("header")) node.append(el("header", {}, button({ class: "do", "data-k": "web-top", on: () => { playing = null; drawWeb(node); node.querySelector(".ups").scrollTop = 0; } }, "Uploads"), button({ class: "do", "data-k": "web-mail", on: () => mail() }, "Mail"), grip("Vidbin", " "), larger(node), cross("web", "Vidbin")));
      node.append(el("p", { class: "tab" }, el("span", { text: known() ? "oake_clocks, uploads" : "vidbin" })), el("p", { class: "addr" }, el("b", { text: known() ? "http://vidbin.example/oake_clocks/uploads" : "http://vidbin.example/" }), el("span", { text: "VIDBIN" })));
      if (!known()) { node.append(el("div", { class: "vpage", style: "display:block" }, el("p", { class: "none", text: "Vidbin. Clips by people who have something to show. The night desk has no reason to be here yet." }), el("p", { class: "two none" }, button({ "data-k": "web-back", "data-first": true, on: toNotice }, "Back to the notice")))); return; }
      const face = () => el("div", { class: "face" }, icon("clock")), toggle = (k, a, b) => button({ "data-k": k, "aria-pressed": String(G[k]), on: () => { G[k] = !G[k]; drawWeb(node); } }, G[k] ? b : a);
      const notes = { noon: [["harbour_pilot", "9 Aug", "You can hear the pigeons leave. Good clip."], ["oake_clocks", "9 Aug", "Thank you. They come back at one."]], locked: [["oake_clocks", "tonight", "Locked. The key is where I am."]], wheel: [["mast_hill_piano", "3 Mar", "My grandfather’s clock goes again. It was the small wheel."]] };
      const ups = S.clips.map((c, i) => { const shut = c.locked && !unlocked(), pic = PICTURES.sheet(shut ? 96 : 172, 172); PICTURES.film(c.id, pic, 9 + i); return el("article", { class: "up" }, face(), button({ class: `thumb ${shut ? "dim" : "play"}`, "data-k": `clip-${c.id}`, "data-first": c.locked, "aria-label": `${shut ? "Locked clip" : "Play"}: ${c.title}`, on: () => { playing = { clip: c, t: 0, ask: shut }; drawWeb(node); shut || play(node); node.querySelector(".player [data-first]")?.focus({ preventScroll: true }); } }, pic, shut ? icon("lock") : "", el("time", { text: c.size })), el("div", {}, el("h3", { text: c.title }), shut ? el("p", { class: "red", text: "Locked clip" }) : "", el("p", { class: "meta", text: shut ? "Uploaded tonight, 01:20. For one person." : `Uploaded by oake_clocks. ${[31, 0, 10][i]} views.` })), el("div", {}, notes[c.id].map(([who, when, text]) => el("p", { class: "note" }, el("b", { text: `${who}, ${when}` }), text))) ); });
      const view = el("div", { class: "vpage" }, el("aside", { class: "prof", "aria-label": "Profile" }, el("h2", { text: "PROFILE OAKE_CLOCKS" }), face(), el("dl", {}, el("dt", { text: "FOLLOWERS:" }), el("dd", { text: G.follows ? "1" : "0" }), el("dt", { text: "FOLLOWING:" }), el("dd", { text: "7" })), el("div", { class: "two" }, toggle("likes", "LIKE", "LIKED"), toggle("follows", "FOLLOW", "FOLLOWING")), el("p", { class: "more", text: `Total views  ${41 + (unlocked() ? 1 : 0)}` }), el("p", { class: "more", text: `Likes  ${G.likes ? 1 : 0}` }), el("h3", { class: "more", text: "Following" }), ...["bakery", "pharmacy", "laundry", "cinema", "radio", "rank", "depot"].map((t) => el("p", { class: "more", text: t }))), el("div", { class: "ups scroll", tabindex: "0", "aria-label": "Uploads" }, el("h2", {}, "VIDEO UPLOADS", button({ "data-k": "web-order", on: () => { G.turned = !G.turned; drawWeb(node); } }, "OTHER WAY ROUND")), ...(G.turned ? ups.reverse() : ups)));
      if (playing) view.append(player(node)); node.append(view); node.querySelector(".ups").scrollTop = top0;
      for (const x of view.querySelectorAll(".prof, .ups")) x.inert = Boolean(playing);
    }, () => enter("web"));
  }
  function player(node) {
    const { clip: c, ask } = playing, film = PICTURES.sheet(340, 400); film.setAttribute("role", "img"); film.setAttribute("aria-label", c.id === "locked" ? "The inside of a large clock. Its numbers run the wrong way round. A lamp and two cups stand in front of it." : c.title); PICTURES.film(c.id, film, playing.t);
    const stop = () => { const id = playing?.clip.id; if (playing?.job) clock.drop(playing.job); playing = null; drawWeb(node); node.querySelector(`[data-k="clip-${id}"]`)?.focus({ preventScroll: true }); };
    const p = el("div", { class: "player", role: "group", "aria-label": c.title }, el("h2", {}, `>> ${c.title}`, button({ "aria-label": "Close the clip", "data-k": "clip-close", on: stop }, "×")), el("div", { class: `screen${ask ? " dim" : ""}` }, film, el("p", { class: "says", "aria-live": "polite" })), el("div", { class: "ctl" }, button({ "data-k": "clip-play", "data-first": !ask, disabled: ask, "aria-label": "Play or pause", on: () => { if (playing.on) { playing.on = false; clock.drop(playing.job); } else play(node); } }, "▶"), button({ "data-k": "clip-next", disabled: ask, on: () => line(node, playing.line + 1) }, "NEXT"), el("div", { class: "run" }, el("i"))), el("p", { class: "foot" }, c.title, el("span", { text: ask ? "ENCODED  >> LOCKED" : "OPEN" })));
    playing.film = film;
    if (ask) p.append(el("div", { class: "key-box", role: "group", "aria-label": "Clip locked" }, el("h3", { text: ">> CLIP LOCKED" }), el("form", { on: { submit: (e) => { e.preventDefault(); key(node, p); } } }, el("label", { for: "key", text: "SAY WHERE I AM" }), el("input", { id: "key", "data-k": "key", "data-first": true, maxlength: "40", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "go" }), el("p", { class: "say", role: "status", text: `KEY SO FAR: ${soFar()}` }), el("div", { class: "btns" }, el("button", { "data-k": "key-ok", text: "OK" }), button({ "data-k": "key-hint", on: () => { p.querySelector(".say").textContent = nextHint(); } }, "HINT"), button({ "data-k": "key-no", on: stop }, "CANCEL")))));
    return p;
  }
  const soFar = () => [...S.KEY].map((c, i) => (i < lit() ? c : "_")).join("");
  function key(node, p) {
    const j = S.judge(FIND_CLIP, p.querySelector("#key").value); if (!j.open) { p.querySelector(".say").textContent = j.say; sound.play("wrong"); p.querySelector("#key").select(); return; }
    /* In the film the dialog closes and the picture comes at once. */
    G.step = WHO; G.hint = 0; G.said = ""; sound.play("done"); drawSide(); hideNotice(); playing.ask = false; drawWeb(node); node.querySelector('[data-k="clip-next"]').focus({ preventScroll: true }); play(node);
  }
  const LINE = 6200;
  function play(node) { if (!playing) return; const first = playing.line === undefined; playing.on = true; if (first || playing.over) { playing.over = false; line(node, 0); } roll(node); }
  function line(node, n) {
    if (!playing) return; const { clip: c } = playing, says = node.querySelector(".says");
    if (n >= c.lines.length) { playing.over = true; playing.on = false; clock.drop(playing.job); if (c.locked && G.phase !== "who") { G.phase = "who"; if (node.contains(document.activeElement)) desk.focus({ preventScroll: true }); playing = null; drawWeb(node); notice(true); } return; }
    playing.line = n; playing.t = n * LINE / 1000; says.replaceChildren(el("span", { text: c.lines[n] })); node.querySelector(".run i").style.width = `${(n + 1) / c.lines.length * 100}%`; show2();
    function show2() { PICTURES.film(c.id, playing.film, playing.t + 6); }
  }
  /* Ten pictures a second while a clip runs, one for each line if the visitor wants no motion. */
  function roll(node) {
    if (playing?.job) clock.drop(playing.job); const step1 = still.matches ? LINE : 100;
    const next = () => { if (!playing?.on || !node.isConnected) return; playing.t += step1 / 1000; const n = Math.floor(playing.t * 1000 / LINE + 1e-6); if (n !== playing.line) { line(node, n); if (!playing?.on) return; } else PICTURES.film(playing.clip.id, playing.film, playing.t + 6); playing.job = later(step1, next); };
    playing.job = later(step1, next);
  }
  function web() { return open("web", { kind: "web", title: "Vidbin", rect: [.1, .042, .82, .895], build: drawWeb, again: drawWeb, close: () => { if (playing?.job) clock.drop(playing.job); playing = null; } }); }

  /* ---- help ---- */
  const help = () => sheetOf("help", "Keys", `Keys of this desk

Click a file to open it. Move a window by its title bar. The window in front has the keyboard.

S: the notice of the stick
/: search
M: mail. F: files
W: next window. Esc: close the window
T: pictures side by side. P: close all pictures
?: a hint

Arrows go between files, folders, messages and pictures. On the title of a window they move it.

The keys with a letter work when you are not writing.`, [.36, .16, .32, .6]);

  /* ---- the notice ---- */
  const N = $("notice"), lit = () => (G.step ? S.parts[Math.min(5, G.step) - 1].lit : 0);
  function toNotice() { if (N.hidden) return enter("stick"); front = null; enter("notice"); }
  const hideNotice = () => { const had = N.contains(document.activeElement); N.hidden = true; if (front === "notice") front = null; if (had) desk.focus({ preventScroll: true }); };
  const shape = (head, sub = "", blocks = null) => { $("nhead").textContent = head; $("nsub").textContent = sub; $("bar").replaceChildren(...(blocks === null ? [] : Array.from({ length: 11 }, (_, i) => el("i", { class: i < blocks ? "on" : "" })))); };
  /* It comes from under the middle of the screen and grows: frames 34 to 48, position and width as measured. */
  const X0 = [171, 166, 160, 154, 151, 149, 147, 145, 144, 143, 143, 142, 142, 142, 141], Y0 = [205, 189, 161, 140, 126, 117, 109, 103, 99, 96, 93, 91, 89, 88, 87], W0 = [34, 43, 56, 67, 73, 78, 82, 85, 87, 89, 90, 91, 91, 92, 93];
  const GROW = [0, .11, .44, .67, .78, .89, .95, 1];
  function rise(done) {
    N.hidden = false; N.style.left = N.style.top = ""; raise("notice"); sound.play("notice");
    if (narrow.matches) { N.style.top = "64px"; return move(8 * FRAME, (k) => { N.style.transform = `translateY(${(1 - k) * 60}px)`; if (k === 1) N.style.transform = ""; }, done); }
    move(16 * FRAME, (k) => { if (k === 1) { N.style.transform = ""; return; } const a = desk.clientWidth / 375, b = desk.clientHeight / 211; N.style.transform = `translate(${(between(X0, k) - 141) * a}px, ${(between(Y0, k) - 87) * b}px) scale(${between(W0, k) / 93})`; }, done);
  }
  function stretch(to, done) { const b = $("nbody"), from = b.offsetHeight; b.style.height = "auto"; const goal = to ?? b.scrollHeight; if (Math.abs(goal - from) < 2) { b.style.height = ""; return done?.(); } move(6 * FRAME, (k) => { b.style.height = k === 1 ? "" : `${from + (goal - from) * between(GROW, k)}px`; }, done); }
  const freeFocus = () => { const a = document.activeElement; return !a || a === document.body || a === desk || N.contains(a) || a.matches("[data-win]"); };
  let nudge = null;
  /* Shows what is asked now. quick: without the entrance. */
  function notice(quick) {
    G.phase = "ask"; G.hint = 0; G.said = ""; $("ask").replaceChildren(); $("which").textContent = G.step < 4 ? `PART ${G.step + 1} OF 4` : G.step === MORNING ? "" : "LAST PART";
    const title = ["VOLUME LOCKED", "VOLUME LOCKED", "VOLUME LOCKED", "VOLUME LOCKED", "CLIP LOCKED", "VOLUME OPEN", "MAIL SENT", "06:12"][G.step]; shape(title, G.step < 4 ? (G.step ? `${lit()} OF 11 BLOCKS` : "") : ""); $("nbody").style.height = "";
    const ask = () => { drawAsk(); stretch(null, () => { if (freeFocus() || N.contains(document.activeElement)) enter("notice"); }); if (still.matches && freeFocus()) enter("notice"); wait(); };
    if (G.step === MORNING && !narrow.matches) { N.hidden = false; raise("notice"); N.style.left = "72%"; N.style.top = "10%"; ask(); } else if (quick || !N.hidden) { N.hidden = false; raise("notice"); ask(); } else rise(() => pause(5 * FRAME, ask));
  }
  /* After 90 seconds without news a hint comes by itself, once for each part. */
  function wait() { clock.drop(nudge); if (G.step <= FIND_CLIP) nudge = later(90000, () => { if (G.phase === "ask" && !G.hint) { say(nextHint()); } }); }
  const nextHint = () => { const h = S.parts[Math.min(4, G.step)].hints; const t = h[Math.min(G.hint, h.length - 1)]; G.hint++; return t; };
  function say(text) { G.said = text; const p = $("ask").querySelector(".say"); if (p) p.textContent = text; }
  function hint() { if (G.step <= FIND_CLIP && G.phase === "ask") { toNotice(); say(nextHint()); } }
  function drawAsk() {
    const body = $("ask"), p = S.parts[G.step], keys = (...b) => el("div", { class: "keys" }, ...b), sure = (text, act) => button({ class: "main", "data-k": "main", "data-first": true, on: act }, text);
    const row = () => el("div", { class: "key", role: "img", "aria-label": `Key of the last part so far: ${soFar().replace(/_/g, " blank ")}` }, ...[...S.KEY].map((c, i) => el("i", { class: i < lit() ? "on" : "", text: i < lit() ? c : "" })));
    if (G.step < 4) body.replaceChildren(el("p", { class: "riddle", text: p.ask }), el("form", { on: { submit: (e) => { e.preventDefault(); answer(); } } }, el("input", { id: "word", "data-k": "word", "data-first": true, "aria-label": "Your answer", maxlength: "40", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "go" }), el("button", { "data-k": "ok", text: "OK" })), el("p", { class: "say", role: "status", text: G.said }), keys(button({ "data-k": "hint", on: () => say(nextHint()) }, "HINT"), G.step ? button({ "data-k": "letter", on: () => letter() }, "HIS LETTER") : button({ "data-k": "handover", on: () => paper("handover") }, "WHO LEFT THIS?"), G.step === 1 ? button({ "data-k": "pictures", on: () => burst() }, "THE PICTURES") : "", G.step === 2 ? button({ "data-k": "reports", on: toSearch }, "SEARCH") : ""), G.step ? row() : "");
    else if (G.step === FIND_CLIP) body.replaceChildren(el("p", { class: "riddle", text: p.ask }), el("p", { class: "say", role: "status", text: G.said }), keys(sure("OPEN HIS PAGE", () => { web(); node2(); }), button({ "data-k": "letter", on: () => letter() }, "HIS LETTER"), button({ "data-k": "hint", on: () => say(nextHint()) }, "HINT")), row());
    else if (G.step === WHO) body.replaceChildren(el("p", { class: "riddle", text: "He is in the clock room over the ferry, and his boat leaves at 06:12. He would like to thank the people behind the lit windows. You have a list of who is awake, and a mail program.\n\nWho should know?" }), keys(sure("WRITE TO THEM", () => { writing = true; mail(); drawMail(wins.get("mail").node); enter("mail"); })));
    else if (G.step === REPLIES) body.replaceChildren(el("p", { class: "riddle", text: G.sent.length ? `${G.sent.length === 1 ? "One answer is" : `${G.sent.length} answers are`} in the inbox. It is still dark, but the first trams are out.` : "You have told nobody. After the shift you will go yourself. It is still dark, but the first trams are out." }), keys(sure("WAIT FOR THE MORNING", morning), G.sent.length ? button({ "data-k": "answers", on: () => mail("inbox", `y-${G.sent[0]}`) }, "READ THEM") : ""));
    else body.replaceChildren(el("p", { class: "riddle", text: S.ending(G.came.length).text }), keys(sure("ANOTHER NIGHT", again)), row());
    function node2() { const n = wins.get("web").node; n.querySelector('[data-k="clip-locked"]')?.focus({ preventScroll: true }); }
  }
  function answer() {
    const field = $("word"), j = S.judge(G.step, field.value);
    if (!j.open) { say(j.say); sound.play("wrong"); field.select(); return; }
    unlock();
  }
  /* UNLOCKING... two letters a frame, then eleven blocks in fifteen frames, five frames full. */
  function unlock() {
    if (G.phase !== "ask" || G.step > 3) return; G.phase = "unlocking"; clock.drop(nudge); const had = N.contains(document.activeElement); $("ask").replaceChildren(); if (had) N.focus({ preventScroll: true });
    shape("VOLUME LOCKED", "", 0); const text = "UNLOCKING...";
    stretch(unit(147), () => {
      $("nbody").style.height = `${unit(147)}px`;
      move(7 * FRAME, (k) => { $("nsub").textContent = text.slice(0, Math.round(k * text.length)); }, () => {
        let on = 0; move(15 * FRAME, (k) => { const n = Math.floor(k * 11 + 1e-6); if (n > on) sound.play("block"); on = n; [...$("bar").children].forEach((b, i) => b.classList.toggle("on", i < n)); }, () => pause(5 * FRAME, () => { $("nbody").style.height = ""; G.step++; sound.play("done"); drawSide(); NEXT[G.step](); }));
      });
    });
  }
  /* What a part brings when it opens. */
  const NEXT = {
    1() { hideNotice(); G.phase = "burst"; files("part1", true); pause(6 * FRAME, () => burst(() => pause(19 * FRAME, () => notice()))); },
    2() { hideNotice(); const all = shown().filter((w) => w.kind?.includes("pic")); all.reverse().forEach((w, i) => pause(i * 60, () => close(w.id, { quiet: true }))); pause(all.length * 60 + 120, () => { close("files", { quiet: true }); if (!narrow.matches) letter(1, true); notice(); }); },
    3() { close("files", { quiet: true }); hideNotice(); if (!narrow.matches) letter(2, true); pause(400, () => notice()); },
    4() { close("mail", { quiet: true }); close("files", { quiet: true }); hideNotice(); if (!narrow.matches) letter(3, true); pause(400, () => notice()); },
  };
  /* Twelve pictures in two seconds, each from a little over half its size to full in four frames. Places measured on the design. */
  const SPOTS = [[.256, .395, .385], [.65, .21, .205], [.46, .06, .22], [.5, .47, .28], [.72, .51, .26], [.022, .045, .262], [.026, .57, .277], [.02, .22, .136], [.282, .045, .25], [.475, .036, .525], [.255, .555, .355], [.752, .59, .245]];
  function burst(done) {
    const list = S.pictures.filter((p) => !p.more), quiet = Boolean(done);
    list.forEach((p, i) => pause(i * 4.4 * FRAME, () => {
      if (quiet && G.phase !== "burst") return; close(`pic-${p.id}`, { quiet: true }); const node = picture(p.id, SPOTS[i], true); sound.play("shot");
      node.style.transformOrigin = "50% 50%"; move(4 * FRAME, (k) => { node.style.transform = k === 1 ? "" : `scale(${.55 + k * .45})`; if (k === 1) node.style.transformOrigin = ""; });
      if (i === list.length - 1) { if (done) done(); else enter(`pic-${p.id}`); }
    }));
  }
  function morning() {
    G.step = MORNING; G.phase = "morning"; hideNotice(); $("toasts").replaceChildren(); for (const w of [...wins.values()]) close(w.id, { quiet: true }); drawSide(); sound.play("bell"); document.body.classList.add("dawn");
    const p = { id: "Ferry_clock", no: 1, kind: "morning", place: "06:12", ratio: 1.41, alt: `Morning over the harbour. The ferry clock is lit and shows twelve past six. ${G.came.length + 1} windows under it are lit. The ferry leaves.` };
    open("pic-Ferry_clock", { kind: "pic slim", title: "Ferry_clock, 06:12", quiet: true, rect: narrow.matches ? [.03, .09, .94] : [.155, .08, .55], build(node) { node.append(slim(node, "pic-Ferry_clock", "Ferry_clock, 06:12"), el("div", { class: "view" }, canvasOf(p))); } });
    pause(narrow.matches ? 4000 : 1400, () => notice());
  }
  function again() { clock.clear(); for (const w of [...wins.values()]) close(w.id, { quiet: true }); G = fresh(); box = "inbox"; reading = null; writing = false; ticked = new Set(); at = "desktop"; results = null; playing = null; $("q").value = ""; $("toasts").replaceChildren(); document.body.classList.remove("dawn"); hideNotice(); $("stick").hidden = true; drawSide(); desk.focus(); intro(); }

  /* The start, frame by frame: an empty desktop, the green window goes down and then to the right, a pause, the notice. */
  const DOWN = [2, 7, 13, 20, 24, 26, 28, 28].map((v) => v / 28), WIDE = [17, 24, 35, 44, 51, 55, 58, 60, 61, 61.5, 62].map((v) => v / 62);
  function intro() {
    const s = $("stick"); G.phase = "intro";
    pause(4 * FRAME, () => { s.hidden = false; raise("stick"); move(16 * FRAME, (k) => { s.style.clipPath = k === 1 ? "" : `inset(0 ${(1 - (k < .44 ? WIDE[0] : between(WIDE, (k - .44) / .56))) * 100}% ${(1 - (k < .44 ? between(DOWN, k / .44) : 1)) * 100}% 0)`; }, () => pause(14 * FRAME, () => notice())); });
  }
  const hurry = () => { if (G.phase === "intro" || G.phase === "burst") clock.advance(6000); };

  /* ---- start ---- */
  $("icons").append(...ICONS.map(([kind, name, act], i) => fileIcon(kind, name, act, `icon-${i}`))); rove($("icons"));
  $("dock").append(...DOCK.map(([app, ic, name, act, cls]) => button({ class: cls || "", "data-app": app, "data-k": `dock-${app}`, "aria-label": name, on: act }, ic === "H" ? el("b", { text: "H" }) : icon(ic), el("span", { text: name }))));
  for (let i = 0; i < 17; i++) { const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", `M${1500 - 14 * i} ${70 + i * 5}C${1390 - i * 13} ${330 + i * 9} ${1180 - i * 9} ${560 + i * 7} ${760 + i * 8} ${800 + i * 3}`); $("lines").append(p); }
  register("stick", $("stick")); register("notice", N);
  $("b-menu").addEventListener("click", () => menu($("menu").hidden)); $("b-wins").addEventListener("click", () => winlist($("winlist").hidden)); $("b-flag").addEventListener("click", toNotice); $("b-find").addEventListener("click", toSearch);
  $("search").addEventListener("submit", (e) => { e.preventDefault(); if ($("q").value.trim()) search($("q").value); });
  $("night").addEventListener("click", (e) => { const on = document.body.classList.toggle("night"); e.currentTarget.setAttribute("aria-pressed", on); });
  $("sound").addEventListener("click", (e) => e.currentTarget.setAttribute("aria-pressed", sound.toggle()));
  desk.addEventListener("pointerdown", (e) => { if (!$("menu").hidden && !e.target.closest("#menu, #b-menu")) menu(false); if (!$("winlist").hidden && !e.target.closest("#winlist, #b-wins")) winlist(false); if (e.target === desk || e.target.closest("#wall")) hurry(); });
  /* A press on nothing keeps the keyboard in the desktop. */
  desk.addEventListener("focusout", () => setTimeout(() => { if (document.activeElement === document.body && document.hasFocus()) desk.focus({ preventScroll: true }); }));
  const KEYS = { s: toNotice, "/": toSearch, m: () => mail(), f: () => files("desktop"), w: nextWindow, t: tidy, p: closePictures, h: help, "?": hint };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.(".site-bar")) return;
    if (e.key === "Escape") {
      if (!$("menu").hidden) return menu(false, true); if (!$("winlist").hidden) return winlist(false, true); if ($("side").matches(".out")) return drawer(false);
      if (playing && front === "web") return wins.get("web").node.querySelector('[data-k="clip-close"]').click();
      if (e.target.id === "q") return enter(front || "notice"); if (wins.get(front)?.closes) close(front); return;
    }
    if (e.target.matches?.("input:not([type=checkbox])")) return;
    if (e.key === "Enter" && e.target === desk) { e.preventDefault(); if (G.phase === "ask") toNotice(); else hurry(); return; }
    const act = KEYS[e.key.toLowerCase()]; if (act) { e.preventDefault(); act(); }
  });
  narrow.addEventListener("change", () => { N.style.left = N.style.top = ""; drawer(false); if (front) { const f = front; front = null; raise(f); } });

  drawSide(); desk.focus({ preventScroll: true }); intro();

  /* For tests and captures. Not part of the desktop. */
  window.PRECINCT = { get G() { return G; }, clock, wins, open: { files, mail, web, paper, letter, picture, help, search }, get front() { return front; }, notice, burst, tidy, again, unlockAll(n) { while (G.step < n) { G.step++; } drawSide(); } };
})();
