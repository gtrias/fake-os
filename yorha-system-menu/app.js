"use strict";
/* SARGIT: the page. The rules are in core.js and knots.js, the drawings in scene.js and knotview.js. */
(() => {
  const $ = (id) => document.getElementById(id), { CHIPS, KINDS, KIND_NAMES, PARTS, PART_NAMES, ITEMS, TOOLS, ARCHIVE } = CORE, KEEP = "sargit";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEEP)); } catch { return null; } };
  let G = CORE.create(load()), S = G.S;
  const save = () => { try { localStorage.setItem(KEEP, JSON.stringify(S)); } catch { /* private window: the visit is not kept */ } };
  const stage = $("stage"), menu = $("menu"), world = $("world"), view = $("view"), pen = view.getContext("2d");
  const wants = matchMedia("(prefers-reduced-motion: reduce)"); let still = null;   /* null: as the system asks */
  const calm = () => still ?? wants.matches;
  const tint = { system: "#827a62", stitch: "#c0957c", hem: "#c4b490", help: "#ece0ac", part: "#f4efdc" };
  const KIND_COLOR = (k) => `--kind:${tint[k]}`;
  let mode = "boot", held = false;   /* held: captures stop the clock */

  /* ---- sound: a few plucked threads, off until asked ---- */
  let audio = null, loud = false;
  function tone(f, at = 0, len = .12, gain = .05, type = "triangle") {
    if (!loud) return; const t = audio.currentTime + at, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
  }
  const SOUND = { move: () => tone(880, 0, .05, .025), ok: () => { tone(660); tone(990, .05); }, back: () => tone(440, 0, .1), no: () => tone(150, 0, .18, .06, "square"), letter: () => tone(1500 + Math.random() * 500, 0, .02, .008, "square"), cut: () => { for (let i = 0; i < 9; i++) tone(300 + i * 130, i * .028, .07, .025); }, hit: () => tone(110, 0, .3, .1, "sawtooth"), stitch: () => tone(1250, 0, .03, .012), node: () => { tone(523, 0, .4); tone(784, .08, .5); }, burst: () => tone(200, 0, .2, .07, "square"), won: () => [392, 494, 587, 784].forEach((f, i) => tone(f, i * .1, .9, .05)), lost: () => [330, 262, 196].forEach((f, i) => tone(f, i * .16, .6, .05)) };
  $("sound").onclick = () => { loud = !loud; if (loud) { audio = audio || new AudioContext(); audio.resume(); SOUND.ok(); } $("sound").setAttribute("aria-pressed", loud); if (mode === "menu" && at.tab === "system") draw(); };

  /* ---- words that settle letter by letter, with a wrong last letter ---- */
  let settling = [];
  function settle(node, text, late = 0, each = .035) { if (calm()) { node.textContent = text; return; } node.textContent = ""; settling = settling.filter((s) => s.node !== node); settling.push({ node, text, start: clock + late, each, n: -1 }); }
  function settleStep() {
    settling = settling.filter((s) => {
      const n = Math.floor((clock - s.start) / s.each); if (n < 0 || n === s.n) return true; s.n = n;
      if (n >= s.text.length) { s.node.textContent = s.text; return false; }
      s.node.textContent = s.text.slice(0, n) + (s.text[n] === " " ? " " : s.text[Math.floor(Math.random() * Math.min(s.text.length, n + 2))]); if (s.each > .04) SOUND.letter(); return true;
    });
  }

  /* ---- menu ---- */
  const TABS = ["field", "duties", "stores", "tools", "chips", "archive", "system"];
  const at = { tab: "field", row: null, level: "tabs" }; let pop = null, sort = 0, marks = true, tornUntil = 0;
  const li = (x) => String(x).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  $("tabs").innerHTML = TABS.map((t, i) => `<button type="button" class="tab" role="tab" id="tab-${t}" data-tab="${t}" aria-controls="cols" style="--i:${i}">${SCENE.svg(SCENE.ICONS[t])}<span>${t.toUpperCase()}</span></button>`).join("");
  for (const b of $("tabs").children) b.setAttribute("aria-label", b.dataset.tab);
  const go = (d) => {   /* do the next thing of the errand */
    if (d.go.knot !== undefined) return brief(d.go.knot);
    if (d.go.out) return leave();
    openTab(d.go.tab, d.go.row);
  };
  const LISTS = {
    field: { say: "The orchard, and what comes next.", rows: () => { const n = G.next(); return [{ id: "next", name: n ? "Do the next thing" : "Rest", help: n ? `${n.name}.` : "Everything is done. Look around as long as you like.", verb: "OK", run: () => (n ? go(n) : leave()) }, { id: "out", name: "Go outside", help: "Close the menu and see Tack.", verb: "Go", run: leave }, { id: "marks", name: "Marks on the map", value: marks ? "On" : "Off", help: "Show the holes of the net on the map.", verb: "Change", run: () => { marks = !marks; draw(); } }]; } },
    duties: { sub: "What is left to do", say: "What is done, and what is left.", rows: () => G.duties().map((d) => ({ id: d.id, name: d.name, value: d.done ? "Done" : "", off: d.off, icon: d.done ? "dot" : "square", help: d.off ? "Something else comes first." : d.done ? "Done." : d.text, verb: d.verb, run: () => (d.off ? no("Something else comes first.") : d.done && d.go.knot === undefined ? no("That is done already.") : go(d)) })) },
    stores: { sub: "Everything", say: "Things that Tack keeps.", rows: () => ITEMS.map((i) => ({ id: i.id, name: i.name, value: S.stores[i.id], icon: "item", off: !S.stores[i.id], help: i.use && S.stores[i.id] ? "You can use this." : i.text, verb: i.use ? "Use" : "Look", run: () => (i.use && S.stores[i.id] ? popup([["Use", () => useItem(i.id)], ["Keep", () => {}]]) : no("There is nothing to do with it. It is good to have.")) })) },
    tools: { sub: "The working hand", say: "What Tack holds in a knot.", rows: () => TOOLS.map((t) => ({ id: t.id, name: t.name, icon: "tool", value: S.tool === t.id ? "In hand" : "", help: `${t.note}.`, verb: "Take", run: () => { if (S.tool === t.id) return no("It is in the hand already."); S.tool = t.id; save(); SOUND.ok(); draw(); tell(`${t.name} in the hand.`); } })) },
    chips: { sub: "What fits in the column", say: "The column holds only so much.", rows: chipRows },
    archive: { sub: "Work log and letters", say: "The past of Tack, as far as it is kept.", rows: () => ARCHIVE.map((e) => (e.group ? { group: e.group } : { id: e.id, name: G.open(e) ? e.name : "Not readable yet", icon: "square", off: !G.open(e), fresh: G.open(e) && !S.read.includes(e.id), help: G.open(e) ? "Select a page to read it." : e.needs === "done" ? "Nothing here yet." : `Needs its part plugged in: ${PART_NAMES[e.needs]}.`, verb: "Read", run: () => { if (!G.open(e)) return no(e.needs === "done" ? "Nothing here yet." : `Needs its part plugged in: ${PART_NAMES[e.needs]}.`); const n = G.next(); G.read(e.id); save(); SOUND.ok(); draw(); if (n && n.id === "read" && e.id === "last") tell("Read. Next: undo the first knot."); else tell("Read."); } })) },
    system: { say: "How this visit goes.", rows: () => [
      { id: "easy", name: "Easy mending", value: S.easy ? "On" : "Off", help: "Knots without a clock: slower, softer, and the hand stitches by itself.", verb: "Change", run: () => { S.easy = !S.easy; save(); SOUND.ok(); draw(); } },
      { id: "sound", name: "Sound", value: loud ? "On" : "Off", help: "Small plucked threads.", verb: "Change", run: () => $("sound").click() },
      { id: "calm", name: "Movement", value: calm() ? "Still" : "Full", help: "Still: no cuts, no letters that settle, nothing that shakes.", verb: "Change", run: () => { still = !calm(); stage.classList.toggle("calm", calm()); SOUND.ok(); draw(); } },
      { id: "wake", name: "Start Tack up again", help: "Goes over the whole machine. All the hold comes back.", verb: "Start", run: () => { S.hold = 100; save(); bootUp(); } },
      { id: "fault", name: "Show a fault", help: "How the menu looks when a knot goes wrong. It passes.", verb: "Show", run: () => tear(4) },
      { id: "new", name: "Begin from nothing", help: "Forget this visit: the knots, the chips, the net.", verb: "Begin", run: () => ask("BEGIN FROM NOTHING", ["Everything done in this visit is forgotten."], [["Yes", () => { G = CORE.create(); S = G.S; expose(); save(); bootUp(); }], ["No", null]], 1) },
    ] },
  };
  const ORDERS = ["Plugged in", "Kind", "Size"];
  function chipRows() {
    const own = CHIPS.filter((c) => S.own.includes(c.id)), kind = (c) => KINDS.indexOf(c.kind);
    own.sort((a, b) => (S.fresh.includes(b.id) - S.fresh.includes(a.id)) || (sort === 0 ? G.has(b.id) - G.has(a.id) || kind(a) - kind(b) : sort === 1 ? kind(a) - kind(b) : b.size - a.size));
    return [{ id: "sort", name: `Sort: ${ORDERS[sort]}`, icon: "sort", help: "Change the order of the list.", verb: "Change", run: () => { sort = (sort + 1) % 3; draw(); } }, ...own.map((c) => { const on = G.has(c.id), over = G.used() + c.size - S.shelf; return { id: c.id, chip: c, name: c.name, icon: "chip", value: `[${c.size}]`, on, fresh: S.fresh.includes(c.id), help: c.text + (!on && over > 0 ? ` It does not fit: ${over} too many.` : ""), verb: on ? "Take out" : "Plug in", run: () => plug(c.id) }; })];
  }
  const rowsNow = () => LISTS[at.tab].rows();
  const rowNow = () => rowsNow().find((r) => r.id === at.row) || rowsNow().find((r) => r.id);

  function status() {
    const s = G.stats(), b = s.base, up = (v, w) => { const d = Math.round((v - w) * 10) / 10; return d ? `<i>${d > 0 ? "+" : "−"}</i><i class="new">${Math.abs(d)}</i>`.replace("−", "-") : ""; };
    const line = (y, k, v) => `<div style="--y:${y}"><dt>${k}</dt><dd>${v}</dd></div>`;
    return `<section class="panel end" aria-label="Condition"><header>Condition</header><dl class="stat">${line(5, "Tack", `Day: ${S.done ? "1,418" : "1,417"}`)}<hr style="--y:50">${line(60, "Thread (m):", (9400 - 640 * S.gaps.length).toLocaleString("en"))}${line(98, "Holes:", 5 - S.gaps.length)}<div style="--y:137"><dt>Hold:</dt><span class="gauge" style="--v:${S.hold}%"></span><dd>${S.hold}/ 100</dd></div><hr style="--y:181">${line(191, "Stitches (1 s):", b.rate.toFixed(1) + up(1 / s.every, b.rate))}${line(229, "Cost of a hit:", b.cost + up(s.cost, b.cost))}${line(268, "Clock (s):", b.clock + up(s.clock, b.clock))}${line(306, "Weather (%):", b.speed + up(s.slow * 100, b.speed))}</dl><div class="knots" aria-hidden="true">${Array.from({ length: 11 }, (_, i) => `<i class="${i < G.knots() ? "on" : ""}"></i>`).join("")}</div><p class="foot">${G.knots() ? `${G.knots()} KNOT${G.knots() > 1 ? "S" : ""}` : "NO KNOTS"}</p></section>`;
  }
  const listing = (rows, cls = "panel list") => `<section class="${cls}"><ul class="rows">${rows.map((r, i) => (r.group ? `<li class="group" style="--i:${i}">${r.group}</li>` : `<li style="--i:${i}"><button type="button" class="row${r.chip ? " chip" : ""}${r.on ? " in" : ""}" data-row="${r.id}" ${r.off ? 'aria-disabled="true"' : ""} ${r.chip ? `aria-pressed="${r.on}" style="${KIND_COLOR(r.chip.kind)}"` : ""} aria-label="${li(r.name)}${r.value === undefined || r.value === "" ? "" : ", " + r.value}">${SCENE.svg(SCENE.ICONS[r.icon])}<span class="t">${li(r.name)}</span>${r.fresh ? "<em>NEW</em>" : ""}${r.on ? '<span aria-hidden="true">·</span>' : ""}<b>${r.value ?? ""}</b></button></li>`)).join("")}</ul><div class="scroll" aria-hidden="true"><i></i></div></section>`;
  const plain = (rows) => rows.map((r, i) => `<button type="button" class="plain" data-row="${r.id}" style="--i:${i}" aria-label="${li(r.name)}${r.value ? ", " + r.value : ""}">${SCENE.svg(SCENE.ICONS.square)}<span class="t">${li(r.name)}</span><b>${r.value ?? ""}</b></button>`).join("");
  const doIt = (r) => (r.off ? "" : `<button type="button" class="do" data-do="1">${r.verb}</button>`);

  function detail() {
    const r = rowNow(), box = $("detail"); if (!r) return; let html = "";
    if (at.tab === "duties") { const d = G.duties().find((x) => x.id === r.id); html = `<header>${li(d.name)}</header><div class="frame">${SCENE.svg(SCENE.ICONS[d.go.knot !== undefined ? "chip" : d.go.out ? "tools" : d.go.tab])}</div><div class="about"><p>${li(d.text)}</p></div>${d.done && d.go.knot === undefined ? "" : doIt({ ...r, verb: d.done ? "Undo it again" : d.verb })}<p class="held">${d.done ? "Done" : d.off ? "Later" : "Now"}</p>`; }
    if (at.tab === "stores") { const i = ITEMS.find((x) => x.id === r.id); html = `<header>${i.name}</header><div class="frame">${SCENE.svg(SCENE.THINGS[i.id], 200)}</div><div class="about"><p>${i.text}</p></div><p class="held">Kept: ${S.stores[i.id]}/${i.max}</p>`; }
    if (at.tab === "tools") { const t = TOOLS.find((x) => x.id === r.id); html = `<header><span>${t.name}</span><span>${S.tool === t.id ? "In hand" : ""}</span></header><div class="frame">${SCENE.svg(SCENE.THINGS[t.id], 200)}</div><div class="about"><p>${t.text}</p><p>${t.note}.</p></div>${S.tool === t.id ? "" : doIt({ verb: "Take" })}`; }
    if (at.tab === "archive") { const e = ARCHIVE.find((x) => x.id === r.id), can = G.open(e); html = `<header><i></i>${can ? e.name : "Not readable yet"}</header><canvas class="art" width="488" height="488" role="img" aria-label="${can ? "Drawing: " + e.name : "Nothing to see yet"}"></canvas><div class="words" tabindex="-1">${can ? e.text.map((p) => `<p>${li(p)}</p>`).join("") : `<p>${li(r.help)}</p>`}</div>`; }
    if (box) { box.innerHTML = html; const art = box.querySelector(".art"); if (art) { const e = ARCHIVE.find((x) => x.id === r.id); SCENE.picture(art.getContext("2d"), G.open(e) ? e.art : "locked", S); } }
    if (at.tab === "chips") column(r.chip);
    if (at.tab === "tools") $("facts").innerHTML = `<p>${TOOLS.find((t) => t.id === S.tool).note}.</p><p>Stitches a second: ${(1 / G.stats().every).toFixed(1)}</p><p>Weight of a stitch: ${Math.round(G.stats().weight * 100)}</p><p>Lines at once: ${G.stats().fan}</p>`;
    say(at.level === "tabs" ? LISTS[at.tab].say : r.help, at.level === "tabs" ? "Open" : r.verb);
  }
  function column(look) {
    const total = S.shelf + (S.stores.reel ? CORE.REEL : 0), pc = (n) => n / total * 100, inn = G.column(); let y = 0, html = "";
    const strip = (c, cls) => { html += `<div class="strip k-${c.kind} ${cls}" data-chip="${c.id}" title="${c.name}" style="${KIND_COLOR(c.kind)};top:${pc(y)}%;height:${pc(c.size)}%"></div>`; };
    for (const c of inn) { strip(c, look && look.id === c.id ? "look" : ""); y += c.size; }
    if (look && !G.has(look.id)) { const fits = G.used() + look.size <= S.shelf; y = fits ? G.used() : S.shelf - look.size; strip(look, `look ghost ${fits ? "" : "over"}`); }
    if (S.stores.reel) html += `<div class="strip shut" style="height:${pc(CORE.REEL)}%">${SCENE.svg('M4 4l16 16M20 4 4 20').replace('fill="currentColor"', 'fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="5 3"')}</div>`;
    $("column").innerHTML = html; $("note").innerHTML = `<p aria-live="polite">Places used : ${G.used()}/${S.shelf}</p>`;
  }
  function say(text, verb) {
    const garbled = clock < tornUntil && !calm() ? Array(6).fill(text.split(" ").slice(0, 2).join(" ")).join(" ") : text;
    if ($("help").textContent !== garbled) $("help").textContent = garbled;
    const side = at.level === "tabs"; $("keys").innerHTML = `<span><kbd>${side ? "A" : "W"}</kbd><kbd>${side ? "D" : "S"}</kbd> Choose</span><button type="button" data-key="Enter" tabindex="-1"><kbd>Enter</kbd> ${verb}</button><button type="button" data-key="Escape" tabindex="-1"><kbd>Esc</kbd> ${side ? "Close" : "Back"}</button>`;
  }
  const tell = (text) => { $("help").textContent = text; $("live").textContent = text; };
  const no = (text) => { SOUND.no(); tell(text); };

  function draw(enter = false, late = 0) {
    const tab = at.tab, L = LISTS[tab], rows = L.rows(), top = menu.querySelector(".rows")?.scrollTop || 0, had = menu.contains(document.activeElement);
    if (!rows.some((r) => r.id === at.row)) at.row = rows.find((r) => r.id).id;
    for (const b of $("tabs").children) { const on = b.dataset.tab === tab; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; b.classList.toggle("here", on && at.level === "tabs"); }
    const n = G.next(), box = $("cols"); let html = "";
    if (tab === "field") html = plain(rows) + `<canvas class="map" id="map" width="1132" height="574" role="img" aria-label="Map of the terraces with five holes of the net"></canvas><div class="place"><p>Ninth terrace</p><h3>${SCENE.svg(SCENE.ICONS.field)}${li(n ? n.name : "Nothing is left to do")}</h3><p>${li(n ? { read: "Something happened to Tack.", net: "Five holes, and hail in the west." }[n.id] || (n.go.knot !== undefined ? "It has to be undone from inside." : "Make room for it in the column.") : "The net is closed. Nell knows.")}</p></div>`;
    else if (tab === "system") html = plain(rows) + status();
    else if (tab === "chips") html = listing(rows) + `<div class="column" aria-hidden="true"><div id="column"></div></div>` + status();
    else if (tab === "archive") html = listing(rows) + `<section class="panel wide" id="detail" aria-live="polite"></section>`;
    else if (tab === "tools") { const t = TOOLS.find((x) => x.id === S.tool); html = `<div class="hand"><span>In the working hand</span><span>${SCENE.svg(SCENE.ICONS.tool)}${t.name}</span></div><section class="panel facts" id="facts"></section>` + listing(rows, "panel mid listed") + `<section class="panel end" id="detail" aria-live="polite"></section>`; }
    else html = listing(rows) + `<section class="panel mid" id="detail" aria-live="polite"></section>` + status();
    box.className = "cols" + (tab === "tools" ? "" : " barred"); box.style.setProperty("--bar", tab === "field" ? 205 : tab === "system" ? 436 : 575); box.setAttribute("aria-labelledby", "tab-" + tab); box.innerHTML = html;
    $("note").innerHTML = tab === "chips" || tab === "field" ? "" : n ? `<button type="button" id="goal" aria-label="Next: ${li(n.name)}">Next: ${li(n.name.replace("Undo the knot: ", "the knot in ").replace("Plug in: ", "plug in "))}<b aria-hidden="true">→</b></button>` : "<p>Nothing is left to do</p>";
    $("title-read").textContent = `${tab}${L.sub ? ", " + L.sub : ""}`;
    if (enter && !calm()) { box.classList.add("enter"); box.style.setProperty("--late", `${late}s`); settle($("big"), tab.toUpperCase(), late, .05); if (L.sub) settle($("sub"), "-" + L.sub, late + .25, .03); else settle($("sub"), "", 0); box.querySelectorAll(".t").forEach((t, i) => settle(t, t.textContent, late + .35 + Math.min(i, 9) * .05)); }
    else { settling = settling.filter((s) => s.node === $("big") || s.node === $("sub")); if (!settling.length || calm()) { $("big").textContent = tab.toUpperCase(); $("sub").textContent = L.sub ? "-" + L.sub : ""; } }
    if (tab === "field") SCENE.map($("map").getContext("2d"), S, clock, marks);
    const list = menu.querySelector(".rows"); if (list) { list.scrollTop = top; list.onscroll = thumb; thumb(); }
    mark(); detail(); if (had) focus();
  }
  function thumb() { const l = menu.querySelector(".rows"), i = menu.querySelector(".scroll i"); if (!l || !i) return; const k = l.clientHeight / l.scrollHeight; i.style.display = k > .99 ? "none" : ""; i.style.height = k * 100 + "%"; i.style.top = l.scrollTop / l.scrollHeight * 100 + "%"; }
  const nodeOf = () => (at.level === "tabs" ? $("tab-" + at.tab) : menu.querySelector(`[data-row="${at.row}"]`));
  const mark = () => { for (const b of $("cols").querySelectorAll("[data-row]")) b.classList.toggle("here", at.level === "rows" && b.dataset.row === at.row); $("tab-" + at.tab).classList.toggle("here", at.level === "tabs"); };
  function focus() { const n = nodeOf(); if (n && document.activeElement !== n) n.focus({ preventScroll: matchMedia("(max-width: 820px)").matches && at.level === "tabs" }); }
  function openTab(tab, row, level = row ? "rows" : at.level) { closePopup(); const other = tab !== at.tab; at.tab = tab; at.level = level; at.row = row || (other ? null : at.row); menu.querySelector(".rows")?.scrollTo(0, 0); draw(other, .1); focus(); SOUND.move(); if (row) nodeOf().scrollIntoView({ block: "nearest" }); }
  function stepRow(d) { const ids = rowsNow().filter((r) => r.id).map((r) => r.id), i = ids.indexOf(at.row) + d; if (i < 0) { at.level = "tabs"; mark(); detail(); return focus(); } if (i < ids.length) { at.row = ids[i]; focus(); SOUND.move(); } }
  menu.addEventListener("focusin", (e) => {
    const b = e.target.closest("[data-row], .tab"); if (!b || !popupClosed()) return;
    if (b.dataset.tab) { if (at.level !== "tabs") { at.level = "tabs"; mark(); detail(); } }
    else if (at.level !== "rows" || at.row !== b.dataset.row) { at.level = "rows"; at.row = b.dataset.row; mark(); detail(); }
  });
  menu.addEventListener("click", (e) => {
    const b = e.target.closest("button, .strip"); if (!b) return;
    if (b.dataset.tab) return b.dataset.tab === at.tab ? (at.level = "tabs", mark(), detail(), focus()) : openTab(b.dataset.tab, null, "tabs");
    if (b.dataset.chip) { at.level = "rows"; at.row = b.dataset.chip; mark(); detail(); return focus(); }
    if (b.dataset.row) { at.level = "rows"; at.row = b.dataset.row; mark(); detail(); focus(); rowNow().run(); if (narrow() && at.tab === "archive") $("detail").scrollIntoView({ block: "start" }); return; }
    if (b.dataset.do) return rowNow().run();
    if (b.id === "goal") return go(G.next());
    if (b.dataset.key) return key(b.dataset.key);
  });

  const popupClosed = () => $("popup").hidden;
  function popup(list) {
    const p = $("popup"), r = nodeOf().getBoundingClientRect(), m = menu.getBoundingClientRect(); p.innerHTML = list.map(([t]) => `<button type="button" role="menuitem">${t}</button>`).join(""); p.hidden = false; pop = list; SOUND.ok();
    p.style.left = Math.min(r.right - m.left - 8, m.width - p.offsetWidth - 8) + "px"; p.style.top = Math.min(r.top - m.top, m.height - p.offsetHeight - 8) + "px";
    [...p.children].forEach((b, i) => { b.onclick = (e) => { e.stopPropagation(); closePopup(); list[i][1](); focus(); }; }); p.firstChild.focus(); say("What to do with it?", "OK");
  }
  function closePopup() { if (popupClosed()) return false; $("popup").hidden = true; pop = null; return true; }
  function useItem(id) { const got = G.use(id); if (!got) return no("There is no need. Tack holds well."); save(); SOUND.won(); draw(); tell(got); }
  function plug(id) {
    const got = G.toggle(id);
    if (got === "full") return no(`It does not fit: ${G.used() + G.chip(id).size - S.shelf} too many. Take something out first.`);
    if (got === "warn") return ask("OPERATING THREAD", ["Everything hangs from this chip. Without it, Tack stops, and this visit ends.", "Take it out?"], [["Yes", stopTack], ["No", null]], 1);
    save(); (got === "in" ? SOUND.ok : SOUND.back)(); at.row = id; draw(); tell(`${G.chip(id).name}: ${got === "in" ? "plugged in" : "taken out"}. ${S.shelf - G.used()} places are free.`);
  }

  /* ---- windows ---- */
  let answers = null, before = null;
  function ask(head, text, list, pick = 0) {
    before = document.activeElement; answers = list; $("ask-head").textContent = head; $("ask-text").innerHTML = text.map((p) => `<p>${li(p)}</p>`).join(""); $("answers").innerHTML = list.map(([t]) => `<button type="button">${t}</button>`).join("");
    [...$("answers").children].forEach((b, i) => (b.onclick = () => answer(i))); $("veil").hidden = $("dialog").hidden = false; $("answers").children[pick].focus(); SOUND.ok();
  }
  function answer(i) { const f = i < 0 ? null : answers[i][1]; answers = null; $("veil").hidden = $("dialog").hidden = true; if (stage.contains(before) && before.checkVisibility()) before.focus(); SOUND.back(); if (f) f(); }

  /* ---- going from one screen to another ---- */
  let phase = null;   /* the opening: { t, name } */
  function show(next) {
    mode = next; stage.dataset.mode = next; $("boot").hidden = next !== "boot"; $("stop").hidden = next !== "stop"; menu.hidden = next !== "menu"; world.hidden = !["out", "knot", "cut"].includes(next);
    for (const [id, on] of [["to-boot", next === "boot"], ["to-menu", next === "menu" || next === "cut"], ["to-out", next === "out"], ["to-knot", next === "knot"]]) $(id).setAttribute("aria-selected", on);
    $("acts").hidden = next !== "out"; $("holes").hidden = true; $("speech").hidden = true; $("caption").textContent = ""; $("sign").hidden = true; $("warning").hidden = true; world.classList.toggle("play", next === "knot"); $("hud").innerHTML = ""; menu.style.clipPath = ""; menu.classList.remove("bare", "opening"); closePopup(); if (answers) answer(-1); talkLeft = [];
    world.classList.toggle("grey", (next === "out" || next === "cut") && !G.has("sight"));
  }
  /** Opens the menu over the outside: lines, triangles, bands, tabs, panels. Times from the clip. */
  function openMenu(tab = at.tab, row = null, cut = true) {
    at.tab = tab; at.row = row; at.level = row ? "rows" : "tabs";
    if (!cut || calm()) { phase = null; show("menu"); draw(); return focus(); }
    show("cut"); stage.focus?.(); phase = { t: 0, name: "open" }; menu.classList.add("bare"); SOUND.cut();
  }
  function leave() { if (calm()) return goOut(); show("menu"); phase = { t: 0, name: "close" }; world.hidden = false; world.classList.toggle("grey", !G.has("sight")); fit(); SOUND.cut(); }
  function phaseStep(dt) {
    if (!phase) return; phase.t += dt; const t = phase.t, u = stage.clientWidth / 1920;
    if (phase.name === "close") { menu.hidden = false; menu.style.clipPath = SCENE.cutPath(1 - t / .25, Math.max(u, menu.clientHeight / 1080)); if (t >= .25) { phase = null; goOut(); } return; }
    if (t > .35 && menu.hidden) menu.hidden = false;
    if (t > .35 && t < .6) menu.style.clipPath = SCENE.cutPath((t - .35) / .25, Math.max(u, menu.clientHeight / 1080));
    if (t >= .62) { phase = null; const { tab, row } = at; show("menu"); at.tab = tab; at.row = row; menu.classList.add("opening"); draw(true, .47); focus(); setTimeout(() => menu.classList.remove("opening"), 900); }
  }
  function tear(s) { tornUntil = clock + s; menu.classList.add("torn"); if (!calm()) for (const t of menu.querySelectorAll(".tab span")) { const w = t.textContent; t.textContent = w.slice(1) + w[1]; } detail(); $("live").textContent = "A fault: the menu comes apart for a moment."; }
  function untear() { menu.classList.remove("torn"); tornUntil = 0; for (const b of $("tabs").children) b.querySelector("span").textContent = b.dataset.tab.toUpperCase(); if (mode === "menu") detail(); }

  /* ---- start-up: 18 lines, one each 0.9 s ---- */
  let boot = null;
  function bootUp() {
    show("boot"); const lines = G.boot(); boot = { t: 0, n: 0, lines }; $("lines").innerHTML = ""; $("skip").firstChild.textContent = "Skip ";
    if (calm()) { $("lines").innerHTML = lines.map((l) => `<li>${l}</li>`).join(""); $("lines").lastChild.className = "sum"; boot.n = 18; $("skip").firstChild.textContent = "Open the menu "; }
    if (!document.activeElement || document.activeElement === document.body || stage.contains(document.activeElement)) $("boot").focus({ preventScroll: true });
  }
  function bootStep(dt) {
    if (!boot) return; boot.t += dt; const n = Math.min(18, Math.floor(boot.t / .9) + (boot.t > .2 ? 1 : 0)); $("boot-sub").textContent = "- GOING OVER THE MACHINE" + ".".repeat(1 + Math.floor(boot.t * 2) % 3);
    while (boot.n < n) { const l = document.createElement("li"); $("lines").append(l); settle(l, boot.lines[boot.n++], 0, .032); if (boot.n === 18) l.className = "sum"; }
    if (!calm() && boot.t > 17.2) endBoot();
  }
  function endBoot() { boot = null; settling = []; openMenu(G.S.read.length ? at.tab : "field", null, true); }
  $("skip").onclick = endBoot;

  /* ---- outside ---- */
  const out = { t: 0, x: 1000, to: 1000, flip: false, sewing: 0, hail: 0, hole: -1 }; let talkLeft = [], sewingNow = false, warnTimer = 0;
  function goOut() { phase = null; sewingNow = false; show("out"); hud(); acts(); $("acts").querySelector("button").focus(); $("caption").textContent = G.has("sight") ? "" : "Tack cannot see this yet. The picture is what is left."; }
  function acts() {
    const n = G.next(), list = [["Talk", "T", talk], ["Open the menu", "M", () => openMenu("field")]]; if (G.ready() && !S.done) list.unshift(["Close the net", "N", startNet]);
    $("acts").innerHTML = list.map(([t, k]) => `<button type="button" data-letter="${k}">${t} <kbd>${k}</kbd></button>`).join(""); [...$("acts").children].forEach((b, i) => (b.onclick = list[i][2])); return n;
  }
  function hud() {
    let h = ""; const k = mode === "knot", hold = k ? K.hold : S.hold;
    if (G.has("gauge")) h += `<div class="hold ${hold <= 30 ? "low" : ""}"><i style="--v:${hold}%"></i><span>Hold: ${hold}</span></div>`;
    if (!k && G.has("wind")) h += `<div class="wind" id="wind" aria-hidden="true">${Array.from({ length: 19 }, (_, i) => `<i style="--h:${6 + Math.abs(Math.sin(i * 1.7)) * 12}px"></i>`).join("")}</div>`;
    h += `<p class="state">${k ? `Knot ${K.round + 1} of 3 : ${PART_NAMES[PARTS[K.round]]}` : S.done ? "Net : closed" : `Holes in the net : ${5 - S.gaps.length}`}</p>`;
    if (!k && G.has("map")) h += '<div class="corner" aria-hidden="true"><canvas width="244" height="244" id="corner"></canvas></div>';
    $("hud").innerHTML = h; if ($("corner")) SCENE.corner($("corner").getContext("2d"), S, out.x);
  }
  function talk(list) { talkLeft = Array.isArray(list) ? list : G.talk(); $("acts").hidden = $("holes").hidden = true; $("speech").hidden = false; speak(); $("speech").focus(); }
  function speak() { const [who, text] = talkLeft.shift(); $("who").textContent = who; settle($("said"), text, 0, .024); $("live").textContent = `${who ? who + ": " : ""}${text}`; SOUND.ok(); }
  $("speech").onclick = () => { if (settling.some((s) => s.node === $("said"))) { const s = settling.find((q) => q.node === $("said")); s.node.textContent = s.text; settling = settling.filter((q) => q !== s); return; } if (talkLeft.length) return speak(); $("speech").hidden = true; if (sewingNow) return holes(); $("acts").hidden = false; acts(); $("acts").querySelector("button").focus(); };
  function warn(big, small, then) { const w = $("warning"); $("warn-big").textContent = `- ${big} -`; $("warn-small").textContent = small; w.classList.remove("fold"); w.hidden = false; $("live").textContent = `${big}. ${small}`; warnTimer = { t: 0, then }; SOUND.no(); }
  function startNet() { sewingNow = true; $("acts").hidden = true; warn("HAIL", "From the west, four minutes away", () => talk([["Tack", "I can sew while it comes. Show me the holes, one after another."]])); }
  function holes() { $("holes").hidden = false; $("holes").innerHTML = SCENE.HOLES.map(([x, y], i) => (S.gaps.includes(i) ? "" : `<button type="button" data-hole="${i}" style="--x:${x};--y:${y}" aria-label="Hole ${i + 1}">${i + 1}</button>`)).join(""); for (const b of $("holes").children) b.onclick = () => { if (out.hole >= 0) return; out.hole = +b.dataset.hole; out.to = SCENE.HOLES[out.hole][0] - 90; $("caption").textContent = "Tack is on its way."; }; $("holes").firstChild.focus(); $("caption").textContent = narrow() ? "" : "Choose a hole: 1 to 5, or press on it."; }
  function outStep(dt) {
    out.t += dt; out.hail = Math.max(0, out.hail - dt * .06);
    if (warnTimer) { warnTimer.t += dt; if (warnTimer.t > (calm() ? 1.6 : 1.4) && !$("warning").classList.contains("fold")) $("warning").classList.add("fold"); if (warnTimer.t > 1.9) { const f = warnTimer.then; warnTimer = 0; $("warning").hidden = true; if (f) f(); } }
    if (out.hole >= 0) {
      const d = out.to - out.x; out.flip = d < 0 && Math.abs(d) > 4;
      if (Math.abs(d) > 4) { out.x += Math.sign(d) * Math.min(Math.abs(d), (calm() ? 9e9 : 620) * dt); return; }
      out.sewing += dt; $("caption").textContent = "Nearly done.";
      if (out.sewing > .9) { const left = G.sew(out.hole); save(); SOUND.node(); out.hole = -1; out.sewing = 0; hud(); if (left > 0) return holes(); $("holes").hidden = true; $("caption").textContent = ""; sewingNow = false; out.hail = 1; warn("NET CLOSED", "Five holes, none left", () => talk([["Tack", "Listen. That is hail, and it stays outside."], ["Tack", "Something blue is tied to the gate. I will look at it. It is in the archive now."]])); }
    }
  }

  /* ---- knots ---- */
  let K = null, keys = new Set(), aim = null, press = false, pause = false, ended = 0, shake = 0;
  function brief(round) {
    const name = PART_NAMES[PARTS[round]], how = narrow() ? "Drag anywhere to move. The needle stitches while you touch." : "Move with the arrows, W A S D or the pointer. Hold Space or the button to stitch; the needle finds the nearest thing by itself.";
    const more = ["It is dark in there. Find three marks first, and the light comes back.", "Four burrs guard the middle. They go first.", "Thin red lines show where a beam will burn. Blocks can be cut."][round];
    const start = (easy) => () => { S.easy = easy; save(); tie(round); };
    ask(`KNOT ${round + 1} OF 3 - ${name.toUpperCase()}`, [how, more, `Hold: ${S.hold} of 100.${S.hold <= 40 ? " Waxed thread in the stores gives some back." : ""}`], [["Begin", start(false)], ["Begin, easy", start(true)], ["Not yet", null]], S.easy ? 1 : 0);
  }
  function tie(round, seed = Math.floor(Math.random() * 1e6) + 1) { const { base, ...s } = G.stats(); K = KNOTS.create({ ...s, round, seed, easy: S.easy, hold: Math.max(S.hold, 20) }); keys.clear(); aim = null; press = false; pause = false; ended = 0; tied = 0; show("knot"); hud(); world.focus({ preventScroll: true }); if (narrow()) world.scrollIntoView({ block: "end" }); }
  let tied = 0, rest = 0; const TIPS = [["Find the three marks in the dark.", "There is the middle. Stitch it until it gives."], ["First the burrs, then the middle.", "Now the middle is open."], ["Red lines first, then the beam. Step aside.", "Half of it is undone. It turns the other way."]];
  function knotStep(dt) {
    if (pause || !K) return;
    const input = { x: (keys.has("right") ? 1 : 0) - (keys.has("left") ? 1 : 0), z: (keys.has("up") ? 1 : 0) - (keys.has("down") ? 1 : 0), to: aim, sew: press || keys.has("sew") };
    for (rest += dt; rest >= 1 / 120; rest -= 1 / 120) K.step(1 / 120, input);
    for (const e of K.events) { (SOUND[e] || (() => {}))(); if (e === "hit") { shake = .25; hud(); } if (e === "node") hud(); }
    K.events.length = 0; shake = Math.max(0, shake - dt);
    const tip = TIPS[K.round][K.round === 0 ? +(K.phase !== "dark") : K.round === 1 ? +!K.burrs.length : +(K.core.hp < K.core.max / 2)]; const shown = ["won", "lost"].includes(K.phase) ? "" : K.phase === "dark" || K.since < 5 || K.round === 1 && !K.burrs.length && K.core.hp > K.core.max * .7 || K.round === 2 && K.core.hp < K.core.max / 2 && K.core.hp > K.core.max * .3 ? tip : ""; if ($("caption").textContent !== shown) $("caption").textContent = shown;
    if (K.phase === "won" || K.phase === "lost") {
      const won = K.phase === "won"; ended += dt;
      if (ended > .8 && $("sign").hidden) { $("sign").hidden = false; $("hud").innerHTML = ""; settle($("sign-big"), won ? "KNOT UNDONE" : "THREAD BROKEN", 0, .03); $("sign-small").textContent = won ? `Hold: ${K.hold}` : K.why === "clock" ? "The clock ran out" : "No hold left"; $("live").textContent = won ? "Knot undone." : "The thread broke."; }
      if (ended > (won ? 2.8 : 2.4)) { const part = PARTS[K.round], first = won && !S.undone.includes(part); G.after(K.round, won, K.hold); save(); K = null; if (won) openMenu(first ? "chips" : "duties", first ? part : null); else { openMenu("duties", "knot-" + part, false); tear(3.5); } }
    }
  }
  function stopKnot() { if (!K || ended) return; pause = true; keys.clear(); press = false; ask("KNOT", ["It waits. Nothing moves in here."], [["Carry on", () => { pause = false; world.focus({ preventScroll: true }); }], ["Leave it", () => { K = null; openMenu("duties", null, false); }]]); }
  const spot = (e) => { const r = view.getBoundingClientRect(), v = lens(); return KNOTVIEW.back((e.clientX - r.left) * (view.width / r.width) / v.s + v.x, (e.clientY - r.top) * (view.height / r.height) / v.s + v.y); };
  let drag = null;
  view.addEventListener("pointermove", (e) => { if (mode !== "knot" || !K || pause) return; if (e.pointerType === "mouse") aim = spot(e); else if (drag && drag.id === e.pointerId) { const u = lens().s * view.getBoundingClientRect().width / view.width * 90; aim = { x: drag.x + (e.clientX - drag.px) / u * 1.25, z: drag.z - (e.clientY - drag.py) / u * 1.5 }; aim.x = Math.max(-KNOTS.W, Math.min(KNOTS.W, aim.x)); aim.z = Math.max(0, Math.min(KNOTS.D, aim.z)); } });
  view.addEventListener("pointerdown", (e) => { if (mode !== "knot" || !K) return; e.preventDefault(); view.setPointerCapture(e.pointerId); press = true; if (e.pointerType === "mouse") aim = spot(e); else drag = { id: e.pointerId, px: e.clientX, py: e.clientY, x: K.ship.x, z: K.ship.z }; });
  for (const n of ["pointerup", "pointercancel"]) view.addEventListener(n, (e) => { press = false; if (e.pointerType !== "mouse") { drag = null; aim = null; } });
  addEventListener("blur", () => { if (mode === "knot" && !pause) stopKnot(); });

  /* ---- the end of the visit: without its operating thread ---- */
  let stopT = -1;
  function stopTack() { G.toggle("op", true); save(); tear(2.2); stopT = 0; }
  function stopStep(dt) {
    if (stopT < 0) return; stopT += dt; if (mode === "menu" && stopT > 2.2) { untear(); show("stop"); $("again").hidden = true; $("stop-text").textContent = ""; $("stop").focus({ preventScroll: true }); }
    if (mode === "stop" && stopT > 3 && !$("stop-text").textContent && !settling.length) { const text = `Tack stops where it stands, with one hand on the pole.\nThe work was good.${S.undone.length ? "" : " The knots can wait."}\nThank you for looking after it.`; $("live").textContent = text; settle($("stop-text"), text, 0, .03); }
    if (mode === "stop" && stopT > (calm() ? 3.2 : 7.6) && $("again").hidden) { $("again").hidden = false; $("again").focus(); }
  }
  $("again").onclick = () => { G.toggle("op"); save(); stopT = -1; bootUp(); };

  /* ---- keyboard ---- */
  const MOVES = { ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right", " ": "sew", Enter: "sew" };
  const narrow = () => matchMedia("(max-width: 820px)").matches;
  function key(k) {   /* true when it was used */
    const dir = MOVES[k];
    if (answers) { if (k === "Escape") { const i = answers.length - 1; answer(mode === "knot" ? 0 : i); return true; } if (["up", "down", "left", "right"].includes(dir)) { const b = [...$("answers").children], i = b.indexOf(document.activeElement); b[(i + (dir === "right" || dir === "down" ? 1 : b.length - 1)) % b.length].focus(); return true; } return false; }
    if (mode === "boot") { if (k === "Enter" || k === "Escape" || k === " ") { endBoot(); return true; } return false; }
    if (mode === "stop") return false;
    if (mode === "cut" || phase) return true;
    if (mode === "out") {
      if (!$("speech").hidden) { if (k === "Enter" || k === " " || k === "Escape") { $("speech").click(); return true; } return false; }
      if (!$("holes").hidden) { const b = $("holes").querySelector(`[data-hole="${+k - 1}"]`); if (b) { b.click(); return true; } if (dir === "left" || dir === "right") { const l = [...$("holes").children]; l[(l.indexOf(document.activeElement) + (dir === "right" ? 1 : l.length - 1)) % l.length].focus(); return true; } return false; }
      const b = $("acts").querySelector(`[data-letter="${k.toUpperCase()}"]`); if (b && !$("acts").hidden) { b.click(); return true; }
      if (k === "Escape" && !$("acts").hidden) { openMenu("field"); return true; }
      if ((dir === "up" || dir === "down") && !$("acts").hidden) { const l = [...$("acts").children]; l[(l.indexOf(document.activeElement) + (dir === "down" ? 1 : l.length - 1)) % l.length].focus(); return true; }
      return false;
    }
    if (mode !== "menu") return false;
    if (!popupClosed()) { if (k === "Escape") { closePopup(); focus(); detail(); SOUND.back(); return true; } if (dir === "up" || dir === "down") { const l = [...$("popup").children]; l[(l.indexOf(document.activeElement) + 1) % l.length].focus(); return true; } return false; }
    if (dir === "left" || dir === "right") { const i = TABS.indexOf(at.tab) + (dir === "right" ? 1 : -1); openTab(TABS[(i + 7) % 7], null, at.level === "tabs" ? "tabs" : "tabs"); return true; }
    if (dir === "down" && at.level === "tabs" || k === "Enter" && at.level === "tabs") { at.level = "rows"; mark(); focus(); detail(); SOUND.ok(); return true; }
    if (dir === "down" || dir === "up") { if (at.level === "rows") stepRow(dir === "down" ? 1 : -1); return true; }
    if (k === "Escape") { if (at.level === "rows") { at.level = "tabs"; mark(); detail(); focus(); SOUND.back(); } else leave(); return true; }
    if (k === "Enter") { rowNow().run(); return true; }
    return false;
  }
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const f = { F1: "to-boot", F2: "to-menu", F3: "to-out", F4: "to-knot" }[e.key]; if (f) { e.preventDefault(); $(f).click(); return; }
    if (e.target.closest?.(".site-bar")) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (mode === "knot" && !answers) { if (k === "Escape" || k === "p") { e.preventDefault(); stopKnot(); } else if (MOVES[k]) { e.preventDefault(); keys.add(MOVES[k]); if (MOVES[k] !== "sew") aim = null; } return; }
    if ((k === "Enter" || k === " ") && e.repeat) return e.preventDefault();
    /* Enter on a button that is not a row does what the button says */
    if (k === "Enter" && mode === "menu" && !answers && popupClosed() && document.activeElement.matches?.("#goal, .do")) return;
    if (k === "Tab" && answers) { e.preventDefault(); key(e.shiftKey ? "ArrowLeft" : "ArrowRight"); return; }
    if (key(k)) e.preventDefault();
  });
  addEventListener("keyup", (e) => { const m = MOVES[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (m) keys.delete(m); });
  $("to-boot").onclick = () => { K = null; bootUp(); }; $("to-menu").onclick = () => { if (S.stopped) return; boot = null; K = null; if (mode !== "menu") openMenu(at.tab, null, mode === "out"); else focus(); };
  $("to-out").onclick = () => { if (S.stopped) return; boot = null; K = null; if (mode !== "out") goOut(); };
  $("to-knot").onclick = () => { if (S.stopped || mode === "knot") return; boot = null; const i = PARTS.findIndex((p) => !S.undone.includes(p)); if (mode !== "menu") openMenu("duties", null, false); brief(i < 0 ? 2 : i); };

  /* ---- the clock of the page ---- */
  let clock = 0, last = 0, painted = "";
  function fit() { const w = Math.min(1600, Math.round(world.clientWidth * Math.min(2, devicePixelRatio || 1))), h = Math.round(w * world.clientHeight / Math.max(1, world.clientWidth)); if (w && h && (view.width !== w || view.height !== h)) { view.width = w; view.height = h; } }
  /** Which part of the 1920 x 1080 picture the canvas shows. On a phone it follows the needle, or Tack. */
  function lens() {
    const w = view.width, h = view.height; if (w / h > 1.4) { const s = w / 1920; return { s, x: 0, y: 0 }; }
    if (mode === "knot" && K) { const s = w / 1080, [x, y] = KNOTVIEW.at(K.ship.x, K.ship.z), vh = h / s; return { s, x: Math.max(20, Math.min(1920 - 1100, x - 540)), y: vh > 1080 ? (1080 - vh) * .62 : Math.max(0, Math.min(1080 - vh, y - vh * .6)) }; }
    const s = h / 1080; return { s, x: Math.max(0, Math.min(1920 - w / s, out.x - w / s / 2)), y: 0 };
  }
  function paint() {
    fit(); const v = lens(), k = shake && !calm() ? Math.sin(clock * 90) * shake * 30 : 0; pen.setTransform(v.s, 0, 0, v.s, -v.x * v.s + k, -v.y * v.s);
    if (mode === "knot") { if (K) { KNOTVIEW.draw(pen, K, { calm: calm(), near: narrow() }); if (K.phase === "light" || K.phase === "intro" && K.since < .5) { pen.fillStyle = `rgba(244,236,222,${K.phase === "light" ? Math.min(1, K.since * 1.1) : 1 - K.since * 2})`; pen.fillRect(-960, -540, 3840, 2160); } if (shake && !calm()) SCENE.split(pen, shake * 50); } return; }
    const t = calm() ? 0 : out.t; SCENE.outside(pen, S, { t, x: out.x, walk: out.hole >= 0 && Math.abs(out.to - out.x) > 4, flip: out.flip, sewing: out.sewing > 0, hail: calm() ? 0 : out.hail });
    if (phase && phase.name === "open") { const p = Math.min(1, phase.t / .3); SCENE.split(pen, p * 16, p * 8); pen.setTransform(v.s, 0, 0, v.s, -v.x * v.s, -v.y * v.s); SCENE.lines(pen, p); }
    else if (!G.has("sight")) SCENE.split(pen, 5);
  }
  function tick(now) {
    requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (held) return; advance(dt);
  }
  function advance(dt) {
    clock += dt; settleStep(); bootStep(dt); stopStep(dt); phaseStep(dt); if (mode === "out") outStep(dt); if (mode === "knot") knotStep(dt);
    if (tornUntil && clock > tornUntil) untear();
    if (!world.hidden && !(mode === "out" && calm() && painted === paintKey())) { paint(); painted = paintKey(); }
    if (mode === "menu" && at.tab === "field" && !calm() && $("map") && Math.floor(clock * 12) !== Math.floor((clock - dt) * 12)) SCENE.map($("map").getContext("2d"), S, clock, marks);
  }
  const paintKey = () => [view.width, view.height, world.clientWidth, world.clientHeight, S.gaps.length, S.done, out.x, out.sewing > 0].join();
  addEventListener("resize", () => { painted = ""; if (mode === "menu") thumb(); });
  wants.addEventListener?.("change", () => stage.classList.toggle("calm", calm()));

  /* For tests and captures, not part of the interface. */
  const expose = () => { window.SARGIT = { G, S, at, out,  show, openTab, openMenu, goOut, bootUp, tie, tear, hud, draw, advance, leave, get mode() { return mode; }, get knot() { return K; }, hold: (on) => { held = on; }, calm: (on) => { still = on; stage.classList.toggle("calm", calm()); } }; };
  { /* how far each point moves when the colours come apart: nothing in the middle, most at the edges */
    const k = document.createElement("canvas"), n = k.width = k.height = 64, c = k.getContext("2d"), px = c.createImageData(n, n), bend = (i) => { const v = i / (n - 1) * 2 - 1; return 127.5 + 127.5 * Math.sign(v) * Math.max(0, (Math.abs(v) - .15) / .85); };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) px.data.set([bend(x), bend(y) * .5 + 64, 0, 255], (y * n + x) * 4);
    c.putImageData(px, 0, 0); $("split").setAttribute("href", k.toDataURL());
  }
  expose(); stage.classList.toggle("calm", calm());
  if (S.stopped) { G.toggle("op"); }
  bootUp(); requestAnimationFrame(tick);
})();
