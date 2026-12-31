"use strict";
/* MIRROR — the desk. Texts and rules are in case.js, drawings in art.js.
   Every part of the page is made by a function that gives a string, and is only replaced when the string changes.
   Buttons say what they do in data-do and data-arg; one listener hears them all. */
(() => {
  const C = window.CASE, A = window.ART, { FRAGMENTS, SOURCES, PEOPLE, HOLDS } = C, $ = (id) => document.getElementById(id), icon = A.icon;
  const DATE = "November 6, 31", SEND = 900, DONE = 900, EACH = 1000; // ms; the trailer shows 0.75 to 1 s, 0.5 to 1.75 s and about 1 s, but it is cut
  const TOOLS = ["reader", "listener", "insider"], KINDS = { chat: "Chat", call: "Phone call", mail: "Mail" };
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fresh = () => ({ tool: "reader", at: { reader: "dark11", listener: "list", insider: "desk" }, folder: "", who: "tamsin", lower: "relations", cat: "background", sent: [], off: [], opened: ["dark11"], last: "", held: "", phase: "", conflict: "", talk: null, end: null, shown: 0, start: Date.now() });
  let S = fresh(), run = 0, timer = 0, back = null; // run: visits, so that a late timer of an old one does nothing

  /* ---- what is there ---- */
  const here = (id) => { const s = SOURCES[id], n = S.sent.length; return n >= (s.after ?? (s.tool === "listener" ? C.LISTENER : s.tool === "insider" ? C.INSIDER : 0)); };
  const of = (tool) => Object.keys(SOURCES).filter((id) => SOURCES[id].tool === tool && here(id));
  const isNew = (id) => here(id) && !S.opened.includes(id), locked = (tool) => !of(tool).length;
  const state = (f) => (S.sent.includes(f) ? "sent" : S.off.includes(f) ? "off" : FRAGMENTS[f].versus && !S.sent.includes(FRAGMENTS[f].versus) && !S.off.includes(FRAGMENTS[f].versus) ? "two" : "");
  const left = (id) => C.inside(id).some((f) => !["sent", "off"].includes(state(f)));
  const closed = () => !!S.end, full = () => S.sent.length >= HOLDS;
  const lines = (who, cat) => (who === "observer" ? observer()[cat] || [] : S.sent.filter((f) => FRAGMENTS[f].who === who && FRAGMENTS[f].cat === cat).reverse().map((f) => [FRAGMENTS[f].text, f === S.last]));
  const known = () => new Set(["tamsin", ...S.opened.flatMap((id) => SOURCES[id].meets || []), ...S.sent.map((f) => FRAGMENTS[f].who)]);

  /* The profile that the desk kept about the visitor. */
  function observer() {
    const kept = S.end ? S.end.kept.length : 0, min = Math.max(1, Math.round((S.stop - S.start) / 60000));
    return { activity: [...new Set(S.opened.map((id) => SOURCES[id].read))].reverse().map((t) => [t, false]),
      background: [[`was at the desk for ${min} minute${min === 1 ? "" : "s"}`, false], [`sent ${S.sent.length} of ${HOLDS} fragments`, false]],
      personality: [[S.sent.length < 3 ? (S.opened.length > 4 ? "reads a great deal and says little" : "does not like to look") : S.end.own.length ? "sends what is nobody's business" : "keeps private things private", false], ...(kept ? [[`knows ${kept} thing${kept === 1 ? "" : "s"} that ${kept === 1 ? "is" : "are"} not in the file`, true]] : [])],
      contact: [["Tamsin Orrel: watched her, never met her", false]] };
  }

  /* ---- pieces ---- */
  const picture = (name, alt = "") => `<img decoding="sync" src="${A.image(name)}" alt="${alt}" draggable="false">`;
  const portrait = (who) => picture(who in A.PEOPLE ? who : "unknown");
  const nameOf = (who) => (who === "observer" ? "Observer 7" : PEOPLE[who].name);
  const flag = `<i class="flag">${icon("star")}</i>`, dot = `<span class="sr-only">, new</span>`;
  function mark(text) {
    return text.replace(/\n/g, "<br>").replace(/\[\[(\w+)\|(.*?)\]\]/g, (_, f, words) => {
      const st = closed() && !state(f) ? "off" : state(f), dead = st === "sent" || st === "off";
      return `<span class="frag ${st}" data-do="pick" data-arg="${f}"${dead ? "" : ' role="button" tabindex="0"'}>${words}${st === "sent" ? '<span class="sr-only"> (sent)</span>' : st === "off" ? '<span class="sr-only"> (disabled)</span>' : st === "two" ? '<span class="sr-only"> (there is another version)</span>' : ""}</span>`;
    });
  }
  const ends = (id) => `<span class="end">${left(id) && !closed() ? icon("list").replace('class="i"', 'class="i has"') : ""}<i class="slot">${isNew(id) ? icon("star").replace('class="i"', 'class="i fresh"') + dot : ""}</i></span>`;

  /* ---- top ---- */
  const cloud = '<svg viewBox="0 0 70 54" aria-hidden="true"><path fill="#f0cd6a" d="M44 4l9 3 4 9-4 9-9 3-9-3-4-9 4-9z"/><path fill="#f7e09a" d="M44 4l9 3-9 9-9-9z"/><path fill="#b9c6d0" d="M8 38l6-12 12-3 9-9 14 3 5 9 10 4 3 9-7 7H14z"/><path fill="#d6dfe6" d="M26 23l9-9 14 3-6 14-17 3z"/><path fill="#93a5b3" d="M14 46l12-12 17-3 24 8-7 7z"/><path fill="#a9b8c4" d="M8 38l18-4-12 12z"/></svg>';
  function dateHTML() {
    if (!closed() && isNew("name")) return `<button type="button" data-do="open" data-arg="name">${icon("news")}<span>Slate: ${SOURCES.name.title}</span></button>`;
    return `${cloud}<span>${DATE}</span>`;
  }
  function lineHTML() {
    const n = S.sent.length;
    return `<button type="button" class="talk" data-do="talk" aria-label="Odile Renn, adviser: read the last message">${portrait("renn")}</button><p class="count"><span aria-hidden="true">${Array.from({ length: HOLDS }, (_, i) => `<i${i < n ? ' class="on"' : ""}></i>`).join("")}</span> <b>${n}</b> of ${HOLDS} sent</p>`
      + (closed() ? '<button type="button" class="close" data-do="again">Start again</button>' : '<button type="button" class="close" data-do="close">Close the file</button>');
  }
  const toolsHTML = () => TOOLS.map((t, i) => `<button type="button" style="left:${136.1 + 13.9 * i}rem" data-do="tool" data-arg="${t}" aria-pressed="${S.tool === t && !(closed() && S.at.end)}"${locked(t) ? ' aria-disabled="true"' : ""}>${!locked(t) && !closed() && of(t).some(isNew) && S.tool !== t ? flag : ""}${icon(t)}<span>${t[0].toUpperCase() + t.slice(1)}</span>${locked(t) ? '<span class="sr-only">, not open yet</span>' : ""}</button>`).join("");
  /* the white lines of the frame: they open where the active tab runs down into the panel */
  function linesPath() {
    const x = 1361 + 139 * TOOLS.indexOf(S.tool);
    return `M108 34H1775L1803 78L1775 120H${x + 136}L${x + 116} 151H1875M108 120H${x - 14}L${x - 34} 151H874M45 151H825M45 1055H825M874 1055H1875`;
  }

  /* ---- left ---- */
  function profileOf(who) {
    if (who === "observer") return { name: "Observer 7", id: "000-00-007", birth: "", address: "this desk", job: "reads about other people", rel: "" };
    return { ...PEOPLE[who], job: who === "tamsin" ? (S.sent.includes("job") ? FRAGMENTS.job.text : "") : PEOPLE[who].job };
  }
  const whoHTML = () => { const p = profileOf(S.who); return `<h2>${p.name}</h2><p>FILE&ensp;${p.id}</p>`; };
  function cardHTML() {
    const p = profileOf(S.who), row = (i, label, value, fresh) => `<div${fresh ? ' class="new"' : ""}>${icon(i)}<dt>${label}</dt><dd>${value}</dd></div>`;
    return `<dl>${row("birth", "Date of Birth", p.birth)}${row("place", "Address", p.address)}${row("work", "Occupation", p.job, S.who === "tamsin" && S.last === "job")}${row("heart", "Relationship", p.rel)}</dl>${portrait(S.who)}`;
  }
  function graphHTML() {
    const show = known(), people = { ...PEOPLE }, links = [...C.LINKS];
    if (closed()) { show.add("observer"); people.observer = { name: "Observer 7", x: 60, y: 84 }; links.push(["tamsin", "observer", null]); }
    const at = links.filter(([, b]) => show.has(b)).map(([a, b, f]) => `<line class="${!f || f.some((x) => S.sent.includes(x)) ? "on" : ""}" x1="${people[a].x}%" y1="${people[a].y}%" x2="${people[b].x}%" y2="${people[b].y}%"/>`);
    /* the web goes on outside the panel */
    const out = [["tamsin", 104, 38], ["tamsin", 90, 104], ["tamsin", 104, 84]].map(([a, x, y]) => `<line class="on" x1="${people[a].x}%" y1="${people[a].y}%" x2="${x}%" y2="${y}%"/>`);
    return `<div class="title">${icon("two")}<h2>Relationships</h2></div><button type="button" class="swap" data-do="lower" data-arg="profile" aria-label="Show the profile">${icon("one")}</button>
      <div id="graph"><svg aria-hidden="true">${out.join("")}${at.join("")}</svg>${Object.entries(people).filter(([k]) => show.has(k)).map(([k, p]) => (p.label ? `<span class="label" style="left:${p.x}%;top:${p.y}%">${icon("one")}${p.name}</span>` : `<button type="button" style="left:${p.x}%;top:${p.y}%" data-do="who" data-arg="${k}" aria-current="${S.who === k}">${portrait(k)}${p.name.replace(" ", "<br>")}</button>`)).join("")}</div>`;
  }
  function profileHTML() {
    const cat = C.CATEGORIES.find(([k]) => k === S.cat), list = lines(S.who, S.cat);
    return `<div class="title">${icon("one")}<h2>Profile</h2></div><button type="button" class="swap" data-do="lower" data-arg="relations" aria-label="Show the relationships">${icon("two")}</button>
      <div id="cats" role="group" aria-label="Categories">${C.CATEGORIES.map(([k, name]) => { const n = lines(S.who, k).length; return `<button type="button" data-do="cat" data-arg="${k}" data-n="${n}" aria-pressed="${S.cat === k}" aria-label="${name}, ${n}" title="${name}">${icon(k)}</button>`; }).join("")}</div>
      <h3 id="cat">${cat[1]}</h3><ul id="lines-of">${list.length ? list.map(([t, n]) => `<li${n ? ' class="new"' : ""}>${t}</li>`).join("") : '<li class="none" style="background:none">Nothing here yet.</li>'}</ul>`;
  }

  /* ---- right ---- */
  const tab = (i, label, star) => `<button type="button" class="tab" data-do="list" aria-label="${label}">${icon(i)}${star ? flag : ""}</button>`;
  function headHTML() {
    const at = S.at[S.tool], s = SOURCES[at], others = of(S.tool).some((id) => id !== at && isNew(id)) && !closed(), title = (i, t, list) => `<div class="title${list ? " list" : ""}">${icon(i)}<h2>${t}</h2></div>`, home = `<button type="button" class="tab home" data-do="home" aria-label="Back to the ${S.tool === "reader" ? "page" : "computer"}">${icon("home")}</button>`;
    if (closed() && S.at.end) return title("mark", "Conclusion", true);
    if (S.tool === "reader") {
      if (at === "list") return `${title("mark", "Bookmarks", true)}<span class="stored">${of("reader").length} STORED</span>${home}`;
      const pages = of("reader").filter((id) => SOURCES[id].site === s.site), i = pages.indexOf(at), go = (k, cls, label) => `<button type="button" class="page ${cls}" data-do="open" data-arg="${pages[k] || ""}" aria-label="${label}"${pages[k] ? "" : " disabled"}></button>`;
      return `${tab("mark", "Bookmarks", others)}${title("home", "Website")}<p class="place">${s.title}</p>${go(i - 1, "back", "Page before")}${go(i + 1, "next", "Next page")}`;
    }
    if (S.tool === "listener") return at === "list" ? title("quote", "Communications", true) : `${tab("quote", "Communications", others)}${title(s.kind, KINDS[s.kind])}`;
    if (at === "list") return `${title("mark", "Devices", true)}<span class="stored">${of("insider").length} STORED</span>${home}`;
    if (at === "desk") return `${tab("mark", "Devices", others)}${title("screen", "Tamsin's PC")}`;
    return `${tab("mark", "Devices", others)}${title("home", "Document")}<p class="place">${s.file}</p>`;
  }

  const BLOCKS = {
    head: (t) => `<h2>${t}</h2>`, by: (t) => `<p class="by">${t}</p>`, p: (t) => `<p>${mark(t)}</p>`, pic: (n, t) => `<figure>${picture(n)}<figcaption>${t}</figcaption></figure>`,
    sent: () => `<ul>${S.sent.filter((f) => FRAGMENTS[f].who === "tamsin" && FRAGMENTS[f].cat).slice(0, 4).map((f) => `<li>${FRAGMENTS[f].text.replace(/^(.*?): /, "has a contact: $1, ")}</li>`).join("") || "<li>is hard to say anything about</li>"}</ul>`,
    wall: (name, status, about, list) => `<p class="status">${status}</p><p class="sign" aria-hidden="true">Pinwall</p><div class="me">${portrait("tamsin")}<h2>${name}</h2><p>${about}</p><dl>${list.map(([a, b]) => `<div><dt>${a}</dt><dd>${mark(b)}</dd></div>`).join("")}</dl></div>`,
    likes: (t, list) => `<h3>${t}</h3><ul class="likes">${list.map(([n, l]) => `<li>${picture(n)}<span>${l}</span></li>`).join("")}</ul>`,
    post: (when, t, pic) => `<div class="post">${portrait("tamsin")}<b>Tamsin Orrel, ${when}</b><p>${mark(t)}</p>${pic ? `<figure>${picture(pic)}</figure>` : ""}</div>`,
    mono: (t) => `<p class="text">${mark(t)}</p>`, photo: (n, t) => `<figure>${picture(n).replace("<img", '<img class="shot"')}<figcaption>${t}</figcaption></figure>`,
  };
  const body = (s) => s.body.map(([k, ...rest]) => BLOCKS[k](...rest)).join("");

  function bookmarksHTML() {
    return Object.entries(C.SITES).map(([site, { name }]) => { const list = of("reader").filter((id) => SOURCES[id].site === site); return `<div class="block"><div class="tile ${site === "slate" ? "slate-tile" : "pin-tile"}" aria-hidden="true">${site === "slate" ? "Slate" : "Pinwall"}</div><h3 class="bar">${name}${list.some(isNew) && !closed() ? `<i class="corner">${icon("star")}</i>` : ""}</h3>${list.map((id) => `<button type="button" class="item${isNew(id) ? " fresh-item" : ""}" data-do="open" data-arg="${id}">${SOURCES[id].title}${ends(id)}</button>`).join("")}</div>`; }).join("");
  }
  function devicesHTML() {
    const list = of("insider");
    return `<div class="block"><div class="tile">${icon("screen")}</div><h3 class="bar">Tamsin's PC${list.some(isNew) && !closed() ? `<i class="corner">${icon("star")}</i>` : ""}</h3>${list.map((id) => `<button type="button" class="item${isNew(id) ? " fresh-item" : ""}" data-do="open" data-arg="${id}">${SOURCES[id].file}${ends(id)}</button>`).join("")}</div>`;
  }
  function commsHTML() {
    return ["tamsin", "jory"].map((who) => {
      const mine = of("listener").filter((id) => SOURCES[id].owner === who); if (!mine.length) return "";
      return `<div class="block">${portrait(who)}<h3 class="bar up">${nameOf(who)}</h3>${Object.entries(KINDS).map(([kind, label]) => { const list = mine.filter((id) => SOURCES[id].kind === kind); return list.length ? `<p class="sub">${label}</p>${list.map((id) => { const s = SOURCES[id], way = icon(s.out ? "right" : "left"), k = icon(kind).replace('class="i"', 'class="i kind"'); return `<button type="button" class="row${s.live && isNew(id) ? " hot" : ""}" data-do="open" data-arg="${id}"><span class="dir">${s.out ? k + way : way + k}</span><b>${s.date}</b><b>${kind === "mail" ? "Subject" : "Session"}</b><span>${s.title}</span>${ends(id)}</button>`; }).join("")}` : ""; }).join("")}</div>`;
    }).join("");
  }
  function sessionHTML(id) {
    const s = SOURCES[id], live = s.live && S.shown < s.body.length, way = `<p class="way">${icon(s.out ? "right" : "left")}${s.out ? "Outgoing" : "Incoming"} ${s.kind === "mail" ? "mail" : "session"}<b>${s.date}</b></p>`;
    if (s.kind === "mail") return `<div class="session">${way}<div class="letter"><dl><div><dt>From</dt><dd>${s.with}</dd></div><div><dt>To</dt><dd>${nameOf(s.owner)}</dd></div><div><dt>Subject</dt><dd>${s.title}</dd></div></dl><p>${mark(s.body[0][1])}</p></div></div>`;
    const msgs = (live ? s.body.slice(0, S.shown + 1) : s.body).map(([who, text], i) => {
      const right = (who === "tamsin") === (s.kind === "call"), first = s.kind === "call" || !i || s.body[i - 1][0] !== who, typing = live && i === S.shown;
      return `<div class="msg${right ? " right" : ""}${first ? " first" : ""}">${first ? portrait(who) : ""}<div><h3>${nameOf(who)}<time>${s.live ? "just now" : s.kind === "call" ? "earlier" : s.date}</time></h3><p>${typing ? "..." : mark(text)}</p></div></div>`;
    }).join("");
    return `<div class="session${s.kind === "call" ? " call" : ""}">${way}<p class="note start">Recording started</p>${msgs}<p class="note last">${live ? "Session in progress ..." : "Session closed."}</p></div>`;
  }
  function deskHTML() {
    const files = S.folder && of("insider").filter((id) => SOURCES[id].folder === S.folder), wall = `style="background-image:url(${A.image("desk")})"`;
    const path = `<p class="path">${S.folder ? '<button type="button" data-do="folder" data-arg="">Desktop</button> / ' + S.folder : "Desktop"}</p>`, star = icon("star").replace('class="i"', 'class="i fresh"') + dot;
    if (S.folder) return `<div class="pc" ${wall}>${path}${files.map((id, i) => `<button type="button" class="thing" style="left:${17 + i * 24}%;top:12%" data-do="open" data-arg="${id}">${icon(SOURCES[id].photo ? "photo" : "paper")}<span>${SOURCES[id].file}</span>${isNew(id) ? star : ""}</button>`).join("")}</div>`;
    return `<div class="pc" ${wall}>${path}${C.FOLDERS.map(([name, i, x, y]) => `<button type="button" class="thing${x > 50 ? " right" : ""}" style="left:${x}%;top:${y}%" data-do="folder" data-arg="${name}">${icon(i)}<span>${name}</span>${Object.keys(SOURCES).some((id) => SOURCES[id].folder === name && isNew(id)) ? star : ""}</button>`).join("")}</div>`;
  }
  function endHTML() {
    const e = S.end, seen = endings(), kept = e.kept;
    return `<div class="end-page"><h2 tabindex="-1" id="end-title">${e.title}</h2>${e.blocks.map(([, t]) => `<p>${t}</p>`).join("")}
      <h3>What the Bureau was told</h3>${S.sent.length ? `<ul>${S.sent.map((f) => `<li>${FRAGMENTS[f].who === "jory" ? "Jory Pell " : ""}${FRAGMENTS[f].text}</li>`).join("")}</ul>` : "<p>Nothing.</p>"}
      <h3>What you read and did not send</h3>${kept.length ? `<ul>${kept.map((f) => `<li>${FRAGMENTS[f].who === "jory" ? "Jory Pell " : ""}${FRAGMENTS[f].text}</li>`).join("")}</ul>` : "<p>Nothing.</p>"}${e.missed ? `<p>There ${e.missed === 1 ? "was one more fragment" : `were ${e.missed} more fragments`} that you never opened.</p>` : ""}
      <h3>One more file</h3><p>The desk has kept notes too: what you opened, in which order, and what you did not mention.</p>
      <div class="acts"><button type="button" class="solid" data-do="who" data-arg="observer">Read the file on Observer 7</button><button type="button" class="solid" data-do="again">Start again</button><span>Conclusions seen: ${seen.length} of ${Object.keys(C.ENDINGS).length}</span></div></div>`;
  }
  function viewHTML() {
    const at = S.at[S.tool]; if (closed() && S.at.end) return endHTML();
    if (S.tool === "listener") return at === "list" ? commsHTML() : sessionHTML(at);
    if (S.tool === "insider") return at === "list" ? devicesHTML() : at === "desk" ? deskHTML() : `<div class="doc"><p class="file">${SOURCES[at].file}</p>${body(SOURCES[at])}</div>`;
    if (at === "list") return bookmarksHTML();
    const s = SOURCES[at]; return s.site === "slate" ? `<article class="slate"><p class="mast">The Morning Slate<small>Pellam, since the first bridge</small></p>${body(s)}</article>` : `<article class="wall dark">${body(s)}</article>`;
  }
  const placeOf = (id) => { const s = SOURCES[id]; return s.kind ? `The ${s.kind === "call" ? "call" : s.kind} with ${s.with === "Tamsin Orrel" ? nameOf(s.owner) : s.with}` : `“${s.title}”`; };
  function conflictHTML(f) {
    const F = FRAGMENTS[f], other = C.HOME[F.versus], open = here(other);
    return `<div class="top">${icon("turn")}<span id="two-title">Two versions</span><button type="button" data-do="calm" aria-label="Close">${icon("cross")}</button></div><div class="whom">${portrait(F.who)}<span>${nameOf(F.who).replace(" ", "<br>")}</span></div><div class="what">${icon(F.cat)}<p>${F.text}</p></div><div class="do"><button type="button" data-do="disable" data-arg="${f}">Disable ${icon("no")}</button><button type="button" class="send" data-do="hold" data-arg="${f}">Send ${icon("up")}</button></div><div class="other"><p>${open ? `${placeOf(other)} says something else. Send one, and the other is lost.` : "Some source that you cannot open yet says something else. Send this one, and the other is lost."}</p>${open ? `<button type="button" data-do="other" data-arg="${F.versus}">Show the other ▸</button>` : ""}</div>`;
  }

  /* ---- the message of the adviser, and sending ---- */
  const rennHTML = () => `${portrait("renn")}<b>Odile Renn, adviser</b><p>${S.talk.text}</p>${S.talk.acts ? `<div class="acts">${S.talk.acts.map(([label, act, cls]) => `<button type="button" class="${cls || "solid"}" data-do="${act}">${label}</button>`).join("")}</div>` : ""}<button type="button" class="x" data-do="hush" aria-label="Close the message">${icon("cross")}</button>`;
  const ring = (inner) => `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><path fill="none" stroke="#fff" stroke-width="8" d="M50 5l24 7 17 17 4 21-6 24-17 15-22 6-24-7-16-17-5-22 7-23 17-15z"/>${inner}</svg>`;
  function dropHTML() {
    const text = S.held ? `<q>${FRAGMENTS[S.held].text}</q>` : "";
    if (S.phase === "sending") return `${ring(`<g fill="#fff">${Array.from({ length: 8 }, (_, i) => `<circle cx="${50 + 21 * Math.cos(i * 0.7854)}" cy="${50 + 21 * Math.sin(i * 0.7854)}" r="${3 + i * 0.5}" opacity="${0.45 + i * 0.075}"/>`).join("")}</g>`)}<small>One moment</small><strong>Uploading</strong>${text}`;
    if (S.phase === "done") return `${ring('<path fill="#fff" d="M29 47l14 13 27-29 8 8-35 38-22-22z"/>')}<small>It is in the file</small><strong>Upload complete</strong>${text}`;
    return `${ring('<path fill="#fff" d="M50 21l28 28H64v25H36V49H22z"/>')}<small>${S.dragging ? "Let go here to" : "Press here to"}</small><strong>Send to MIRROR</strong><em>${icon("warn")}You cannot take it back</em>${text}`;
  }

  /* ---- drawing ---- */
  const last = {};
  const put = (id, html) => { if (last[id] === html) return false; last[id] = html; $(id).innerHTML = html; return true; };
  const wide = () => !window.matchMedia("(max-width: 1000px), (max-height: 520px)").matches;
  function draw(top) {
    put("date", dateHTML()); put("line", lineHTML()); put("tools", toolsHTML()); $("lines").firstElementChild.setAttribute("d", linesPath()); $("tongue").style.left = 133 + 13.9 * TOOLS.indexOf(S.tool) + "rem";
    put("who", whoHTML()); put("card", cardHTML()); $("lower").className = S.lower; put("lower", S.lower === "profile" ? profileHTML() : graphHTML());
    put("head", headHTML()); put("view", `<div id="page">${viewHTML()}</div>`); if (top) $("view").scrollTop = 0;
    $("renn").hidden = !S.talk; if (S.talk) put("renn", rennHTML());
    $("dim").hidden = !S.phase; if (S.phase) { put("drop", dropHTML()); $("drop").className = S.phase === "hold" ? "" : "busy"; $("keep").hidden = S.phase !== "hold"; }
    if (S.conflict) placeConflict(); thumb();
  }
  function placeConflict() {
    const span = $("page").querySelector(`[data-arg="${S.conflict}"]`), page = $("page"); let box = $("two"); if (box) box.remove(); if (!span) return;
    box = document.createElement("div"); box.id = "two"; box.className = "two-versions"; box.setAttribute("role", "dialog"); box.setAttribute("aria-labelledby", "two-title"); box.innerHTML = conflictHTML(S.conflict); page.append(box);
    const rects = span.getClientRects(), r = rects[rects.length - 1], p = page.getBoundingClientRect(), rem = parseFloat(getComputedStyle(document.documentElement).fontSize), mid = r.left - p.left + Math.min(r.width / 2, 8 * rem), x = Math.max(0, Math.min(p.width - box.offsetWidth, r.left - p.left));
    box.style.left = x + "px"; box.style.top = r.bottom - p.top + 2.8 * rem + "px"; box.style.setProperty("--tip", (wide() ? Math.max(4.1 * rem, r.left - p.left - x + 2 * rem) : mid - 0.5 * rem) + "px");
    page.style.minHeight = box.offsetTop + box.offsetHeight + 2 * rem + "px"; box.scrollIntoView({ block: "nearest" });
  }
  function thumb() { const v = $("view"), t = $("thumb"), all = v.scrollHeight, see = v.clientHeight; t.hidden = all <= see + 2; if (t.hidden) return; t.style.height = Math.max(24, (see * see) / all) + "px"; t.style.transform = `translateY(${(v.scrollTop / (all - see)) * (see - Math.max(24, (see * see) / all))}px)`; }
  const say = (t) => { $("say").textContent = t; }, focusOn = (sel) => { const e = sel && document.querySelector(sel); if (e) e.focus({ preventScroll: true }); return !!e; };

  /* ---- what the visitor does ---- */
  const later = (ms, f) => { const r = run; clearTimeout(timer); timer = setTimeout(() => { if (r === run) f(); }, ms); };
  function show() { if (!wide()) $("right").scrollIntoView({ block: "start" }); else $("view").focus({ preventScroll: true }); }
  function opening(id) {
    const s = SOURCES[id]; if (!s || !here(id)) return;
    const first = isNew(id); if (first && !closed()) S.opened.push(id);
    S.at.end = false; S.tool = s.tool; S.at[s.tool] = id; S.conflict = ""; S.talk = null; if (s.folder) S.folder = s.folder;
    if (s.live) { if (first && !calm() && !closed()) { S.shown = 0; next(); } else S.shown = s.body.length; }
    draw(true); if (!focusOn("#head .tab")) show(); if (!wide()) show(); say(`${s.title}, open`);
  }
  /* a session that is happening now: one message about every second */
  function next() { later(EACH, () => { S.shown++; tone("tick"); if (S.at.listener === "live") { draw(); $("view").scrollTop = 1e6; } if (S.shown < SOURCES.live.body.length) next(); }); }
  function hold(f, dragging = false) {
    if (closed() || S.phase || ["sent", "off"].includes(state(f)) || !FRAGMENTS[f]) return;
    if (full()) { talk(`The file holds ${HOLDS}. It is full.`, [["Close the file", "finish"]]); return; }
    back = f; S.held = f; S.phase = "hold"; S.dragging = dragging; S.conflict = ""; S.talk = null; S.who = FRAGMENTS[f].who; const b = $("two"); if (b) b.remove(); tone("take"); draw(); if (!dragging) { $("drop").focus(); say("Fragment taken. Press Enter to send it, Escape to keep it here."); }
  }
  const refocus = () => { if (back && !focusOn(`#page [data-arg="${back}"][tabindex]`)) $("view").focus({ preventScroll: true }); };
  function cancel() { if (S.phase !== "hold") return; S.phase = S.held = ""; S.dragging = false; draw(); refocus(); say("Not sent."); }
  function send() {
    if (S.phase !== "hold") return; S.phase = "sending"; S.dragging = false; tone("send"); draw(); say("Uploading");
    later(SEND, () => { S.phase = "done"; tone("done"); draw(); say("Upload complete"); later(DONE, () => { const f = S.held; S.phase = S.held = ""; add(f); draw(); if (!focusOn("#renn .acts button")) refocus(); }); });
  }
  function add(f) {
    const F = FRAGMENTS[f], had = { listener: locked("listener"), insider: locked("insider") }; S.sent.push(f); S.last = f; if (F.versus && !S.off.includes(F.versus)) S.off.push(F.versus);
    S.who = F.who; if (F.cat) { S.lower = "profile"; S.cat = F.cat; }
    let text = F.renn; if (had.listener && !locked("listener")) text += " You may listen now: her calls and messages are under Listener."; if (had.insider && !locked("insider")) text += " That is enough for a warrant. Her computer is open, under Insider."; if (S.sent.length === NEWS_AT) text += " The papers have a name already. I wonder how.";
    if (S.sent.length === C.LIVE) text += " And she is typing. Go to Listener."; talk(text + (full() ? " That is all that the file can hold." : ""), full() ? [["Close the file", "finish"], ["Look around first", "hush", "plain"]] : null); say(`Sent. ${F.text}. ${text}`);
  }
  const NEWS_AT = C.NEWS;
  function talk(text, acts) { S.talk = { text, acts }; draw(); }
  const HELLO = `On Tuesday night fourteen cameras went dark in Lantern Square. Tell me about Tamsin Orrel. The system lights what matters: drag it to her profile, or press it. I see only what you send, and the file holds ${HOLDS}.`;
  function close() {
    const n = S.sent.length; if (closed() || S.phase) return;
    talk(n < 3 ? `${n ? (n === 1 ? "One fragment" : "Two fragments") : "Nothing"}? Then I will have to write about something else. Are you sure?` : full() ? "The file is full. I will read it now, and nothing else." : `You have sent ${n}. I will decide on those, and on nothing else.`, [["Close the file", "finish"], ["Keep reading", "hush", "plain"]]); focusOn("#renn .acts button");
  }
  function finish() {
    if (closed() || S.phase) return; clearTimeout(timer); S.stop = Date.now(); S.end = C.conclude(S.sent, S.opened); S.at.end = true; S.talk = null; S.conflict = ""; S.last = "";
    const seen = endings(); if (!seen.includes(S.end.end)) try { localStorage.setItem("mirror", JSON.stringify([...seen, S.end.end])); } catch { /* private window: nothing is kept */ }
    if (S.end.end === "observer") { S.who = "observer"; S.lower = "profile"; S.cat = "activity"; } else if (S.end.end === "friend") { S.who = "jory"; S.lower = "relations"; } else { S.who = "tamsin"; S.lower = "relations"; }
    tone("end"); draw(true); $("end-title").focus({ preventScroll: true }); if (!wide()) $("right").scrollIntoView({ block: "start" });
  }
  function endings() { try { const v = JSON.parse(localStorage.getItem("mirror")); return Array.isArray(v) ? v.filter((x) => x in C.ENDINGS) : []; } catch { return []; } }
  function again() { run++; clearTimeout(timer); S = fresh(); S.talk = { text: HELLO }; const b = $("two"); if (b) b.remove(); draw(true); if (!wide()) window.scrollTo(0, 0); focusOn("#renn .x"); }

  const DO = {
    again, close, finish, cancel, drop: send, hold: (f) => hold(f), open: opening,
    tool(t) { if (locked(t)) { talk(t === "listener" ? "Send me one fragment first. Then you may listen." : `Send me ${C.INSIDER} fragments. Then I can ask for her computer.`); return; } S.at.end = false; S.tool = t; S.conflict = ""; S.talk = null; draw(true); show(); },
    list() { S.at[S.tool] = "list"; S.conflict = ""; draw(true); show(); }, home() { S.at[S.tool] = S.tool === "reader" ? S.opened.filter((id) => SOURCES[id].tool === "reader").pop() : "desk"; S.folder = ""; draw(true); show(); },
    folder(f) { S.folder = f; S.at.insider = "desk"; draw(true); focusOn(".pc .thing"); },
    who(w) { S.who = w; if (w === "observer") { S.lower = "profile"; S.cat = "activity"; } draw(); if (w === "observer") { say("Observer 7"); focusOn('#cats [aria-pressed="true"]'); if (!wide()) $("who").scrollIntoView({ block: "start" }); } else focusOn(`#graph [data-arg="${w}"]`); },
    lower(l) { S.lower = l; draw(); focusOn("#lower .swap"); }, cat(c) { S.cat = c; draw(); focusOn(`#cats [data-arg="${c}"]`); },
    pick(f) { if (closed() || ["sent", "off"].includes(state(f))) return; if (state(f) === "two") { S.conflict = f; S.talk = null; back = f; tone("two"); draw(); focusOn("#two .send"); } else hold(f); },
    calm() { S.conflict = ""; const b = $("two"); if (b) b.remove(); $("page").style.minHeight = ""; refocus(); },
    disable(f) { S.off.push(f); S.conflict = ""; back = ""; draw(); $("view").focus({ preventScroll: true }); say("Disabled"); },
    other(f) { opening(C.HOME[f]); const e = $("page").querySelector(`[data-arg="${f}"]`); if (e) { e.scrollIntoView({ block: "center" }); e.focus({ preventScroll: true }); } },
    talk() { if (!S.talk) talk(S.last ? FRAGMENTS[S.last].renn : closed() ? "The file is closed. Thank you for your eyes." : HELLO); else DO.hush(); }, hush() { S.talk = null; draw(); if (!closed()) refocus(); },
  };

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-do]"); if (moved) { moved = false; return; }
    if (S.phase && !(b && ["drop", "cancel", "again"].includes(b.dataset.do))) { cancel(); return; }
    if (b) DO[b.dataset.do]?.(b.dataset.arg); else if (S.talk && !S.talk.acts) DO.hush();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (S.phase) cancel(); else if (S.conflict) DO.calm(); else if (S.talk) DO.hush(); return; }
    if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".frag[tabindex]")) { e.preventDefault(); DO.pick(e.target.dataset.arg); }
    if (e.key === "Tab" && S.phase) { e.preventDefault(); (document.activeElement === $("drop") ? $("keep") : $("drop")).focus(); }
  });

  /* Dragging, with a mouse or a pen. A finger scrolls the page, so it presses instead. */
  let grip = null, moved = false;
  const over = (x, y) => { const r = $("drop").getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
  document.addEventListener("pointerdown", (e) => { moved = false; const f = e.target.closest(".frag[tabindex]"); if (f && e.button === 0 && e.pointerType !== "touch") grip = { f: f.dataset.arg, x: e.clientX, y: e.clientY, on: false }; });
  document.addEventListener("pointermove", (e) => {
    if (!grip) return; if (!grip.on) { if (Math.hypot(e.clientX - grip.x, e.clientY - grip.y) < 6) return; hold(grip.f, true); if (S.phase !== "hold") { grip = null; return; } grip.on = true; document.body.classList.add("dragging"); $("chip").innerHTML = icon("list"); $("chip").hidden = false; }
    $("chip").style.transform = `translate(${e.clientX - 6}px, ${e.clientY - 46}px)`; $("drop").classList.toggle("over", over(e.clientX, e.clientY));
  });
  const drop = (e) => { const g = grip; grip = null; if (!g || !g.on) return; moved = true; setTimeout(() => { moved = false; }, 0); $("chip").hidden = true; document.body.classList.remove("dragging"); if (e.type === "pointerup" && over(e.clientX, e.clientY)) send(); else cancel(); };
  document.addEventListener("pointerup", drop); document.addEventListener("pointercancel", drop);
  document.addEventListener("dragstart", (e) => e.preventDefault());

  $("view").addEventListener("scroll", thumb); window.addEventListener("resize", () => { thumb(); if (S.conflict) placeConflict(); });
  let pull = null; $("thumb").addEventListener("pointerdown", (e) => { pull = { y: e.clientY, top: $("view").scrollTop }; $("thumb").setPointerCapture(e.pointerId); e.preventDefault(); });
  $("thumb").addEventListener("pointermove", (e) => { if (pull) $("view").scrollTop = pull.top + (e.clientY - pull.y) * $("view").scrollHeight / $("view").clientHeight; }); for (const t of ["pointerup", "pointercancel"]) $("thumb").addEventListener(t, () => { pull = null; });

  /* ---- sound: synthesised here, off by default ---- */
  let audio = null, sound = false;
  const NOTES = { take: [[520, 0, 0.05]], send: [[330, 0, 0.12], [440, 0.1, 0.12]], done: [[440, 0, 0.1], [660, 0.09, 0.22]], two: [[300, 0, 0.09], [283, 0.09, 0.16]], tick: [[880, 0, 0.03]], end: [[220, 0, 0.5], [165, 0.35, 0.9]] };
  function tone(name) { if (!sound) return; for (const [hz, at, long] of NOTES[name]) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at; o.type = "triangle"; o.frequency.value = hz; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + long + 0.05); } }
  $("sound").addEventListener("click", () => { sound = !sound; if (sound && !audio) audio = new window.AudioContext(); $("sound").setAttribute("aria-pressed", String(sound)); tone("done"); });

  A.mosaic($("desk")); again();
  window.MIRROR = { get S() { return S; }, DO, draw, hold, send, add, state, here, of, observer, viewHTML, headHTML, graphHTML, profileHTML, cardHTML, conflictHTML, dropHTML, toolsHTML, lineHTML, dateHTML };
})();
