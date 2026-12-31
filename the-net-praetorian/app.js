"use strict";
/* FOOTPRINT: windows, keys, time and drawing. The story and its rules are in story.js, the spots in spots.js. */
(() => {
  const $ = (id) => document.getElementById(id), all = (s, r = document) => [...r.querySelectorAll(s)], esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const S = STORY, YOU = "B409", IDS = [...Object.keys(S.desks), YOU];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const fresh = () => ({ done: {}, found: {}, read: new Set(), log: [], view: "plan", desk: null, hints: 0, written: -1, seat: null, echo: "on", dark: new Set(), signed: false, searching: null });
  let G = fresh();

  /* ---- time: nothing runs between two jobs ---- */
  const T = { now: 0, last: performance.now(), jobs: [], timer: 0, frozen: false };
  const due = () => { for (let j; (j = T.jobs.filter((x) => x.at <= T.now + 1e-6).sort((a, b) => a.at - b.at)[0]);) { T.jobs.splice(T.jobs.indexOf(j), 1); j.fn(); } };
  const count = () => { const n = performance.now(); if (!T.frozen) T.now += (n - T.last) / 1000; T.last = n; };
  const wait = () => { clearTimeout(T.timer); if (T.frozen || !T.jobs.length) return; T.timer = setTimeout(() => { count(); due(); wait(); }, Math.max(0, Math.min(...T.jobs.map((j) => j.at)) - T.now) * 1000); };
  const after = (s, name, fn) => { count(); stop(name); T.jobs.push({ at: T.now + s, name, fn }); wait(); };
  const stop = (name) => { T.jobs = T.jobs.filter((j) => j.name !== name); };
  const later = (s) => { const end = T.now + s; for (;;) { const n = Math.min(end, ...T.jobs.map((j) => j.at)); T.now = Math.max(T.now, n); due(); if (T.now >= end && !T.jobs.some((j) => j.at <= end)) break; } };

  /* ---- sound: own synthesis, off until asked ---- */
  let audio = null;
  const beep = (f, d = .05, v = .04, type = "square", at = 0) => { if (!audio) return; const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d); };
  const click = () => beep(1500, .015, .03), good = () => [523, 659, 784].forEach((f, i) => beep(f, .16, .04, "triangle", i * .08)), bad = () => beep(150, .12, .04, "sawtooth");

  /* ---- the echo of the visitor: desk B409 ---- */
  const echo = (kind, text, colour = "g") => { if (G.echo !== "on") return; count(); G.log.unshift({ at: S.clock(3480 + T.now), kind, text, colour }); G.log.length = Math.min(G.log.length, 60); };

  /* ---- drawing: plan, portraits ---- */
  /* Desks traced over the corrected frame (PP5, upper right), in its own units. Below y = 215 the frame ends and the plan is ours. */
  const PLAN = {
    B401: { d: "M2 170.7H39.4V232H20.6V193.5L12.1 185.9H2Z", at: [7, 163], hit: [0, 150, 46, 84] },
    B402: { d: "M14.5 55H33V116.5H14.5Z", at: [37, 89], hit: [8, 48, 66, 74] },
    B403: { d: "M113.3 82.2H157.6V96.8H140L131 104.7V125.9H113.3ZM131 117.4H174.8V125.9H131Z", at: [126, 77], hit: [106, 64, 74, 66] },
    B404: { d: "M113.3 160.4H157.6V215H140V181.3L131.5 175.3H113.3Z", at: [122, 154], hit: [106, 140, 58, 80] },
    B405: { d: "M191 21.6H205.5V42.6L213.3 51H242.4V74H191ZM205.5 21.6H242.4V28.6H205.5Z", at: [203, 15], hit: [186, 2, 62, 76] },
    B406: { d: "M275.4 110.7H297L304.2 103.2V88.6H319V126.2H275.4ZM275.4 73.8H282.7V110.7H275.4Z", at: [288, 81], hit: [270, 66, 58, 64] },
    B407: { d: "M233.9 160.4H275.7V215H259.4V182L251.5 175.3H233.9Z", at: [228, 153], hit: [228, 140, 47.7, 80] },
    B408: { d: "M275.7 143.8H319.4V158.3H301.8L294 165.6V215H275.7Z", at: [299, 178], hit: [275.7, 138, 58, 82] },
    B409: { d: "M352 247H396V262H380L372 269V284H352Z", at: [345, 241], hit: [344, 226, 82, 62] },
  };
  const drawPlan = () => {
    let grid = ""; for (let x = 2.5; x < 440; x += 21.5) grid += `M${x} 0V294`; for (let y = .15; y < 294; y += 13.65) grid += `M0 ${y}H440`;
    const thing = (d) => `<path class="thing" d="${d}"/>`;
    $("floor").innerHTML = `<path class="grid" d="${grid}"/><text class="group" x="8" y="20">Desks, Floor 4</text>` +
      `<circle class="thing" cx="375" cy="49" r="25"/>${["M367 11h15v8.5h-15Z", "M337 42.3h8.4v14.2H337Z", "M404.8 42.6h9v14.5h-9Z", "M367 78.3h15v8.2h-15Z", "M425 67.7h6V206h-6Z", "M2 258H108V268H2Z", "M124 258H230V268H124Z"].map(thing).join("")}` +
      `<g id="she"><circle class="she" cx="66" cy="280" r="5"/><path class="she" d="M58 292a8 7 0 0 1 16 0Z"/><text x="80" y="288">she waits</text></g><text x="8" y="252">Counter</text>` +
      IDS.map((id) => { const p = PLAN[id], who = id === YOU ? "your desk" : S.desks[id].who || "desk for loan"; return `<g class="d" id="d-${id}" data-desk="${id}" role="button" tabindex="-1" aria-label="Desk ${id}, ${who}"><path d="${p.d}"/><text x="${p.at[0]}" y="${p.at[1]}">${id}${id === YOU ? " you" : ""}</text><rect class="ring" x="${p.hit[0]}" y="${p.hit[1]}" width="${p.hit[2]}" height="${p.hit[3]}"/></g>`; }).join("");
  };
  const HAIR = {
    bun: ["M50 6a9 9 0 1 1 .1 0M27 52C22 14 78 14 73 52 70 34 62 30 50 30S30 34 27 52Z", ""], short: ["M27 50C20 12 80 12 73 50L69 40C60 32 42 32 31 40Z", ""], curls: ["M22 56a9 9 0 0 1 2-16 10 10 0 0 1 9-15 12 12 0 0 1 17-7 12 12 0 0 1 17 7 10 10 0 0 1 9 15 9 9 0 0 1 2 16L70 44C60 33 40 33 30 44Z", ""],
    bob: ["M23 72C14 10 86 10 77 72L70 70C74 40 62 32 50 32S26 40 30 70Z", ""], bald: ["M27 60C21 48 24 40 29 36L30 56ZM73 60C79 48 76 40 71 36L70 56Z", ""], side: ["M27 52C18 10 84 10 73 52L69 38C54 38 44 34 38 27 37 34 33 38 30 42Z", ""],
    long: ["M22 104C16 20 26 14 50 14S84 20 78 104L68 100C76 50 66 34 48 31 34 36 26 50 32 100Z", ""], cap: ["M26 64C20 34 80 34 74 64L70 48H30Z", "M26 41C24 8 76 8 74 41Z"],
  };
  const portrait = (id, w = 100, h = 141) => { const f = S.faces[id], [hair, cap] = HAIR[f.style], n = id + w; return `<svg viewBox="0 ${h > w ? -14 : 0} 100 ${100 * h / w}" preserveAspectRatio="xMidYMin slice" role="img" aria-label="Drawn portrait"><defs><linearGradient id="g${n}"><stop offset=".2" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset=".85" stop-color="#1a0c14" stop-opacity=".5"/></linearGradient></defs><rect y="-20" width="100" height="170" fill="${w > 110 ? "#7fb4c4" : "#161a1e"}"/>${f.style === "long" ? `<path d="${hair}" fill="${f.hair}"/>` : ""}<path d="M4 130C6 96 30 92 40 86H60C70 92 94 96 96 130Z" fill="${f.cloth}"/><path d="M38 74V88C44 96 56 96 62 88V74Z" fill="${f.skin}"/><path d="M38 78C46 86 56 86 62 78V84C56 90 44 90 38 84Z" fill="#000" opacity=".28"/><ellipse cx="50" cy="54" rx="22.5" ry="29" fill="${f.skin}"/><ellipse cx="50" cy="54" rx="22.5" ry="29" fill="url(#g${n})"/>${f.beard ? `<path d="M28 58C28 92 72 92 72 58 68 70 60 68 50 68S32 70 28 58Z" fill="${f.hair}" opacity=".9"/>` : ""}<path d="M35 47q5-4 10-1M55 46q5-3 10 1" stroke="#3a2622" stroke-width="2.2" fill="none"/><path d="M36 53q4-3 8 0-4 2-8 0ZM56 53q4-3 8 0-4 2-8 0Z" fill="#f2ece8"/><circle cx="40" cy="52.6" r="1.9" fill="#26303c"/><circle cx="60" cy="52.6" r="1.9" fill="#26303c"/><path d="M50 52 47.500 65H53" stroke="#5a3026" stroke-width="1.3" fill="none" opacity=".7"/><path d="M42 73q8 5 16 0-8-3-16 0Z" fill="#9a4a4a"/>${f.style === "long" ? `<path d="M27 50C26 22 74 22 73 50 66 36 56 34 48 32 40 36 31 38 27 50Z" fill="${f.hair}"/>` : `<path d="${hair}" fill="${f.hair}"/>`}${cap ? `<path d="${cap}" fill="#7c2436"/><path d="M25 36H75V44H25Z" fill="#8f3144"/><path d="M31 60q4 4 8 1M61 61q4 3 8-1M41 80q9 3 18 0" stroke="#6b3d30" stroke-width="1" fill="none" opacity=".6"/>` : ""}${f.glasses ? '<path d="M32 49H46V59H32ZM54 49H68V59H54ZM46 52H54" fill="none" stroke="#22242c" stroke-width="1.8"/>' : ""}</svg>`; };

  /* ---- the note: what to do now ---- */
  const step = () => S.steps.find((s) => !G.done[s.id]);
  const say = (text) => { $("say").textContent = ""; $("say").textContent = text; };
  const CTA = { word: ["Card room", "card"], write: ["Card 4417", "card"], seat: ["Her boat", "ferry"], echo: ["The echo", "off"] };
  function note() {
    const s = step(), looking = s && ["line", "hand", "name"].includes(s.id);
    $("goal").textContent = s ? s.note : G.echo === "off" ? "The echo is off. The desks still work; nobody listens. Ilse Harrow is on the boat, and a cello too." : "You left it on. Here is what it kept of you, from the first key. Tomorrow somebody else may sit at this desk and read it.";
    $("proof").hidden = !looking;
    const LEFT = { line: ["the line that changed it", "31:40, desk B402"], hand: ["whose hand it was", "Teodor Pask, B403"], name: ["her name before", "Harrow, Ilse"] };
    for (const li of all("#proof li")) { const p = li.dataset.p; li.className = G.found[p] ? "done" : ""; li.textContent = LEFT[p][G.found[p] ? 1 : 0]; }
    const c = s ? CTA[s.id] : [G.echo === "on" ? "Switch it off after all" : "Another visit", G.echo === "on" ? "off" : "again"];
    $("cta").hidden = !c; if (c) { $("cta").textContent = c[0]; $("cta").dataset.go = c[1]; }
    $("hint").hidden = !s;
  }
  const hint = () => { const s = step(); if (!s) return; say(s.hints[Math.min(G.hints++, s.hints.length - 1)]); after(75, "hint", hint); };
  /* One step is done: the note changes, and help comes by itself after a while without news. */
  function progress(id, text) { if (G.done[id]) return; G.done[id] = true; G.hints = 0; note(); if (text) say(text); good(); if (step()) after(75, "hint", hint); else stop("hint"); if (G.view === "list") paintList(); }

  /* ---- windows: one at a time, and the focus always goes with them ---- */
  const VIEWS = ["plan", "script", "search", "shell", "door", "card", "list", "ferry"];
  function show(view, focus) {
    if (view !== "search") endSearch();
    menu(false); G.view = $("desk").dataset.view = view;
    for (const v of VIEWS) $(v).hidden = v !== view;
    $("panel").hidden = ["door", "card", "list", "ferry"].includes(view); $("off").hidden = true;
    focus?.focus({ preventScroll: !$("stage").classList.contains("phone") });
  }
  const NEEDS = () => ["line", "hand", "name"].filter((k) => !G.found[k]);
  function go(where) {
    click();
    const [what, a, b] = where.split(" ");
    if (what === "again") return restart();
    if (G.view === "ferry" && !$("crossing").hidden && what !== "off") $("crossing").hidden = true;
    if (what === "plan") { paintPlan(); return show("plan", $(`d-${G.desk || (G.done.counter ? "B402" : "B401")}`)); }
    if (what === "desk") return openDesk(a, b);
    if (what === "find") return search(a);
    if (what === "search") { show("search", $("q")); if (!$("q1").textContent) paintSearch(0); return; }
    if (what === "card") return G.signed ? openCard() : openDoor();
    if (what === "list") { paintList(); return show("list", $("todo").querySelector("li:not(.done) button, button")); }
    if (what === "ferry") return openFerry();
    if (what === "shell") return show("shell", $("in"));
    if (what === "off") { paintPlan(); show("plan"); $("off").hidden = $("owhat").hidden = false; $("switch").focus(); }
  }

  /* ---- S1 a: the plan ---- */
  function paintPlan() {
    const v = +$("hour").value, whole = v > 3600, up = whole ? [] : Object.keys(S.desks).filter((id) => S.awake(id, v));
    for (const id of IDS) { const c = $(`d-${id}`).classList; c.toggle("quiet", !whole && !up.includes(id)); c.toggle("read", G.read.has(id)); c.toggle("off", G.dark.has(id)); c.toggle("first", id === "B401" && !G.done.counter); }
    $("she").style.display = G.done.seat ? "none" : ""; const text = whole ? "the whole hour" : `${S.clock(v)} ${up.map((i) => i.slice(1)).join(" ") || "nobody"}`;
    $("who").textContent = G.echo === "off" ? "no echo" : text; $("hour").setAttribute("aria-valuetext", whole ? "the whole hour" : `${S.clock(v)}, writing: ${up.join(", ") || "nobody"}`);
    $("third").textContent = G.echo === "off" ? "The echo is off. Nobody is read" : "For the house, not for the street";
    all("#floor .d").forEach((g) => { g.tabIndex = -1; }); $(`d-${G.desk || "B401"}`).tabIndex = 0;
  }
  const pick = (id) => { $("picked").textContent = id || ""; };
  function around(id, key) {   // the nearest desk in the direction of the arrow
    const mid = (i) => { const [x, y, w, h] = PLAN[i].hit; return [x + w / 2, y + h / 2]; }, [x, y] = mid(id), way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
    let best = null, low = 1e9;
    for (const i of IDS) { const [a, b] = mid(i), on = (a - x) * way[0] + (b - y) * way[1], off = Math.abs((a - x) * way[1]) + Math.abs((b - y) * way[0]); if (i !== id && on > 8 && on + off * 2 < low) { low = on + off * 2; best = i; } }
    return best;
  }

  /* ---- S1 b: the transcript, newest line on top ---- */
  function openDesk(id, at) {
    G.desk = id; G.read.add(id); const you = id === YOU;
    if (!you) echo("App", `/ECHO/ desk ${id}`, "a");
    const list = G.echo === "off" ? [] : you ? G.log : S.rows[id], who = you ? "YOU" : S.desks[id].who || "FOR LOAN";
    $("whose").textContent = `DESK ${id}, ${who.toUpperCase()}`;
    $("rows").innerHTML = list.map((r, i) => `<li><button type="button" class="row ${r.colour}${r.is && G.found[r.is]?.at === r.at && G.found[r.is].desk === id ? " hit" : ""}" data-i="${i}" tabindex="-1"><span>${r.at}</span><span>${r.kind}</span><span>${esc(r.text)}</span></button></li>`).join("") || `<li><button type="button" class="row a" data-i="-1"><span>--:--</span><span>SYS</span><span>${G.echo === "off" ? "Nothing is kept here any more" : "Nothing written yet"}</span></button></li>`;
    const k = IDS.indexOf(id), prev = IDS[(k + IDS.length - 1) % IDS.length], next = IDS[(k + 1) % IDS.length];
    $("prev").textContent = `< ${prev}`; $("prev").dataset.go = `desk ${prev}`; $("next").textContent = `${next} >`; $("next").dataset.go = `desk ${next}`;
    const want = at || (id === "B401" && !G.done.line ? "52:05" : ""), rows = all("#rows .row"), first = rows[Math.max(0, list.findIndex((r) => r.at === want))];
    first.tabIndex = 0; show("script", first); first.scrollIntoView({ block: "nearest" });
    $("script").setAttribute("aria-label", `Transcript of desk ${id}`);
    if (id === "B401") progress("counter", "Read from the bottom up: the newest line is on top. One line has a time and an address in it.");
  }
  function press(button) {
    const i = +button.dataset.i, id = G.desk; if (i < 0) return;
    if (id === YOU) return say("That was you."); const row = S.rows[id][i], r = S.judge(G.found, id, row);
    if (r.hit) { G.found[r.hit] = { desk: id, at: row.at }; button.classList.add("hit"); progress(r.hit, r.say); if (!NEEDS().length) $("cta").focus({ preventScroll: true }); return; }
    if (r.go) return go(r.go);
    bad(); say(r.say);
  }

  /* ---- S2: two columns, and a card ---- */
  const LAST = 46;
  function search(text) {
    const hit = S.lookup(text, { write: G.done.write }); if (!hit) return $("q").focus();
    echo("Key", `find ${text.trim().slice(0, 40)} <CR>`); $("q").value = text.trim().slice(0, 17);
    G.searching = { ...hit, p: 0, show: hit.q.toUpperCase().slice(0, 16) };
    show("search", $("q")); if (calm.matches) return endSearch(); paintSearch(0); tick();
  }
  const tick = () => after(.11, "search", () => { const s = G.searching; if (!s) return; s.p++; if (s.p % 3 === 1) beep(900 + s.p * 9, .02, .02); paintSearch(s.p); if (s.p < LAST) tick(); else endSearch(); });
  function endSearch() { const s = G.searching; stop("search"); if (!s || s.over) return; s.over = true; s.p = LAST; paintSearch(LAST); if (G.view === "search") { good(); const b = $("rend").querySelector("button"); if (b) b.focus({ preventScroll: true }); $("live").textContent = s.none ? "Nothing found." : `Found: ${s.title}, ${s.line}. ${s.small.join(", ")}.`; } }
  function paintSearch(p) {
    const s = G.searching; $("sheet").hidden = !s || p < 12 || p >= 31;
    if (!s) { for (const i of ["q1", "q2", "r1", "r2", "mail", "lend", "rend"]) $(i).textContent = ""; $("lines").innerHTML = "WRITE AN ADDRESS, A DESK,<br>A NAME OR A CARD ABOVE"; return; }
    const parts = s.show.match(/[^. ]+[. ]?|[. ]/g), n = Math.min(parts.length, Math.floor(p * (parts.length + .6) / 31)), part = esc(parts.slice(0, n).join("")), full = n === parts.length, out = p >= LAST;
    $("q1").textContent = s.show; $("r1").textContent = p > 1 ? s.show : ""; $("q2").innerHTML = part + (full ? "" : "<i></i>"); $("r2").textContent = s.none ? "" : parts.slice(0, n).join("");
    $("q2").classList.toggle("ok", out && !s.none); $("r2").classList.toggle("ok", out && !s.none);
    $("sheet").innerHTML = S.hops.map((h, i) => i < p - 13 && i !== 12 ? `<s>${esc(h)}</s>` : esc(h) + "\n").join("");
    const lines = ["ROUTER TABLE, FLOOR 4", "FED BY THE STAIRS CABLE", "ASKING NINE DESKS", s.none ? "NO DESK ANSWERS" : s.desk ? "ONE DESK ANSWERS" : "THE CARD ROOM ANSWERS", s.none ? "ASKING THE KETTLE" : `ITS NAME IS <b>${esc(s.desk ? s.line.toLowerCase() : "cards")}</b>`, s.none ? "NO." : "READING ITS LABEL"];
    $("lines").innerHTML = lines.filter((_, i) => i ? p >= 31 + i * 2.5 : p > 2).join("<br>");
    $("lend").textContent = out ? "SEARCH FINISHED" : ""; $("mail").textContent = out && s.mail ? s.mail : "";
    $("hit").innerHTML = !out ? "" : s.none ? "<p>Nothing under this.</p><p>Try an address such as 192.0.2.47, a desk, a name, or card 4417.</p>" :
      `<div class="found">${s.face ? portrait(s.face) : s.desk && s.desk !== YOU ? `<svg viewBox="0 -14 100 141"><path d="M22 30H40V108H22Z" fill="#2f7250" stroke="#46b272" stroke-width="2"/><path d="M50 60h20v24H50Z" fill="none" stroke="#46b272" stroke-width="2" stroke-dasharray="4 3"/></svg>` : `<svg viewBox="0 -14 100 141"><use href="#foot" transform="translate(50 55) scale(1.300)" fill="#b32f98" stroke="#b32f98"/></svg>`}<div><p>${esc(s.title)}</p><p class="l">${esc(s.line)}</p><p class="ip">${s.ip}</p>${s.small.map((x) => `<p class="s">${esc(x)}</p>`).join("")}</div></div>`;
    $("rend").innerHTML = !out ? "" : `<span>FOUND</span>${s.desk ? `<button type="button" data-go="desk ${s.desk}">Read ${s.desk}</button>` : s.card ? '<button type="button" data-go="card">Open card</button>' : ""}`; if (out && s.none) $("rend").textContent = "NOT FOUND";
  }

  /* ---- the command window: the same things, for those who like to write ---- */
  const print = (html) => { $("out").insertAdjacentHTML("beforeend", html); $("out").scrollTop = $("out").scrollHeight; };
  function command(text) {
    const [verb, ...rest] = text.trim().toLowerCase().split(/\s+/), arg = rest.join(" ");
    if (!verb) return; echo("Key", `${text.trim().slice(0, 40)} <CR>`); print(`<p>/&gt; ${esc(text.trim().toUpperCase())}</p>`);
    if (verb === "clear") $("out").textContent = "";
    else if (verb === "exit" || verb === "desks") go("plan");
    else if (/^b40\d$/.test(verb) || (verb === "desk" && /^b40\d$/.test(arg))) { const id = (arg || verb).toUpperCase(); IDS.includes(id) ? go(`desk ${id}`) : print("<p>There are nine desks, B401 to B409.</p>"); }
    else if (verb === "card" || verb === "cards") go("card");
    else if (verb === "list") go("list");
    else if (verb === "boat") go("ferry");
    else if (["find", "trace", "search"].includes(verb) && arg) search(arg);
    else if (verb === "whois" && arg) {
      const f = S.lookup(arg, { write: G.done.write }), t = (f.none ? arg : f.q).toUpperCase().slice(0, 24), bar = "-".repeat(Math.max(14, t.length + 4)), row = (a, b) => `<p class="kv"><span>${a}:</span><span>${esc(b)}</span></p>`;
      print(`<p class="y">${bar}</p><p class="y">${esc(t)}</p><p class="y">${bar}</p>${row("Name", f.none ? "" : f.title)}${row("Desk", f.none ? "" : f.line)}${row("Address", f.ip || "")}<p>&nbsp;</p>${row("Place", f.none ? "" : f.small.join(", "))}<p>&nbsp;</p>`);
    } else if (verb === "help") print("<p>whois &lt;name&gt;    who is that\nfind &lt;address&gt;  look it up\ndesk &lt;B401&gt;     read a desk\ncard, list      the card room, the list\nclear, exit</p><p>&nbsp;</p>");
    else print(`<p>${esc(verb)}: not known here. Try “help”.</p>`);
  }

  /* ---- S3: the way in, and the warning ---- */
  function openDoor(wrong = false) {
    $("wrong").hidden = !wrong; all(".front")[0].hidden = wrong; const input = $(wrong ? "w2" : "w"); input.value = ""; dots();
    show("door", input); if (!wrong) say("Today’s word is on the other note: samphire.");
  }
  const dots = () => { $("dots").innerHTML = "<i></i>".repeat(Math.min(18, $("w2").value.length)); };
  function enter(e) {
    e.preventDefault(); const text = (e.target.id === "word" ? $("w") : $("w2")).value;
    echo("Key", `Today’s word <TAB> ${text.trim().slice(0, 24)} <CR>`);
    if (text.trim().toLowerCase() !== S.card.word) { bad(); return openDoor(true); }
    G.signed = true; say(""); if (!NEEDS().length) progress("word"); openCard();
  }

  /* ---- S7: the card, the name, the spots ---- */
  const half = (list) => list.map(([h, lines, c]) => `<h4>${h}</h4>${lines.map((l) => `<p class="${c}">${esc(l)}</p>`).join("")}`).join("");
  function paintCard() {
    const ok = G.done.write, w = G.written, C = S.card;
    $("photo").innerHTML = ok ? portrait("ilse", 119, 110) : "<p>Picture<br>to follow</p>"; $("letters").innerHTML = ok ? C.right : w < 0 ? C.wrong : esc(C.right.slice(0, w)); $("caret").hidden = w < 0 || ok; $("pen").hidden = w < 0 || ok;
    $("last").textContent = ok ? "today" : "31:40"; $("by").textContent = ok ? "B409" : "B402"; $("ltitle").textContent = ok ? "SHE IS BACK" : "NOBODY KNOWS HER"; $("today").innerHTML = half(ok ? C.after : C.before); $("person").innerHTML = half(C.person);
    $("write").hidden = w >= 0 || ok; $("write").setAttribute("aria-disabled", NEEDS().length > 0); $("forme").hidden = w < 0 || w >= C.right.length || ok; $("keep").hidden = w < C.right.length || ok; $("boat").hidden = !ok; $("boat").textContent = G.done.seat ? "HER SEAT" : "HER BOAT";
  }
  function openCard() { if (!NEEDS().length) progress("word"); paintCard(); if (!NEEDS().length && !G.done.write) spare(); show("card", G.busy ? null : G.done.write ? $("boat") : G.written >= 0 ? $("pen") : $("write")); if (!G.done.write && NEEDS().length) say("Only the name was changed: the rest of the card still tells who she is. Before you write, three things have to be known."); }
  function startName() {
    if (NEEDS().length) { bad(); return say({ line: "First, find the line that changed this card.", hand: "First, find whose hand it was.", name: "You do not know yet what to write. Find her name from before." }[NEEDS()[0]]); }
    G.written = 0; paintCard(); $("pen").value = ""; $("pen").focus({ preventScroll: true }); say("");
  }
  /* The six stages of the spots are made while the card lies there, one at a time, so that no key has to wait. A slow machine gets coarser ones. */
  let maps = "", fine = 1;
  function spot() {
    const el = $("sheet4417"), box = $("filters"), w = el.offsetWidth, h = el.offsetHeight, k = Math.min(2, el.getBoundingClientRect().width / w * devicePixelRatio), size = [w, h, k].join();
    if (calm.matches || !w) return false; if (maps !== size) { box.textContent = ""; maps = size; } const i = box.children.length; if (i >= SPOTS.STAGES.length) return false;
    const t = performance.now(); box.insertAdjacentHTML("beforeend", SPOTS.make(i, w, h, k * fine)); if (performance.now() - t > 450) fine = .5; return true;
  }
  const spare = () => after(.3, "spot", () => { if (G.view === "card" && !G.busy && spot()) spare(); });
  function letter(n = 1) { if (G.written < 0 || G.done.write) return; const full = S.card.right.length; G.written = Math.min(full, G.written + n); click(); paintCard(); if (G.written === full) say("Harrow, Ilse. Press Enter to keep it."); }
  function forMe() { stop("write"); const on = () => { letter(); if (G.written < S.card.right.length) after(.14, "write", on); else $("keep").focus({ preventScroll: true }); }; $("pen").focus({ preventScroll: true }); calm.matches ? (letter(99), $("keep").focus()) : on(); }
  /* The wrong card falls apart into spots, and out of the spots comes the right one. */
  function keep() {
    if (G.written < S.card.right.length || G.done.write || G.busy) return; echo("Key", `Card 4417 <TAB> ${S.card.right} <CR>`);
    const el = $("sheet4417"), end = () => { el.style.filter = ""; G.busy = false; }, turn = () => { G.done.write = true; paintCard(); $("boat").hidden = true; G.done.write = false; }, done = () => { progress("write", "Greta wrote a card for Dora Rook as well: number 9020, today, without the nine weeks."); if (G.view === "card") { paintCard(); $("boat").focus({ preventScroll: true }); } };
    if (calm.matches) { end(); turn(); return done(); }
    while (spot());
    const last = SPOTS.STAGES.length, order = [...Array(last).keys()], path = [...order, last - 1, ...order.reverse()]; let i = 0; G.busy = true; $("keep").hidden = true; el.focus({ preventScroll: true });
    const next = () => { if (i === last) turn(); if (i >= path.length) { end(); return done(); } el.style.filter = `url(#spots${path[i]})`; beep(300 + 40 * path[i] + Math.random() * 200, .05, .03, "sawtooth"); i++; after(i === last ? .5 : .24, "spots", next); };
    next();
  }

  /* ---- S6: a list, a boat ---- */
  function paintList() { $("todo").innerHTML = S.steps.map((s, i) => `<li class="${G.done[s.id] ? "done" : ""}"><button type="button" data-step="${i}"><span class="sr-only">${G.done[s.id] ? "Done: " : "To do: "}</span>${s.list}</button></li>`).join(""); }
  const COLS = { A: 122, B: 140, C: 160, D: 178, E: 196, F: 214, G: 234, H: 252 }, seatY = (r) => 122 + (r - 1) * 23 + (r > 4 ? 10 : 0);
  function openFerry() {
    if (!G.done.write) { show("ferry", null); paintSeats(); $("ctext").textContent = "Card 4417 does not know her name yet. First the card, then the boat."; ask(false); return; }
    show("ferry"); paintSeats(); if (G.done.seat) return confirmed(); $("crossing").hidden = true; seatButton(G.seat || "7E").focus({ preventScroll: true });
  }
  const seatButton = (s) => $("seats").querySelector(`[data-seat="${s}"]`);
  function paintSeats() {
    const old = document.activeElement?.dataset?.seat;
    $("seats").innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((r) => Object.keys(COLS).map((c) => { const s = r + c, t = S.taken[s]; return `<button type="button" data-seat="${s}" tabindex="${s === (G.seat || "7E") ? 0 : -1}" style="left:${COLS[c] / 3.92}%;top:${seatY(r) / 3.96}%" ${t ? 'aria-disabled="true"' : `aria-pressed="${G.seat === s}"`} aria-label="Seat ${s}, ${t ? `taken: ${t}` : S.near[s] ? "free, beside a cello" : r > 4 ? "free, on deck" : "free, inside"}" title="${s}${t ? ": " + t : ""}"></button>`; }).join("")).join("");
    $("seat").textContent = G.seat || ""; if (old) seatButton(old)?.focus({ preventScroll: true });
  }
  const ask = (free) => { $("crossing").hidden = false; $("yes").hidden = false; $("yes").textContent = free ? "THIS ONE" : "TO THE CARD"; $("no").hidden = !free; $("yes").focus({ preventScroll: true }); };
  function sit(s) {
    if (G.done.seat || !G.done.write) return; if (S.taken[s]) { bad(); return say(`Seat ${s} is taken: ${S.taken[s]}.`); }
    G.seat = s; click(); paintSeats(); $("ctext").textContent = `Harrow, Ilse. Seat ${s}, ${+s[0] > 4 ? "on deck" : "inside"}. 17:10 to North Skerry.`; ask(true); say(S.near[s] || "");
  }
  function confirmed() { $("ctext").textContent = `The seat is hers. Harrow, Ilse, ${G.seat}. Goats travel free.`; $("crossing").hidden = false; $("no").hidden = true; $("yes").textContent = G.done.echo ? "BACK TO THE DESKS" : "ONE MORE THING"; $("yes").focus({ preventScroll: true }); }
  function yes() { if (!G.done.write) return go("card"); if (G.done.seat) return go(G.done.echo ? "plan" : "off"); echo("Key", `Seat ${G.seat} <TAB> ${S.card.right} <CR>`); progress("seat"); say(S.near[G.seat] || "She likes the wind."); confirmed(); }

  /* ---- the last question ---- */
  function switchOff() {
    if (G.busy) return; G.busy = true; $("owhat").hidden = true; const bar = (id, text) => { $(id).textContent = text; $(id).style.setProperty("--done", "0%"); }; let n = 0; bar("j1", "Telling nine desks..."); bar("j2", "");
    const job = () => { n++; $("j1").style.setProperty("--done", `${Math.min(100, n * 12.5)}%`); if (n === 8) bar("j2", "Emptying one hour..."); if (n > 8) $("j2").style.setProperty("--done", `${(n - 8) * 12.5}%`); if (n < 16) after(.13, "off", job); else dark(); };
    const dark = () => { $("off").hidden = true; const left = IDS.filter((id) => !G.dark.has(id)); if (left.length) { G.dark.add(left[0]); beep(700 - 60 * G.dark.size, .08, .03, "triangle"); paintPlan(); return after(.22, "off", dark); } finish(); };
    const finish = () => { G.echo = "off"; G.log = []; G.busy = false; bar("j1", ""); bar("j2", ""); $("off").hidden = true; paintPlan(); if (G.done.echo) note(); else progress("echo"); say(""); if (G.view === "plan") $("cta").focus({ preventScroll: true }); };
    if (calm.matches) { IDS.forEach((id) => G.dark.add(id)); return finish(); } $("switch").blur(); $("off").tabIndex = -1; $("off").focus({ preventScroll: true }); job();
  }
  function leaveOn() { echo("App", "Echo stays on", "a"); progress("echo"); say(""); note(); openDesk(YOU); }
  function restart() { T.jobs = []; G = fresh(); T.now = 0; $("sheet4417").style.filter = ""; $("hour").value = 3610; $("q").value = ""; $("q1").textContent = ""; $("crossing").hidden = true; $("out").innerHTML = ""; print("<p>Write “help”.</p>"); pick(""); say(""); note(); paintPlan(); show("plan", $("d-B401")); after(75, "hint", hint); }

  /* ---- menu ---- */
  const MENU = [["Key Echo", "plan", "READING"], ["Look Up", "search", "READY"], ["Command", "shell", "READY"], ["Card Room", "card", "WORD", 1], ["To Do", "list", "OPEN"], ["Ferry Seats", "ferry", "17:10", 1], ["My Own Desk", "desk B409", "ALSO READ", 1]];
  function menu(open) { $("menu").hidden = !open; $("b-menu").setAttribute("aria-expanded", open); if (open) $("items").querySelector("button").focus({ preventScroll: true }); }

  /* ---- pointer and keys ---- */
  document.addEventListener("click", (e) => {
    const t = e.target, b = t.closest("[data-go]"), d = t.closest("#floor .d"), r = t.closest(".row"), s = t.closest("[data-seat]"), l = t.closest("[data-step]"), id = t.closest("button")?.id;
    if (G.busy && t.closest("#desk")) return;
    if (d) return go(`desk ${d.dataset.desk}`); if (r) return press(r); if (s) return sit(s.dataset.seat);
    if (l) { const q = S.steps[l.dataset.step]; return say(G.done[q.id] ? "Done." : q.note); }
    if (b) return go(b.dataset.go);
    ({ "b-menu": () => menu($("menu").hidden), hint, write: startName, forme: forMe, keep, boat: () => go("ferry"), yes, no: () => { $("crossing").hidden = true; seatButton(G.seat).focus(); }, switch: switchOff, leave: leaveOn, sound: () => { audio = audio ? (audio.close(), null) : new AudioContext(); $("sound").setAttribute("aria-pressed", !!audio); if (audio) good(); } })[id]?.();
    if (!id && !$("menu").hidden && !t.closest("#menu")) menu(false);
    if (G.searching && !G.searching.over && t.closest("#search") && !t.closest("form")) endSearch();
  });
  for (const [form, field, run] of [["command", "cmd", (v) => { show("shell", $("in")); command(v); }], ["line", "in", command], ["find", "q", search]]) $(form).addEventListener("submit", (e) => { e.preventDefault(); const f = $(field), v = f.value; if (form !== "find") f.value = ""; if (form === "find" && G.searching && !G.searching.over) endSearch(); else run(v); });
  $("word").addEventListener("submit", enter); $("wrong").addEventListener("submit", enter); $("w2").addEventListener("input", dots);
  $("pen").addEventListener("input", () => { const n = $("pen").value.length; $("pen").value = ""; if (n) letter(n); });
  $("hour").addEventListener("input", paintPlan);
  $("floor").addEventListener("focusin", (e) => { const d = e.target.closest(".d"); if (d) { all("#floor .d").forEach((g) => { g.tabIndex = g === d ? 0 : -1; }); G.desk = d.dataset.desk; pick(G.desk); } });
  $("floor").addEventListener("pointerover", (e) => { const d = e.target.closest(".d"); if (d) pick(d.dataset.desk); });
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const at = document.activeElement, k = e.key, writes = at?.matches("input:not([type=range])"), act = (fn) => { e.preventDefault(); fn(); };
    if (at?.closest(".site-bar")) return;
    if (at === $("pen")) { if (k === "Enter") return act(keep); if (k === "Backspace") return act(() => { G.written = Math.max(0, G.written - 1); paintCard(); }); if (k.length === 1) return; }
    if (G.busy) { if (k !== "Tab") e.preventDefault(); return; }
    if (k === "Escape") return act(() => { if (!$("menu").hidden) { menu(false); $("b-menu").focus(); } else if (!$("off").hidden) $("cta").focus(); else if (G.view === "ferry" && !$("crossing").hidden && !$("no").hidden) $("no").click(); else go("plan"); });
    if (writes) return;
    const d = at?.closest?.("#floor .d"), seat = at?.dataset?.seat;
    if (k.startsWith("Arrow") && at !== $("hour")) {
      if (d) return act(() => { const n = around(d.dataset.desk, k); if (n) $(`d-${n}`).focus(); });
      if (seat) return act(() => { const c = "ABCDEFGH", i = c.indexOf(seat[1]), r = +seat[0], to = k === "ArrowLeft" ? [r, i - 1] : k === "ArrowRight" ? [r, i + 1] : [r + (k === "ArrowUp" ? -1 : 1), i]; const n = seatButton(to[0] + c[to[1]]); if (n) { at.tabIndex = -1; n.tabIndex = 0; n.focus(); } });
      if (at?.matches(".row") && /Left|Right/.test(k)) return act(() => $(k === "ArrowLeft" ? "prev" : "next").click());
      const list = at?.closest("#rows, #items, #todo"), step1 = k === "ArrowDown" ? 1 : k === "ArrowUp" ? -1 : 0;
      if (list && step1) return act(() => { const b = all("button", list), n = b[b.indexOf(at) + step1]; if (n) { if (at.matches(".row")) { at.tabIndex = -1; n.tabIndex = 0; } n.focus(); } });
      return;
    }
    if (d && (k === "Enter" || k === " ")) return act(() => go(`desk ${d.dataset.desk}`));
    const key = { d: "plan", s: "search", c: "card", l: "list" }[k.toLowerCase()];
    if (key) return act(() => go(key)); if (k === "?" || k.toLowerCase() === "h") return act(hint); if (k.toLowerCase() === "m") return act(() => { if ($("panel").hidden) go("plan"); menu(true); }); if (k === "/") return act(() => go("shell"));
  });

  /* ---- size: the desk is scaled as a whole; a telephone gets it unfolded ---- */
  function fit() {
    const st = $("stage"), W = document.documentElement.clientWidth, H = innerHeight - st.getBoundingClientRect().top - scrollY, phone = W < 700, tall = !phone && W / H < 1.42;
    st.classList.toggle("phone", phone); st.classList.toggle("tall", tall);
    const k = phone ? 1 : tall ? Math.min((W - 16) / 656, Math.max(1, (H - 235) / 496)) : Math.max(.7, Math.min((H - 12) / 496, (W - 24) / 866));
    st.style.setProperty("--k", k.toFixed(4)); st.style.setProperty("--kn", phone ? 1 : Math.max(.95, Math.min(1.9, k * .86)).toFixed(3));
  }
  addEventListener("resize", fit);

  $("items").innerHTML = MENU.map(([name, to, tag, sep]) => `<button type="button" data-go="${to}"${sep ? ' class="sep"' : ""}>${name}<span aria-hidden="true">${tag}</span></button>`).join("");
  $("hex").textContent = (() => { const hx = (s) => [...s].map((c) => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")).join("").replace(/(.{4})(?=.)/g, "$1 "), at = (i) => Array.from({ length: 8 }, (_, j) => S.hex[(i + j) % S.hex.length]).join(""); return Array.from({ length: 44 }, (_, i) => `${hx(at(i * 8 + 176))}  ${(0xfa0 + i * 8).toString(16).toUpperCase().padStart(6, "0")}  ${hx(at(i * 8))}  ${at(i * 8)}   ${hx(at(i * 8 + 88))}   ${(0x2c00 + i * 8).toString(16).toUpperCase().padStart(6, "0")}  ${hx(at(i * 8 + 264))}`).join("\n"); })();
  fit(); drawPlan(); restart();
  /* For tests and captures; not part of the screen. */
  window.FOOTPRINT = { get G() { return G; }, T, S, go, search, command, later, after, SPOTS, show, freeze(on = true) { count(); T.frozen = on; clearTimeout(T.timer); if (!on) wait(); } };
})();
