"use strict";
/* The page: draws what core.js says and turns keys and presses into calls to the
   bench. Places come from the frames (docs/tis-100.md). */
(() => {
  const $ = (id) => document.getElementById(id), { COLS, SIDES, BACK, SLOTS } = CORE;
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const put = (e, x, y, w, h) => { e.style.left = `${x}px`; e.style.top = `${y}px`; if (w) e.style.width = `${w}px`; if (h) e.style.height = `${h}px`; return e; };
  const setText = (e, t) => { t = String(t); if (e.textContent !== t) e.textContent = t; };
  const button = (cls, text, act) => { const b = make("button", cls, text); b.type = "button"; b.onclick = act; return b; };
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 1023px)");
  const NODE = { x: (n) => n.x * 256, y: (n) => 52 + n.y * 234 };

  /* ---- shapes, dot by dot ---- */
  const dots = (rows) => rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === "#" ? [`M${x} ${y}h1v1h-1z`] : []))).join("");
  const turn = (rows) => [...rows[0]].map((_, x) => rows.map((r) => r[x]).join(""));
  const back = (rows) => rows.map((r) => [...r].reverse().join(""));
  const DOWN = { empty: ["..#####..", ...Array(14).fill("..#...#.."), "###...###", ".#.....#.", "..#...#..", "...#.#...", "....#...."], full: [...Array(15).fill("..#####.."), "#########", ".#######.", "..#####..", "...###...", "....#...."] };
  const ARROWS = Object.fromEntries(["empty", "full"].map((k) => [k, { DOWN: dots(DOWN[k]), UP: dots([...DOWN[k]].reverse()), RIGHT: dots(turn(DOWN[k])), LEFT: dots(back(turn(DOWN[k]))) }]));
  const ARROW_AT = { DOWN: [121, 204], UP: [81, -31], RIGHT: [224, 75], LEFT: [-32, 110] };
  const point = (x) => Array.from({ length: 21 }, (_, i) => `M${x} ${14 + i}h${1 + 2 * Math.min(i, 20 - i)}v1h-${1 + 2 * Math.min(i, 20 - i)}z`).join("");
  const ICONS = { STOP: "M23 14h21v21h-21z", STEP: `${point(23)}M38 30h2v7h-2zM42 30h2v7h-2z`, PAUSE: "M23 14h7v21h-7zM37 14h7v21h-7z", PLAY: point(23), FAST: point(14) + point(23) + point(32) };
  const svg = (w, h, d) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path d="${d}"/></svg>`;

  /* ---- sound: all made here, off until asked for ---- */
  let audio = null, sound = false;
  function beep(freq, length = .05, { type = "square", gain = .03, after = 0, to = freq } = {}) {
    if (!sound) return;
    audio ??= new AudioContext();
    const t = audio.currentTime + after, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + length);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + length);
  }
  const noises = {
    press: () => beep(190, .04), key: () => beep(1300, .012, { gain: .012 }), shuttle: (n) => beep(n % 2 ? 150 : 118, .03, { type: "triangle", gain: .09, to: 60 }),
    fault: () => beep(92, .22, { type: "sawtooth" }), mended: () => [220, 277, 330, 440].forEach((f, i) => beep(f, .22, { after: i * .11, type: "triangle", gain: .07 })),
  };

  /* ---- state of the page ---- */
  let kept = null;
  try { kept = window.localStorage; } catch { /* the browser keeps nothing: the bench works without it */ }
  let view = "start", clock = 0, frozen = false, active = null, message = null, opened = null, typed = "", stale = true, lastDraw = 0, picked = 0, cameFrom = "cards";
  const bench = new CORE.Bench(CARDS, { store: kept, tell });
  picked = bench.index;
  const again = () => { stale = true; };
  const cardNo = (i) => String(i + 1).padStart(2, "0"), called = (c) => c.name.join(" ");

  function show(name, focus = true) {
    if (view === "bench" && name !== "bench") { bench.pause(); shut(); }
    if (name === "book" && view !== "book") cameFrom = view === "start" ? "cards" : view;
    if (name === "start") clock = 0;
    if (view === "start" && name !== "start" && !bench.saved.seen) { bench.saved.seen = true; bench.save(); }
    view = name;
    closeWindow(false);
    for (const v of ["start", "cards", "bench", "book"]) { $(`view-${v}`).hidden = v !== name; $(`tab-${v}`).setAttribute("aria-selected", v === name); }
    if (name === "cards") { picked = bench.index; drawCards(); }
    if (name === "bench") { build(); if (focus && !narrow.matches && bench.mode === "stop") goTo(active ?? bench.card.lesson ?? firstNode()); }
    if (name === "start") { $("view-start").classList.toggle("fade", !calm.matches); drawStart(); if (focus) $("skip").focus({ preventScroll: true }); }
    if (narrow.matches) scrollTo(0, 0);
  }
  const firstNode = () => { const used = bench.codes.findIndex((c) => c); return used >= 0 ? used : bench.card.grid.indexOf(".", bench.card.in[0]?.col ?? 1); };

  /* ---- start: times of the trailer ---- */
  const LAST = 2985984; // threads: twelve to the sixth
  $("mark").innerHTML = (() => { const w = LETTERS.woven("TELER"); return `<svg viewBox="0 0 ${w.width} ${w.height}" role="img" aria-label="TELER"><path d="${w.d}"/></svg>`; })();
  $("mark").append(make("p", "", "LOOM WORKS OF VILAFOSCA"));
  function drawStart() {
    const t = calm.matches ? 9 : clock, head = t >= 1;
    $("mark").style.visibility = head ? "" : "hidden";
    const lines = !head ? [] : ["TELER NIGHT PROGRAM 3.1", "LOOM WORKS OF VILAFOSCA, 1968", "", t >= 2 ? "WARP BEAM: TIGHT" : ""];
    if (t >= 3) lines.push(`COUNTING THREADS: ${String(Math.min(LAST, Math.round((t - 3) / 2 * LAST))).padStart(7)} WHOLE`);
    if (t >= 7) lines.push("", "BROKEN THREADS FOUND. PUTTING A CARD ON THE BENCH...");
    setText($("start-lines"), lines.join("\n"));
  }
  const leaveStart = () => { show(bench.saved.seen ? "cards" : "bench"); };

  /* ---- cards ---- */
  function noise(i) { const r = CORE.random(i + 40), set = "ABCDEFGHIJKLMNOPQRSTUVWXYZ[][]_"; return Array.from({ length: 8 }, () => Array.from({ length: 19 }, () => set[r(0, set.length - 1)]).join("")).join("\n"); }
  function drawCards() {
    const rack = $("rack"), held = document.activeElement?.closest?.(".tile")?.dataset.i;
    rack.replaceChildren(...Array.from({ length: 25 }, (_, i) => {
      const c = CARDS[i], wait = c ? bench.waits(i) : Infinity, tile = put(make("div", "tile"), 358 + (i % 5) * 200, 19 + Math.floor(i / 5) * 149);
      tile.dataset.i = i;
      if (wait) {
        tile.classList.add("closed"); if (!c) tile.classList.add("moth");
        const plate = make("div", "plate", noise(i)); plate.setAttribute("aria-hidden", "true");
        tile.append(make("div", "label", c ? `AFTER ${wait} MORE` : "MOTH-EATEN"), plate);
        return tile;
      }
      const plate = button("plate", "", () => { if (picked === i) return openCard(i, i === bench.index ? bench.slot : 0); picked = i; noises.press(); drawCards(); });
      c.name.forEach((n) => plate.append(make("span", "", n)));
      if (bench.saved.cards[c.id]?.mended) plate.append(make("small", "", "MENDED"));
      plate.setAttribute("aria-pressed", picked === i);
      tile.append(make("div", "label", c.free ? "NO CARD" : `CARD ${cardNo(i)}`), plate);
      return tile;
    }));
    if (held) rack.children[held].querySelector("button")?.focus({ preventScroll: true });
    const c = CARDS[picked], mine = bench.saved.cards[c.id] ?? { slots: [], runs: [] };
    setText($("cards-title"), `- ${called(c)} -`);
    $("programs").replaceChildren(...Array.from({ length: SLOTS }, (_, k) => {
      const s = mine.slots[k], b = button("box btn", s ? `PROGRAM ${k + 1}` : "NEW PROGRAM", () => openCard(picked, k));
      if (s) b.append(make("small", "", s.best ? `MENDED IN ${s.best} STEPS` : c.free ? "ON THE FREE BENCH" : "NOT MENDED YET"));
      return b;
    }), button("box btn", "READ THE HANDBOOK", () => show("book")));
    $("charts").replaceChildren(...[["STEPS IT TOOK", "steps"], ["NODES YOU USED", "nodes"], ["LINES YOU WROTE", "lines"]].map(([title, k]) => {
      const box = make("div", "chart box"), values = mine.runs.map((r) => r[k]), { marks, count } = CORE.chart(values), most = Math.max(1, ...count);
      box.append(make("h3", "", title), make("i", "glow"));
      count.forEach((n, i) => { if (n) { const b = make("b"); b.style.left = `${13 + i * 8}px`; b.style.height = `${Math.max(3, Math.round(n / most * 72)) + 5}px`; box.append(b); } });
      marks.forEach((m, i) => { const s = make("span", "", m); s.style.left = `${13 + i * 68}px`; box.append(s); });
      if (!values.length) box.append(make("p", "", c.free ? "NOTHING TO COUNT HERE" : "NO RESULTS OF YOURS YET"));
      return box;
    }));
  }
  function openCard(i, slot) { if (!bench.open(i, slot)) return; active = null; message = null; typed = ""; noises.press(); show("bench"); }

  /* ---- bench: made once for each card, then only what changes ---- */
  let parts = null;
  function build() {
    if (parts && parts.card === bench.card && parts.slot === bench.slot) { again(); return; }
    shut(true);
    const c = bench.card, m = bench.machine, grid = $("grid"), load = $("load");
    parts = { card: c, slot: bench.slot, nodes: [], arrows: [], lists: [], cloth: null };
    grid.replaceChildren(); load.replaceChildren();
    setText($("bench-title"), `- ${called(c)} -`);
    $("goal").replaceChildren(...c.goal.map((g) => make("p", "", `> ${g}`)));
    $("goal").querySelectorAll("p").forEach((p) => { p.style.position = "static"; p.style.color = "inherit"; });

    for (const n of m.nodes) {
      const box = put(make("div", `node ${n.kind === "node" ? "exec" : n.kind}`), NODE.x(n), NODE.y(n)), p = { box, i: n.i, kind: n.kind };
      box.dataset.i = n.i;
      if (n.kind === "cut") {
        const rail = make("div", "rail"); rail.append(make("i"), make("i"), make("i"));
        const say = make("p"); say.append("THREAD", make("br"), "BROKEN");
        box.append(make("div", "bar"), make("div", "bar"), say, rail);
        if (c.note) { const b = button("box btn", "READ", () => { noises.press(); openWindow(red(`NOTE IN NODE ${n.i + 1}`, c.note)); }); b.setAttribute("aria-label", "Read the note in the broken node"); box.append(b); }
      } else if (n.kind === "spool") {
        p.text = make("p", "", "SPOOL"); p.pile = make("ol");
        box.append(make("div", "in"), make("div", "bar glow"), make("div", "bar glow"), p.text, p.pile);
      } else {
        p.code = make("pre", "code"); p.code.setAttribute("aria-hidden", "true");
        const t = p.input = make("textarea"); t.value = bench.codes[n.i]; t.wrap = "off"; t.spellcheck = false; t.autocapitalize = "characters"; t.setAttribute("autocomplete", "off"); t.setAttribute("autocorrect", "off"); t.setAttribute("aria-label", `Code of node ${n.i + 1}, row ${n.y + 1}, column ${n.x + 1}`);
        const dl = make("dl"); p.regs = ["HAND", "SHELF", "SIDE", "NOW"].map((name) => { const d = make("div"), v = make("dd"); d.append(make("dt", "", name), v); dl.append(d); return v; });
        const sum = make("div", "sum"); p.sum = [make("b"), make("span")]; sum.append(...p.sum); sum.setAttribute("aria-hidden", "true");
        p.tag = make("div", "tag"); p.tag.setAttribute("role", "alert"); p.tag.hidden = true;
        p.open = button("open", "", () => openSheet(n.i)); p.open.setAttribute("aria-label", `Open node ${n.i + 1}, row ${n.y + 1}, column ${n.x + 1}`);
        box.append(make("div", "in"), p.code, t, dl, sum, p.tag, p.open);
        listen(t, n.i);
      }
      grid.append(box); parts.nodes.push(p);
    }
    const arrow = (n, side, x, y) => { const e = put(make("div", `arrow ${side}`), x, y), b = make("b"); e.innerHTML = side === "UP" || side === "DOWN" ? svg(9, 20, "") : svg(20, 9, ""); e.append(b); grid.append(e); parts.arrows.push({ e, b, path: e.querySelector("path"), n, side, now: "" }); };
    for (const n of m.nodes) if (n.kind !== "cut") for (const side of Object.keys(SIDES)) {
      const to = m.beside(n, side);
      if (to && to.kind !== "feed") arrow(n, side, NODE.x(n) + ARROW_AT[side][0], NODE.y(n) + ARROW_AT[side][1] - (n.kind === "spool" && SIDES[side][0] ? 6 : 0));
    }
    c.in.forEach((f, k) => { grid.append(put(make("div", "port", f.name), f.col * 256 + 3, 27)); arrow({ feed: k }, "DOWN", f.col * 256 + 121, 22); });
    c.out.forEach((f) => { grid.append(put(make("div", "port", f.name), f.col * 256 + 3, 729)); arrow(m.nodes[(CORE.ROWS - 1) * COLS + f.col], "DOWN", f.col * 256 + 121, 724); });

    const picture = c.out.find((o) => o.picture), column = (cls) => make("div", `col ${cls ?? ""}`);
    if (picture) {
      const cloth = (name, x, y, size) => {
        const box = put(make("div", "cloth box"), x, y, size.W * 8 + 11, size.H * 12 + 15), cv = make("canvas"); cv.width = size.W; cv.height = size.H; cv.style.width = `${size.W * 8}px`; cv.style.height = `${size.H * 12}px`; cv.style.translate = "-1px -1px";
        cv.setAttribute("role", "img"); cv.setAttribute("aria-label", name); box.append(make("h3", "", name), cv); load.append(box); return cv;
      };
      if (m.picture.want) { stain(cloth("THE ORDER", 49, 172, m.picture), m.picture.want); parts.cloth = cloth("YOUR CLOTH", 49, 424, m.picture); } else parts.cloth = cloth(picture.name, 26, 172, m.picture);
      parts.version = -1;
    } else {
      let x = 26;
      c.in.forEach((f, k) => { const box = put(make("div", "list in box"), x, 172), col = column(); box.append(make("h3", "", f.name), col); load.append(box); parts.lists.push({ kind: "in", k, col, rows: [] }); x += 48; });
      c.out.forEach((f, k) => { const box = put(make("div", "list out"), x, 172), want = column(), got = column("got"); box.append(make("h3", "", f.name), make("div", "half"), make("div", "half"), want, got); load.append(box); parts.lists.push({ kind: "want", k, col: want, rows: [] }, { kind: "got", k, col: got, rows: [] }); x += 80; });
    }
    if (c.free) {
      const keys = make("div", "keys"), key = (t, x, y, w) => { keys.append(put(button("box btn", t, () => press(t)), x, y, w, y > 520 ? 38 : 39)); };
      [["7", 0, 0], ["8", 1, 0], ["9", 2, 0], ["4", 0, 1], ["5", 1, 1], ["6", 2, 1], ["1", 0, 2], ["2", 1, 2], ["3", 2, 2], ["0", 0, 3]].forEach(([t, i, j]) => key(t, [26, 131, 235][i], 464 + j * 51, [90, 89, 90][i])); key("SEND", 131, 617, 194);
      load.append(keys);
    }
    $("controls").replaceChildren(...[["STOP", 25, "Esc"], ["STEP", 104, "F7"], ["PLAY", 181, "F8"], ["FAST", 259, "F9"]].map(([name, x, key]) => { const b = put(button("box btn", "", () => run(name)), x); b.style.top = ""; b.id = `run-${name.toLowerCase()}`; b.title = key; b.innerHTML = `${svg(65, 63, ICONS[name])}<span>${name}</span>`; return b; }));
    $("run-stop").style.width = "66px";
    again();
  }
  const stain = (cv, cells) => { const g = cv.getContext("2d"), im = g.createImageData(cv.width, cv.height), C = [[0, 0, 0], [71, 71, 71], [154, 154, 154], [250, 250, 250], [191, 13, 13]]; cells.forEach((v, i) => im.data.set([...C[v], 255], i * 4)); g.putImageData(im, 0, 0); };
  function press(t) { noises.press(); if (t === "SEND") { if (typed) bench.key(Number(typed)); typed = ""; } else if (typed.length < 3) typed += t; again(); }

  function run(name) {
    noises.press();
    message = null;
    if (name === "STOP") bench.stop();
    else if (name === "STEP") { if (bench.running) bench.pause(); else { bench.step(); noises.shuttle(bench.machine.steps); } }
    else if (bench[name.toLowerCase()]() && !frozen) { document.activeElement?.closest?.(".node") && $(`run-${name.toLowerCase()}`).focus({ preventScroll: true }); }
    again();
  }
  /** What the bench has to say. */
  function tell(e) {
    const says = {
      stop: () => null, pause: () => null,
      empty: () => ["WRITE A LINE IN A NODE FIRST"],
      wrong: () => [`${e.out} LINE ${e.at + 1}: ${e.got}, NOT ${e.want}`, "STOP TO MEND IT, PLAY TO GO ON"],
      stuck: () => (bench.machine.wrong.length ? ["THE LIST IS FULL, WITH MISTAKES", "PRESS STOP TO MEND IT"] : ["ALL THE NODES WAIT: NOBODY GIVES", "WHAT THE OTHERS WANT TO TAKE"]),
      halt: () => ["A LINE WITH ! STOPS THE LOOM", "PLAY OR STEP TO GO ON"], long: () => [`${bench.machine.steps} STEPS AND NO END`, "PRESS STOP, OR PLAY TO GO ON"],
      fault: () => ["FIRST MEND THE LINE IN RED"],
    };
    if (e.type in says) message = says[e.type]();
    if (["wrong", "fault", "stuck", "empty"].includes(e.type)) noises.fault();
    if (e.type === "fault") { faultsShown = true; if (narrow.matches) openSheet(e.node); else goTo(e.node, e.line, e.to); faultsShown = true; }
    if (e.type === "other") { noises.fault(); message = ["THIS IS THE OTHER LIST", "CHANGE THE CODE AND TRY AGAIN"]; openWindow(red("NOT EVERY TIME", ["THE LOOM WORKED WITH THE FIRST LIST OF NUMBERS, BUT", "NOT WITH ANOTHER ONE.", "", "THE OTHER LIST IS ON THE BENCH NOW. PRESS PLAY TO SEE", "WHERE IT GOES WRONG."])); }
    if (e.type === "mended") { noises.mended(); message = ["MENDED"]; draw(); openWindow(mended(e)); }
    again();
  }
  let faultsShown = false;

  /* ---- windows ---- */
  let closing = null;
  function openWindow({ title, body, cls, buttons, then }) {
    const w = $("window"), h = make("h2", "", `- ${title} -`), row = make("div", "row"), from = document.activeElement;
    h.id = "window-title";
    buttons.forEach(([t, act]) => row.append(button("box btn", t, () => { noises.press(); closeWindow(); act?.(); })));
    w.className = `window ${cls ?? ""}`;
    w.replaceChildren(h, body, row);
    w.hidden = $("dim").hidden = false; $("views").inert = $("sheet").inert = true;
    closing = () => { closing = null; w.hidden = $("dim").hidden = true; $("views").inert = $("sheet").inert = false; from?.isConnected && from.focus({ preventScroll: true }); then?.(); };
    row.lastChild.focus({ preventScroll: true });
  }
  const closeWindow = (after = true) => { const c = closing; if (!c) return; c(); if (!after) closing = null; };
  const red = (title, lines, then) => { const body = make("p", "text", narrow.matches ? lines.map((l) => l || "\n\n").join(" ").replace(/ *\n\n */g, "\n\n") : lines.join("\n")); return { title, body, cls: "red", buttons: [["CLOSE"]], then }; };
  function mended(e) {
    const t = make("table"), row = (tag, cells) => { const r = make("tr"); r.append(...cells.map((c, i) => make(i && tag === "td" ? "td" : "th", "", c))); return r; };
    const head = make("thead"), body = make("tbody"); head.append(row("th", ["", "THIS TIME", "YOUR BEST"]));
    body.append(...[["STEPS", "steps"], ["NODES", "nodes"], ["LINES", "lines"]].map(([n, k]) => row("td", [n, e[k], e.best[k]]))); t.append(head, body);
    const next = CARDS.findIndex((c, i) => !c.free && !bench.saved.cards[c.id]?.mended && bench.waits(i) === 0);
    const wrap = make("div", "text"); wrap.append(t);
    return { title: `${called(bench.card)}: MENDED`, body: wrap, buttons: [["STAY HERE", () => { if (!narrow.matches) bench.stop(); message = null; again(); }], next < 0 || e.all ? ["THE CARDS", () => show("cards")] : ["NEXT CARD", () => openCard(next, 0)]], then: e.all ? () => setTimeout(() => openWindow(red("IN THE CLOTH", LAST_NOTE))) : null };
  }

  /* ---- writing in a node ---- */
  function goTo(i, line, col) {
    const p = parts?.nodes[i];
    if (p?.kind !== "node") return false;
    active = i;
    if (narrow.matches) { openSheet(i); return true; }
    p.input.focus({ preventScroll: true });
    if (line !== undefined) { const at = p.input.value.split("\n").slice(0, line).join("\n").length + (line ? 1 : 0) + col; p.input.setSelectionRange(at, at); }
    again();
    return true;
  }
  /** The next node on that side, over spools and broken ones. */
  function neighbour(i, side) { const [dx, dy] = SIDES[side]; let x = i % COLS + dx, y = Math.floor(i / COLS) + dy; while (x >= 0 && x < COLS && y >= 0 && y < CORE.ROWS) { if (parts.nodes[y * COLS + x].kind === "node") return y * COLS + x; x += dx; y += dy; } return -1; }
  function listen(t, i) {
    // Text that does not fit is refused before it goes in, so that undo still works.
    t.addEventListener("beforeinput", (e) => {
      if (bench.mode !== "stop") return e.preventDefault();
      const add = /^insert(LineBreak|Paragraph)$/.test(e.inputType) ? "\n" : e.data ?? e.dataTransfer?.getData("text/plain");
      if (!add || e.isComposing) return;
      if (!CORE.fits(t.value.slice(0, t.selectionStart) + add.replace(/\r/g, "") + t.value.slice(t.selectionEnd))) { e.preventDefault(); noises.fault(); }
    });
    t.addEventListener("input", () => { if (!bench.write(i, t.value)) t.value = bench.codes[i]; message = null; faultsShown = false; noises.key(); again(); });
    t.addEventListener("focus", () => { active = i; again(); });
    t.addEventListener("blur", again);
    t.addEventListener("scroll", () => { t.scrollTop = t.scrollLeft = 0; });
    t.addEventListener("keydown", (e) => {
      const side = { ArrowUp: "UP", ArrowDown: "DOWN", ArrowLeft: "LEFT", ArrowRight: "RIGHT" }[e.key];
      if (side && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) { e.preventDefault(); const to = neighbour(i, side); if (to >= 0) goTo(to); }
    });
  }
  document.addEventListener("selectionchange", () => { if (document.activeElement?.closest?.(".node")) again(); });

  /* ---- the large node of a narrow screen ---- */
  function openSheet(i) {
    if (!narrow.matches) return goTo(i);
    if (opened !== null) $("grid").querySelector("[data-hold]")?.replaceWith(parts.nodes[opened].box);
    opened = active = i;
    const p = parts.nodes[i], hold = make("div", "hold"), stay = make("div"), sheet = $("sheet"), go = (side) => { const b = button("box btn", side, () => openSheet(neighbour(i, side))); b.dataset.side = side; b.disabled = neighbour(i, side) < 0; return b; };
    stay.dataset.hold = ""; stay.hidden = true;
    p.box.replaceWith(stay); hold.append(p.box);
    const top = make("div", "way"), words = make("div", "words"), help = make("p", "help");
    top.append(go("LEFT"), go("UP"), go("DOWN"), go("RIGHT"), button("box btn done", "DONE", () => { shut(); $("grid").querySelector(`[data-i="${i}"] .open`)?.focus({ preventScroll: true }); }));
    for (const w of [...Object.keys(CORE.WORDS), "UP", "DOWN", "LEFT", "RIGHT", "HAND", ...`0123456789-:`, "NEW LINE", "ERASE"]) { const b = button("", w, () => type(i, w)); b.onpointerdown = (e) => e.preventDefault(); words.append(b); }
    sheet.replaceChildren(top, hold, help, words);
    sheet.hidden = false; sheet.scrollTop = 0; document.documentElement.style.overflow = "hidden";
    $("view-bench").querySelectorAll(".ask, .grid, .load").forEach((e) => { e.inert = true; });
    top.lastChild.focus({ preventScroll: true });
    again();
  }
  function shut() {
    if (opened === null) return;
    $("grid").querySelector("[data-hold]")?.replaceWith(parts.nodes[opened].box);
    opened = null; $("sheet").hidden = true; document.documentElement.style.overflow = "";
    $("view-bench").querySelectorAll(".ask, .grid, .load").forEach((e) => { e.inert = false; });
    again();
  }
  /** A word from the keys under the large node, with the spaces and the comma it needs. */
  function type(i, w) {
    const t = parts.nodes[i].input, a = t.selectionStart, b = t.selectionEnd, line = t.value.slice(0, a).split("\n").pop();
    if (bench.mode !== "stop") return;
    let from = a, add = w;
    if (w === "ERASE") { add = ""; if (a === b) from = Math.max(0, a - (/[A-Z]+$/i.exec(line)?.[0].length || (line.endsWith(", ") ? 2 : 1))); }
    else if (w === "NEW LINE") add = "\n";
    else if (w !== ":" && !(/^\d$/.test(w) && /[\d-]$/.test(line))) add = (line.trim() === "" ? (line ? "" : " ") : /^.*\bPASS\s+[^\s,]+$/i.test(line) ? ", " : /[ :]$/.test(line) ? (line.endsWith(":") ? " " : "") : " ") + w;
    const value = t.value.slice(0, from) + add + t.value.slice(b);
    if (!CORE.fits(value)) return noises.fault();
    t.setRangeText(add, from, b, "end"); t.dispatchEvent(new Event("input"));
  }

  /* ---- drawing ---- */
  function lesson() {
    const c = bench.card, i = c.lesson, code = bench.codes[i], here = active === i && (opened === i || document.activeElement === parts.nodes[i].input);
    if (CORE.size([code]).lines && !CORE.parse(code).errors.length) return ["NOW PRESS PLAY, OR FAST, AND SEE", narrow.matches ? "WHAT COMES OUT BELOW" : "WHAT COMES OUT ON THE LEFT"];
    return here ? ["WRITE THE SAME AS ITS NEIGHBOURS:", "PASS UP, DOWN"] : [`${narrow.matches ? "TOUCH" : "PRESS"} THE EMPTY NODE BETWEEN THE`, "TWO THAT HAVE A LINE"];
  }
  function drawBench() {
    const m = bench.machine, run = bench.mode !== "stop", c = bench.card;
    for (const p of parts.nodes) {
      const n = m.nodes[p.i];
      if (n.kind === "spool") {
        setText(p.text, run ? `SPOOL HOLDS ${n.values.length}` : narrow.matches ? "SPOOL" : "EMPTY SPOOL");
        if (narrow.matches) setText(p.text, run ? `HOLDS ${n.values.length}` : "SPOOL");
        const pile = n.values.join(); if (p.was !== pile) { p.was = pile; p.pile.replaceChildren(...[...n.values].reverse().map((v) => make("li", "", v))); }
      }
      if (n.kind !== "node") continue;
      const text = bench.codes[p.i], errors = CORE.parse(text).errors, focused = !run && (document.activeElement === p.input || opened === p.i), at = p.input.selectionEnd, cursor = focused ? [text.slice(0, at).split("\n").length - 1, text.slice(0, at).split("\n").pop().length] : null;
      // A line is not marked while somebody is still writing in it, as in the trailer.
      const seen = run ? [] : errors.filter((e) => faultsShown || !cursor || e.line !== cursor[0]), now = run ? n.line : null;
      const key = JSON.stringify([text, seen, cursor, now]);
      if (p.key !== key) {
        p.key = key;
        p.code.replaceChildren(...text.split("\n").map((t, k) => {
          const row = make("span", k === now ? "now" : ""), e = seen.find((x) => x.line === k), col = cursor?.[0] === k ? cursor[1] : -1;
          let i = 0;
          const upTo = (end, tag) => { while (i < end) { if (i === col) { row.append(make("em", "", t[i] ?? " ")); i++; continue; } const stop = col > i && col < end ? col : end; row.append(tag ? make(tag, "", t.slice(i, stop)) : t.slice(i, stop)); i = stop; } };
          if (e) { upTo(e.from); upTo(e.to, "u"); }
          upTo(t.length); if (col >= t.length) row.append(make("em", "", " "));
          return row;
        }));
        p.tag.hidden = !seen.length; setText(p.tag, seen[0]?.text ?? ""); p.box.classList.toggle("bad", seen.length > 0);
        p.input.setAttribute("aria-invalid", seen.length > 0);
      }
      const state = run ? n.state : "REST";
      p.input.readOnly = run;
      if (p.input.value !== text) p.input.value = text;
      p.box.classList.toggle("work", state === "WORK");
      setText(p.regs[0], n.hand); setText(p.regs[1], `(${n.shelf})`); setText(p.regs[2], n.same ?? "NONE"); setText(p.regs[3], state);
      setText(p.sum[0], state); setText(p.sum[1], n.hand);
    }
    for (const a of parts.arrows) {
      const s = run ? m.arrow(a.n.feed === undefined ? m.nodes[a.n.i] : m.inputs[a.n.feed], a.side) : "empty", full = typeof s === "object", key = full ? `=${s.value}` : s;
      if (a.now === key) continue;
      a.now = key; a.e.hidden = s === "none"; a.e.className = `arrow ${a.side} ${full ? "full" : "empty"}`;
      a.path.setAttribute("d", ARROWS[full ? "full" : "empty"][a.side]); setText(a.b, full ? s.value : "");
    }
    for (const l of parts.lists) {
      const f = l.kind === "in" ? m.inputs[l.k] : m.outputs[l.k], values = l.kind === "in" ? f.values : l.kind === "want" ? f.want : f.got;
      const key = `${values.join()}|${l.kind === "in" ? f.i : 0}|${run}`;
      if (l.key === key) continue;
      l.key = key;
      while (l.rows.length < values.length) { const r = make("div"); l.col.append(r); l.rows.push(r); }
      l.rows.forEach((r, i) => { setText(r, values[i] ?? ""); r.className = i >= values.length || !run ? "" : l.kind === "in" ? (i < f.i ? "past" : i === f.i ? "next" : "") : l.kind === "got" && values[i] !== f.want[i] ? "bad" : ""; });
    }
    if (parts.cloth && (parts.version !== m.picture.version || parts.machine !== m)) { parts.version = m.picture.version; parts.machine = m; stain(parts.cloth, m.picture.cells); }
    const lines = message ?? (run ? [`STEP ${m.steps}`, "WHITE WORKS, GREY WAITS"] : c.free && typed ? ["ON THE KEYS:", typed] : c.lesson !== undefined ? lesson() : c.tip ?? []);
    if (run && c.free && !message) lines[0] = `STEP ${m.steps}   KEYS: ${typed || "-"}`;
    setText($("say"), lines.join("\n"));
    const on = { stop: "stop", pause: "step", play: "play", fast: "fast" }[bench.mode];
    for (const b of ["stop", "step", "play", "fast"]) { $(`run-${b}`).classList.toggle("on", b === on); $(`run-${b}`).setAttribute("aria-pressed", b === on); }
    const step = bench.running ? "PAUSE" : "STEP", s = $("run-step");
    if (s.dataset.is !== step) { s.dataset.is = step; s.querySelector("path").setAttribute("d", ICONS[step]); setText(s.querySelector("span"), step); }
    if (opened !== null) {
      const n = m.nodes[opened];
      $("sheet").querySelectorAll("[data-side]").forEach((b) => { const side = b.dataset.side, to = m.beside(n, side), out = run && to && !to.kind?.startsWith("cut") ? m.arrow(n, side) : null, into = run && to && to.kind !== "cut" ? m.arrow(to, BACK[side]) : null, v = [out, into].find((x) => x && typeof x === "object"); setText(b, v ? `${side} ${v.value}` : side); });
      setText($("sheet").querySelector(".help"), lines.join("\n")); $("sheet").querySelector(".help").style.whiteSpace = "pre-line";
    }
  }
  function draw() { stale = false; if (view === "start") drawStart(); if (view === "bench" && parts) drawBench(); }

  /** Moves the clock. The page calls it on every frame, captures by hand. */
  function step(ms) {
    clock += ms / 1000;
    if (view === "start") { drawStart(); if (clock >= (calm.matches ? 5 : 8.8) && !frozen) leaveStart(); }
    if (view === "bench" && !closing) {
      const before = bench.machine.steps, fast = bench.mode === "fast";
      bench.tick(ms / 1000);
      if (bench.machine.steps !== before) { if (!fast) noises.shuttle(bench.machine.steps); if (!fast || clock - lastDraw > (calm.matches ? .5 : 1 / 15) || !bench.running) again(); }
    }
    if (stale) { lastDraw = clock; draw(); }
  }
  let last = 0;
  requestAnimationFrame(function loop(t) { if (!frozen) step(Math.min(100, t - (last || t))); last = t; requestAnimationFrame(loop); });

  /* ---- handbook ---- */
  function book() {
    const v = $("view-book"), box = (x, w, parts) => { const b = put(make("div", "box"), x, 0, w); b.style.top = ""; for (const [title, body] of parts) { b.append(make("h3", "", title)); if (typeof body === "string") b.append(make("p", "", narrow.matches ? body.replace(/([^\n])\n(?=[^\n])/g, "$1 ") : body)); else { const dl = make("dl"); for (const [k, t] of body) { const d = make("div"); d.append(make("dt", "", k), make("dd", "", narrow.matches ? t.replace(/\n/g, " ") : t)); dl.append(d); } b.append(dl); } } return b; };
    v.replaceChildren(make("h2", "title", "- HANDBOOK OF THE LOOM -"),
      box(25, 420, [
        ["THE LOOM", "TWELVE NODES WORK IN STEP. ON EACH STEP A NODE\nDOES ONE LINE, OR WAITS. AFTER THE LAST LINE IT\nGOES BACK TO THE FIRST.\n\nA NODE HAS ROOM FOR 15 LINES OF 19 LETTERS, AND\nFOR TWO NUMBERS, FROM -999 TO 999."],
        ["WHAT A NODE HAS", [["HAND", "THE NUMBER IT WORKS WITH"], ["SHELF", "A NUMBER PUT ASIDE. ONLY KEEP\nAND TRADE REACH IT"], ["SIDE", "THE SIDE THAT SOME FOUND LAST"], ["NOW", "WORK: IT DOES A LINE\nTAKE: IT WAITS FOR A NUMBER\nGIVE: IT WAITS FOR SOMEBODY TO\nTAKE ITS NUMBER\nREST: IT HAS NO LINES"]]],
        ["THE NEIGHBOURS", "A NUMBER GOES FROM A NODE TO THE NEXT ONE BY\nHAND: ONE PASSES IT, THE OTHER TAKES IT. WHO\nCOMES FIRST WAITS. IF ALL WAIT, THE LOOM STOPS."],
        ["A FULL ARROW", [["28", "A NUMBER THAT SOMEBODY GIVES"], ["?", "SOMEBODY WAITS TO TAKE ONE"]]],
      ]),
      box(463, 440, [
        ["THE WORDS", [
          ["PASS A, B", "TAKE A NUMBER FROM A, LEAVE IT\nIN B"], ["PLUS A", "ADD A TO HAND"], ["LESS A", "TAKE A AWAY FROM HAND"], ["FLIP", "7 BECOMES -7"], ["KEEP", "COPY HAND TO SHELF"], ["TRADE", "SWAP HAND AND SHELF"], ["WAIT", "DO NOTHING FOR ONE STEP"],
          ["GO TOP", "GO ON AT THE LINE TOP:"], ["IFZ TOP", "GO THERE IF HAND IS ZERO"], ["IFN TOP", "GO THERE IF IT IS NOT ZERO"], ["IFP TOP", "GO THERE IF IT IS OVER ZERO"], ["IFM TOP", "GO THERE IF IT IS UNDER ZERO"], ["HOP A", "JUMP A LINES DOWN, OR UP IF A IS\nUNDER ZERO"]]],
        ["A AND B CAN BE", [["UP DOWN", ""], ["LEFT RIGHT", "THE NEIGHBOUR ON THAT SIDE"], ["HAND", "THE NUMBER IN HAND"], ["SOME", "WHOEVER IS READY FIRST"], ["SAME", "THE SIDE THAT SOME FOUND"], ["VOID", "ZERO. WHAT GOES IN IS LOST"], ["28", "A NUMBER, ONLY FOR A"]]],
        ["AND ALSO", [["TOP:", "A NAME FOR THE NEXT LINE"], ["# TEXT", "A REMARK FOR PEOPLE"], ["! PASS A, B", "THE LOOM STOPS BEFORE THIS LINE"]]],
      ]),
      box(921, 420, [
        ["OTHER NODES", [["SPOOL", "HOLDS 15 NUMBERS. PASS ONE TO\nIT, TAKE ONE FROM IT: THE LAST\nONE ON IS THE FIRST ONE OFF"], ["IN RED", "BROKEN. NOTHING GOES THROUGH.\nSOMEBODY LEFT NOTES INSIDE"]]],
        ["CLOTH", "A CLOTH TAKES X, THEN Y, THEN COLOURS THAT GO\nTO THE RIGHT, AND A NUMBER UNDER ZERO TO END.\n0, 0 IS THE TOP LEFT CORNER."],
        ["COLOURS", [["0  1  2", "BLACK, DARK GREY, LIGHT GREY"], ["3  4", "WHITE, RED"]]],
        ["TO RUN IT", [["STOP    ESC", "BACK TO WRITING"], ["STEP    F7", "ONE STEP. PAUSE WHILE IT RUNS"], ["PLAY    F8", "12 STEPS A SECOND"], ["FAST    F9", "1600 STEPS A SECOND"], ["CTRL ARROW", "THE NEXT NODE ON THAT SIDE"]]],
        ["A CARD IS MENDED", "WHEN ALL THAT COMES OUT IS RIGHT, WITH THIS\nLIST AND WITH TWO MORE. FEWER STEPS, NODES AND\nLINES ARE BETTER. THE CARDS SHOW YOUR OWN\nRESULTS, NOBODY ELSE'S."],
      ]));
  }

  /* ---- keys, size, start ---- */
  document.addEventListener("keydown", (e) => {
    const tab = { F1: "start", F2: "cards", F3: "bench", F4: "book" }[e.key], go = { F7: "STEP", F8: "PLAY", F9: "FAST" }[e.key];
    if (tab) { e.preventDefault(); show(tab); return; }
    if (e.target.closest?.(".site-bar, details")) return;
    if (closing) { if (e.key === "Escape") { e.preventDefault(); closeWindow(); } else if (e.key === "Tab") { const b = [...$("window").querySelectorAll("button")]; e.preventDefault(); b[(b.indexOf(document.activeElement) + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); } return; }
    if (view === "start") { if (!e.ctrlKey && !e.altKey && !e.metaKey && !["Tab", "Shift", "Control", "Alt", "Meta"].includes(e.key)) { e.preventDefault(); leaveStart(); } return; }
    if (view === "bench" && go) { e.preventDefault(); if (!e.repeat || go === "STEP") run(go); return; }
    if (e.key === "Escape") {
      e.preventDefault();
      if (view === "book") show(cameFrom);
      else if (view === "bench") { if (bench.mode !== "stop") { run("STOP"); if (!narrow.matches) goTo(active ?? firstNode()); } else if (opened !== null) shut(); else show("cards"); }
    }
    if (view === "bench" && bench.card.free && !e.ctrlKey && !e.metaKey && !e.altKey && !document.activeElement?.closest?.(".node") && /^\d$/.test(e.key)) press(e.key);
    if (view === "cards" && e.key.startsWith("Arrow")) {
      const at = Number(document.activeElement?.closest?.(".tile")?.dataset.i ?? NaN), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[e.key];
      if (Number.isNaN(at)) return;
      e.preventDefault();
      for (let i = at + d; i >= 0 && i < CARDS.length; i += d) { const b = $("rack").children[i].querySelector("button"); if (b) { b.focus(); return; } }
    }
  });
  $("view-start").addEventListener("click", leaveStart);
  for (const v of ["start", "cards", "bench", "book"]) $(`tab-${v}`).onclick = () => show(v);
  $("sound").onclick = () => { sound = !sound; $("sound").setAttribute("aria-pressed", sound); noises.press(); };
  $("grid").addEventListener("pointerdown", (e) => { const i = e.target.closest?.(".node.exec")?.dataset.i; if (i && bench.mode !== "stop" && !narrow.matches) { message = ["PRESS STOP TO WRITE IN A NODE"]; again(); } });

  function size() {
    const w = document.documentElement.clientWidth, bar = document.querySelector(".site-bar").offsetHeight, root = document.documentElement.style;
    // Under the buttons the plane is empty, so 752 px of its height are enough; near 1 it stays at 1, dot for dot.
    let z = Math.max(.72, Math.min(w / 1366, (innerHeight - bar) / 752));
    if (z > .97 && z < 1.08 && w >= 1366) z = 1;
    root.setProperty("--z", z.toFixed(4)); root.setProperty("--gz", (Math.min(w - 16, 760) / 979).toFixed(4)); root.setProperty("--pz", Math.min(1.4, (w - 16) / 299).toFixed(3)); root.setProperty("--oz", Math.min(2.4, (w - 20) / 211).toFixed(3));
    again();
  }
  addEventListener("resize", size);
  narrow.addEventListener("change", () => { shut(); book(); size(); });

  window.TELER = { bench, show, step, draw, openCard, openWindow, red, freeze: () => { frozen = true; }, get view() { return view; }, get opened() { return opened; }, get active() { return active; }, focus: goTo, set clock(t) { clock = t; }, noise, CARDS };
  const face = new FontFace("Teler", LETTERS.font("Teler").buffer);
  document.fonts.add(face);
  book(); size(); show("start", false);
  face.load().then(again);
})();
