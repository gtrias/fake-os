"use strict";
/* CORDILL — homage to the messenger of Emily Is Away (2015). The page has five windows
   and one conversation. Times marked T1 were measured on the trailer of the Steam page;
   the rest is ours. window.CORDILL is for the tests and the captures. */
(() => {
  const { evenings, ends, end, others, nick: HER, nicks, names, friend } = window.STORY;
  const $ = (id) => document.getElementById(id);
  const stage = $("stage"), KEY = "cordill";
  const PAUSE = 1000;                                                            // T1: from sending to the sign
  const writing = (text) => Math.min(2000, 1000 + Math.max(0, text.length - 20) * 20); // T1: 1.0 s short, 1.6–2.0 s long
  const NOTE = 3000;                                                             // T1
  const STEPS = [2, 1, 3, 2, 2];                                                 // T1: one to three letters each time
  const COLOURS = [["white", "#ffffff"], ["yellow", "#fcfc00"], ["cyan", "#00fcfc"], ["lime", "#00fc00"], ["silver", "#c0c0c0"], ["olive", "#808000"], ["teal", "#008080"], ["green", "#009800"],
    ["grey", "#808080"], ["red", "#f00000"], ["blue", "#0000f0"], ["magenta", "#f000f0"], ["black", "#000000"], ["maroon", "#780000"], ["navy", "#000078"], ["purple", "#780078"]];
  const PICTURES = { tins: "Two tins", fish: "Fish", moon: "Moon", cactus: "Cactus", tape: "Cassette", snail: "Snail", house: "House", brolly: "Umbrella", light: "Lighthouse", toast: "Toast", knot: "Knot", wave: "Wave" };
  const STATES = [["s-can", "here"], ["s-back", "back soon"], ["s-gone", "gone"]];

  const fresh = () => ({ me: "", nick: "", icon: "tins", ink: "#000000", paper: "#ffffff", evening: 0, near: 0, f: {}, kept: [], last: 0, seen: [], painted: false });
  let S = fresh();
  let phase = "off";      // off, wait, choose, write, full, over
  let beat = 0, asks = null, pick = null, typed = 0, step = 0, reply = null, herState = 2, minute = 0, since = 0, picked = "tins", taught = 0;
  let before = null;       // the state at the start of the last evening
  let auto = false, scale = 1, timers = [], noteTimer = 0, front = "", choosing = null;

  /* ---- small tools ---- */
  const make = (tag, text, className) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (className) e.className = className; return e; };
  const picture = (id) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), u = document.createElementNS("http://www.w3.org/2000/svg", "use"); u.setAttribute("href", "#" + id); s.appendChild(u); s.setAttribute("aria-hidden", "true"); return s; };
  const use = (box, id) => box.replaceChildren(...(box.tagName === "svg" ? picture(id).childNodes : [picture(id)]));
  const after = (ms, f) => { timers.push(window.setTimeout(f, ms * scale)); };
  const halt = () => { timers.forEach(window.clearTimeout); timers = []; };
  const say = (t) => (typeof t === "function" ? t(S) : t);
  const save = () => { try { window.localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* a private window keeps nothing */ } };
  const light = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };

  /* ---- sound: own synthesis, off until the visitor asks ---- */
  let audio = null;
  const tone = (from, to, start, length, type, volume) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + start;
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.0001, t + length);
    o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + length);
  };
  const SOUNDS = { // T1: sending and receiving take 0.4–0.5 s, and receiving is higher
    send: () => { tone(392, 330, 0, .16, "triangle", .16); tone(294, 262, .14, .3, "triangle", .14); },
    get: () => { tone(587, 622, 0, .14, "triangle", .16); tone(880, 831, .13, .32, "triangle", .13); },
    key: () => tone(190 + Math.random() * 60, 90, 0, .03, "square", .025),
    pick: () => { tone(740, 700, 0, .09, "sine", .16); tone(740, 700, .16, .2, "sine", .14); },
  };
  const play = (name) => { if (audio) SOUNDS[name](); };
  $("sound").addEventListener("click", () => {
    if (audio) { audio.close(); audio = null; } else { audio = new window.AudioContext(); play("get"); }
    $("sound").setAttribute("aria-pressed", String(!!audio));
  });

  /* ---- windows and taskbar ---- */
  const LABELS = { "w-sign": () => "your line", "w-icons": () => "pictures", "w-list": () => "the line", "w-chat": () => `${HER} chat`, "w-end": () => "the end" };
  let open = [], away = new Set(), z = 1;
  const inside = { "w-sign": "nick", "w-icons": "icon-ok", "w-chat": "reply", "w-end": "end-name", "w-list": "people" };
  function windows() {
    for (const id of [...Object.keys(LABELS), "w-card"]) $(id).hidden = !open.includes(id) || away.has(id);
    front = open.filter((id) => !away.has(id)).sort((a, b) => $(b).style.zIndex - $(a).style.zIndex)[0] || "";
    $("w-list").dataset.front = front === "w-list"; // its shadow does not add to that of the chat
    $("tasks").replaceChildren(...open.filter((id) => LABELS[id]).map((id) => {
      const b = make("button", LABELS[id](), id === front ? "on" : ""); b.type = "button";
      b.setAttribute("aria-pressed", String(id === front));
      b.addEventListener("click", () => { if (id === front) putAway(id); else show(id); });
      return b;
    }));
  }
  function show(id, focus = true) {
    if (!open.includes(id)) open.push(id);
    away.delete(id); $(id).style.zIndex = ++z; windows();
    if (focus && inside[id]) $(inside[id]).focus({ preventScroll: true });
    if (id === "w-chat") bottom();
  }
  const close = (...ids) => { open = open.filter((id) => !ids.includes(id)); ids.forEach((id) => away.delete(id)); windows(); };
  const putAway = (id) => { away.add(id); windows(); };
  /* The story goes on, so a window that it needs is only put away; the taskbar brings it back. */
  for (const id of [...Object.keys(LABELS), "w-card"]) {
    const [min, x] = [$(id).querySelector(".min"), $(id).querySelector(".x")];
    min?.addEventListener("click", () => putAway(id));
    x.addEventListener("click", () => { if (id === "w-card") { close(id); $("profile").focus(); } else if (id === "w-icons" && open.includes("w-chat")) close(id); else putAway(id); });
    $(id).addEventListener("pointerdown", (e) => { if (id !== front && !e.target.closest("header button")) { $(id).style.zIndex = ++z; windows(); } });
  }
  const hour = (m) => { const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
  const clock = () => { $("clock").textContent = hour(minute + Math.floor((window.performance.now() - since) / 60000)); };
  window.setInterval(clock, 5000);

  /* ---- your line ---- */
  const ready = () => { const on = !!($("nick").value.trim() && $("name").value.trim()); $("enter").disabled = !on; use($("enter"), on ? "s-go" : "s-nogo"); };
  $("nick").addEventListener("input", ready); $("name").addEventListener("input", ready);
  const surprise = (field, list) => () => { const rest = list.filter((x) => x !== $(field).value); $(field).value = rest[Math.floor(Math.random() * rest.length)]; ready(); };
  $("any-nick").addEventListener("click", surprise("nick", nicks));
  $("any-name").addEventListener("click", surprise("name", names));
  $("sign").addEventListener("submit", (e) => {
    e.preventDefault(); ready();
    if ($("enter").disabled) return;
    S.nick = $("nick").value.trim(); S.me = $("name").value.trim().toLowerCase();
    play("pick"); close("w-sign"); pictures();
  });

  /* ---- pictures ---- */
  function pictures() { picked = S.icon; $("year").textContent = evenings[S.evening].date.slice(-4); marks(); show("w-icons"); }
  const marks = () => tiles.forEach(([id, b]) => b.setAttribute("aria-pressed", String(id === picked)));
  const tiles = Object.entries(PICTURES).map(([id, name]) => {
    const b = make("button"); b.type = "button"; b.setAttribute("aria-label", name); b.appendChild(picture("i-" + id));
    b.addEventListener("click", () => { picked = id; marks(); });
    $("grid").appendChild(b); return [id, b];
  });
  const apply = () => { S.icon = picked; use($("my-pic"), "i-" + S.icon); };
  $("icon-apply").addEventListener("click", apply);
  $("icon-ok").addEventListener("click", () => { apply(); close("w-icons"); if (phase === "off") evening(0); else if (open.includes("w-chat")) show("w-chat"); });
  $("my-pic").addEventListener("click", pictures);

  /* ---- between evenings ---- */
  function evening(n) {
    halt(); S.evening = n; save();
    if (n === evenings.length - 1) before = JSON.stringify(S);
    const e = evenings[n];
    phase = "off"; beat = 0; herState = 2; open = []; away.clear(); windows();
    stage.dataset.sky = e.sky; minute = e.clock; since = window.performance.now(); clock();
    use($("her-pic"), e.picture); use($("my-pic"), "i-" + S.icon);
    $("t-chat").textContent = `${HER} - Open Line`;
    $("log").replaceChildren(); $("typing").textContent = ""; hint(""); paint(); blank();
    $("date-day").textContent = e.date; $("date-hour").textContent = hour(e.clock);
    $("date").hidden = false; $("date-go").focus();
    after(3500, line);
  }
  $("date").addEventListener("click", () => line());

  /* ---- the line ---- */
  function line() {
    if ($("date").hidden) return;
    halt(); $("date").hidden = true; phase = "wait"; people(); show("w-list");
    after(1200, () => { herState = 0; people(true); play("pick"); after(1500, chat); }); // T1: the chat opens after 1–2 s
  }
  const everybody = () => [{ nick: HER, state: herState }, ...others.map((o) => ({ nick: o.nick, state: o.on[S.evening], profile: o.profile }))].sort((a, b) => a.state - b.state);
  function people(news) {
    $("people").replaceChildren(...everybody().map((p) => {
      const li = make("li"), b = make("button"); b.type = "button";
      b.appendChild(picture(STATES[p.state][0])); b.appendChild(make("b", p.nick)); b.appendChild(make("span", STATES[p.state][1]));
      if (news && p.nick === HER) b.className = "new";
      b.addEventListener("click", () => { if (p.nick !== HER) card(p); else if (open.includes("w-chat")) show("w-chat"); else if (herState === 0) chat(); else card(p); });
      li.appendChild(b); return li;
    }));
  }
  function card(p) {
    $("card-nick").textContent = p.nick;
    $("card-state").replaceChildren(picture(STATES[p.state][0]), make("span", STATES[p.state][1]));
    $("words").replaceChildren(...(p.profile || evenings[S.evening].profile).map(([c, t]) => make("p", t, c)));
    show("w-card"); $("w-card").querySelector(".x").focus();
  }
  $("profile").addEventListener("click", () => card({ nick: HER, state: herState }));

  /* ---- the chat ---- */
  function bar() {
    const l = $("log"), all = l.scrollHeight, seen = l.clientHeight;
    $("thumb").hidden = all <= seen + 2;
    if (all > 0) { $("thumb").style.height = `${seen * seen / all}px`; $("thumb").style.marginTop = `${l.scrollTop * seen / all}px`; }
  }
  const bottom = () => { $("log").scrollTop = $("log").scrollHeight; bar(); };
  $("log").addEventListener("scroll", bar);
  window.addEventListener("resize", bar);
  $("thumb").addEventListener("pointerdown", (e) => {
    const l = $("log"), y = e.clientY, top = l.scrollTop;
    $("thumb").setPointerCapture(e.pointerId);
    $("thumb").onpointermove = (m) => { l.scrollTop = top + (m.clientY - y) * l.scrollHeight / l.clientHeight; };
    $("thumb").onpointerup = $("thumb").onpointercancel = () => { $("thumb").onpointermove = null; };
  });
  function put(who, text) {
    const li = make("li", undefined, who === null ? "mark" : who === S.nick ? "me" : "");
    if (who === null) li.textContent = text;
    else {
      li.append(make("b", who + ":"), " " + text);
      if (who === S.nick) { if (S.paper !== "#ffffff") li.style.background = S.paper; li.style.color = S.ink; if (contrast("#f00000", S.paper) < 1.8) li.firstChild.style.color = S.ink; }
    }
    $("log").appendChild(li); bottom();
  }
  function hint(text, stay) {
    window.clearTimeout(noteTimer); $("note").classList.remove("fade"); $("note").textContent = text;
    if (text && !stay) noteTimer = window.setTimeout(() => { $("note").classList.add("fade"); noteTimer = window.setTimeout(() => hint(teach(), true), 500 * scale); }, NOTE * scale);
  }
  /* The first two answers explain themselves. */
  const teach = () => (taught >= 2 ? "" : { choose: "choose an answer", write: "now write it: any key, or tap", full: "enter or the envelope sends it" }[phase] || "");
  const envelope = (on) => { $("send").disabled = !on; use($("send"), on ? "s-send" : "s-unsent"); };
  function blank() { $("reply").replaceChildren(); envelope(false); }

  function chat() {
    if (open.includes("w-chat")) return;
    halt(); people(); show("w-chat"); put(null, `${HER} has picked up`);
    phase = "wait"; ask();
  }
  function ask(first) {
    const b = evenings[S.evening].beats[beat];
    const lines = [...(first ? [first] : []), ...(b ? b.says.map(say) : [])];
    if (S.painted === true) { lines.splice(first ? 1 : 0, 0, "wait, who painted your letters? i like it"); S.painted = "seen"; }
    phase = "wait";
    const next = (i) => after(i ? 300 : PAUSE, () => {
      $("typing").textContent = `${HER} is writing...`;
      after(writing(lines[i]), () => {
        $("typing").textContent = ""; put(HER, lines[i]); play("get");
        if (i + 1 < lines.length) next(i + 1); else if (b) choices(typeof b.ask === "function" ? b.ask(S) : b.ask); else after(PAUSE, over);
      });
    });
    next(0);
  }
  function choices(list) {
    asks = list; pick = null; phase = "choose"; envelope(false);
    $("reply").replaceChildren(...list.map(([label], i) => {
      const b = make("button"); b.type = "button"; b.dataset.i = i; b.append(make("i", `${i + 1}.`), make("span", label)); return b;
    }));
    if (!$("note").textContent) hint(teach(), true);
  }
  function choose(i) {
    if (phase !== "choose" || !asks[i]) return;
    pick = i; typed = 0; phase = "write";
    $("reply").replaceChildren(Object.assign(make("p", ""), { id: "draft" }));
    $("reply").focus({ preventScroll: true });
    if (auto) return write(Infinity);
    hint(teach(), true);
  }
  function write(count) {
    if (phase !== "write") return;
    const text = asks[pick][1];
    typed = Math.min(text.length, typed + (count || STEPS[step++ % STEPS.length]));
    $("reply").firstChild.textContent = text.slice(0, typed); $("reply").scrollTop = 1e5; play("key");
    if (typed === text.length) { phase = "full"; envelope(true); hint(teach(), true); }
  }
  function rub() {
    if (phase !== "write" && phase !== "full") return;
    if (!typed) return choices(asks);
    phase = "write"; envelope(false);
    typed = Math.max(0, typed - 2); $("reply").firstChild.textContent = asks[pick][1].slice(0, typed);
  }
  function send() {
    if (phase !== "full") return;
    const [, text, back, { near = 0, set, note } = {}] = asks[pick];
    put(S.nick, text); play("send"); blank(); $("reply").focus({ preventScroll: true });
    S.near += near; S.last = pick; Object.assign(S.f, set); taught++;
    phase = "wait"; hint(note || ""); if (note) S.kept.push(note === "berta keeps that one" ? `berta keeps: ${text}` : note);
    beat++; ask(say(back));
  }
  function over() {
    herState = 2; people(); put(null, `${HER} has hung up`); phase = "over"; play("send");
    const last = S.evening === evenings.length - 1, b = make("button", last ? "hang up" : "hang up, and see you next time"); b.type = "button"; b.dataset.i = "off";
    $("reply").replaceChildren(b);
  }
  function hang() { if (phase !== "over") return; if (S.evening < evenings.length - 1) evening(S.evening + 1); else finish(); }
  $("reply").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) { if (b.dataset.i === "off") hang(); else choose(+b.dataset.i); } else write();
  });
  $("send").addEventListener("click", send);
  $("auto").addEventListener("click", () => { auto = !auto; $("auto").setAttribute("aria-pressed", String(auto)); if (auto) write(Infinity); });

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const button = e.target.closest?.("button, a, input");
    if (e.key === "Escape") { if (choosing) return palette(null); if (front === "w-card") { close("w-card"); $("profile").focus(); return; } }
    if (front !== "w-chat" || !$("date").hidden || choosing) return;
    const own = button && !$("reply").contains(button); // Enter and Space belong to a button that has the focus
    if (own && (e.key === "Enter" || e.key === " " || button.tagName === "INPUT")) return;
    if (phase === "choose") {
      if (/^[1-3]$/.test(e.key)) { e.preventDefault(); return choose(e.key - 1); }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const all = [...$("reply").children], at = all.indexOf(document.activeElement), by = e.key === "ArrowDown" ? 1 : -1;
        e.preventDefault(); all[at < 0 ? (by > 0 ? 0 : all.length - 1) : (at + by + all.length) % all.length].focus();
      }
      return;
    }
    if (phase === "over" && e.key === "Enter" && !button) { e.preventDefault(); return hang(); }
    if (phase !== "write" && phase !== "full") return;
    if (e.key === "Escape") { e.preventDefault(); return choices(asks); }
    if (e.key === "Backspace") { e.preventDefault(); return rub(); }
    if (e.key.length > 1 && e.key !== "Enter") return;
    e.preventDefault();
    if (phase === "write") write(); else if (e.key === "Enter" && !e.repeat) send();
  });

  /* ---- colours ---- */
  function paint() { $("reply").style.backgroundColor = S.paper; $("reply").style.color = S.ink; }
  function palette(what) {
    const old = choosing; choosing = what;
    for (const id of ["ink", "paper"]) $(id).setAttribute("aria-expanded", String(id === what));
    $("palette").hidden = !what;
    if (!what) { if (old) $(old).focus(); return; }
    $("palette").replaceChildren(...COLOURS.map(([name, hex]) => {
      const b = make("button"); b.type = "button"; b.style.background = hex; b.setAttribute("aria-label", name); b.setAttribute("aria-pressed", String(S[what] === hex));
      b.addEventListener("click", () => {
        S[what] = hex; if (S.painted === false) S.painted = true;
        /* never the same colour on itself */
        if (contrast(S.ink, S.paper) < 1.8) S[what === "ink" ? "paper" : "ink"] = light(hex) > .18 ? "#000000" : "#ffffff";
        paint(); palette(null);
      });
      return b;
    }));
    $("palette").firstChild.focus();
  }
  for (const id of ["ink", "paper"]) $(id).addEventListener("click", () => palette(choosing === id ? null : id));
  $("w-chat").addEventListener("pointerdown", (e) => { if (choosing && !e.target.closest("#palette, #inks")) palette(null); });

  /* ---- the end ---- */
  function finish() {
    halt();
    const id = end(S), e = ends[id];
    if (!S.seen.includes(id)) S.seen.push(id);
    phase = "off";
    /* a reload brings back the last evening as it was before */
    try { window.localStorage.setItem(KEY, JSON.stringify({ ...JSON.parse(before), seen: S.seen })); } catch { /* as in save() */ }
    $("end-name").textContent = e.name;
    $("end-text").replaceChildren(...e.text(S).map((t) => make("p", t)), make("p", "What stayed on the line:"), ...S.kept.map((t) => make("p", "· " + t, "kept")));
    $("end-count").textContent = `${S.seen.length} of ${Object.keys(ends).length} ends seen`;
    close("w-chat", "w-card", "w-list", "w-icons"); show("w-end"); $("end-text").scrollTop = 0;
  }
  $("again-last").addEventListener("click", () => { const seen = S.seen; S = JSON.parse(before); S.seen = seen; evening(evenings.length - 1); });
  $("again-all").addEventListener("click", () => { const { seen, nick, me, icon } = S; S = Object.assign(fresh(), { seen, nick, me, icon }); evening(0); });

  /* ---- start ---- */
  const start = () => {
    try { const old = JSON.parse(window.localStorage.getItem(KEY)); if (old && old.me && evenings[old.evening]) S = Object.assign(fresh(), old); } catch { /* start afresh */ }
    paint(); minute = evenings[0].clock; clock();
    if (S.me) { taught = S.evening ? 2 : 0; evening(S.evening); } else { show("w-sign"); }
  };
  start();

  window.CORDILL = { get S() { return S; }, get phase() { return phase; }, get front() { return front; }, evening, line, chat, choose, write, send, hang, card, pictures, palette, finish, put, choices, show, close, others, everybody, hint,
    set scale(v) { scale = v; }, halt };
})();
