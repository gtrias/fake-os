"use strict";
/* DETOUR on the page. The rules are in game.js. Here the state is turned into HTML when it changes (draw), and the few things that
   move are painted (paint). With nothing in motion there is one timer a second, for the clock. */
(() => {
  const T = TEXTS, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const desk = $("#desk"), calm = matchMedia("(prefers-reduced-motion: reduce)"), slim = matchMedia("(max-width: 800px)");
  const sounds = [], G = GAME(T, (name, data) => { sounds.push(name); if (name === "beep") blink(); }), { S, M, P } = G;
  const ui = { boot: { at: "line", t: 0 }, name: "", panel: "mail", mail: 0, map: false, menu: "", tip: "", tipAt: 0, note: "", noteAt: 0, sound: false, mouse: null, frozen: false, t: 0, asking: false, shown: false };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const at = (x, y, w, h) => `style="--x:${x};--y:${y};--w:${w};--h:${h}"`;
  const button = (act, text, box, more = "") => `<button type="button" class="bar at" data-do="${esc(act)}" ${at(...box)} ${more}>${text}</button>`;
  const title = (name, sub, x = 80, y = 63) => `<h2 class="title at" ${at(x, y, 370, 19)}>${esc(name)}</h2><p class="sub at" ${at(x, y + 23, 370, 12)}>${esc(sub)}</p>`;
  const date = (t = S.t) => { const d = new Date(Date.UTC(2001, 2, 12, 19, 41, 0) + t * 1000), z = (n) => String(n).padStart(2, "0"); return [`${z(d.getUTCHours())}:${z(d.getUTCMinutes())}`, z(d.getUTCSeconds()), `${d.getUTCDate()} ${["January", "February", "March", "April"][d.getUTCMonth()]} ${d.getUTCFullYear()}`]; };
  const live = (text) => { const box = $("#live"); if (box.textContent === text) box.textContent = ""; box.textContent = text; };
  const say = (text) => { if (!text) return; ui.note = text; ui.noteAt = ui.t; live(text); };

  /* ---- what is on the screen ---- */
  const screens = {
    home() {
      const j = G.job();
      return title("Gateway", "Click on a machine to connect to it directly") + `<div class="heads at" ${at(15, 125, 410, 13)}><span class="bar" style="flex:0 0 28.5%">IP address</span><span class="bar" style="flex:1">Name of the machine</span></div><div class="rows two at" ${at(15, 145, 410, 212)}>`
        + S.links.map((id) => `<div class="row"><button type="button" class="ico" data-do="forget ${id}" ${M[id].kind === "notice" ? "" : "disabled"} aria-label="Take ${esc(M[id].name)} out of the list" data-help="Take this machine out of your list">${ART.close}</button><button type="button" class="line${j?.id === id ? " wanted" : ""}" data-do="link ${id}" data-help="Connect to this machine, with no stops"><span>${M[id].ip}</span><span>${esc(M[id].name)}</span></button><button type="button" class="ico" data-do="map ${id}" aria-label="Put ${esc(M[id].name)} on the route" data-help="Put this machine on your route">${ART.hop}</button></div>`).join("") + "</div>";
    },
    dial() { return `<div inert>${screens.home()}</div><div class="dial at" ${at(90, 90, 120, 140)}>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<i data-n="${n}">${n}</i>`).join("")}<span class="bar"></span></div>`; },
    login() {
      const c = S.conn, m = M[c.id], known = S.codes[c.id], can = S.hand?.needs === "code";
      return title(m.name, "Log in", 130, 93) + `<div class="door at" ${at(168, 155, 220, 119)}><svg viewBox="0 0 220 119" preserveAspectRatio="none" aria-hidden="true"><path d="M40 0C38 60 64 100 98 119M76 0C80 50 110 96 150 119" /></svg><h3>Authorisation required</h3><label>Name<input data-form="user" autocomplete="off" spellcheck="false" maxlength="24"></label><label>Code<input data-form="code" class="stars" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="24" ${can ? 'data-target="code"' : ""}></label></div>`
        + `<button type="button" class="teal at" data-do="login" ${at(308, 280, 80, 14)}>Proceed</button>` + (known ? `<p class="small at" ${at(210, 312, 180, 12)}>Codes you know</p><button type="button" class="line at" data-do="known" ${at(200, 331, 200, 14)}><span>Name ${esc(known.user)}, code ${esc(known.code)}</span></button>` : "");
    },
    cypher() { const can = S.hand?.needs === "cypher"; return title(M[S.conn.id].name, "The door is behind this cypher") + `<button type="button" class="figures at" data-target="cypher" ${can ? "" : 'tabindex="-1"'} aria-label="A screen of figures" ${at(50, 132, 380, 247)}><canvas id="figures" aria-hidden="true"></canvas></button><div class="act at" id="comb" ${at(130, 381, 153, 13)}><b>CMB</b><span><i></i><em></em></span><button type="button" class="ico" data-do="stopcomb" aria-label="Stop Cypher_Comb">${ART.close}</button></div><button type="button" class="teal at" data-do="cypher" ${S.conn.solved ? "" : "disabled"} ${at(350, 380, 80, 14)}>Proceed</button>`; },
    menu() {
      const c = S.conn, m = M[c.id], list = m.kind === "house" ? [["jobs", "Errands"], ["shop", "Programs"], ["parts", "Parts for your machine"]]
        : [m.files && ["files", "File server"], m.record && ["record", "View record"], m.bank && ["transfer", "Send money"], ["logs", "View logs"], ["security", "Security"]].filter(Boolean);
      return title(m.name, m.kind === "house" ? "Errands, programs and a warm stove" : "Main menu") + `<div class="choices">${list.map(([go, text], i) => `<button type="button" class="choice at" data-do="go ${go}" ${at(105, 128 + i * 30, 300, 18)}><i></i>${text}</button>`).join("")}</div>`;
    },
    notice() { const m = M[S.conn.id]; return title(m.name, "Open to everybody") + `<p class="plain at" ${at(80, 140, 330, 80)}>${esc(m.text)}</p>`; },
    list() {
      return title(M.directory.name, "Machines that do not mind visitors") + `<div class="heads at" ${at(15, 125, 410, 13)}><span class="bar" style="flex:0 0 28.5%">IP address</span><span class="bar" style="flex:1">Name of the machine</span></div><div class="rows two at" ${at(15, 145, 410, 212)}>`
        + Object.keys(M).filter((id) => M[id].kind === "notice").map((id) => { const have = S.links.includes(id); return `<div class="row"><button type="button" class="ico" data-do="keep ${id}" ${have ? "disabled" : ""} aria-label="${have ? "In your list" : "Keep"}: ${esc(M[id].name)}" data-help="Keep this machine in your list">${have ? "" : ART.plus}</button><span class="line"><span>${M[id].ip}</span><span>${esc(M[id].name)}</span><span>holds ${M[id].hold} s</span></span></div>`; }).join("") + "</div>";
    },
    files() {
      const m = S.machines[S.conn.id], j = G.job();
      return title(M[S.conn.id].name, "File server") + `<div class="heads at" ${at(15, 120, 395, 13)}><span class="bar" style="flex:1">File</span><span class="bar" style="flex:0 0 32%">Size</span></div>${closer(421, 121)}<div class="rows files at" ${at(15, 139, 400, 214)}>`
        + m.files.map((f) => `<button type="button" class="line${j?.file === f.name ? " wanted" : ""}" data-do="file" data-target="file" data-arg="${esc(f.name)}" data-help="A file. Take a program first, then drop it here"><span>${esc(f.name)}</span><span>${f.size} ${f.size === 1 ? "block" : "blocks"}</span></button>`).join("") + "</div>";
    },
    logs() {
      const m = S.machines[S.conn.id];
      return title(M[S.conn.id].name, "Log") + `<div class="heads at" ${at(15, 120, 395, 13)}><span class="bar" style="flex:1">What happened</span><span class="bar" style="flex:0 0 36%">Coming from</span></div>${closer(421, 121)}<div class="rows files at" ${at(15, 139, 400, 214)}>`
        + (m.log.map(([what, from], i) => `<button type="button" class="line wanted" data-do="logline" data-target="log" data-arg="${i}" data-help="This line speaks of you"><span>${esc(what)}</span><span>${esc(from)}</span></button>`).join("") || '<p class="plain">Nobody was here tonight.</p>') + "</div>";
    },
    security() {
      const m = M[S.conn.id], q = S.machines[S.conn.id], rows = [["Monitor", "watches", ""], m.proxy && ["Proxy", q.proxy ? "awake" : "asleep", "proxy"]].filter(Boolean);
      return title(m.name, "Security") + rows.map(([a, b, t], i) => `<button type="button" class="guard at${b === "asleep" ? " off" : ""}" ${t ? `data-target="${t}"` : "disabled"} data-do="guard" ${at(50, 143 + i * 40, 350, 20)}><span>${a}</span><span>${b}</span></button>`).join("") + button("back", "Close", [320, 372, 80, 16]);
    },
    record() {
      const r = M[S.conn.id].record;
      return title(M[S.conn.id].name, "View record") + `<div class="photo at" ${at(30, 130, 128, 160)}>${ART.portrait}</div>${button("commit", "Commit", [30, 335, 128, 14], 'data-help="Write what you changed into the register"')}${button("back", "Done", [30, 355, 128, 14])}<p class="box at" ${at(180, 130, 199, 15)}>${r.who}. ${r.born}</p>`
        + r.rows.map(([a, b], i) => `<div class="card at" ${at(180, [150, 270][i], 199, [119, 45][i])}><b class="bar">${a}</b><p>${esc(b)}</p></div>`).join("") + `<label class="card at" ${at(180, 325, 199, 45)}><b class="bar">${r.label}</b><input data-form="grade" autocomplete="off" spellcheck="false" maxlength="24"></label>`;
    },
    transfer() {
      const b = M[S.conn.id].bank, row = (text, y, value) => `<div class="field at" ${at(100, y, 350, 16)}><span class="bar">${text}</span>${value}</div>`, input = (name, label) => `<input data-form="${name}" aria-label="${label}" placeholder="Fill this in" inputmode="numeric" autocomplete="off" maxlength="12">`;
      return title(M[S.conn.id].name, "Send money") + row("From account", 150, `<span class="value">${b.from}, ${S.machines[S.conn.id].balance} credits</span>`) + row("To account", 200, input("to", "To account")) + row("Amount", 230, input("amount", "Amount")) + button("send", "Send", [250, 331, 80, 14]) + button("back", "Back", [350, 331, 80, 14]);
    },
    jobs() {
      const pick = T.jobs.find((j) => j.id === S.pick), taken = G.job(), state = (j) => S.jobs[j.id].state === "done" ? "Done" : S.jobs[j.id].state === "taken" ? "Yours" : G.open(j) ? `${S.jobs[j.id].pay} c` : "Locked";
      return `<h2 class="sr-only">Errands</h2><div class="heads at" ${at(20, 31, 408, 13)}><span class="bar" style="flex:0 0 24%">Pays</span><span class="bar" style="flex:1">Errand</span></div><div class="rows wide at" ${at(20, 48, 408, 215)}>`
        + T.jobs.map((j) => `<button type="button" class="line" data-do="job ${j.id}" aria-pressed="${S.pick === j.id}" ${G.open(j) ? "" : "disabled"}><span>${state(j)}</span><span>${G.open(j) || S.jobs[j.id].state !== "open" ? j.title : `For somebody with ${j.need} ${j.need === 1 ? "errand" : "errands"} done`}</span></button>`).join("") + `</div><div class="about at" ${at(20, 270, 333, 110)}><p>${pick ? `This errand pays ${S.jobs[pick.id].pay} credits. ${pick.watch}` : taken ? "One errand at a time. You have one." : "Choose an errand."}</p></div>`
        + button("accept", "Accept", [356, 270, 72, 14], pick && !taken ? "" : "disabled") + button("contact", "Ask first", [356, 290, 72, 14], pick && !taken ? "" : "disabled") + button("back", "Back", [356, 365, 72, 14]);
    },
    chat() {
      const c = S.chat;
      return `<h2 class="bar at" ${at(20, 31, 405, 13)}>The back door is open</h2><div class="talk at" ${at(20, 45, 405, 220)}>${c.lines.map(([who, text]) => `<p>${esc(who)}: ${esc(text)}</p>`).join("")}</div>` + Object.entries(T.chat.ask).map(([q, text], i) => `<button type="button" class="choice little at" data-do="ask ${q}" ${at(i < 5 ? 20 : 230, 299 + (i % 5) * 20, 200, 15)}><i></i>${text}</button>`).join("");
    },
    shop: () => shop(Object.keys(P)), parts: () => shop(Object.keys(T.parts)),
  };
  const closer = (x, y) => `<button type="button" class="ico at" data-do="back" aria-label="Back to the menu" data-help="Back to the menu" ${at(x, y, 12, 12)}>${ART.close}</button>`;
  function shop(list) {
    const of = (id) => P[id] || T.parts[id], x = S.pick && of(S.pick), mine = x && G.has(S.pick);
    return `<h2 class="sr-only">Shop</h2><div class="heads at" ${at(20, 31, 408, 13)}><span class="bar" style="flex:1">Name</span><span class="bar" style="flex:0 0 13%">Ver</span><span class="bar" style="flex:0 0 18%">Cost</span><span class="bar" style="flex:0 0 18%">Size</span></div><div class="rows wide shop at" ${at(20, 48, 408, 215)}>`
      + list.map((id) => `<button type="button" class="line${G.has(id) ? " have" : ""}" data-do="item ${id}" aria-pressed="${S.pick === id}"><span>${of(id).name}</span><span>${P[id] ? of(id).ver || "1.0" : ""}</span><span>${G.has(id) ? "yours" : of(id).cost + " c"}</span><span>${P[id] ? `${of(id).size} blocks` : ""}</span></button>`).join("") + `</div><div class="about at" ${at(20, 270, 333, 110)}><p>${x ? esc(x.text) : "Choose something. What you give back, you get back in money."}</p><p>You have ${S.money} credits and ${G.free()} free blocks.</p></div>`
      + button("buy", "Buy", [356, 270, 72, 14], x && !mine ? "" : "disabled") + button("return", "Give back", [356, 290, 72, 14], mine && x.cost ? "" : "disabled") + button("back", "Back", [356, 365, 72, 14]);
  }
  function bootScreen() {
    const b = ui.boot;
    if (b.at === "line" || b.at === "form") return `<svg class="wires at${b.at === "form" ? " far" : ""}" viewBox="${slim.matches ? "215 188 400 240" : "0 0 640 480"}" aria-hidden="true" ${at(0, 0, 640, 480)}>${ART.defs}<g class="near">${b.at === "line" ? `<text x="264" y="209">you</text>${ART.monitor(239, 213)}<text x="262" y="275">[Localhost]</text><path d="M288 236H331"/>${ART.lock(346, 236, 16, "key")}` : ""}</g><path class="join" d="M357 247L455 345"/><g class="other">${b.at === "line" ? `<path d="M482 356H513"/>${ART.lock(466, 356, 16)}` : ""}${ART.monitor(514, 336, true)}<text x="539" y="331">192.0.2.10</text><text x="540" y="401">The front desk of</text><text x="540" y="413">Errand House</text><path class="hook" d="M488 392H484V416H488M592 392H596V416H592"/></g></svg><div class="dial at" hidden ${at(390, 160, 120, 140)}>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<i data-n="${n}">${n}</i>`).join("")}<span class="bar"></span></div>`
      + (b.at === "line" ? `<p class="plain at" id="said" ${at(280, 452, 340, 12)}></p>` : title("Errand House", "Who runs errands for us tonight?") + `<label class="field at" ${at(80, 140, 360, 20)}><span class="bar">Your name</span><input data-form="name" placeholder="Fill this in" autocomplete="off" spellcheck="false" maxlength="16"></label><p class="plain at" ${at(90, 212, 330, 90)}>We fetch things, delete things and put things right on machines that do not belong to us. It pays. Any name will do: it stays on this screen and nowhere else.</p>${button("begin", "Begin", [270, 340, 100, 18])}`);
    if (b.at === "load") return `<p class="plain at" ${at(190, 181, 300, 12)}>Fetching the desktop of ${esc(S.name)}</p><div class="load at" ${at(190, 210, 200, 15)}><i></i></div><p class="plain at" id="percent" ${at(150, 211, 36, 12)}></p><p class="plain at" id="part" ${at(200, 231, 300, 12)}></p>`;
    return `<ul class="checks at" ${at(30, 131, 450, 260)}>${T.boot.checks.map((x) => `<li hidden><span>${x}</span><span>[OK]</span></li>`).join("")}</ul>`;
  }
  function overScreen() {
    const won = S.over === "won", jobs = G.done();
    return title(won ? "That was the last errand" : "The gateway is closed", won ? `Good night, ${S.name}` : "Three marks against your name") + `<p class="plain at" ${at(80, 130, 330, 60)}>${won ? "Everybody on the list knows. The night desk has put the kettle on. You always went the long way round, and nobody ever found your door." : "The Office of the Network has cut your line. The errand house can find you another one. It will not ask what happened."}</p>`
      + `<dl class="end at" ${at(80, 200, 330, 110)}>${[["Errands done", `${jobs} of ${T.jobs.length}`], ["Credits", S.money], ["Longest route", `${S.longest} ${S.longest === 1 ? "stop" : "stops"}`], ["Closest trace", S.best == null ? "none" : `${S.best} s from your door`], ["Marks", S.marks]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>` + (won ? "" : button("again", "Take the last errand again", [80, 330, 170, 18])) + button("restart", "Start over", [won ? 80 : 270, 330, 100, 18]);
  }

  const panels = {
    analyser() {
      const c = S.conn, m = c && !c.dial && M[c.id], q = m && S.machines[c.id], box = (x, y) => `<g transform="translate(${x} ${y})"><rect width="40" height="40" class="case"/>${ART.machine.replace("<svg", '<svg width="40" height="40"')}</g>`;
      const nodes = m ? [m.proxy && ["Proxy", q.proxy ? "" : "sleep"], m.monitor && ["Monitor", ""]].filter(Boolean) : [], xs = nodes.length === 2 ? [44, 149] : [93], end = nodes.length ? `M43 74V160H148V240` : "M43 74V160H148V240";
      return `<h2 class="bar">LINE ANALYSER</h2><svg class="chart" viewBox="0 0 185 300" role="img" aria-label="${m ? `From localhost${nodes.map((n) => `, ${n[0].toLowerCase()}${n[1] ? " asleep" : ""}`).join("")}, to ${esc(m.name)}` : "No connection"}">${ART.defs}<text x="20" y="30">Localhost</text>${box(23, 34)}`
        + (m ? `<path class="dots" d="${end}"/>${nodes.map(([n, s], i) => `${ART.lock(xs[i], 160, 16, s)}<text x="${nodes.length === 2 ? [28, 133][i] : 76}" y="${nodes.length === 2 && i ? 141 : 191}">${s ? "Asleep" : n}</text>`).join("")}${box(128, 239)}<text x="112" y="291">Remote host</text>${wrap(m.name, 17).map((l, i) => `<text x="18" y="${251 + i * 15}">${esc(l)}</text>`).join("")}` : '<text x="18" y="160" class="dim">No connection</text>') + `</svg>`
        + (nodes[0]?.[0] === "Proxy" && q.proxy ? `<button type="button" class="node" data-target="proxy" data-do="guard" aria-label="Proxy, awake" data-help="The proxy: while it is awake you can change nothing"></button>` : "");
    },
    memory() {
      const slot = S.hand?.needs === "slot", free = []; for (let i = 0; i < 24;) { const m = S.memory.find((x) => x.at === i); if (m) { i += m.size; continue; } const next = S.memory.find((x) => x.at > i)?.at ?? 24; free.push([i, next - i]); i = next; }
      const place = (at, size) => `style="top:${at / .24}%;height:${size / .24}%"`;
      return `<h2 class="bar">MEMORY</h2><p class="mid">${G.free()} of 24 blocks are free</p><div class="bank"><div class="numbers" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<span>${String(i).padStart(3, "0")}</span>`).join("")}</div><div class="slots">`
        + free.map(([i, n]) => `<button type="button" class="slot" data-target="slot" data-arg="${i}" data-n="${n}" ${slot && n >= S.hand.size ? "" : "disabled"} aria-label="${n} free blocks from ${i}" ${place(i, n)}></button>`).join("")
        + S.memory.map((m) => m.kind === "prog" ? `<span class="full" ${place(m.at, m.size)}><b>${P[m.id].name}</b><b>${P[m.id].ver || "1.0"}</b></span>` : `<button type="button" class="full file" data-do="myfile" data-target="mine" data-arg="${esc(m.id)}" ${place(m.at, m.size)}><b>${esc(m.id)}</b><b>${m.loading ? "…" : ""}</b></button>`).join("") + "</div></div>";
    },
    parts: () => `<h2 class="bar">THIS MACHINE</h2>` + facts([["Processor", S.parts.processor ? "150%, second hand" : "100%, first owner"], ["Memory", "24 blocks"], ["Line", `${G.stops()} stops`], ["Programs", S.memory.filter((m) => m.kind === "prog").length]]),
    person: () => `<h2 class="bar">YOU</h2>` + facts([["Name", esc(S.name)], ["Errands done", `${G.done()} of ${T.jobs.length}`], ["Marks", `${S.marks} of ${T.marks}`], ["Closest trace", S.best == null ? "none" : `${S.best} s`], ["Longest route", `${S.longest} stops`]]),
    money: () => `<h2 class="bar">MONEY</h2><p class="mid">Balance: ${S.money} credits</p><ol class="book">${[...S.books].reverse().map(([a, b]) => `<li><span>${esc(a)}</span><span>${b > 0 ? "+" : ""}${b}</span></li>`).join("")}</ol>`,
    mail() { const m = S.mail.find((x) => x.id === ui.mail) || S.mail.at(-1); if (!m) return `<h2 class="bar">MESSAGE</h2><p class="mid">No messages.</p>`; const [h, , d] = date(m.t); return `<h2 class="bar">MESSAGE</h2><p class="bar">From: ${esc(m.from)}</p><p class="bar">Date: ${h}, ${d}</p><p class="bar tall">${esc(m.subject)}</p>${prose(m.text)}<div class="ends">${end("shut", "Close")}${end(`bin ${m.id}`, "Delete")}</div>`; },
    errand() {
      const j = G.job(); if (!j) return panels.mail(); const r = S.jobs[j.id];
      return `<h2 class="bar">ERRAND</h2><p class="bar">From: Errand House</p><p class="bar">Pays: ${r.pay} credits${r.half ? ", half paid" : ""}</p><p class="bar tall">${esc(j.title)}</p>${prose([...j.text, `Machine: ${M[j.id].name}`, `Address: ${M[j.id].ip}`, ...(j.file ? [`File: ${j.file}`, `Size: ${j.size} blocks`] : [])])}<div class="ends">${end("shut", "Close")}${end("answer", "Answer")}${end("abandon", ui.asking ? "Sure?" : "Abandon")}</div>`;
    },
  };
  const end = (act, text) => `<button type="button" class="bar" data-do="${act}">${text}</button>`;
  const prose = (text) => `<div class="prose" tabindex="0" role="group" aria-label="Text">${text.map((p) => `<p>${esc(p)}</p>`).join("")}</div>`;
  const facts = (list) => `<dl class="facts">${list.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`;
  const wrap = (text, n) => text.split(" ").reduce((l, w) => { if (l.length && (l.at(-1) + " " + w).length <= n) l[l.length - 1] += " " + w; else l.push(w); return l; }, []);

  /* ---- the map ---- */
  const LEFT = new Set(["errand", "music", "maps", "photo", "radio", "nurses", "tides", "collector"]);
  function spots() {
    const list = S.links.map((id) => { const [x, y] = PLACES[id], i = S.route.indexOf(id), last = i >= 0 && i === S.route.length - 1, tired = S.tired[id] === G.done() && G.done() > 0;
      return `<button type="button" class="spot${LEFT.has(id) ? " left" : ""}${i >= 0 ? " on" : ""}${G.job()?.id === id ? " wanted" : ""}" data-do="stop ${id}" aria-pressed="${i >= 0}" style="left:${(x / 5.94).toFixed(2)}%;top:${(y / 3.15).toFixed(2)}%"><b>${esc(M[id].name)}</b><span class="tip"><span>${M[id].ip}</span><span>${i >= 0 ? last ? "The other end" : `Stop ${i + 1}` : M[id].hold ? `Holds a trace ${G.hold(id)} s${tired ? ", tired" : ""}` : M[id].kind === "target" ? "Not a stop" : "Holds nothing"}</span></span></button>`; });
    return list.join("") + `<span class="spot home${""}" style="left:${(PLACES.home[0] / 5.94).toFixed(2)}%;top:${(PLACES.home[1] / 3.15).toFixed(2)}%"><b>Gateway</b></span>`;
  }
  const dot = (id, size) => `<rect x="${PLACES[id][0] - size / 2}" y="${PLACES[id][1] - size / 2}" width="${size}" height="${size}"/>`;
  const routeLine = (route, thin) => { const pts = ["home", ...route].map((id) => PLACES[id]), all = route.length ? `<path class="way" d="M${pts.map((p) => p.join(" ")).join("L")}"/>` : ""; return all + ["home", ...route].map((id) => dot(id, thin ? 10 : 7)).join(""); };
  /* The part of the route that the trace has walked, from the far end. */
  function walked(route, part) { const pts = ["home", ...route].map((id) => PLACES[id]).reverse(), n = pts.length - 1, at = Math.min(n, part * n), i = Math.min(n - 1, Math.floor(at)), out = pts.slice(0, i + 1), f = at - i; if (n) out.push(pts[i].map((v, k) => v + (pts[i + 1][k] - v) * f)); return out.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L"); }

  /* ---- drawing ---- */
  const cache = new Map(), changed = (key, value) => cache.get(key) !== value && (cache.set(key, value), true);
  const fill = (el, html) => changed(el, html) && (el.innerHTML = html, true);
  const seen = (el) => el && desk.contains(el) && el.checkVisibility({ visibilityProperty: true }) && !el.disabled && !el.closest("[inert]");
  function hinted() {
    if (ui.boot) return ui.boot.at === "form" ? $('[data-form="name"]') : $("#skip");
    const what = G.next()?.[1]; if (!what) return null; const [verb, ...rest] = what.split(" "), arg = rest.join(" "), first = (...list) => list.map((s) => $(s)).find(seen);
    if (verb === "programs") return first(`[data-do="take ${arg}"]`, `[data-group="${P[arg].group}"]`, "#programs");
    if (verb === "target") return $$(`[data-target="${rest[0]}"]`).filter(seen).find((e) => !rest[1] || e.dataset.arg === rest.slice(1).join(" ")) || first("[data-target]", '[data-do="show analyser"]');
    if (verb === "field") return $(`[data-form="${arg}"]`);
    if (verb === "slot") return first("[data-target=slot]", '[data-do="show memory"]');
    if (verb === "map") return ui.map ? first(`[data-do="stop ${arg}"]`, "#connect") : ui.menu ? null : $("#world");
    if (verb === "connect") return ui.map ? $("#connect") : $("#world");
    if (verb === "answer") return first('[data-do="answer"]', '[data-do="show errand"]');
    if (verb === "link" && ui.map) return $('[data-do="unmap"]');
    return first(`[data-do="${what}"]`, '[data-do="back"]', '[data-do="unmap"]');
  }
  function draw() {
    const focus = document.activeElement, inside = focus !== desk ? desk.contains(focus) : ui.parked, key = inside && focus !== desk && (focus.id ? "#" + CSS.escape(focus.id) : focus.dataset.form ? `[data-form="${focus.dataset.form}"]` : focus.dataset.arg != null ? `[data-target="${focus.dataset.target}"][data-arg="${CSS.escape(focus.dataset.arg)}"]` : focus.dataset.do ? `[data-do="${CSS.escape(focus.dataset.do)}"]` : ""), before = pane.dataset.screen;
    const c = S.conn, screen = ui.boot ? "boot-" + ui.boot.at : S.over ? "over" : ui.restart ? "restart" : c ? c.screen : "home";
    desk.classList.toggle("booting", !!ui.boot); desk.classList.toggle("over", !ui.boot && !!S.over); desk.classList.toggle("mapped", ui.map); desk.classList.toggle("open", ui.shown && !ui.map && !S.over); desk.classList.toggle("holding", !!S.hand);
    pane.dataset.screen = screen; pane.inert = ui.map;
    const pick = ui.boot ? bootScreen() : screen === "over" ? overScreen() : screen === "restart" ? title("Start over?", "Your errands and your money will be gone") + button("restart yes", "Start over", [80, 130, 100, 16]) + button("restart no", "Go on", [200, 130, 100, 16]) : screens[screen]();
    if (fill(pane, pick) && before !== screen) { pane.classList.remove("fresh"); void pane.offsetWidth; pane.classList.add("fresh"); if (slim.matches && !ui.boot && pane.getBoundingClientRect().top < 0) pane.scrollIntoView(); }
    if (ui.boot) { for (const e of $$("[data-form]")) if (e.value !== ui.name) e.value = ui.name; fill($("#next"), ui.boot.at === "form" ? "Write a name and press Begin. With no name you begin as guest." : `<button type="button" id="skip" data-do="skip">Skip the start</button>`); refocus(); return; }
    /* Fields keep what was written; the state knows it. */
    for (const e of $$("#pane [data-form]")) { const f = e.dataset.form, v = f === "user" ? S.user : f === "code" ? S.code : S.form[f] ?? (f === "grade" ? S.machines[c.id].value : ""); if (e.value !== v) e.value = v; }
    const speeds = [[0, "pause", "Pause"], [1, "s1", "Normal speed"], [3, "s3", "Three times as fast"], [8, "s8", "Eight times as fast"]];
    fill($("#speeds"), speeds.map(([v, icon, text], i) => `<button type="button" class="ico at" data-do="speed ${v}" aria-pressed="${S.speed === v}" aria-label="${text}" data-help="${text}" ${at(263 + i * 17, 3, 14, 14)}>${ART[icon]}</button>`).join(""));
    $("#ip").textContent = c && !c.dial ? M[c.id].ip : "127.0.0.1"; $("#ip").setAttribute("aria-label", c && !c.dial ? `Connected to ${M[c.id].name}` : "Not connected"); $("#disconnect").hidden = !c;
    fill($("#tools"), S.tools.map((t, i) => `<div class="tool at" data-tool="${t.id}" ${at(325, 22 + i * 15, 122, 11)}><button type="button" data-do="less ${t.id}" aria-label="Less processor for ${P[t.prog].name}">&lt;</button><span><i></i><em>${P[t.prog].name}</em></span><button type="button" data-do="more ${t.id}" aria-label="More processor for ${P[t.prog].name}">&gt;</button></div>`).join(""));
    fill($("#small-route"), routeLine(c ? c.route : [], true) + '<path class="walked"/>');
    const shownPanel = S.over ? "" : c && ui.panel === "analyser" || ui.panel && ui.panel !== "analyser" ? ui.panel : ""; $("#panel").hidden = !shownPanel || ui.map; $("#panel").dataset.panel = shownPanel; if (shownPanel) fill($("#panel"), panels[shownPanel]());
    $("#map").hidden = !ui.map; $("#side").classList.toggle("away", ui.map);
    if (ui.map) { fill($("#spots"), spots()); fill($("#route"), S.links.map((id) => dot(id, 7)).join("") + routeLine(S.route)); const n = S.route.length - 1, end = S.route.at(-1); $("#sum").textContent = c ? "You are connected. Disconnect first to take another route." : n < 0 ? "Click the machine you want to reach, and the stops on the way." : `${n} of ${G.stops()} stops hold a trace ${G.held()} s. The other end: ${M[end].name}.`; $("#connect").disabled = n < 0 || !!c; $("#unroute").disabled = n < 0; }
    fill($("#work"), S.tools.filter((t) => t.total && t.prog !== "comb").map((t) => t.target === "code" ? `<div class="spin" data-tool="${t.id}"><div class="bar">${P[t.prog].name}</div><button type="button" class="ico" data-do="stop ${t.id}" aria-label="Stop Code_Spinner">${ART.close}</button><p class="reels" aria-hidden="true">${"<i></i>".repeat(M[c.id].code.length)}</p></div>` : `<div class="act" data-tool="${t.id}"><b>${P[t.prog].tag}</b><span><i></i><em>${{ sleeper: "Putting it to sleep", broom: "Sweeping", eraser: "Deleting", fetcher: "Copying" }[t.prog]}</em></span><button type="button" class="ico" data-do="stop ${t.id}" aria-label="Stop ${P[t.prog].name}">${ART.close}</button></div>`).join(""));
    const h = S.hand; $("#hand").hidden = !h; if (h) fill($("#hand"), `<b>${P[h.prog].tag}</b><span>${{ slot: "Select a place", code: "Select a field", log: "Select a line", file: "Select a file", proxy: "Select a proxy", cypher: "Select a cypher" }[h.needs]}</span><button type="button" class="ico" data-do="empty" aria-label="Put ${P[h.prog].name} away">${ART.close}</button>`);
    for (const e of $$(".hot")) e.classList.remove("hot"); if (h) for (const e of $$(`[data-target="${h.needs}"]`)) e.classList.add("hot");
    const groups = [...new Set(Object.values(P).map((p) => p.group))]; $("#menu").hidden = !ui.menu; $("#programs").setAttribute("aria-expanded", !!ui.menu);
    if (ui.menu) fill($("#menu"), groups.map((g) => { const own = S.memory.filter((m) => m.kind === "prog" && P[m.id].group === g); return `<div class="group${ui.menu === g ? " on" : ""}"><button type="button" class="bar" data-do="group ${g}" data-group="${g}" aria-expanded="${ui.menu === g}">${g}</button><div>${own.map((m) => `<button type="button" class="bar" data-do="take ${m.id}" data-help="${esc(P[m.id].text)}"><span>${P[m.id].name}</span><span>${P[m.id].needs || !S.tools.some((t) => t.prog === m.id) ? "v" + (P[m.id].ver || "1.0") : "stop"}</span></button>`).join("")}</div></div>`; }).join(""));
    for (const b of $$(".icons [data-do^=show]")) b.setAttribute("aria-pressed", b.dataset.do === `show ${ui.panel}` && !$("#panel").hidden); $("#icons").querySelector('[data-do="show analyser"]').disabled = !c;
    fill($("#tray"), (G.job() ? `<button type="button" class="ico" data-do="show errand" aria-label="Your errand" data-help="Read your errand" aria-pressed="${shownPanel === "errand"}">${ART.errand}</button>` : "") + S.mail.map((m) => `<button type="button" class="ico" data-do="mail ${m.id}" aria-label="Message: ${esc(m.subject)}" data-help="${esc(m.subject)}" aria-pressed="${shownPanel === "mail" && (ui.mail || S.mail.at(-1).id) === m.id}">${ART.letter}</button>`).join(""));
    for (const e of $$(".hint")) e.classList.remove("hint"); const hint = hinted(); hint?.classList.add("hint");
    if (changed("next", G.next()?.[0] || "")) { const text = G.next()?.[0] || ""; $("#next").textContent = text; if (text) live(text); }
    $("#guide").hidden = !G.next();
    ART.map($("#small")); if (ui.map) ART.map($("#big")); paint(true); refocus();
    /* The focus stays on the same control. When that is gone it goes to the next thing to do, never to the page. */
    function refocus() { if (!inside || seen(document.activeElement) && document.activeElement !== desk) return; const same = key && $$(key).find(seen); (same || (seen(hinted()) ? hinted() : null) || [...$$("#map button"), ...$$("#pane button, #pane input")].find(seen) || desk).focus({ preventScroll: !slim.matches }); ui.parked = document.activeElement === desk; }
  }
  const pane = $("#pane");

  /* What moves. */
  const wide = (el, part) => { if (el) el.style.width = `${(part * 100).toFixed(1)}%`; }, set = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
  function reels(t) { const n = G.locked(t), text = G.letters(t); $$("#work .reels i").forEach((e, i) => { set(e, calm.matches && i >= n ? "·" : text[i]); e.classList.toggle("fixed", i < n); }); if (changed("locks", `${t.id} ${n}`) && n) play("lock"); }
  function digits(box, ip, part) { const text = ip.replace(/\./g, "."), n = Math.floor(part * text.length + .001); set(box.querySelector("span"), text.slice(0, n)); const now = part < 1 ? text[n - 1] : ""; for (const i of box.querySelectorAll("i")) i.classList.toggle("lit", i.dataset.n === now); if (changed("digit", n) && n && now !== ".") play("digit"); }
  let figuresAt = -1;
  function figures(force) {
    const canvas = $("#figures"); if (!canvas) return; const t = S.tools.find((x) => x.prog === "comb"), part = S.conn.solved ? 1 : t ? 1 - t.left / t.total : 0, tick = Math.floor((t ? S.t : 0) * (calm.matches ? 1 : 10)); if (!force && tick === figuresAt && !changed("comb", part === 1)) return; figuresAt = tick;
    const w = Math.round(canvas.clientWidth * devicePixelRatio), h = Math.round(canvas.clientHeight * devicePixelRatio); if (!w) return; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const g = canvas.getContext("2d"), cw = w / 30, ch = h / 14; g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${Math.round(ch * .66)}px Detour`;
    const rand = (n) => { n = Math.imul(n ^ n >>> 15, 2246822519); n = Math.imul(n ^ n >>> 13, 3266489917); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
    for (let y = 0; y < 14; y++) for (let x = 0; x < 30; x++) {
      const i = y * 30 + x + 1, when = rand(i) * .97, still = part >= when, X = Math.round(x * cw), Y = Math.round(y * ch), W = Math.round((x + 1) * cw) - X, H = Math.round((y + 1) * ch) - Y, pace = 9 + rand(i + 999) * 30, turn = Math.floor(tick / 10 / pace + rand(i + 5000)), since = still ? (part - when) * 20 : 9, age = calm.matches || part === 1 ? 9 : still ? since : t ? (tick / 10 / pace + rand(i + 5000) - turn) * pace : 9;
      const light = age < .2 ? 255 : age < .4 ? 210 : age < .6 ? 150 : age < .8 ? 90 : 0; if (light || still) { g.fillStyle = light > 48 ? `rgb(${light},${light},${light})` : "#303030"; g.fillRect(X, Y, W, H); }
      if (light < 255) { g.fillStyle = still || light ? "#fff" : "#9a9a9a"; g.fillText(still ? "0" : String(Math.floor(rand(i * 77 + turn * 131) * 10)), X + W * .42, Y + H * .4); }
    }
  }
  function paint(force) {
    if (ui.boot) return bootPaint();
    const c = S.conn, [hm, s, d] = date(); set($("#clock"), `${hm}.${s}, ${d}`);
    if (c?.dial) { const box = $("#pane .dial"); if (box) digits(box, M[c.id].ip, 1 - c.dial / 1.1); }
    for (const t of S.tools) for (const e of $$(`[data-tool="${t.id}"]`)) { const bar = e.querySelector("i"), small = e.classList.contains("tool"), part = t.total ? 1 - t.left / t.total : 1; if (t.target === "code" && !small) { reels(t); continue; } wide(bar, small ? t.share : part); if (t.total) bar.style.background = part < .35 ? "#18e07a" : part < .7 ? "#10c8c8" : "#1478ff"; }
    const comb = $("#comb"); if (comb) { const t = S.tools.find((x) => x.prog === "comb"); comb.hidden = !t && !c.solved; if (t || c.solved) { wide(comb.querySelector("i"), t ? 1 - t.left / t.total : 1); set(comb.querySelector("em"), c.solved ? "Still" : "Combing"); } }
    figures(force);
    const box = $("#trace"), on = S.tools.some((t) => t.prog === "watch"), r = c?.trace; box.hidden = !on; box.classList.toggle("live", !!r); box.classList.toggle("near", !!r && r.left < 20);
    if (on) set(box.querySelector(".sum"), r ? `Trace: ${Math.ceil(r.left)}s (${Math.round((1 - r.left / r.total) * 100)}%)` : "No trace");
    const red = $("#small-route .walked"); if (red) { const show = G.has("shadow") && r; if (changed("red", show ? Math.round(r.left * 4) : "")) red.setAttribute("d", show ? "M" + walked(c.route, 1 - r.left / r.total) : ""); }
    const note = ui.note && ui.t - ui.noteAt < 3; if (changed("note", note ? ui.note : "")) { $("#guide").classList.toggle("told", note); $("#guide").hidden = !note && !G.next(); $("#next").textContent = note ? ui.note : G.next()?.[0] || ""; }
    /* The help line writes itself, 35 letters a second as measured. */
    const n = calm.matches ? 999 : Math.floor((ui.t - ui.tipAt) * 35); set($("#help"), ui.tip.slice(0, n));
    const h = $("#hand"); if (S.hand && ui.mouse && !slim.matches) { const b = desk.getBoundingClientRect(); h.style.left = `${Math.min(ui.mouse[0] - b.left + 14, b.width - h.offsetWidth)}px`; h.style.top = `${Math.min(ui.mouse[1] - b.top + 10, b.height - h.offsetHeight)}px`; } else h.style.left = h.style.top = "";
  }
  /* The beginning, with the times measured in the recording of 2007. */
  function bootPaint() {
    const b = ui.boot, t = b.t;
    if (b.at === "line") {
      const first = "Looking for a way to Errand House", then = "Waiting until somebody answers"; set($("#said"), t < 4.4 ? first.slice(0, Math.floor(t * 35)) : then.slice(0, Math.floor((t - 4.4) * 35)));
      $(".near").style.visibility = t > 1.5 ? "" : "hidden"; const o = $(".other"), slide = Math.max(0, 1 - Math.max(0, t - 2.35) / .65); o.style.visibility = t > 2.35 ? "" : "hidden"; o.setAttribute("transform", `translate(${(slide * 190).toFixed(0)} 0)`); $(".join").style.visibility = t > 4.35 ? "" : "hidden";
      const dial = $("#pane .dial"); dial.hidden = t < 3.25 || t > 4.35; if (!dial.hidden) digits(dial, M.errand.ip, (t - 3.25) / 1.1);
      if (t > 6) go("form");
    } else if (b.at === "load") { const p = Math.min(1, t / 5); wide($(".load i"), p); set($("#percent"), `${Math.round(p * 100)}%`); set($("#part"), `Fetching ${T.boot.packages[Math.min(6, Math.floor(p * 7))]}`); if (t > 5.2) go("checks"); }
    else if (b.at === "checks") { $$(".checks li").forEach((e, i) => { e.hidden = t < i / 3; e.lastChild.style.visibility = t < i / 3 + .25 ? "hidden" : ""; }); if (t > 4.5) go(""); }
  }
  const go = (to) => { ui.boot = to ? { at: to, t: 0 } : null; draw(); if (!to) { ui.shown = slim.matches; play("mail"); draw(); live("Your desktop is ready. " + (G.next()?.[0] || "")); if (document.activeElement === document.body) desk.focus({ preventScroll: true }); } };

  /* ---- what the visitor does ---- */
  const leaveMenu = () => { ui.menu = ""; }, show = (panel) => { ui.panel = panel; ui.asking = false; ui.shown = true; };
  const first = (sel) => $$(sel).find(seen)?.focus({ preventScroll: !slim.matches });
  const DO = {
    skip() { go(ui.boot.at === "line" ? "form" : ""); },
    begin() { G.begin(ui.name.trim() || "guest"); ui.mail = 0; ui.panel = "mail"; if (calm.matches) go(""); else go("load"); },
    restart(how) { if (how === "no") ui.restart = false; else if (how === "yes" || S.over) { ui.restart = ui.map = false; ui.menu = ""; ui.shown = false; const n = S.name; G.begin(n); cache.clear(); ui.name = n === "guest" ? "" : n; ui.panel = "mail"; ui.mail = 0; ui.boot = { at: "form", t: 0 }; } else ui.restart = true; ui.map = false; },
    again() { G.again(); ui.panel = "errand"; ui.map = false; },
    map(id) { if (S.conn?.dial) return; ui.map = !!id || !ui.map; leaveMenu(); if (id && !S.conn && !S.route.includes(id)) add(id); }, unmap() { ui.map = false; }, unroute() { S.route = []; },
    stopcomb() { const t = S.tools.find((x) => x.prog === "comb"); if (t) G.stop(t.id); },
    stop(id) { if (isNaN(id)) { if (S.conn) say("You are connected. Disconnect first."); else add(id); } else G.stop(+id); },
    connect() { if (G.connect()) { ui.map = false; ui.panel = "analyser"; ui.shown = false; } },
    link(id) { if (G.connect([id])) { ui.panel = "analyser"; ui.shown = false; } },
    forget(id) { S.links = S.links.filter((x) => x !== id); S.route = S.route.filter((x) => x !== id); }, keep(id) { S.links.push(id); say(`${M[id].name} is in your list.`); },
    disconnect() { G.leave(); ui.map = false; if (S.over) return; ui.panel = G.job() ? "errand" : "mail"; ui.mail = 0; ui.shown = false; },
    go(to) { S.conn.screen = to; S.pick = null; if (to === "record") S.form.grade = undefined; }, back() { S.conn.screen = S.conn.screen === "chat" ? "jobs" : "menu"; S.pick = null; },
    known() { const k = S.codes[S.conn.id]; S.user = k.user; S.code = k.code; }, login() { say(G.login()); }, cypher() { S.conn.screen = "login"; },
    file() { say("Take a program first: File_Fetcher copies, File_Eraser deletes."); }, logline() { say("This line speaks of you. Log_Broom sweeps it away."); }, guard() { say("Proxy_Sleeper puts it to sleep."); }, myfile() { say("This file is yours. File_Eraser makes room."); },
    commit() { say(G.commit(S.form.grade ?? S.machines[S.conn.id].value)); }, send() { say(G.transfer(S.form.to || "", S.form.amount || "")); },
    job(id) { S.pick = id; }, item(id) { S.pick = id; }, buy() { say(G.buy(S.pick)); }, return() { say(G.giveBack(S.pick)); },
    contact() { S.chat = { lines: [["Night desk", T.chat.hello]] }; S.conn.screen = "chat"; }, ask(q) { if (q === "yes") DO.accept(); else if (q === "no") { S.chat = null; DO.back(); S.conn.screen = "jobs"; } else G.ask(q); },
    accept() { if (G.accept(S.pick)) { S.conn.screen = "menu"; show("errand"); say("The errand is yours."); } }, abandon() { if (!ui.asking) { ui.asking = true; return; } ui.asking = false; G.abandon(); ui.panel = "mail"; ui.shown = false; if (!S.conn) ui.map = false; },
    answer() { const m = G.missing(); if (m) return say(m); G.answer(); ui.mail = 0; ui.panel = S.over ? "" : "mail"; }, shut() { ui.panel = S.conn ? "analyser" : ""; ui.shown = false; },
    show(panel) { if (ui.panel === panel && !$("#panel").hidden && (ui.shown || !slim.matches)) DO.shut(); else { show(panel); if (panel === "mail") ui.mail = 0; } ui.map = false; }, mail(id) { if (ui.panel === "mail" && ui.mail === +id && ui.shown) DO.shut(); else { show("mail"); ui.mail = +id; } ui.map = false; }, bin(id) { S.mail = S.mail.filter((m) => m.id !== +id); ui.mail = 0; if (!S.mail.length) DO.shut(); },
    programs() { ui.menu = ui.menu ? "" : "none"; }, group(g) { ui.menu = ui.menu === g && ui.byKey ? "none" : g; },
    take(id) { leaveMenu(); G.take(id); ui.shown = false; if (S.hand && S.conn && S.hand.needs === "proxy") ui.panel = "analyser"; ui.map = false; draw(); if (ui.byKey) S.hand ? first(`[data-target="${S.hand.needs}"]`) : hinted()?.focus(); }, empty() { S.hand = null; },
    less(id) { G.weigh(+id, -1); }, more(id) { G.weigh(+id, 1); }, speed(v) { S.speed = +v; }, sound() { ui.sound = !ui.sound; $("#sound").setAttribute("aria-pressed", ui.sound); $("#speaker").setAttribute("aria-pressed", ui.sound); $("#speaker").setAttribute("aria-label", ui.sound ? "Sound is on" : "Sound is off"); if (ui.sound) play("mail"); },
  };
  const add = (id) => { if (!G.toggle(id)) say(`Your line carries ${G.stops()} stops. Take one out first.`); };
  function act(el, e) {
    if (!el || el.disabled) return; play("click"); const h = S.hand, target = el.dataset.target;
    if (h && target && (h.needs === target || h.needs === "file" && target === "mine")) {
      let arg = el.dataset.arg; if (target === "slot" && e?.clientY && e.detail) { const r = el.getBoundingClientRect(), n = +el.dataset.n; arg = Math.min(+arg + Math.floor((e.clientY - r.top) / r.height * n), +arg + n - h.size); }
      say(G.use(target === "mine" ? "file" : target, arg)); if (S.hand?.needs === "slot") show("memory"); else if (h.needs === "slot") DO.shut();
    } else if (el.dataset.do) { const [verb, ...arg] = el.dataset.do.split(" "); if (!/^(programs|group)$/.test(verb)) leaveMenu(); if (!/^abandon$/.test(verb)) ui.asking = false; DO[verb](arg.join(" ")); }
    draw(); if (ui.byKey && S.hand?.needs === "slot") first("[data-target=slot]"); sing(); wake();
  }
  document.addEventListener("click", (e) => { const el = e.target.closest("[data-do], [data-target], #sound"); ui.byKey = !e.detail; if (el?.id === "sound") { act({ dataset: { do: "sound" } }); return; } if (el && desk.contains(el)) act(el, e); else if (ui.menu && !e.target.closest("#menu")) { leaveMenu(); draw(); } });
  desk.addEventListener("input", (e) => { const f = e.target.dataset.form; if (!f) return; if (f === "name") ui.name = e.target.value; else if (f === "user" || f === "code") { S[f] = e.target.value; draw(); } else { S.form[f] = e.target.value; draw(); } });
  desk.addEventListener("focusin", (e) => { if (e.target.dataset.form === "grade") e.target.select(); });
  /* Tab goes round inside the desktop, from the first control one reads to the last. Shift+Tab before the first one leads out to the bar. */
  const controls = () => $$("#desk :is(button, input, [tabindex='0'])").filter((e) => e.tabIndex >= 0 && seen(e));
  addEventListener("keydown", (e) => {
    if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest?.(".site-bar")) { const list = controls(); if (list.length && (!list.includes(e.target) || e.target === list.at(-1))) { e.preventDefault(); list[0].focus(); } return; }
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.(".site-bar")) return; const field = e.target.matches?.("input"), k = e.key;
    if (k === "Escape") { if (S.hand) S.hand = null; else if (ui.menu) leaveMenu(); else if (ui.map) ui.map = false; else if (ui.restart) ui.restart = false; else return; draw(); wake(); return; }
    if (k === "Enter" && (field || e.target === desk || e.target === document.body)) { e.preventDefault(); ui.byKey = true; const f = e.target.dataset.form; if (!f && hinted()?.dataset.form && !S.hand) return hinted().focus(); if (S.hand?.needs === "code" && f === "code") return act(e.target); act(f === "name" ? $('[data-do="begin"]') : f === "user" || f === "code" ? $('[data-do="login"]') : f === "grade" ? $('[data-do="commit"]') : f ? $('[data-do="send"]') : hinted()); return; }
    if (field || ui.boot || S.over || e.repeat) return;
    ui.byKey = true; if (k === "p") act($("#programs")); else if (k === "m") act({ dataset: { do: "map" } }); else if (k === "d" && S.conn) act($("#disconnect")); else if (k === "n") { if (seen(hinted())) hinted().focus(); } else return; e.preventDefault(); if (k === "p" && ui.menu) (seen(hinted()) && hinted().closest("#menu") ? hinted() : $("#menu button")).focus();
  });
  /* The groups of programs open under the pointer, as in the frames. */
  $("#menu").addEventListener("pointerover", (e) => { const g = e.target.closest?.("[data-group]")?.dataset.group; if (g && e.pointerType === "mouse" && ui.menu !== g) { ui.menu = g; draw(); } });
  const tell = (el) => { const t = el?.closest?.("[data-help]")?.dataset.help || ""; if (t !== ui.tip) { ui.tip = t; ui.tipAt = ui.t; wake(); } };
  desk.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") tell(e.target); }); desk.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) tell(e.target); });
  addEventListener("pointermove", (e) => { ui.mouse = e.pointerType === "mouse" ? [e.clientX, e.clientY] : null; if (S.hand) paint(); });
  addEventListener("resize", () => { if (!ui.boot) draw(); }); calm.addEventListener("change", () => draw());

  /* ---- sound: our own, and only after the visitor asks for it ---- */
  let audio; const tone = (f, at, length, loud = .05, type = "square") => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.0001, t + length); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + length); };
  const SOUND = { click: () => tone(1900, 0, .02, .02), digit: () => { const n = 600 + Math.floor(ui.t * 37 % 9) * 70; tone(n, 0, .07, .03, "sine"); tone(n * 1.6, 0, .07, .03, "sine"); }, lock: () => { tone(760, 0, .05); tone(1140, .05, .08); }, mail: () => [523, 659, 988].forEach((f, i) => tone(f, i * .09, .18, .05, "triangle")), beep: () => tone(1320, 0, .06, .06), connected: () => tone(440, 0, .15, .05, "triangle"), left: () => { tone(440, 0, .08, .05, "triangle"); tone(294, .08, .14, .05, "triangle"); }, done: () => tone(990, 0, .1, .05, "triangle"), cut: () => tone(110, 0, .7, .1, "sawtooth"), trace: () => tone(220, 0, .25, .06, "sawtooth"), paid: () => [659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .08, .2, .05, "triangle")) };
  function play(name) { if (!ui.sound || !SOUND[name]) return; audio ||= new AudioContext(); audio.resume(); SOUND[name](); }
  const sing = () => { for (const n of sounds.splice(0)) play(n); };
  function blink() { if (calm.matches) return; const b = $("#trace"); b.classList.remove("beep"); void b.offsetWidth; b.classList.add("beep"); }

  /* ---- time ---- */
  let timer = 0, last = 0;
  const moving = () => ui.boot ? ui.boot.at !== "form" : G.busy() || ui.tip && ui.t - ui.tipAt < ui.tip.length / 35 + .1 || ui.note && ui.t - ui.noteAt < 3.2;
  function step(dt) {
    ui.t += dt; if (ui.boot) { ui.boot.t += dt; bootPaint(); return; }
    const c = S.conn, before = `${S.over} ${c?.id} ${c?.screen} ${S.tools.length} ${S.mails} ${S.code} ${!!c?.trace} ${G.next()?.[0]}`; const old = !!c; G.step(dt); if (old && !S.conn) { ui.panel = "mail"; ui.mail = 0; ui.map = false; say("They followed your line and cut it."); }
    if (before !== `${S.over} ${S.conn?.id} ${S.conn?.screen} ${S.tools.length} ${S.mails} ${S.code} ${!!S.conn?.trace} ${G.next()?.[0]}`) { if (!S.conn && ui.panel === "analyser") ui.panel = ""; draw(); } else paint(); sing();
  }
  function frame() { timer = 0; const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now; if (!ui.frozen && !document.hidden) step(dt); schedule(); }
  function schedule() { if (timer || ui.frozen || document.hidden) return; const quick = moving(); if (!quick && !(S.speed && !S.over && !ui.boot)) return; timer = quick ? calm.matches ? setTimeout(frame, 250) : setTimeout(() => requestAnimationFrame(frame), 24) : setTimeout(frame, 1000 / Math.min(4, S.speed)); }
  function wake() { clearTimeout(timer); timer = 0; schedule(); }
  document.addEventListener("visibilitychange", () => { last = performance.now(); wake(); });

  for (const [id, icon] of [["quit", "close"], ["programs", "detour"], ["unroute", "close"], ["speaker", "speaker"]]) $("#" + id).innerHTML = ART[icon];
  $("#trace").lastElementChild.innerHTML = ART.close; for (const b of $$(".icons [data-do^=show]")) b.innerHTML = ART[b.dataset.do.slice(5)];
  if (calm.matches) ui.boot.at = "form"; draw(); last = performance.now(); schedule(); desk.focus({ preventScroll: true });
  document.fonts.ready.then(() => { if (!ui.boot) paint(true); });
  window.DETOUR = { G, S, ui, draw, paint, step, act, hinted, hold() { ui.frozen = true; clearTimeout(timer); timer = 0; }, idle: () => !timer, wake, free() { ui.frozen = false; last = performance.now(); schedule(); }, run(s, dt = .05) { for (let i = 0; i < s / dt; i++) step(dt); }, ready(name = "guest") { G.begin(name); ui.boot = null; draw(); } };
})();
